// Pure helpers for the media system, shared by the browser, the Edge Functions and the tests.
// No Deno or DOM APIs here except Web Crypto (available in all three).
import { ASSET_ID, DRIVE_ALBUM, INSTAGRAM_POST, type Media, type MediaSource, type ResolvedMedia } from "./content-schema.ts";

type Json = unknown;
type Obj = Record<string, Json>;
const isObj = (v: Json): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

// ---- Source URLs ------------------------------------------------------------------------------------------

export function instagramShortcode(url: string): string | null {
  return INSTAGRAM_POST.exec(url.trim())?.[1] ?? null;
}

export const isInstagramPost = (url: unknown): url is string => typeof url === "string" && instagramShortcode(url) !== null;
export const isAlbumUrl = (url: unknown): url is string => typeof url === "string" && DRIVE_ALBUM.test(url.trim());

/** The Drive folder id, or null for Google Photos links (which have no public API). */
export function driveFolderId(url: string): string | null {
  return DRIVE_ALBUM.exec(url.trim())?.[1] ?? null;
}

/** Instagram's official embed for a post: the only way a post we can't download is ever shown. */
export function instagramEmbedUrl(url: string): string | null {
  const code = instagramShortcode(url);
  return code ? `https://www.instagram.com/p/${code}/embed/` : null;
}

// SSRF guard, part 1: the only places a source may point. Everything the resolver downloads comes from
// these sources' official APIs (see FETCH_HOSTS), never from a URL an operator typed.
const SOURCE_HOSTS = ["instagram.com", "www.instagram.com", "instagr.am", "www.instagr.am", "drive.google.com", "photos.google.com", "photos.app.goo.gl"];

export function isAllowedSource(source: MediaSource): boolean {
  switch (source.kind) {
    case "none":
      return true;
    case "upload":
    case "logo":
      return ASSET_ID.test(source.assetId);
    case "drive-album":
      if (source.coverAssetId && !ASSET_ID.test(source.coverAssetId)) return false;
      return hostIn(source.url, SOURCE_HOSTS) && isAlbumUrl(source.url);
    case "instagram":
      return hostIn(source.url, SOURCE_HOSTS) && isInstagramPost(source.url);
    default:
      return false;
  }
}

// SSRF guard, part 2: hosts the resolver may download from (each redirect hop is checked again).
export const FETCH_HOSTS = ["graph.instagram.com", "*.cdninstagram.com", "*.fbcdn.net", "www.googleapis.com", "*.googleusercontent.com"];

export function hostIn(raw: string, allowed: readonly string[]): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  const host = u.hostname.toLowerCase();
  return allowed.some((a) => (a.startsWith("*.") ? host.endsWith(a.slice(1)) && host.length > a.length - 1 : host === a));
}

// ---- Hashing ----------------------------------------------------------------------------------------------

/** Canonical form of a source, so the same post linked two ways shares one cache entry. */
export function canonicalSource(source: MediaSource): string {
  switch (source.kind) {
    case "instagram":
      return JSON.stringify({ kind: "instagram", code: instagramShortcode(source.url) });
    case "drive-album":
      return JSON.stringify({ kind: "drive-album", url: source.url.trim(), cover: source.coverAssetId ?? null });
    case "upload":
    case "logo":
      return JSON.stringify({ kind: source.kind, assetId: source.assetId });
    default:
      return JSON.stringify({ kind: "none" });
  }
}

export async function sourceHash(source: MediaSource): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalSource(source));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- Text from captions -----------------------------------------------------------------------------------

const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u{FE0F}|\u{200D}|\u{20E3}/gu;

