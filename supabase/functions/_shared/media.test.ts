import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyResolution, canonicalSource, cleanCaption, driveFolderId, focalPoint, hostIn, FETCH_HOSTS, instagramEmbedUrl,
  instagramShortcode, isAllowedSource, istDate, mediaHealth, mergeResolved, objectPosition, sourceHash, stripResolved,
  suggestAlt, upgradeContent, walkMedia,
} from "./media.ts";
import { validateContent, pathKey } from "./validate.ts";
import { mediaSchema, type ResolvedMedia } from "./content-schema.ts";
import gallery from "../../../src/content/gallery.ts";
import kit from "../../../src/content/kit.ts";
import home from "../../../src/content/home.ts";

const HASH = "a".repeat(64);
const ok = (over: Partial<ResolvedMedia> = {}): ResolvedMedia => ({
  srcset: { avif: "https://x.supabase.co/storage/v1/object/public/media/m/a/320.avif 320w", webp: "w 320w", jpg: "j 320w" },
  width: 1080, height: 1350, blurDataURL: "data:image/webp;base64,AA", dominantColor: "#202020", kind: "image",
  suggestedAlt: "Instagram post from E-Cell RVCE: Hello", resolvedAt: "2026-12-12T00:00:00Z", sourceHash: HASH, status: "ok", ...over,
});

test("instagram links: posts, reels and profile-prefixed links are recognised; others aren't", () => {
  assert.equal(instagramShortcode("https://www.instagram.com/p/DgZTmV5TBjB/"), "DgZTmV5TBjB");
  assert.equal(instagramShortcode("https://instagram.com/reel/DgZTmV5TBjB?igsh=abc"), "DgZTmV5TBjB");
  assert.equal(instagramShortcode("https://www.instagram.com/ecell_rvce/p/DgZTmV5TBjB/"), "DgZTmV5TBjB");
  assert.equal(instagramShortcode("https://instagr.am/p/DgZTmV5TBjB"), "DgZTmV5TBjB");
  assert.equal(instagramShortcode("https://www.instagram.com/ecell_rvce/"), null);
  assert.equal(instagramShortcode("http://www.instagram.com/p/DgZTmV5TBjB/"), null);
  assert.equal(instagramShortcode("https://evil.com/instagram.com/p/DgZTmV5TBjB/"), null);
  assert.equal(instagramEmbedUrl("https://instagram.com/reel/DgZTmV5TBjB"), "https://www.instagram.com/p/DgZTmV5TBjB/embed/");
});

test("album links: Drive folders give an id, Photos albums are recognised without one", () => {
  assert.equal(driveFolderId("https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp?usp=sharing"), "1AbCdEfGhIjKlMnOp");
  assert.equal(driveFolderId("https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOp"), "1AbCdEfGhIjKlMnOp");
  assert.equal(driveFolderId("https://photos.app.goo.gl/AbC123"), null);
  assert.ok(mediaSchema.safeParse({ source: { kind: "drive-album", url: "https://photos.app.goo.gl/AbC123" } }).success);
  assert.ok(!mediaSchema.safeParse({ source: { kind: "drive-album", url: "https://dropbox.com/folder/x" } }).success);
});

test("SSRF: only allowed sources, and downloads only from the official API and CDN hosts", () => {
  assert.equal(isAllowedSource({ kind: "instagram", url: "https://www.instagram.com/p/DgZTmV5TBjB/" }), true);
  assert.equal(isAllowedSource({ kind: "instagram", url: "https://127.0.0.1/p/DgZTmV5TBjB/" }), false);
  assert.equal(isAllowedSource({ kind: "upload", assetId: "content/home/00000000-0000-4000-8000-000000000001.jpg" }), true);
  assert.equal(isAllowedSource({ kind: "upload", assetId: "../../etc/passwd" }), false);
  assert.equal(isAllowedSource({ kind: "logo", assetId: "https://evil.com/x.png" }), false);
  assert.equal(hostIn("https://scontent-bom1-1.cdninstagram.com/v/t51/x.jpg", FETCH_HOSTS), true);
  assert.equal(hostIn("https://graph.instagram.com/me/media", FETCH_HOSTS), true);
  assert.equal(hostIn("https://cdninstagram.com.evil.com/x.jpg", FETCH_HOSTS), false);
  assert.equal(hostIn("https://evilcdninstagram.com/x.jpg", FETCH_HOSTS), false);
  assert.equal(hostIn("http://graph.instagram.com/x", FETCH_HOSTS), false);
  assert.equal(hostIn("https://graph.instagram.com:8443/x", FETCH_HOSTS), false);
  assert.equal(hostIn("https://user:pw@graph.instagram.com/x", FETCH_HOSTS), false);
  assert.equal(hostIn("https://169.254.169.254/latest", FETCH_HOSTS), false);
  assert.equal(hostIn("not a url", FETCH_HOSTS), false);
});

