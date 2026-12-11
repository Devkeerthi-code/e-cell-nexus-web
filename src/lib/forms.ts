import { supabase } from "@/lib/supabase";

export type SubmitResult = { ok: true } | { ok: false; error: string };

// Fields added by <FormGuard /> and the Turnstile widget; sent separately, never stored with the answers.
const GUARD_KEYS = ["website", "startedAt", "cf-turnstile-response"];

/**
 * Sends one form submission (`form` = member, core, pitch, partner, ca, ...-notify, or newsletter) to the
 * submit-form Edge Function, which checks Turnstile, rate limits and spam before storing it.
 * shortcut: with no backend configured (local development) it pretends to succeed, as in phase 1.
 */
export async function submitForm(form: string, data: Record<string, string>): Promise<SubmitResult> {
  const answers = Object.fromEntries(Object.entries(data).filter(([k]) => !GUARD_KEYS.includes(k)));
  if (!form || Object.keys(answers).length === 0) return { ok: false, error: "Nothing to send." };
  if (!supabase) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { ok: true };
  }
  const guard = {
    token: data["cf-turnstile-response"] ?? "",
    website: data.website ?? "",
    elapsedMs: Date.now() - Number(data.startedAt || Date.now()),
  };
  const body = form === "newsletter" ? { kind: "newsletter", email: answers.email, ...guard } : { kind: "form", form, data: answers, ...guard };
  try {
    const { data: res, error } = await supabase.functions.invoke<{ ok?: boolean }>("submit-form", { body });
    if (!error && res?.ok) return { ok: true };
    // On an HTTP error `context` is the Response; on a network failure it's an Error.
    const ctx = (error as { context?: unknown } | null)?.context;
    const detail = ctx instanceof Response ? ((await ctx.json().catch(() => null)) as { error?: { message?: string } } | null) : null;
    return { ok: false, error: detail?.error?.message ?? "We couldn't reach the server." };
  } catch {
    return { ok: false, error: "We couldn't reach the server." };
  }
}
