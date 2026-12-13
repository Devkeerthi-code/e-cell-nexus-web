import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import type { z } from "zod";
import { eventsSchema, faqSchema, gallerySchema, homeSchema, joinSchema, kitSchema, programsSchema, siteSchema } from "./schema";
import site from "./site";
import home from "./home";
import events from "./events";
import programs from "./programs";
import join from "./join";
import gallery from "./gallery";
import kit from "./kit";
import faq from "./faq";
import { mergeResolved, upgradeContent } from "../../supabase/functions/_shared/media.ts";
import type { ResolvedMedia } from "./schema";

const schemas = {
  site: siteSchema,
  home: homeSchema,
  events: eventsSchema,
  programs: programsSchema,
  join: joinSchema,
  gallery: gallerySchema,
  kit: kitSchema,
  faq: faqSchema,
};

const local: { [P in PageKey]: z.input<(typeof schemas)[P]> } = { site, home, events, programs, join, gallery, kit, faq };

export type PageKey = keyof typeof schemas;
export type PageContent<P extends PageKey> = z.infer<(typeof schemas)[P]>;

const parsed = new Map<PageKey, unknown>();

// Throws on invalid content (e.g. not exactly 6 milestones), so a bad edit fails loudly in dev and in `npm test`.
function parseLocal<P extends PageKey>(page: P): PageContent<P> {
  if (!parsed.has(page)) parsed.set(page, schemas[page].parse(upgradeContent(page, local[page])));
  return parsed.get(page) as PageContent<P>;
}

const CONTENT_API = (import.meta.env.VITE_CONTENT_API as string | undefined) ?? "/api/content";
const REMOTE = import.meta.env.PROD || Boolean(import.meta.env.VITE_CONTENT_API);

/**
 * The only way components read content: the published version (through the edge-cached /api/content route),
 * validated with the page's schema. Falls back to the bundled file if the database is unreachable, nothing is
 * published yet, or the response doesn't validate, so the public site never goes down with the database.
 */
export async function getPageContent<P extends PageKey>(page: P): Promise<PageContent<P>> {
  if (!REMOTE) return parseLocal(page);
  try {
    const res = await fetch(`${CONTENT_API}?page=${page}`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return parseLocal(page);
    const body = (await res.json()) as { content?: unknown; media?: Record<string, ResolvedMedia> };
    // Pictures: older shapes upgraded, and each picture's newest status (e.g. a deleted post is "gone") merged in.
    const content = mergeResolved(upgradeContent(page, body.content), body.media ?? {});
    const result = schemas[page].safeParse(content);
    return result.success ? (result.data as PageContent<P>) : parseLocal(page);
  } catch {
    return parseLocal(page);
  }
}

/** Lets the operator editor render real page components with draft content (live preview). */
const ContentOverride = createContext<Partial<{ [P in PageKey]: PageContent<P> }> | null>(null);
export const ContentOverrideProvider = ContentOverride.Provider;
export const useIsPreview = () => useContext(ContentOverride) !== null;

/** React binding for getPageContent: renders the bundled content at once, then the published version. */
export function usePageContent<P extends PageKey>(page: P): PageContent<P> {
  const override = useContext(ContentOverride);
  const { data } = useQuery({
    queryKey: ["content", page],
    queryFn: () => getPageContent(page),
    staleTime: 60 * 1000,
    enabled: !override,
  });
  return (override?.[page] as PageContent<P> | undefined) ?? data ?? parseLocal(page);
}

/** Bundled content, parsed. The editor starts from it when a page has never been published. */
export const bundledContent = <P extends PageKey>(page: P): PageContent<P> => parseLocal(page);