/** Caption → plain text: no hashtags, @mentions, emoji or extra whitespace. */
export function cleanCaption(caption: string): string {
  return caption
    .replace(/<[^>]*>/g, "")
    .replace(/(^|\s)[#@][\p{L}\p{N}_.]+/gu, "$1")
    .replace(EMOJI, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim();
}

function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:–—-]+$/, "")}…`;
}

export function firstSentence(caption: string): string {
  const clean = cleanCaption(caption);
  const m = /^(.+?[.!?])(?:\s|$)/u.exec(clean);
  return (m ? m[1] : clean).trim();
}

/** "Instagram post from E-Cell RVCE: <first sentence>", at most 125 characters. */
export function suggestAlt(caption: string | undefined, what: "post" | "reel" | "carousel" = "post"): string {
  const prefix = `Instagram ${what === "reel" ? "reel" : what === "carousel" ? "carousel" : "post"} from E-Cell RVCE`;
  const s = caption ? firstSentence(caption) : "";
  return s ? clip(`${prefix}: ${s}`, 125) : prefix;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "8 Jun 2026", always in IST whatever the server's or visitor's timezone. Empty for a bad timestamp. */
export function istDate(ts: string | number | undefined): string {
  if (ts === undefined || ts === "") return "";
  const t = typeof ts === "number" ? ts : Date.parse(ts);
  if (!Number.isFinite(t)) return "";
  const d = new Date(t + 5.5 * 3_600_000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Text still waiting on E-Cell, like "[Startup one]", counts as empty. */
export const isBlank = (v: Json): boolean => v === undefined || v === null || (typeof v === "string" && (!v.trim() || /^\[[^\]]*\]$/.test(v.trim())));

// ---- Walking content --------------------------------------------------------------------------------------

export type Path = (string | number)[];
export interface MediaVisit {
  media: Media;
  /** Path to the media object itself. */
  path: Path;
  /** The item that carries it (its fallback label comes from here). */
  owner: Obj;
}

const isMedia = (v: Json): v is Media => isObj(v) && isObj(v.source) && typeof v.source.kind === "string";

export function walkMedia(content: Json, visit: (v: MediaVisit) => void, path: Path = [], owner: Obj = {}): void {
  if (Array.isArray(content)) {
    content.forEach((c, i) => {
      // Album photos are bare media in a list: their owner is the album.
      if (isMedia(c)) visit({ media: c, path: [...path, i], owner });
      else walkMedia(c, visit, [...path, i], owner);
    });
    return;
  }
  if (!isObj(content)) return;
  for (const [k, v] of Object.entries(content)) {
    if (isMedia(v)) visit({ media: v, path: [...path, k], owner: content });
    else walkMedia(v, visit, [...path, k], isObj(v) ? v : content);
  }
}

function mapMedia(content: Json, fn: (m: Media) => Media | undefined): Json {
  if (Array.isArray(content)) return content.map((c) => (isMedia(c) ? fn(c) : mapMedia(c, fn))).filter((c) => c !== undefined);
  if (!isObj(content)) return content;
  const out: Obj = {};
  for (const [k, v] of Object.entries(content)) {
    const next = isMedia(v) ? fn(v) : mapMedia(v, fn);
    if (next !== undefined) out[k] = next;
  }
  return out;
}

/** Drops every `resolved` value. Clients can't set it: the server fills it from the media cache. */
export const stripResolved = (content: Json): Json =>
  mapMedia(content, (m) => {
    const rest = { ...m };
    delete rest.resolved;
    return rest;
  });

/** Puts the newest resolution from the cache (keyed by source hash) into each media value. */
export const mergeResolved = (content: Json, byHash: Record<string, ResolvedMedia | undefined>): Json =>
  mapMedia(content, (m) => {
    const fresh = m.resolved?.sourceHash ? byHash[m.resolved.sourceHash] : undefined;
    return fresh ? { ...m, resolved: fresh } : m;
  });

// ---- Upgrading older content ------------------------------------------------------------------------------
// Published versions are append-only and hash-chained, so they're never rewritten. Instead every read and every
// save passes content through upgradeContent(): legacy image fields become `media`, and any item whose link points
// at an Instagram post or a Drive/Photos album gets that as its picture source automatically.

const LEGACY_KEYS = ["photo", "logo", "cover", "image", "poster"] as const;
const OUR_IMAGE = /\/functions\/v1\/image\/(content\/[a-z]+\/[0-9a-f-]{36}\.(?:jpg|png|webp))$/;

function legacyToMedia(url: Json, alt: Json, kind: "upload" | "logo"): Media | undefined {
  // Only our own uploads carry over. Anything else was a third-party link, which the site never hot-links.
  const m = typeof url === "string" ? OUR_IMAGE.exec(url.trim()) : null;
  if (!m) return undefined;
  return { source: { kind, assetId: m[1] }, alt: typeof alt === "string" ? alt : "" };
}

/** Fills `media` from a link only when the item has no media at all (an explicit "none" is respected). */
function autoSource(item: Obj, linkKey: string, album: boolean): void {
  if (item.media !== undefined) return;
  const link = item[linkKey];
  if (isInstagramPost(link)) item.media = { source: { kind: "instagram", url: link.trim() }, alt: "" };
  else if (album && isAlbumUrl(link)) item.media = { source: { kind: "drive-album", url: link.trim() }, alt: "" };
}

function upgradeItem(item: Json, opts: { link?: string; album?: boolean } = {}): Json {
  if (!isObj(item)) return item;
  const out: Obj = { ...item };
  for (const key of LEGACY_KEYS) {
    if (!(key in out)) continue;
    if (out.media === undefined) {
      const m = legacyToMedia(out[key], out[`${key}Alt`], key === "logo" ? "logo" : "upload");
      if (m) {
        if (key === "cover" && opts.album && isAlbumUrl(out.url)) out.media = { source: { kind: "drive-album", url: String(out.url).trim(), coverAssetId: (m.source as { assetId: string }).assetId }, alt: m.alt };
        else out.media = m;
      }
    }
    delete out[key];
    delete out[`${key}Alt`];
  }
  if (opts.link) autoSource(out, opts.link, !!opts.album);
  return out;
}

const items = (list: Json, fn: (x: Json) => Json): Json => (Array.isArray(list) ? list.map(fn) : list);

export function upgradeContent(page: string, content: Json): Json {
  if (!isObj(content)) return content;
  const c: Obj = structuredClone(content);
  switch (page) {
    case "home": {
      const h = c as Record<string, Obj | undefined>;
      if (h.startups) h.startups.items = items(h.startups.items, (x) => upgradeItem(x));
      if (h.speakers) h.speakers.items = items(h.speakers.items, (x) => upgradeItem(x));
      if (h.sponsors) h.sponsors.items = items(h.sponsors.items, (x) => upgradeItem(typeof x === "string" ? { name: x } : x));
      break;
    }
    case "events": {
      if (isObj(c.flagship)) c.flagship = upgradeItem(c.flagship);
      c.items = items(c.items, (x) => upgradeItem(x, { link: "url" }));
      break;
    }
    case "gallery": {
      if (isObj(c.instagram)) c.instagram = { ...c.instagram, posts: items(c.instagram.posts, (x) => upgradeItem(x, { link: "url" })) };
      c.albums = items(c.albums, (a) => {
        const up = upgradeItem(a, { link: "url", album: true });
        if (isObj(up) && Array.isArray(up.photos)) {
          up.photos = up.photos
            .map((p) => (typeof p === "string" ? legacyToMedia(p, "", "upload") : p))
            .filter((p) => p !== undefined);
        }
        return up;
      });
      break;
    }
    case "kit": {
      if (isObj(c.featured)) c.featured = upgradeItem(c.featured, { link: "url" });
      c.blogs = items(c.blogs, (x) => upgradeItem(x, { link: "url" }));
      c.mentors = items(c.mentors, (x) => upgradeItem(x));
      break;
    }
  }
  return c;
}

// ---- Filling empty fields from a resolved post ------------------------------------------------------------

/** Which fields of which items may be suggested from an Instagram caption and date. Only empty fields are filled. */
const SUGGEST: Record<string, { at: RegExp; title?: string; text?: string; date?: string; dateFormat?: (d: string, r: ResolvedMedia) => string }[]> = {
  gallery: [{ at: /^instagram\.posts\.\d+\.media$/, text: "caption", date: "date" }],
  kit: [
    { at: /^blogs\.\d+\.media$/, title: "title", date: "meta", dateFormat: (d, r) => `Instagram${r.kind === "video-poster" ? " reel" : ""} · ${d}` },
    { at: /^featured\.media$/, title: "title", text: "description", date: "meta", dateFormat: (d) => `Instagram · ${d}` },
  ],
  events: [{ at: /^items\.\d+\.media$/, title: "title", text: "blurb" }],
};

/**
 * Applies a resolution to one media value and, for the items listed above, fills their empty text fields.
 * Never overwrites anything an operator typed. Returns the updated content.
 */
export function applyResolution(page: string, content: Json, mediaPath: Path, resolved: ResolvedMedia): Json {
  const root = structuredClone(content) as Obj;
  const ownerPath = mediaPath.slice(0, -1);
  let owner: Json = root;
  for (const p of ownerPath) owner = isObj(owner) || Array.isArray(owner) ? (owner as Record<string | number, Json>)[p] : undefined;
  if (!isObj(owner) && !Array.isArray(owner)) return content;
  const key = mediaPath[mediaPath.length - 1];
  const holder = owner as Record<string | number, Json>;
  const media = holder[key];
  if (!isMedia(media)) return content;
  const next: Media = { ...media, resolved };
  if (!next.alt?.trim() && resolved.suggestedAlt) next.alt = resolved.suggestedAlt;
  holder[key] = next;

  const rule = SUGGEST[page]?.find((r) => r.at.test(mediaPath.join(".")));
  if (rule && isObj(owner) && resolved.caption !== undefined) {
    const o = owner as Obj;
    const sentence = firstSentence(resolved.caption);
    const date = istDate(resolved.postedAt);
    if (rule.title && isBlank(o[rule.title]) && sentence) o[rule.title] = clip(sentence, 200);
    if (rule.text && isBlank(o[rule.text]) && resolved.caption) o[rule.text] = clip(cleanCaption(resolved.caption), 1200);
    if (rule.date && isBlank(o[rule.date]) && date) o[rule.date] = rule.dateFormat ? rule.dateFormat(date, resolved) : date;
  }
  return root;
}

// ---- Health -----------------------------------------------------------------------------------------------

export type HealthProblem = "gone" | "error" | "missing_alt" | "fallback" | "not_public";
export interface HealthItem {
  page: string;
  path: Path;
  label: string;
  problem: HealthProblem;
  reason?: string;
}

const LABEL_KEYS = ["title", "name", "caption", "label", "year"];
export function ownerLabel(owner: Obj): string {
  for (const k of LABEL_KEYS) if (typeof owner[k] === "string" && owner[k]) return String(owner[k]).slice(0, 80);
  return "";
}

/** Every picture that needs a person: gone, failed, not public, missing alt text, or still on the designed fallback. */
export function mediaHealth(page: string, content: Json): HealthItem[] {
  const out: HealthItem[] = [];
  walkMedia(content, ({ media, path, owner }) => {
    const label = ownerLabel(owner) || path.filter((p) => typeof p === "string").join(" › ");
    const r = media.resolved;
    if (media.source.kind === "none") return void out.push({ page, path, label, problem: "fallback" });
    if (r?.status === "gone") return void out.push({ page, path, label, problem: "gone" });
    if (r?.reason === "not_public") return void out.push({ page, path, label, problem: "not_public" });
    if (r?.status === "error") return void out.push({ page, path, label, problem: "error", reason: r.reason });
    if (!r) return void out.push({ page, path, label, problem: "fallback", reason: "not_resolved" });
    if (r.srcset && !media.alt?.trim()) out.push({ page, path, label, problem: "missing_alt" });
  });
  return out;
}

// ---- Focal point ------------------------------------------------------------------------------------------

/**
 * Where the interesting part of a picture is, from raw RGBA pixels of a small copy (about 64 px wide).
 * A simple attention model like sharp's "attention" strategy: local contrast (edges), saturation and skin tones
 * score each pixel, and the focal point is the score-weighted centre of the strongest region.
 */
export function focalPoint(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number, channels = 4): { x: number; y: number } {
  if (width < 3 || height < 3) return { x: 0.5, y: 0.5 };
  const lum = new Float32Array(width * height);
  const score = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = rgba[i * channels], g = rgba[i * channels + 1], b = rgba[i * channels + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    const skin = r > 95 && g > 40 && b > 20 && r > g && r > b && r - Math.min(g, b) > 15 && Math.abs(r - g) > 15 ? 1 : 0;
    const alpha = channels === 4 ? rgba[i * 4 + 3] / 255 : 1;
    score[i] = (sat * 40 + skin * 60) * alpha;
  }
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const gx = lum[i + 1] - lum[i - 1], gy = lum[i + width] - lum[i - width];
      score[i] += Math.sqrt(gx * gx + gy * gy);
    }
  }
  let max = 0;
  for (const s of score) if (s > max) max = s;
  if (max === 0) return { x: 0.5, y: 0.5 };
  // Only the strongest half counts, so a busy background doesn't pull the point to the centre.
  let sx = 0, sy = 0, sw = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const s = score[y * width + x];
      if (s < max * 0.5) continue;
      sx += (x + 0.5) * s;
      sy += (y + 0.5) * s;
      sw += s;
    }
  }
  const round = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
  return { x: round(sx / sw / width), y: round(sy / sw / height) };
}

/** CSS object-position for a media value: the operator's focal point, else the detected one, else centre. */
export function objectPosition(media: Media | undefined): string {
  const f = media?.focal ?? media?.resolved?.focal;
  return f ? `${Math.round(f.x * 100)}% ${Math.round(f.y * 100)}%` : "50% 50%";
}
