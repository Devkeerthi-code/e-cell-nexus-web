// Local demo backend for `npm run demo`: serves the in-memory mock (e2e/mock-backend.ts) over HTTP, plus a
// pretend Google sign-in screen, so operator mode can be clicked through on localhost without a Supabase project.
// Development only. It trusts the browser completely and must never be exposed beyond 127.0.0.1.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { createMockBackend, DEMO_CODE, IDENTITIES } from "../e2e/mock-backend.ts";

const PORT = Number(process.env.DEMO_API_PORT ?? 54321);
const backend = createMockBackend(IDENTITIES.convener);

const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function signInPage(redirectTo: string): string {
  const back = (q: string) => esc(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}${q}`);
  const refusal = (reason: string, email: string) => back(`error_description=${encodeURIComponent(`${reason}:${email}:refused`)}`);
  const option = (href: string, title: string, sub: string) =>
    `<a href="${href}"><strong>${title}</strong><span>${sub}</span></a>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Demo sign-in</title><link rel="icon" href="data:,">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0A0A0A;color:#F2F0EA;font:16px system-ui,sans-serif}
main{max-width:440px;padding:24px}h1{font-size:28px;margin:0 0 6px}p{color:#B8B5AC;line-height:1.5}
a{display:flex;flex-direction:column;gap:2px;margin-top:10px;padding:14px 18px;border:1px solid #333;border-radius:14px;color:#F2F0EA;text-decoration:none}
a:hover{border-color:#C9A46A}span{color:#8C8A83;font-size:14px}code{color:#E3C48E}</style>
<main><h1>Local demo: pick an account</h1>
<p>This stands in for Google's account picker. After choosing, enter the 2-step code <code>${DEMO_CODE}</code> (any other code is rejected, so you can see the error).</p>
${option(back("code=convener"), "ecell@rvce.edu.in", "Convener: edits and publishes every page, opens Operators &amp; security")}
${option(back("code=editor"), "marketing.placeholder@rvce.edu.in", "Editor (Marketing): Resource Kit and FAQ only, submits for review")}
${option(refusal("not_on_list", "someone@rvce.edu.in"), "someone@rvce.edu.in", "RVCE account not on the operator list (refused)")}
${option(refusal("wrong_domain", "someone@gmail.com"), "someone@gmail.com", "Personal Gmail (refused)")}
</main></html>`;
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function send(res: ServerResponse, status: number, body?: unknown, type = "application/json") {
  res.writeHead(status, { "Content-Type": type });
  res.end(body === undefined ? "" : typeof body === "string" && type !== "application/json" ? body : JSON.stringify(body));
}

createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && LOCAL.test(`${origin}/`)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info, accept, accept-profile, content-profile, prefer, x-supabase-api-version");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  }
  if (req.method === "OPTIONS") return send(res, 204);
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  try {
    if (url.pathname === "/auth/v1/authorize") {
      const redirectTo = url.searchParams.get("redirect_to") ?? "";
      if (!LOCAL.test(redirectTo)) return send(res, 400, "redirect_to must be a localhost URL", "text/plain");
      return send(res, 200, signInPage(redirectTo), "text/html; charset=utf-8");
    }
    const body = await readBody(req);
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
      const code = (body as { auth_code?: string } | null)?.auth_code;
      if (code !== "convener" && code !== "editor") return send(res, 400, { error: "invalid_grant", error_description: "Unknown demo code." });
      backend.signInAs(IDENTITIES[code]);
      return send(res, 200, backend.session());
    }
    const out = backend.handle({ method: req.method ?? "GET", url, accept: String(req.headers.accept ?? ""), body });
    if (!out) return send(res, 404, { message: `Not part of the demo: ${url.pathname}` });
    return send(res, out.status, out.body, out.contentType ?? "application/json");
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: { code: "server_error", message: "Demo backend error." } });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Demo backend on http://127.0.0.1:${PORT}`));
