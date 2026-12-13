// Downloads for the media resolver, with the SSRF and size rules from the brief. Runs in Deno and in Node tests.
import { hostIn } from "./media.ts";

export const FETCH_LIMITS = { redirects: 3, timeoutMs: 10_000, maxBytes: 20 * 1024 * 1024 } as const;

type Reason = "host_not_allowed" | "too_many_redirects" | "too_large" | "timeout" | "http" | "rate_limited" | "network";
export class FetchError extends Error {
  reason: Reason;
  status: number;
  constructor(reason: Reason, status = 0, message: string = reason) {
    super(message);
    this.reason = reason;
    this.status = status;
  }
}

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

/**
 * GET a URL whose host (and every redirect hop's host) is on the allowlist. Redirects are followed by hand so each
 * hop is checked; the whole download is cut off at maxBytes and timeoutMs.
 */
export async function safeFetch(url: string, allowed: readonly string[], opts: { fetchFn?: FetchFn; maxBytes?: number; timeoutMs?: number } = {}): Promise<{ bytes: Uint8Array; type: string; url: string }> {
  const fetchFn = opts.fetchFn ?? ((u, i) => fetch(u, i));
  const maxBytes = opts.maxBytes ?? FETCH_LIMITS.maxBytes;
  const signal = AbortSignal.timeout(opts.timeoutMs ?? FETCH_LIMITS.timeoutMs);
  let current = url;
  for (let hop = 0; ; hop++) {
    if (!hostIn(current, allowed)) throw new FetchError("host_not_allowed");
    let res: Response;
    try {
      res = await fetchFn(current, { redirect: "manual", signal, headers: { Accept: "image/*,application/json" } });
    } catch (e) {
      throw new FetchError(signal.aborted || (e as Error)?.name === "TimeoutError" ? "timeout" : "network");
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      if (hop >= FETCH_LIMITS.redirects) throw new FetchError("too_many_redirects");
      current = new URL(res.headers.get("location")!, current).toString();
      continue;
    }
    if (res.status === 429) throw new FetchError("rate_limited", 429);
    if (!res.ok) throw new FetchError("http", res.status, `HTTP ${res.status}`);
    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > maxBytes) throw new FetchError("too_large");
    const bytes = await readCapped(res, maxBytes, signal);
    return { bytes, type: res.headers.get("content-type") ?? "", url: current };
  }
}

async function readCapped(res: Response, max: number, signal: AbortSignal): Promise<Uint8Array> {
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      if (signal.aborted) throw new FetchError("timeout");
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) throw new FetchError("too_large");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** Instagram rate limits: HTTP 429, or Graph error codes 4, 17 and 32 (often sent with HTTP 400/403). */
export function isInstagramRateLimit(status: number, body: unknown): boolean {
  if (status === 429) return true;
  const code = (body as { error?: { code?: number } } | null)?.error?.code;
  return code === 4 || code === 17 || code === 32;
}

/** Expired or revoked token: Graph error 190 (OAuthException). */
export function isInstagramTokenError(body: unknown): boolean {
  const e = (body as { error?: { code?: number; type?: string } } | null)?.error;
  return e?.code === 190 || e?.type === "OAuthException";
}

/** Exponential backoff with jitter for the next check after `attempts` failures: 6 h, 12 h, 24 h … capped at 7 days. */
export function nextCheckDelayMs(attempts: number, rand = Math.random): number {
  const base = 6 * 3_600_000 * 2 ** Math.min(Math.max(attempts, 0), 5);
  return Math.min(base, 7 * 86_400_000) * (0.9 + rand() * 0.2);
}