test("the same post linked two ways shares one hash", async () => {
  const a = await sourceHash({ kind: "instagram", url: "https://www.instagram.com/p/DgZTmV5TBjB/" });
  const b = await sourceHash({ kind: "instagram", url: "https://instagram.com/reel/DgZTmV5TBjB?igsh=1" });
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, await sourceHash({ kind: "instagram", url: "https://www.instagram.com/p/Dc9I8rLk9aJ/" }));
  assert.equal(canonicalSource({ kind: "none" }), '{"kind":"none"}');
});

test("alt text from a caption: first sentence, no hashtags, mentions or emoji, at most 125 characters", () => {
  assert.equal(cleanCaption("🚀 Join us! #startup @ecell_rvce  now"), "Join us! now");
  assert.equal(suggestAlt("One chapter closes 📖, another begins. #ecell @rvce"), "Instagram post from E-Cell RVCE: One chapter closes, another begins.");
  assert.equal(suggestAlt(undefined, "reel"), "Instagram reel from E-Cell RVCE");
  const long = suggestAlt("word ".repeat(80));
  assert.ok(long.length <= 125, `${long.length}`);
  assert.ok(long.endsWith("…"));
  assert.equal(suggestAlt("ಕನ್ನಡ ರಾಜ್ಯೋತ್ಸವ ಶುಭಾಶಯಗಳು! ಹೆಚ್ಚು"), "Instagram post from E-Cell RVCE: ಕನ್ನಡ ರಾಜ್ಯೋತ್ಸವ ಶುಭಾಶಯಗಳು!");
});

test("dates from Instagram timestamps are in IST, whatever the machine's timezone", () => {
  assert.equal(istDate("2026-06-07T20:00:00+0000"), "8 Jun 2026"); // 01:30 IST on the 8th
  assert.equal(istDate("2026-09-06T10:00:00Z"), "6 Sep 2026");
  assert.equal(istDate("garbage"), "");
  assert.equal(istDate(undefined), "");
});

test("upgrade: Instagram links become picture sources automatically, without pasting them twice", () => {
  const g = upgradeContent("gallery", gallery) as typeof gallery & { instagram: { posts: { media?: { source: { kind: string; url?: string } } }[] } };
  for (const p of g.instagram.posts) assert.equal(p.media?.source.kind, "instagram");
  assert.equal(g.instagram.posts[0].media?.source.url, gallery.instagram.posts[0].url);
  const k = upgradeContent("kit", kit) as { blogs: { media?: { source: { kind: string } } }[] };
  assert.ok(k.blogs.every((b) => b.media?.source.kind === "instagram"));
  // An explicit "none" chosen by an operator is respected.
  const chosen = { ...kit, blogs: [{ ...kit.blogs[0], media: { source: { kind: "none" }, alt: "" } }] };
  assert.equal((upgradeContent("kit", chosen) as typeof chosen).blogs[0].media.source.kind, "none");
  // The bundled content stays valid after upgrading.
  for (const [page, c] of [["gallery", gallery], ["kit", kit], ["home", home]] as const) {
    const r = validateContent(page, upgradeContent(page, c));
    assert.ok(r.ok, JSON.stringify(!r.ok && r.issues.slice(0, 3)));
  }
});

test("upgrade: legacy fields — our uploads carry over, third-party links are dropped, albums use Drive", () => {
  const ours = "https://ref.supabase.co/functions/v1/image/content/home/00000000-0000-4000-8000-000000000001.jpg";
  const h = upgradeContent("home", {
    speakers: { items: [{ name: "A", role: "B", photo: ours, photoAlt: "A on stage" }, { name: "C", role: "D", photo: "https://scontent.cdninstagram.com/x.jpg" }] },
    sponsors: { items: ["Google", { name: "Intel" }] },
  }) as { speakers: { items: Record<string, unknown>[] }; sponsors: { items: { name: string }[] } };
  assert.deepEqual(h.speakers.items[0].media, { source: { kind: "upload", assetId: "content/home/00000000-0000-4000-8000-000000000001.jpg" }, alt: "A on stage" });
  assert.equal(h.speakers.items[0].photo, undefined);
  assert.equal(h.speakers.items[1].media, undefined);
  assert.equal(h.speakers.items[1].photo, undefined);
  assert.deepEqual(h.sponsors.items, [{ name: "Google" }, { name: "Intel" }]);
  const g = upgradeContent("gallery", { albums: [{ title: "X", url: "https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp", photos: [ours, "https://evil.com/a.jpg"] }] }) as {
    albums: { media: { source: { kind: string } }; photos: unknown[] }[];
  };
  assert.equal(g.albums[0].media.source.kind, "drive-album");
  assert.equal(g.albums[0].photos.length, 1);
});

