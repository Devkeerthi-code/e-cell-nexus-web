import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { ResolvedMedia } from "@/content/schema";
import { mediaHealth, mergeResolved, upgradeContent, type HealthItem } from "../../supabase/functions/_shared/media.ts";
import { PAGE_IDS, PAGE_NAMES, type PageId } from "../../supabase/functions/_shared/pages.ts";
import { rpcRead } from "./api";
import { REASONS, type MediaOverview } from "./media-text";

const PROBLEM: Record<HealthItem["problem"], string> = {
  gone: "Post deleted or made private",
  error: "Couldn't fetch",
  not_public: "Album isn't public",
  missing_alt: "Missing alt text",
  fallback: "Still on the designed fallback",
};

/** Banner for conveners when the Instagram token has expired or been revoked. The public site keeps its stored images. */
export function InstagramBanner({ overview }: { overview: MediaOverview | null }) {
  if (overview?.instagram.status !== "needs_renewal") return null;
  return (
    <div role="alert" className="border-b border-danger bg-alarm px-5 py-3 text-sm">
      <strong>Instagram connection needs renewing.</strong> The site keeps showing the pictures it already stored; new posts won't appear until the
      token is renewed. Steps are in <code>docs/PHASE-4-NOTES.md</code> → “Renewing the Instagram token”.
    </div>
  );
}

/** Every picture on the live site that needs a person, with a link straight to its field in the editor. */
export function MediaHealth() {
  const [items, setItems] = useState<HealthItem[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    Promise.all(
      PAGE_IDS.map(async (page) => {
        const row = await rpcRead<{ content: unknown; media?: Record<string, ResolvedMedia> } | null>("get_live_page", { p_page: page });
        return row?.content ? mediaHealth(page, mergeResolved(upgradeContent(page, row.content), row.media ?? {})) : [];
      }),
    ).then(
      (all) => live && setItems(all.flat()),
      () => live && setErr("Couldn't check the pictures. Reload to try again."),
    );
    return () => {
      live = false;
    };
  }, []);

  if (err) return <p className="m-0 text-danger">{err}</p>;
  if (!items) return <p className="m-0 text-muted">Checking every picture…</p>;
  if (!items.length) return <p className="m-0 text-ok">Every published picture is stored, current and described. Nothing to fix.</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((i) => (
        <li key={`${i.page}-${i.path.join(".")}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line px-4 py-3">
          <span className="text-xs font-bold tracking-[0.1em] text-gold">{PAGE_NAMES[i.page as PageId] ?? i.page}</span>
          <span className="min-w-0 flex-1 truncate font-medium">{i.label || "Untitled item"}</span>
          <span className={i.problem === "gone" || i.problem === "error" ? "text-danger" : "text-gold-light"}>
            {PROBLEM[i.problem]}
            {i.problem === "not_public" ? ` — ${REASONS.not_public}` : i.reason && REASONS[i.reason] ? ` — ${REASONS[i.reason]}` : ""}
          </span>
          <Link to={`/operator?page=${i.page}#sec-${String(i.path[0])}`} className="btn-sm btn-outline">
            Fix
          </Link>
        </li>
      ))}
    </ul>
  );
}
