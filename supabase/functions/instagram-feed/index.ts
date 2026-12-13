import { admin, json, publicFunction } from "../_shared/gateway.ts";
import { instagramListing, resolveSource } from "../_shared/media-resolve.ts";
import { cleanCaption, istDate } from "../_shared/media.ts";

const CACHE_KEY = "instagram_feed";

// Latest 8 posts from @ecell_rvce, cached for 30 minutes. Every picture goes through the media resolver, so the
// feed only ever points at our own bucket, never at Instagram's expiring CDN links. On any error the response says
// fallback: true and the site shows the posts listed in the Gallery content (which resolve the same way).
publicFunction(async (req) => {
  const { data: cached } = await admin.from("kv_cache").select("value, expires_at").eq("key", CACHE_KEY).maybeSingle();
  if (cached && new Date(cached.expires_at) > new Date()) return json(req, { posts: cached.value, cached: true }, 200, { "Cache-Control": "public, max-age=300, s-maxage=1800" });
  try {
    const list = await instagramListing();
    if (!list.ok) throw new Error(list.reason);
    const posts = [];
    for (const m of list.posts.slice(0, 8)) {
      const source = { kind: "instagram" as const, url: m.permalink };
      const resolved = await resolveSource(source);
      // A post we couldn't copy is left out rather than hot-linked.
      if (!resolved?.srcset || resolved.status === "gone") continue;
      posts.push({
        kind: m.media_type === "VIDEO" ? "Reel" : "Post",
        url: m.permalink,
        caption: cleanCaption(m.caption ?? "").slice(0, 300) || "Instagram post",
        date: istDate(m.timestamp),
        media: { source, alt: resolved.suggestedAlt, resolved },
      });
    }
    if (!posts.length) throw new Error("no stored posts");
    await admin.from("kv_cache").upsert({ key: CACHE_KEY, value: posts, expires_at: new Date(Date.now() + 30 * 60_000).toISOString() });
    return json(req, { posts }, 200, { "Cache-Control": "public, max-age=300, s-maxage=1800" });
  } catch (e) {
    console.error("instagram-feed fallback:", e instanceof Error ? e.message : e);
    // The last good feed (stored images) beats the bundled list.
    if (cached) return json(req, { posts: cached.value, stale: true }, 200, { "Cache-Control": "public, max-age=60" });
    return json(req, { posts: null, fallback: true }, 200, { "Cache-Control": "public, max-age=60" });
  }
});
