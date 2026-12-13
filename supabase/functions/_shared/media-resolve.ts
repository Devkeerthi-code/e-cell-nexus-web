// Deno only. Turns a MediaSource into files in our own public `media` bucket plus a ResolvedMedia record, and keeps
// the media_cache table. Never throws for a bad source: failures come back as status "error" (or "stale" when an
// earlier good copy exists), so a save is never blocked by a picture.
import {
  CompositeOperator, Gravity, ImageMagick, initializeImageMagick, MagickColors, MagickFormat, MagickImage, type IMagickImage,
} from "npm:@imagemagick/magick-wasm@0.0.30";
import { admin, rpc } from "./gateway.ts";
import type { MediaSource, ResolvedMedia } from "./content-schema.ts";
import {
  applyResolution, driveFolderId, FETCH_HOSTS, focalPoint, instagramShortcode, isAllowedSource, sourceHash, suggestAlt, walkMedia, type Path,
} from "./media.ts";
import { FetchError, isInstagramRateLimit, isInstagramTokenError, nextCheckDelayMs, safeFetch } from "./media-fetch.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const BUCKET = "media";
const WIDTHS = [320, 640, 960, 1440, 2048];
const UPLOAD_RECHECK_MS = 30 * 86_400_000;

let ready: Promise<void> | null = null;
const magick = () =>
  (ready ??= Deno.readFile(new URL("magick.wasm", import.meta.resolve("npm:@imagemagick/magick-wasm@0.0.30"))).then(initializeImageMagick));

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
async function bytesHash(bytes: Uint8Array): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource))).slice(0, 16);
}
const publicUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;

interface Processed {
  files: { path: string; bytes: Uint8Array; type: string }[];
  srcset: NonNullable<ResolvedMedia["srcset"]>;
  width: number;
  height: number;
  blurDataURL: string;
  dominantColor: string;
  focal: { x: number; y: number };
}

// Logos are trimmed, then scaled to the same visual area and centred on a transparent 2:1 canvas, so a wide
// wordmark and a square mark look equally heavy on the sponsor wall.
const LOGO_CANVAS = { w: 800, h: 400, area: 800 * 400 * 0.28 };
function normaliseLogo(img: IMagickImage): IMagickImage {
  img.trim();
  const s = Math.sqrt(LOGO_CANVAS.area / Math.max(1, img.width * img.height));
  let w = Math.round(img.width * s), h = Math.round(img.height * s);
  const fit = Math.min(1, (LOGO_CANVAS.w * 0.92) / w, (LOGO_CANVAS.h * 0.92) / h);
  w = Math.max(1, Math.round(w * fit));
  h = Math.max(1, Math.round(h * fit));
  img.resize(w, h);
  const canvas = MagickImage.create(MagickColors.Transparent, LOGO_CANVAS.w, LOGO_CANVAS.h);
  canvas.compositeGravity(img, Gravity.Center, CompositeOperator.Over);
  return canvas;
}

/** Re-encodes (which drops EXIF/GPS), makes every width up to the original, the LQIP, colour and focal point. */
export async function processImage(bytes: Uint8Array, dir: string, opts: { logo?: boolean } = {}): Promise<Processed> {
  await magick();
  let result: Processed | null = null;
  ImageMagick.read(bytes, (input) => {
    input.strip();
    input.autoOrient();
    const img = opts.logo ? normaliseLogo(input) : input;
    const width = img.width, height = img.height;
    const files: Processed["files"] = [];
    const sets = { avif: [] as string[], webp: [] as string[], jpg: [] as string[] };
    // Logos keep transparency: PNG takes the place of JPEG as the universal fallback.
    const fallback = opts.logo ? { format: MagickFormat.Png, ext: "png", type: "image/png" } : { format: MagickFormat.Jpeg, ext: "jpg", type: "image/jpeg" };
    const widths = WIDTHS.filter((w) => w <= width);
    if (!widths.length) widths.push(width);
    for (const w of widths) {
      img.clone((c) => {
        if (w !== width) c.resize(w, 0);
        c.quality = opts.logo ? 90 : 72;
        c.settings.setDefine(MagickFormat.Heic, "speed", "8");
        for (const f of [{ format: MagickFormat.Avif, ext: "avif", type: "image/avif", set: sets.avif }, { format: MagickFormat.WebP, ext: "webp", type: "image/webp", set: sets.webp }, { ...fallback, set: sets.jpg }]) {
          c.write(f.format, (data) => {
            const path = `${dir}/${w}.${f.ext}`;
            files.push({ path, bytes: data.slice(), type: f.type });
            f.set.push(`${publicUrl(path)} ${w}w`);
          });
        }
      });
    }
    let blurDataURL = "";
    img.clone((c) => {
      c.resize(16, 0);
      c.quality = 30;
      c.write(MagickFormat.WebP, (d) => (blurDataURL = `data:image/webp;base64,${btoa(String.fromCharCode(...d))}`));
    });
    let dominantColor = "#141414";
    img.clone((c) => {
      c.resize(1, 1);
      c.getPixels((p) => {
        const px = p.getPixel(0, 0);
        dominantColor = `#${hex(new Uint8Array([px[0], px[1], px[2]]))}`;
      });
    });
    let focal = { x: 0.5, y: 0.5 };
    if (!opts.logo) {
      img.clone((c) => {
        c.resize(64, 0);
        c.getPixels((p) => {
          const rgba = p.toByteArray(0, 0, c.width, c.height, "RGBA");
          if (rgba) focal = focalPoint(rgba, c.width, c.height);
        });
      });
    }
    result = { files, srcset: { avif: sets.avif.join(", "), webp: sets.webp.join(", "), jpg: sets.jpg.join(", ") }, width, height, blurDataURL: blurDataURL.length <= 1400 ? blurDataURL : "", dominantColor, focal };
  });
  if (!result) throw new Error("image could not be read");
  return result;
}

