import { useEffect, useState } from "react";
import type { Media } from "@/content/schema";
import { rpcRead } from "./api";
import { istDate } from "../../supabase/functions/_shared/media.ts";

/** Human source line: "From Instagram post · 8 Jun 2026", "Uploaded", "Fallback". */
export function sourceLabel(m: Media | undefined): string {
  const r = m?.resolved;
  switch (m?.source.kind) {
    case "instagram":
      if (r?.kind === "embed") return "Instagram post from another account · shown with Instagram's embed";
      return `From Instagram post${r?.postedAt ? ` · ${istDate(r.postedAt)}` : ""}`;
    case "upload":
      return "Uploaded";
    case "logo":
      return "Logo upload";
    case "drive-album":
      return `From album${r?.count !== undefined ? ` · ${r.count} photos` : ""}`;
    default:
      return "Fallback";
  }
}

export const REASONS: Record<string, string> = {
  not_public: "Make this album link public or upload a cover.",
  token_expired: "Instagram connection needs renewing — a convener can fix this on the Security page.",
  no_token: "Instagram isn't connected yet, so the site shows Instagram's own embed.",
  no_api_key: "Drive albums need the Google API key set up (see the phase 4 notes).",
  rate_limited: "Instagram is busy. We'll try again automatically.",
  deleted_or_private: "The post was deleted or made private.",
  empty_album: "The album has no photos yet.",
  timeout: "Instagram or Drive took too long to answer. Try Refresh.",
  too_large: "That picture is over 20 MB.",
  source_not_allowed: "Only Instagram posts, Drive/Photos albums and uploads can be used.",
};

export function statusLine(m: Media | undefined, busy: boolean): { tone: "ok" | "warn" | "error"; text: string } {
  if (busy) return { tone: "warn", text: "Fetching the picture…" };
  const r = m?.resolved;
  if (!m || m.source.kind === "none") return { tone: "warn", text: "The designed fallback is shown." };
  if (!r) return { tone: "warn", text: "Not fetched yet — it will be when you save." };
  if (r.status === "ok") return { tone: "ok", text: r.kind === "embed" ? "Shown with Instagram's embed." : "Up to date." };
  if (r.status === "stale") return { tone: "warn", text: `Showing the last good copy. ${REASONS[r.reason ?? ""] ?? "The last refresh failed."}` };
  if (r.status === "gone") return { tone: "error", text: "The post was deleted or made private — the designed fallback is shown." };
  return { tone: "error", text: REASONS[r.reason ?? ""] ?? "We couldn't fetch this picture. Try Refresh, or replace it with an upload." };
}


export interface MediaOverview {
  instagram: { status: "ok" | "needs_renewal" | "unknown"; at?: string };
  counts: Record<string, number>;
}

export function useMediaOverview(): MediaOverview | null {
  const [o, setO] = useState<MediaOverview | null>(null);
  useEffect(() => {
    rpcRead<MediaOverview | null>("media_overview").then(setO, () => setO(null));
  }, []);
  return o;
}

