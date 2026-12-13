import type { Page, Route } from "@playwright/test";
import { pageSchemas, type PageId } from "../supabase/functions/_shared/pages";
import { upgradeContent } from "../supabase/functions/_shared/media";
import site from "../src/content/site";
import home from "../src/content/home";
import events from "../src/content/events";
import programs from "../src/content/programs";
import join from "../src/content/join";
import gallery from "../src/content/gallery";
import kit from "../src/content/kit";
import faq from "../src/content/faq";

export const ROUTES: { path: string; page: PageId }[] = [
  { path: "/", page: "home" },
  { path: "/events", page: "events" },
  { path: "/programs", page: "programs" },
  { path: "/join", page: "join" },
  { path: "/gallery", page: "gallery" },
  { path: "/kit", page: "kit" },
  { path: "/faq", page: "faq" },
];

export const BUNDLED: Record<PageId, unknown> = { site, home, events, programs, join, gallery, kit, faq };

/** Collects every console error and warning, page error and unhandled rejection. The test fails on any. */
export function strictConsole(page: Page): string[] {
  const out: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error" && m.type() !== "warning") return;
    const t = m.text();
    // Requests the tests abort on purpose (no backend, no Instagram) are logged by the browser itself.
    if (/net::ERR_FAILED|net::ERR_BLOCKED_BY_CLIENT|Failed to load resource/.test(t)) return;
    out.push(`${m.type()}: ${t}`);
  });
  page.on("pageerror", (e) => out.push(`pageerror: ${e.message}`));
  return out;
}

/** No backend, no fonts, no Instagram: the public site runs on bundled content and designed fallbacks. */
export async function hermetic(page: Page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await page.route("https://e2e.supabase.co/**", (r) => r.abort());
  await page.route(/instagram\.com/, (r) => r.abort());
}

