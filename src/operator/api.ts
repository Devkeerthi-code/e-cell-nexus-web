import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Issue } from "../../supabase/functions/_shared/validate.ts";
import type { PageId, Role } from "../../supabase/functions/_shared/pages.ts";

export class OpError extends Error {
  constructor(public code: string, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
  get issues(): Issue[] {
    return (this.extra.issues as Issue[] | undefined) ?? [];
  }
}

export function client(): SupabaseClient {
  if (!supabase) throw new OpError("not_configured", "Operator mode isn't connected yet: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
  return supabase;
}

/** Calls an operator Edge Function. Errors come back typed: { code, message, ...extra }. */
export async function callFn<T = Record<string, unknown>>(name: string, body: unknown, signal?: AbortSignal): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) throw new OpError("offline", "You're offline. Try again when you reconnect.");
  const { data, error } = await client().functions.invoke<T>(name, { body: body as Record<string, unknown>, signal });
  if (signal?.aborted) throw new OpError("cancelled", "Cancelled.");
  if (error) {
    const ctx = (error as { context?: unknown }).context;
    const parsed = ctx instanceof Response ? ((await ctx.json().catch(() => null)) as { error?: { code: string; message: string } & Record<string, unknown> } | null) : null;
    if (parsed?.error) {
      const { code, message, ...extra } = parsed.error;
      throw new OpError(code, message, extra);
    }
    throw new OpError("network", "We couldn't reach the server. Your draft is safe on this device.");
  }
  return data as T;
}

export async function rpcRead<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw new OpError(error.message || "server_error", error.details || "Couldn't load this.");
  return data as T;
}

export interface MyOperator {
  id: string;
  name: string;
  email: string;
  role: Role;
  scopes: PageId[];
  status: "active";
  lockedUntil: string | null;
  settings: { freeze: boolean; idleTimeoutMinutes: number; requirePasskeyForConveners: boolean };
}

export interface VersionRow {
  id: string;
  page: PageId;
  version: number;
  summary: string;
  created_at: string;
  published_by: string;
  approved_by: string | null;
  restored_from: number | null;
  hash: string;
}

export interface ReviewRow {
  id: string;
  page: PageId;
  summary: string;
  base_version: number;
  requested_by: string;
  created_at: string;
  content: unknown;
}

/** Everything the editor needs for one page, through RLS-protected reads. */
export async function loadPage(page: PageId, operatorId: string) {
  const db = client();
  const [versions, live, draft, reviews, lock] = await Promise.all([
    db.from("page_versions").select("id,page,version,summary,created_at,published_by,approved_by,restored_from,hash").eq("page", page).order("version", { ascending: false }).limit(100),
    db.from("live_pages").select("version_id").eq("page", page).maybeSingle(),
    db.from("page_drafts").select("content,base_version,updated_at").eq("page", page).eq("operator_id", operatorId).maybeSingle(),
    db.from("review_requests").select("id,page,summary,base_version,requested_by,created_at,content").eq("page", page).eq("status", "pending").order("created_at"),
    db.from("edit_locks").select("operator_id,expires_at").eq("page", page).maybeSingle(),
  ]);
  for (const r of [versions, live, draft, reviews, lock]) if (r.error) throw new OpError("load_failed", "Couldn't load this page. Check your connection.");
  const rows = (versions.data ?? []) as VersionRow[];
  const liveRow = rows.find((v) => v.id === live.data?.version_id) ?? null;
  let liveContent: unknown = null;
  if (liveRow) {
    const { data } = await db.from("page_versions").select("content").eq("id", liveRow.id).single();
    liveContent = data?.content ?? null;
  }
  return {
    versions: rows,
    live: liveRow,
    liveContent,
    draft: draft.data as { content: unknown; base_version: number; updated_at: string } | null,
    reviews: (reviews.data ?? []) as ReviewRow[],
  };
}

export async function versionContent(id: string): Promise<unknown> {
  const { data, error } = await client().from("page_versions").select("content").eq("id", id).single();
  if (error) throw new OpError("load_failed", "Couldn't load that version.");
  return data.content;
}

export async function operatorNames(): Promise<Record<string, string>> {
  const { data } = await client().from("operators").select("id,name");
  return Object.fromEntries((data ?? []).map((o: { id: string; name: string }) => [o.id, o.name]));
}

export async function myDraftPages(operatorId: string): Promise<PageId[]> {
  const { data } = await client().from("page_drafts").select("page").eq("operator_id", operatorId);
  return (data ?? []).map((d: { page: PageId }) => d.page);
}

/** Decodes (does not verify) the access token's claims, for display and timers only. */
export function tokenClaims(accessToken: string): { amr?: { method: string; timestamp: number }[]; aal?: string; session_id?: string } {
  try {
    const part = accessToken.split(".")[1];
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=")));
  } catch {
    return {};
  }
}
