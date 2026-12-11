import { admin, clientIp, HttpError, json, publicFunction, rpc } from "../_shared/gateway.ts";

interface Body {
  kind: "form" | "newsletter";
  form?: string;
  data?: Record<string, unknown>;
  email?: string;
  token?: string;
  elapsedMs?: number;
  website?: string; // honeypot: real people never fill it
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function turnstileOk(token: string, ip: string): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) throw new Error("TURNSTILE_SECRET_KEY is not set");
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  return (await res.json() as { success: boolean }).success === true;
}

// Join forms and newsletter: Turnstile, a rate limit per IP, and basic spam checks, then a service-role insert.
publicFunction(async (req) => {
  if (req.method !== "POST") throw new HttpError("bad_request", "Use POST.");
  const ip = clientIp(req);
  if (!(await rpc<boolean>("hit_rate_limit", { p_key: `form:${ip}`, p_limit: 5, p_window_seconds: 600 }))) {
    throw new HttpError("rate_limited", "Too many submissions from here. Try again in a few minutes.");
  }
  const raw = await req.text();
  if (raw.length > 20_000) throw new HttpError("bad_request", "That's too long.");
  const body = JSON.parse(raw) as Body;

  // Spam: honeypot, too fast to be human, too many links.
  const looksSpammy = !!body.website || (body.elapsedMs ?? 0) < 2500;
  if (!body.token || !(await turnstileOk(body.token, ip))) throw new HttpError("captcha_failed", "Please complete the check and try again.");
  if (looksSpammy) return json(req, { ok: true }); // pretend success; store nothing

  if (body.kind === "newsletter") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!EMAIL.test(email) || email.length > 254) throw new HttpError("bad_request", "That doesn’t look like an email address.");
    await admin.from("newsletter_subscribers").upsert({ email }, { onConflict: "email", ignoreDuplicates: true });
    return json(req, { ok: true });
  }

  const form = String(body.form ?? "");
  if (!/^[a-z0-9-]{1,40}$/.test(form)) throw new HttpError("bad_request", "Unknown form.");
  const entries = Object.entries(body.data ?? {});
  if (entries.length === 0 || entries.length > 30) throw new HttpError("bad_request", "Fill in the form first.");
  const data: Record<string, string> = {};
  let links = 0;
  for (const [k, v] of entries) {
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(k)) throw new HttpError("bad_request", "Unknown field.");
    const s = String(v ?? "").replace(/<[^>]*>/g, "").trim().slice(0, 2000);
    links += (s.match(/https?:\/\//g) ?? []).length;
    data[k] = s;
  }
  if (links > 3) return json(req, { ok: true }); // link spam: pretend success
  const { error } = await admin.from("form_submissions").insert({ form, data });
  if (error) throw new Error(error.message);
  return json(req, { ok: true });
});
