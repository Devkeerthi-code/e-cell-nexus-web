import { admin, json, publicFunction, rpc } from "../_shared/gateway.ts";

const CACHE_KEY = "instagram_feed";

// Latest 8 posts from the Instagram Graph API, cached for 30 minutes. On any error the response says
// fallback: true and the site shows its bundled list instead.
publicFunction(async (req) => {
  const { data: cached } = await admin.from("kv_cache").select("value, expires_at").eq("key", CACHE_KEY).maybeSingle();
  if (cached && new Date(cached.expires_at) > new Date()) return json(req, { posts: cached.value, cached: true }, 200, { "Cache-Control": "public, max-age=300, s-maxage=1800" });
  try {
    const token = (await rpc<string | null>("ig_token_get", {})) ?? Deno.env.get("INSTAGRAM_TOKEN");
    if (!token) throw new Error("no token");
    const url = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=8&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`instagram ${res.status}`);
    const body = await res.json() as { data: { media_type: string; caption?: string; media_url?: string; thumbnail_url?: string; permalink: string; timestamp: string }[] };
    const posts = body.data.slice(0, 8).map((m) => ({
      kind: m.media_type === "VIDEO" ? "Reel" : "Post",
      url: m.permalink,
      caption: (m.caption ?? "").replace(/<[^>]*>/g, "").slice(0, 300) || "Instagram post",
      date: new Date(m.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      image: m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url,
    }));
    await admin.from("kv_cache").upsert({ key: CACHE_KEY, value: posts, expires_at: new Date(Date.now() + 30 * 60_000).toISOString() });
    return json(req, { posts }, 200, { "Cache-Control": "public, max-age=300, s-maxage=1800" });
  } catch (e) {
    console.error("instagram-feed fallback:", e instanceof Error ? e.message : e);
    return json(req, { posts: null, fallback: true }, 200, { "Cache-Control": "public, max-age=60" });
  }
});