test("resolved data: clients can't set it, the cache fills it, and fresh cache entries win", () => {
  const content = { items: [{ title: "x", media: { source: { kind: "instagram", url: "https://instagram.com/p/DgZTmV5TBjB" }, alt: "", resolved: ok({ srcset: { avif: "https://evil.com/x 1w", webp: "", jpg: "" } }) } }] };
  const stripped = stripResolved(content) as typeof content;
  assert.equal(stripped.items[0].media.resolved, undefined);
  const merged = mergeResolved(content, { [HASH]: ok({ status: "gone" }) }) as typeof content;
  assert.equal(merged.items[0].media.resolved?.status, "gone");
  let seen = 0;
  walkMedia({ a: [{ media: { source: { kind: "none" } } }], photos: [{ source: { kind: "none" }, alt: "" }] }, () => seen++);
  assert.equal(seen, 2);
});

test("a resolution fills alt text and empty fields only — never what an operator typed", () => {
  const r = ok({ caption: "TRADEVERSE 2026 was wild! Thanks to everyone #trading", postedAt: "2026-06-08T06:00:00Z", suggestedAlt: "Instagram post from E-Cell RVCE: TRADEVERSE 2026 was wild!" });
  const content = { blogs: [
    { category: "RECAP", title: "", url: "u", meta: "[Meta]", media: { source: { kind: "instagram", url: "u" }, alt: "" } },
    { category: "RECAP", title: "Typed by an operator", url: "u", meta: "Mine", media: { source: { kind: "instagram", url: "u" }, alt: "Typed alt" } },
  ] };
  const a = applyResolution("kit", content, ["blogs", 0, "media"], r) as typeof content;
  assert.equal(a.blogs[0].title, "TRADEVERSE 2026 was wild!");
  assert.equal(a.blogs[0].meta, "Instagram · 8 Jun 2026");
  assert.equal(a.blogs[0].media.alt, r.suggestedAlt);
  const b = applyResolution("kit", content, ["blogs", 1, "media"], r) as typeof content;
  assert.equal(b.blogs[1].title, "Typed by an operator");
  assert.equal(b.blogs[1].meta, "Mine");
  assert.equal(b.blogs[1].media.alt, "Typed alt");
  assert.equal(content.blogs[0].title, "", "input isn't mutated");
});

test("media health lists gone, failed, not-public, missing-alt and fallback pictures", () => {
  const content = { items: [
    { title: "Gone", media: { source: { kind: "instagram", url: "u" }, alt: "a", resolved: ok({ status: "gone" }) } },
    { title: "Broken", media: { source: { kind: "instagram", url: "u" }, alt: "a", resolved: ok({ status: "error", srcset: undefined, reason: "timeout" }) } },
    { title: "Private album", media: { source: { kind: "drive-album", url: "u" }, alt: "", resolved: ok({ status: "error", srcset: undefined, reason: "not_public" }) } },
    { title: "No alt", media: { source: { kind: "instagram", url: "u" }, alt: "", resolved: ok() } },
    { title: "Fine", media: { source: { kind: "instagram", url: "u" }, alt: "fine", resolved: ok() } },
    { title: "Never resolved", media: { source: { kind: "instagram", url: "u" }, alt: "" } },
    { title: "Fallback", media: { source: { kind: "none" }, alt: "" } },
  ] };
  const h = mediaHealth("events", content).map((i) => `${i.label}:${i.problem}`);
  assert.deepEqual(h, ["Gone:gone", "Broken:error", "Private album:not_public", "No alt:missing_alt", "Never resolved:fallback", "Fallback:fallback"]);
});

test("upload pictures need alt text before publishing", () => {
  const h = structuredClone(home) as unknown as { speakers: { items: Record<string, unknown>[] } };
  h.speakers.items[0].media = { source: { kind: "upload", assetId: "content/home/00000000-0000-4000-8000-000000000001.jpg" }, alt: "" };
  const r = validateContent("home", h);
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.issues.some((i) => pathKey(i.path) === "speakers.items.0.media.alt"));
});

test("focal point finds the busy, colourful part of a picture", () => {
  const w = 64, h = 48, px = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) px.set([30, 30, 30, 255], i * 4);
  // A bright, saturated checkerboard in the top-right corner.
  for (let y = 4; y < 16; y++) for (let x = 44; x < 60; x++) px.set((x + y) % 2 ? [230, 40, 40, 255] : [20, 20, 200, 255], (y * w + x) * 4);
  const f = focalPoint(px, w, h);
  assert.ok(f.x > 0.65 && f.y < 0.4, JSON.stringify(f));
  assert.deepEqual(focalPoint(new Uint8Array(w * h * 4), w, h), { x: 0.5, y: 0.5 });
  assert.equal(objectPosition({ source: { kind: "none" }, alt: "", focal: { x: 0.25, y: 0.1 } }), "25% 10%");
  assert.equal(objectPosition(undefined), "50% 50%");
});
