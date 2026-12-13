import { test } from "node:test";
import assert from "node:assert/strict";
import { FetchError, isInstagramRateLimit, isInstagramTokenError, nextCheckDelayMs, safeFetch } from "./media-fetch.ts";
import { FETCH_HOSTS } from "./media.ts";

const CDN = "https://scontent.cdninstagram.com/a.jpg";
const reply = (status: number, body: BodyInit | null = null, headers: Record<string, string> = {}) => new Response(body, { status, headers });
const reason = async (p: Promise<unknown>) => (await p.then(() => "ok", (e) => (e instanceof FetchError ? e.reason : String(e))));

test("downloads from an allowed host", async () => {
  const r = await safeFetch(CDN, FETCH_HOSTS, { fetchFn: async () => reply(200, new Uint8Array([1, 2, 3]), { "content-type": "image/jpeg" }) });
  assert.deepEqual([...r.bytes], [1, 2, 3]);
});

test("refuses other hosts, including on a redirect hop", async () => {
  assert.equal(await reason(safeFetch("https://169.254.169.254/latest/meta-data", FETCH_HOSTS, { fetchFn: async () => reply(200) })), "host_not_allowed");
  const hops = [reply(302, null, { location: "http://localhost:5432/" })];
  assert.equal(await reason(safeFetch(CDN, FETCH_HOSTS, { fetchFn: async () => hops.shift()! })), "host_not_allowed");
});

test("follows at most 3 redirects", async () => {
  let n = 0;
  const fetchFn = async () => (n++ < 3 ? reply(302, null, { location: `/hop${n}` }) : reply(200, "x"));
  assert.equal(await reason(safeFetch(CDN, FETCH_HOSTS, { fetchFn })), "ok");
  n = -1;
  assert.equal(await reason(safeFetch(CDN, FETCH_HOSTS, { fetchFn })), "too_many_redirects");
});

test("caps the size, whether declared or streamed", async () => {
  assert.equal(await reason(safeFetch(CDN, FETCH_HOSTS, { maxBytes: 10, fetchFn: async () => reply(200, "x", { "content-length": "999" }) })), "too_large");
  assert.equal(await reason(safeFetch(CDN, FETCH_HOSTS, { maxBytes: 10, fetchFn: async () => reply(200, "x".repeat(50)) })), "too_large");
});

test("times out", async () => {
  const fetchFn = (_u: string, init: RequestInit) => new Promise<Response>((_, rej) => init.signal?.addEventListener("abort", () => rej(init.signal?.reason)));
  assert.equal(await reason(safeFetch(CDN, FETCH_HOSTS, { timeoutMs: 30, fetchFn })), "timeout");
});

test("Instagram rate limits and token errors are recognised; backoff grows and is capped", () => {
  assert.equal(isInstagramRateLimit(429, null), true);
  for (const code of [4, 17, 32]) assert.equal(isInstagramRateLimit(400, { error: { code } }), true);
  assert.equal(isInstagramRateLimit(400, { error: { code: 100 } }), false);
  assert.equal(isInstagramTokenError({ error: { code: 190, type: "OAuthException" } }), true);
  assert.equal(isInstagramTokenError({ error: { code: 4 } }), false);
  const mid = () => 0.5;
  assert.equal(nextCheckDelayMs(0, mid), 6 * 3_600_000);
  assert.equal(nextCheckDelayMs(1, mid), 12 * 3_600_000);
  assert.equal(nextCheckDelayMs(20, mid), 7 * 86_400_000);
});
