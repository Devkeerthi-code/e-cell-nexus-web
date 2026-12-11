// Vercel Edge Function: the published content of one page, cached at the edge for 60 seconds.
// The browser never talks to the database for public content, and a database outage only means
// the site falls back to the content bundled with it.
export const config = { runtime: "edge" };

const PAGES = new Set(["home", "programs", "events", "gallery", "kit", "faq", "join", "site"]);

export default async function handler(req: Request): Promise<Response> {
  const page = new URL(req.url).searchParams.get("page") ?? "";
  if (!PAGES.has(page)) return new Response("Unknown page", { status: 404 });
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return new Response("Not configured", { status: 503 });
  try {
    const res = await fetch(`${url}/rest/v1/rpc/get_live_page?p_page=${page}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return new Response("Upstream error", { status: 502 });
    const body = await res.text();
    // Never published yet: a normal state, so 200 with no content (the site uses its bundled copy).
    if (body === "null") return new Response('{"content":null}', { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=0, s-maxage=60" } });
    return new Response(body, {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600" },
    });
  } catch {
    return new Response("Upstream timeout", { status: 504 });
  }
}
