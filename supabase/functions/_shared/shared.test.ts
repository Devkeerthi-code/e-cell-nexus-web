import { test } from "node:test";
import assert from "node:assert/strict";
import { canEditPage, scopeLabel } from "./pages.ts";
import { contentWarnings, pathKey, stripHtml, validateContent } from "./validate.ts";
import { checkImage, sniffImage } from "./image-sniff.ts";
import { secretMatches } from "./secret.ts";
import home from "../../../src/content/home.ts";
import site from "../../../src/content/site.ts";
import faq from "../../../src/content/faq.ts";
import events from "../../../src/content/events.ts";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const messages = (r: ReturnType<typeof validateContent>) => (r.ok ? {} : Object.fromEntries(r.issues.map((i) => [pathKey(i.path), i.message])));

test("scope: conveners edit everything, editors only their pages, inactive operators nothing", () => {
  const convener = { role: "convener", scopes: [], status: "active" } as const;
  const events = { role: "editor", scopes: ["events"], status: "active" } as const;
  assert.equal(canEditPage(convener, "faq"), true);
  assert.equal(canEditPage(events, "events"), true);
  assert.equal(canEditPage(events, "home"), false);
  assert.equal(canEditPage({ ...events, status: "disabled" }, "events"), false);
  assert.equal(canEditPage({ ...convener, status: "invited" }, "home"), false);
  assert.equal(canEditPage(convener, "operator"), false);
  assert.equal(canEditPage(null, "home"), false);
  assert.equal(scopeLabel({ role: "editor", scopes: ["kit", "faq"] }), "Resource Kit, FAQ");
  assert.equal(scopeLabel(convener), "Every page");
});

test("validation: bundled content is valid for every page", () => {
  assert.equal(validateContent("home", home).ok, true);
  assert.equal(validateContent("site", site).ok, true);
});

test("validation: required, max length, https, email, number range", () => {
  const h = clone(home);
  h.hero.title = "  ";
  h.hero.kicker = "x".repeat(205);
  h.hero.primaryCta.href = "/events"; // internal links are plain text, allowed
  h.speakers.allLink.label = "ok";
  h.summit.days = 40;
  const m = messages(validateContent("home", h));
  assert.equal(m["hero.title"], "This can’t be empty.");
  assert.equal(m["hero.kicker"], "Too long — 205 of 200 characters.");
  assert.equal(m["summit.days"], "Choose a whole number up to 14.");
  assert.equal(m["hero.primaryCta.href"], undefined);

  const s = clone(site);
  s.instagramDm = "http://ig.me/m/ecell_rvce";
  s.email = "not-an-email";
  const sm = messages(validateContent("site", s));
  assert.equal(sm["instagramDm"], "Use a full link that starts with https://");
  assert.equal(sm["email"], "That doesn’t look like an email address.");
});

test("validation: milestones must be exactly six", () => {
  const h = clone(home);
  h.milestones.items.pop();
  assert.equal(messages(validateContent("home", h))["milestones.items"], "Exactly 6 are needed.");
});

test("validation: ticker 'until' must come after 'from'", () => {
  const s = clone(site) as typeof site & { ticker?: unknown };
  s.ticker = { text: "Welcome to the new team", from: "2026-12-10", until: "2026-12-01" };
  assert.equal(messages(validateContent("site", s))["ticker.until"], "“Show until” must be after “Show from”.");
  s.ticker = { text: "Welcome to the new team", from: "2026-12-01", until: "2026-12-01" };
  assert.equal(validateContent("site", s).ok, true);
});

test("validation: an uploaded image needs alt text", () => {
  const h = clone(home) as unknown as { speakers: { items: Record<string, unknown>[] } };
  h.speakers.items[0].media = { source: { kind: "upload", assetId: "content/home/00000000-0000-4000-8000-000000000001.jpg" }, alt: "" };
  assert.equal(messages(validateContent("home", h))["speakers.items.0.media.alt"], "Add alt text so screen readers can describe this image.");
  (h.speakers.items[0].media as { alt: string }).alt = "KK singing on stage";
  assert.equal(validateContent("home", h).ok, true);
  // A third-party image link isn't a picture source at all: the site never hot-links.
  h.speakers.items[0].media = { source: { kind: "upload", assetId: "https://example.org/kk.jpg" }, alt: "KK" };
  assert.equal(validateContent("home", h).ok, false);
});

test("warnings: pasted HTML and past dates never block", () => {
  const f = clone(faq);
  f.items[0].answer = "Hello <b>there</b>";
  const w = contentWarnings("faq", f, "2026-12-11");
  assert.match(w[0].message, /HTML and code are stripped/);
  assert.equal(validateContent("faq", f).ok, true);

  const e = clone(events);
  e.items[0].iso = "2026-01-01";
  const ew = contentWarnings("events", e, "2026-12-11").find((x) => pathKey(x.path) === "items.0.iso");
  assert.equal(ew?.message, "This date has passed — it will move to the past list automatically.");
});

test("stripHtml removes tags everywhere, keeps text", () => {
  assert.deepEqual(stripHtml({ a: "<script>alert(1)</script>Hi", b: ["<img src=x onerror=y>ok"], n: 3 }), { a: "alert(1)Hi", b: ["ok"], n: 3 });
});

test("images are typed by signature, not by name", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
  const gif = new TextEncoder().encode("GIF89a....");
  const html = new TextEncoder().encode("<svg onload=alert(1)>");
  assert.equal(sniffImage(png), "png");
  assert.equal(sniffImage(jpg), "jpeg");
  assert.equal(sniffImage(webp), "webp");
  assert.equal(sniffImage(gif), null);
  assert.equal(sniffImage(html), null);
  assert.deepEqual(checkImage(jpg, " "), { ok: false, code: "alt_required", message: "Add alt text so screen readers can describe this image." });
  assert.equal(checkImage(new Uint8Array(5 * 1024 * 1024 + 1).fill(0xff), "x").ok, false);
  assert.deepEqual(checkImage(jpg, "Team photo"), { ok: true, kind: "jpeg" });
});

test("cron secret: exact match only, and short secrets always fail", async () => {
  const secret = "s".repeat(40);
  assert.equal(await secretMatches(`Bearer ${secret}`, secret), true);
  assert.equal(await secretMatches(`Bearer ${secret}x`, secret), false);
  assert.equal(await secretMatches(secret, secret), false);
  assert.equal(await secretMatches(null, secret), false);
  assert.equal(await secretMatches("Bearer short", "short"), false);
  assert.equal(await secretMatches("Bearer ", undefined), false);
});