/** Serves `content` as the published version of each page through /api/content. */
export async function serveContent(page: Page, content: Partial<Record<PageId, unknown>>, media: Record<string, unknown> = {}) {
  await page.route("**/api/content?page=*", (r: Route) => {
    const id = new URL(r.request().url()).searchParams.get("page") as PageId;
    const body = content[id] === undefined ? { content: null } : { version: 1, content: content[id], media };
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
}

// ---- Content fuzzing ----------------------------------------------------------------------------------------
type Json = unknown;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const valid = (page: PageId, c: Json) => pageSchemas[page].safeParse(c).success;

function paths(v: Json, kind: "array" | "string" | "object", at: (string | number)[] = [], out: (string | number)[][] = []) {
  if (Array.isArray(v)) {
    if (kind === "array") out.push(at);
    v.forEach((x, i) => paths(x, kind, [...at, i], out));
  } else if (v && typeof v === "object") {
    if (kind === "object") out.push(at);
    for (const [k, x] of Object.entries(v)) paths(x, kind, [...at, k], out);
  } else if (typeof v === "string" && kind === "string") out.push(at);
  return out;
}
function get(root: Json, p: (string | number)[]): Json {
  return p.reduce<Json>((c, k) => (c as Record<string | number, Json>)?.[k], root);
}
function set(root: Json, p: (string | number)[], v: Json) {
  const parent = get(root, p.slice(0, -1)) as Record<string | number, Json>;
  parent[p[p.length - 1]] = v;
}

/** Applies `change` at each path in turn, keeping a change only if the page's schema still accepts the content. */
function greedy(page: PageId, base: Json, kind: "array" | "string" | "object", change: (v: Json, p: (string | number)[]) => Json | typeof SKIP): Json {
  const c = clone(base);
  // Deepest first, so a list is changed before the list that holds it.
  for (const p of paths(c, kind).sort((a, b) => b.length - a.length)) {
    const before = get(c, p);
    if (before === undefined) continue;
    const next = change(before, p);
    if (next === SKIP) continue;
    set(c, p, next);
    if (!valid(page, c)) set(c, p, before);
  }
  return c;
}
const SKIP = Symbol("skip");
const isUrlish = (p: (string | number)[], v: string) => /url|href|iso|startDate|from|until|kind|type|status|key|id|pattern|credit|email|instagramDm|assetId/i.test(String(p[p.length - 1])) || /^(https?:|mailto:|\/)/.test(v);

const LONG = "Entrepreneurship Development Cell of RV College of Engineering presents an extraordinarily long name that keeps going to test wrapping and overflow everywhere on the page, with no early end in sight at all";
const SCRIPTS = "ಕನ್ನಡ ಉದ್ಯಮಶೀಲತೆ 🚀 हिंदी उद्यमिता 👩🏽‍💻";

export type FuzzCase = "empty" | "one" | "many" | "long" | "scripts" | "minimal" | "media";
export const FUZZ_CASES: FuzzCase[] = ["empty", "one", "many", "long", "scripts", "minimal", "media"];

export const IMG = "https://e2e.supabase.co/storage/v1/object/public/media/m/test";
const STATUSES = ["ok", "stale", "gone", "error", "none"] as const;
const HASH = (n: number) => n.toString(16).padStart(64, "0");

export function fuzz(page: PageId, how: FuzzCase): Json {
  const base = upgradeContent(page, clone(BUNDLED[page]));
  switch (how) {
    case "empty":
      return greedy(page, base, "array", () => []);
    case "one":
      return greedy(page, base, "array", (v) => ((v as Json[]).length > 1 ? (v as Json[]).slice(0, 1) : SKIP));
    case "many":
      return greedy(page, base, "array", (v) => {
        const a = v as Json[];
        if (!a.length) return SKIP;
        // The most the schema allows, up to 100.
        for (const n of [100, 80, 60, 50, 40, 30, 20, 12, 10, 8]) if (n > a.length) return Array.from({ length: n }, (_, i) => clone(a[i % a.length]));
        return SKIP;
      });
    case "long":
      return greedy(page, base, "string", (v, p) => (isUrlish(p, v as string) ? SKIP : LONG.slice(0, 200)));
    case "scripts":
      return greedy(page, base, "string", (v, p) => (isUrlish(p, v as string) ? SKIP : SCRIPTS));
    case "minimal": {
      // Drop every optional field the schema lets us drop.
      const c = clone(base);
      for (const p of paths(c, "object").sort((a, b) => b.length - a.length)) {
        const obj = get(c, p) as Record<string, Json>;
        for (const k of Object.keys(obj)) {
          const before = obj[k];
          delete obj[k];
          if (!valid(page, c)) obj[k] = before;
        }
      }
      return c;
    }
    case "media": {
      // Every picture slot gets a picture, cycling through every status.
      let n = 0;
      return greedy(page, base, "object", (v, p) => {
        const o = v as Record<string, Json>;
        if (!("name" in o || "title" in o || "caption" in o) || p.includes("media")) return SKIP;
        const status = STATUSES[n++ % STATUSES.length];
        const source = status === "none" ? { kind: "none" } : { kind: "instagram", url: "https://www.instagram.com/p/DgZTmV5TBjB/" };
        const resolved =
          status === "none"
            ? undefined
            : {
                srcset: status === "error" || status === "gone" ? undefined : { avif: "", webp: "", jpg: `${IMG}/${status === "stale" ? "missing" : "ok"}.png 320w` },
                width: 320, height: 400, blurDataURL: "", dominantColor: "#203040", kind: "image", suggestedAlt: "Test picture", resolvedAt: "2026-12-01T00:00:00Z",
                sourceHash: HASH(n), status, reason: status === "error" ? "timeout" : undefined,
              };
        return { ...o, media: { source, alt: "Test picture", ...(resolved ? { resolved } : {}) } };
      });
    }
  }
}

/** A 1×1 PNG for stored-image requests in tests. */
export const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqM+oBwAE/wH+gpS/DQAAAABJRU5ErkJggg==", "base64");
