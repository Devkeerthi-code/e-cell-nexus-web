// Deno only. Shared front door for every operator Edge Function.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { canEditPage, isPageId, type OperatorScope } from "./pages.ts";
import { secretMatches } from "./secret.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export type ErrorCode =
  | "unauthorized" | "not_operator" | "forbidden" | "out_of_scope" | "mfa_required" | "step_up_required"
  | "session_revoked" | "session_expired" | "locked" | "frozen" | "conflict" | "two_conveners" | "self_change"
  | "self_approval" | "append_only" | "chain_broken" | "not_found" | "bad_request" | "invalid_content"
  | "rate_limited" | "captcha_failed" | "server_error";

const STATUS: Record<ErrorCode, number> = {
  unauthorized: 401, mfa_required: 401, step_up_required: 401, session_revoked: 401, session_expired: 401,
  not_operator: 403, forbidden: 403, out_of_scope: 403, captcha_failed: 403,
  not_found: 404, conflict: 409, two_conveners: 409, self_change: 409, self_approval: 409, append_only: 409,
  chain_broken: 409, bad_request: 400, invalid_content: 422, locked: 423, frozen: 423, rate_limited: 429,
  server_error: 500,
};

export class HttpError extends Error {
  constructor(public code: ErrorCode, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

// Service-role client: used only here, inside Edge Functions.
export const admin: SupabaseClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] ?? "null",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    Vary: "Origin",
  };
}

export function json(req: Request, body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

export function errorResponse(req: Request, e: unknown): Response {
  if (e instanceof HttpError) return json(req, { error: { code: e.code, message: e.message, ...e.extra } }, STATUS[e.code]);
  console.error(e);
  return json(req, { error: { code: "server_error", message: "Something went wrong on our side." } }, 500);
}

// Turns a Postgres error raised by private.fail() into a typed error.
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await admin.rpc(fn, args);
  if (error) {
    const code = (error.message in STATUS ? error.message : "server_error") as ErrorCode;
    if (code === "conflict") {
      let extra: Record<string, unknown> = {};
      try { extra = JSON.parse(error.details ?? "{}"); } catch { /* keep empty */ }
      throw new HttpError("conflict", "The live page changed after you started this draft.", extra);
    }
    if (code === "server_error") console.error(fn, error);
    throw new HttpError(code, code === "server_error" ? "Something went wrong on our side." : error.details || error.message);
  }
  return data as T;
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
}

function decodePayload(jwt: string): Record<string, unknown> {
  const part = jwt.split(".")[1] ?? "";
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  return JSON.parse(atob(b64));
}

export interface Operator extends OperatorScope {
  id: string;
  email: string;
  name: string;
}

export interface AuthFacts {
  aal: string;
  amr: unknown;
  session_id: string;
  ip: string;
  ua: string;
}

export interface Ctx<B> {
  req: Request;
  body: B;
  userId: string;
  op: Operator;
  auth: AuthFacts;
  // Client acting as the caller, so Postgres RLS applies to whatever it writes.
  asUser: SupabaseClient;
  actor: { p_actor: string; p_auth: AuthFacts };
}

interface Options<B> {
  need: "read" | "write" | "sensitive";
  conveners?: boolean;
  page?: (body: B) => unknown;
  multipart?: boolean;
}

// Every operator function: verify JWT, load operator, check status/role/scope/freeze/aal, then run.
export function operatorFunction<B>(opts: Options<B>, handler: (ctx: Ctx<B>) => Promise<Record<string, unknown>>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
    try {
      if (req.method !== "POST") throw new HttpError("bad_request", "Use POST.");
      const origin = req.headers.get("origin");
      if (origin && ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(origin)) throw new HttpError("forbidden", "Requests from this site aren't allowed.");

      const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (!token) throw new HttpError("unauthorized", "Sign in first.");
      const { data: user, error } = await admin.auth.getUser(token); // verifies the signature and expiry
      if (error || !user.user) throw new HttpError("unauthorized", "Your sign-in has expired. Sign in again.");
      const claims = decodePayload(token);
      const auth: AuthFacts = {
        aal: String(claims.aal ?? ""),
        amr: claims.amr ?? [],
        session_id: String(claims.session_id ?? ""),
        ip: clientIp(req),
        ua: (req.headers.get("user-agent") ?? "").slice(0, 300),
      };
      const actor = { p_actor: user.user.id, p_auth: auth };

      if (!(await rpc<boolean>("hit_rate_limit", { p_key: `op:${user.user.id}`, p_limit: 120, p_window_seconds: 60 }))) {
        throw new HttpError("rate_limited", "Too many requests. Wait a minute and try again.");
      }

      let body: B;
      if (opts.multipart) body = (await req.formData()) as unknown as B;
      else {
        const raw = await req.text();
        if (raw.length > 1_000_000) throw new HttpError("bad_request", "That's too much content for one save.");
        body = (raw ? JSON.parse(raw) : {}) as B;
      }

      const page = opts.page?.(body);
      if (page !== undefined && !isPageId(page)) throw new HttpError("bad_request", "Unknown page.");
      const context = await rpc<{ operator: Operator }>("op_context", { ...actor, p_page: page ?? null, p_need: opts.need });
      const op = context.operator;
      if (opts.conveners && op.role !== "convener") throw new HttpError("forbidden", "Only conveners can do this.");
      if (typeof page === "string" && !canEditPage(op, page)) throw new HttpError("out_of_scope", "This page is outside your access.");

      const asUser = createClient(SUPABASE_URL, ANON_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const result = await handler({ req, body, userId: user.user.id, op, auth, asUser, actor });
      return json(req, { ok: true, ...result });
    } catch (e) {
      if (e instanceof SyntaxError) return errorResponse(req, new HttpError("bad_request", "That request wasn't valid JSON."));
      return errorResponse(req, e);
    }
  });
}

// For public functions (forms, Instagram, images) and cron jobs.
export function publicFunction(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
    try {
      return await handler(req);
    } catch (e) {
      return errorResponse(req, e);
    }
  });
}

export async function requireCronSecret(req: Request): Promise<void> {
  if (!(await secretMatches(req.headers.get("authorization"), Deno.env.get("CRON_SECRET")))) throw new HttpError("unauthorized", "Not allowed.");
}