async function store(p: Processed): Promise<void> {
  for (const f of p.files) {
    const { error } = await admin.storage.from(BUCKET).upload(f.path, f.bytes, { contentType: f.type, upsert: true, cacheControl: "31536000" });
    if (error) throw new Error(`storage: ${error.message}`);
  }
}

// ---- Cache ------------------------------------------------------------------------------------------------

interface CacheRow {
  source_hash: string;
  source: MediaSource;
  resolved: ResolvedMedia;
  status: ResolvedMedia["status"];
  image_hash: string | null;
  attempts: number;
}

export async function cached(hashes: string[]): Promise<Map<string, CacheRow>> {
  if (!hashes.length) return new Map();
  const { data } = await admin.from("media_cache").select("source_hash,source,resolved,status,image_hash,attempts").in("source_hash", hashes);
  return new Map(((data ?? []) as CacheRow[]).map((r) => [r.source_hash, r]));
}

async function save(row: CacheRow, nextCheckMs: number): Promise<void> {
  await admin.from("media_cache").upsert({
    source_hash: row.source_hash, source: row.source, resolved: row.resolved, status: row.status, image_hash: row.image_hash,
    attempts: row.attempts, checked_at: new Date().toISOString(), next_check_at: new Date(Date.now() + nextCheckMs).toISOString(),
    ...(row.status === "ok" ? { last_ok_at: new Date().toISOString() } : {}),
  });
}

// ---- Instagram --------------------------------------------------------------------------------------------

interface IgMedia { id: string; permalink: string; media_type: string; media_url?: string; thumbnail_url?: string; caption?: string; timestamp: string; children?: { data: { media_type: string; media_url?: string; thumbnail_url?: string }[] } }
type IgListing = { ok: true; posts: IgMedia[] } | { ok: false; reason: "no_token" | "token_expired" | "rate_limited" | "unavailable" };

let listing: Promise<IgListing> | null = null; // one Graph listing per function invocation

export function instagramListing(): Promise<IgListing> {
  return (listing ??= (async (): Promise<IgListing> => {
    const token = (await rpc<string | null>("ig_token_get", {}).catch(() => null)) ?? Deno.env.get("INSTAGRAM_TOKEN");
    if (!token) return { ok: false, reason: "no_token" };
    const fields = "id,permalink,media_type,media_url,thumbnail_url,caption,timestamp,children{media_type,media_url,thumbnail_url}";
    let url: string | null = `https://graph.instagram.com/me/media?fields=${encodeURIComponent(fields)}&limit=50&access_token=${encodeURIComponent(token)}`;
    const posts: IgMedia[] = [];
    for (let page = 0; url && page < 10; page++) {
      let res: Response;
      try {
        res = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: "error" });
      } catch {
        return { ok: false, reason: "unavailable" };
      }
      const body = await res.json().catch(() => null);
      if (isInstagramRateLimit(res.status, body)) return { ok: false, reason: "rate_limited" };
      if (isInstagramTokenError(body)) {
        await rpc("ig_status_set", { p_status: "needs_renewal" }).catch(() => {});
        return { ok: false, reason: "token_expired" };
      }
      if (!res.ok || !body) return { ok: false, reason: "unavailable" };
      posts.push(...((body as { data: IgMedia[] }).data ?? []));
      url = (body as { paging?: { next?: string } }).paging?.next ?? null;
      if (url && !url.startsWith("https://graph.instagram.com/")) url = null;
    }
    await rpc("ig_status_set", { p_status: "ok" }).catch(() => {});
    return { ok: true, posts };
  })());
}

