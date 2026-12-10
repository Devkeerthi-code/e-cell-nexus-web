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
  if (!parsed.has(page)) parsed.set(page, schemas[page].parse(local[page]));
  return parsed.get(page) as PageContent<P>;
}

/**
 * The only way components read content.
 * Phase 1: the local file. Phase 2: the published version from the database, falling back to the local file.
 */
export async function getPageContent<P extends PageKey>(page: P): Promise<PageContent<P>> {
  return parseLocal(page);
}

/** React binding for getPageContent: renders the local content at once, then whatever getPageContent resolves. */
export function usePageContent<P extends PageKey>(page: P): PageContent<P> {
  const { data } = useQuery({
    queryKey: ["content", page],
    queryFn: () => getPageContent(page),
    staleTime: 5 * 60 * 1000,
  });
  return data ?? parseLocal(page);
}