function pickImage(m: IgMedia): { url?: string; kind: ResolvedMedia["kind"] } {
  if (m.media_type === "CAROUSEL_ALBUM") {
    const first = m.children?.data?.[0];
    return { url: first?.media_type === "VIDEO" ? first.thumbnail_url : first?.media_url ?? m.media_url, kind: "carousel" };
  }
  if (m.media_type === "VIDEO") return { url: m.thumbnail_url, kind: "video-poster" };
  return { url: m.media_url, kind: "image" };
}

// ---- Resolving one source ---------------------------------------------------------------------------------

const now = () => new Date().toISOString();

function failed(hash: string, prev: CacheRow | undefined, reason: string, gone = false): ResolvedMedia {
  // An earlier good copy keeps showing ("stale") unless the post itself is gone.
  if (prev?.resolved.srcset && !gone) return { ...prev.resolved, status: "stale", reason, resolvedAt: now() };
  if (gone && prev) return { ...prev.resolved, status: "gone", reason, resolvedAt: now() };
  return { width: 4, height: 5, blurDataURL: "", dominantColor: "#141414", kind: "image", suggestedAlt: "", resolvedAt: now(), sourceHash: hash, status: gone ? "gone" : "error", reason };
}

async function fromBytes(bytes: Uint8Array, hash: string, prev: CacheRow | undefined, extra: Partial<ResolvedMedia>, logo = false): Promise<{ resolved: ResolvedMedia; imageHash: string }> {
  const imageHash = await bytesHash(bytes);
  // Same picture as last time: keep the stored files, just refresh the text.
  if (prev?.image_hash === imageHash && prev.resolved.srcset) {
    return { resolved: { ...prev.resolved, ...extra, status: "ok", reason: undefined, resolvedAt: now() }, imageHash };
  }
  const p = await processImage(bytes, `m/${hash}/${imageHash}`, { logo });
  await store(p);
  return {
    imageHash,
    resolved: {
      srcset: p.srcset, width: p.width, height: p.height, blurDataURL: p.blurDataURL, dominantColor: p.dominantColor,
      focal: logo ? undefined : p.focal, kind: "image", suggestedAlt: "", resolvedAt: now(), sourceHash: hash, status: "ok", ...extra,
    },
  };
}

async function fromAsset(assetId: string): Promise<Uint8Array> {
  const { data, error } = await admin.storage.from("content-images").download(assetId);
  if (error || !data) throw new FetchError("http", 404, "asset missing");
  return new Uint8Array(await data.arrayBuffer());
}

async function resolveFresh(source: MediaSource, hash: string, prev: CacheRow | undefined): Promise<{ resolved: ResolvedMedia; imageHash: string | null; retryMs: number }> {
  const ok = (r: { resolved: ResolvedMedia; imageHash: string }, retryMs: number) => ({ ...r, retryMs });
  const attempts = (prev?.attempts ?? 0) + 1;
  const fail = (reason: string, gone = false) => ({ resolved: failed(hash, prev, reason, gone), imageHash: prev?.image_hash ?? null, retryMs: gone ? 86_400_000 : nextCheckDelayMs(attempts) });

  try {
    switch (source.kind) {
      case "upload":
      case "logo":
        return ok(await fromBytes(await fromAsset(source.assetId), hash, prev, {}, source.kind === "logo"), UPLOAD_RECHECK_MS);

      case "instagram": {
        const code = instagramShortcode(source.url);
        const list = await instagramListing();
        if (!list.ok) return fail(list.reason);
        const post = list.posts.find((p) => instagramShortcode(p.permalink) === code);
        if (!post) {
          // Was one of ours before and isn't any more: deleted or made private.
          if (prev?.resolved.srcset) return fail("deleted_or_private", true);
          // Another account's post: we may not copy its image. The site shows Instagram's official embed.
          return { resolved: { width: 4, height: 5, blurDataURL: "", dominantColor: "#141414", kind: "embed", permalink: source.url, suggestedAlt: suggestAlt(undefined), resolvedAt: now(), sourceHash: hash, status: "ok" }, imageHash: null, retryMs: 6 * 3_600_000 };
        }
        const pick = pickImage(post);
        if (!pick.url) return fail("no_image");
        const { bytes } = await safeFetch(pick.url, FETCH_HOSTS);
        const caption = (post.caption ?? "").replace(/<[^>]*>/g, "").slice(0, 2200);
        return ok(await fromBytes(bytes, hash, prev, {
          kind: pick.kind, caption, postedAt: post.timestamp, permalink: post.permalink,
          suggestedAlt: suggestAlt(caption, pick.kind === "video-poster" ? "reel" : pick.kind === "carousel" ? "carousel" : "post"),
        }), 6 * 3_600_000);
      }

      case "drive-album": {
        const folder = driveFolderId(source.url);
        const key = Deno.env.get("GOOGLE_API_KEY");
        let count: number | undefined;
        let first: string | undefined;
        if (folder && key) {
          const q = encodeURIComponent(`'${folder}' in parents and mimeType contains 'image/' and trashed = false`);
          let pageToken = "";
          count = 0;
          for (let i = 0; i < 5; i++) {
            const { bytes } = await safeFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=name&pageSize=1000&fields=nextPageToken,files(id)&key=${key}${pageToken ? `&pageToken=${pageToken}` : ""}`, FETCH_HOSTS)
              .catch((e) => { if (e instanceof FetchError && (e.status === 403 || e.status === 404)) throw new FetchError("http", 403, "not_public"); throw e; });
            const body = JSON.parse(new TextDecoder().decode(bytes)) as { files?: { id: string }[]; nextPageToken?: string };
            count += body.files?.length ?? 0;
            first ??= body.files?.[0]?.id;
            if (!body.nextPageToken) break;
            pageToken = encodeURIComponent(body.nextPageToken);
          }
        }
        const extra = { count, suggestedAlt: "" };
        if (source.coverAssetId) return ok(await fromBytes(await fromAsset(source.coverAssetId), hash, prev, extra), 86_400_000);
        if (!folder) return fail("not_public"); // Google Photos albums have no public API: upload a cover instead.
        if (!key) return fail("no_api_key");
        if (!first) return fail(count === 0 ? "empty_album" : "not_public");
        const { bytes } = await safeFetch(`https://www.googleapis.com/drive/v3/files/${first}?alt=media&key=${key}`, FETCH_HOSTS);
        return ok(await fromBytes(bytes, hash, prev, extra), 86_400_000);
      }

      default:
        return fail("none");
    }
  } catch (e) {
    const reason = e instanceof FetchError ? (e.message === "not_public" ? "not_public" : e.reason) : "processing_failed";
    if (!(e instanceof FetchError)) console.error("resolve-media", e);
    return fail(reason);
  }
}

/** Resolves a source, using the cache unless it's due (or forced). Always returns a ResolvedMedia. */
export async function resolveSource(source: MediaSource, opts: { force?: boolean; prev?: CacheRow } = {}): Promise<ResolvedMedia | null> {
  if (source.kind === "none") return null;
  const hash = await sourceHash(source);
  if (!isAllowedSource(source)) return failed(hash, undefined, "source_not_allowed");
  const prev = opts.prev ?? (await cached([hash])).get(hash);
  if (prev && !opts.force) return prev.resolved;
  const r = await resolveFresh(source, hash, prev);
  await save({ source_hash: hash, source, resolved: r.resolved, status: r.resolved.status, image_hash: r.imageHash, attempts: r.resolved.status === "ok" ? 0 : (prev?.attempts ?? 0) + 1 }, r.retryMs);
  return r.resolved;
}

/**
 * On save and publish: puts the cached resolution into every picture of the content (resolving new sources now, up
 * to a time budget so a save stays quick), fills suggested alt text and empty fields. Never throws.
 */
export async function withResolved(page: string, content: unknown, budgetMs = 8_000): Promise<unknown> {
  const found: { path: Path; source: MediaSource; hash: string }[] = [];
  const visits: { path: Path; source: MediaSource }[] = [];
  walkMedia(content, ({ media, path }) => {
    if (media.source.kind !== "none") visits.push({ path, source: media.source });
  });
  for (const v of visits) found.push({ ...v, hash: await sourceHash(v.source) });
  let out = content;
  try {
    const rows = await cached([...new Set(found.map((f) => f.hash))]);
    const deadline = Date.now() + budgetMs;
    for (const f of found) {
      let r = rows.get(f.hash)?.resolved ?? null;
      if (!r && Date.now() < deadline) r = await resolveSource(f.source);
      if (r) out = applyResolution(page, out, f.path, r);
    }
  } catch (e) {
    console.error("withResolved", e);
  }
  return out;
}

export type { CacheRow };
