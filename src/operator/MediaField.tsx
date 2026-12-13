import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Media, MediaSource, ResolvedMedia } from "@/content/schema";
import { mediaSourceSchema } from "@/content/schema";
import { SmartImage } from "@/components/SmartImage";
import { applyResolution, objectPosition } from "../../supabase/functions/_shared/media.ts";
import { sourceLabel, statusLine } from "./media-text";
import { getIn, setIn } from "./schema-form";
import type { Path } from "../../supabase/functions/_shared/validate.ts";
import { pathKey } from "../../supabase/functions/_shared/validate.ts";
import { callFn, OpError } from "./api";
import type { FormCtx } from "./Field";

type Kind = MediaSource["kind"];
const KINDS: { kind: Kind; label: string }[] = [
  { kind: "instagram", label: "Instagram post" },
  { kind: "upload", label: "Upload" },
  { kind: "drive-album", label: "Drive / Photos album" },
  { kind: "logo", label: "Logo upload" },
  { kind: "none", label: "No picture (designed fallback)" },
];

const isLogoPath = (path: Path) => path.some((p) => p === "sponsors" || p === "startups");

export function MediaField({ ctx, path, label, optional }: { ctx: FormCtx; path: Path; label: string; optional: boolean }) {
  const id = useId();
  const media = getIn(ctx.root, path) as Media | undefined;
  const kind: Kind = media?.source.kind ?? "none";
  const [url, setUrl] = useState(media?.source.kind === "instagram" || media?.source.kind === "drive-album" ? media.source.url : "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [upload, setUpload] = useState<{ file: File; abort: AbortController } | null>(null);
  const altIssue = ctx.issues.get(pathKey([...path, "alt"]));
  const logo = isLogoPath(path);

  useEffect(() => {
    if (media?.source.kind === "instagram" || media?.source.kind === "drive-album") setUrl(media.source.url);
  }, [media?.source]);

  const set = (next: Media | undefined) => ctx.onChange(setIn(ctx.root, path, next));

  const resolve = async (source: MediaSource, force = false) => {
    if (source.kind === "none") return;
    setBusy(true);
    setErr("");
    try {
      const res = await callFn<{ resolved: ResolvedMedia | null }>("resolve-media", { page: ctx.page, source, force });
      const r = res.resolved;
      if (r) {
        ctx.apply(ctx.page, (latest) => {
          // Only if the field still has this source (the operator may have changed it meanwhile).
          const cur = getIn(latest, path) as Media | undefined;
          return cur && JSON.stringify(cur.source) === JSON.stringify(source) ? applyResolution(ctx.page, latest, path, r) : latest;
        });
      }
    } catch (e) {
      // A failed fetch never blocks editing or saving: the server retries on save and every 6 hours.
      setErr(e instanceof OpError ? e.message : "We couldn't fetch the picture. It will be tried again when you save.");
    } finally {
      setBusy(false);
    }
  };

  const applySource = (source: MediaSource) => {
    const next: Media = { source, alt: media?.alt ?? "", ...(media?.focal ? {} : {}), ...(logo && media?.brandColor ? { brandColor: true } : {}) };
    set(next);
    void resolve(source);
  };

  const commitUrl = () => {
    const k = kind === "drive-album" ? "drive-album" : "instagram";
    const candidate = { kind: k, url: url.trim() } as MediaSource;
    const ok = mediaSourceSchema.safeParse(candidate);
    if (!ok.success) return setErr(k === "instagram" ? "Paste a link to an Instagram post or reel, like https://www.instagram.com/p/…" : "Paste a Google Drive folder or Google Photos album link.");
    if (media && JSON.stringify(media.source) === JSON.stringify(ok.data)) return;
    applySource(ok.data);
  };

  const doUpload = async (file: File, retry = false) => {
    setErr("");
    if (!retry && file.size > 5 * 1024 * 1024) return setErr(`“${file.name}” is ${(file.size / 1048576).toFixed(1)} MB — the limit is 5 MB.`);
    const alt = media?.alt?.trim();
    if (!alt) return setErr("Describe the picture first — alt text is required for uploads.");
    const abort = new AbortController();
    setUpload({ file, abort });
    const form = new FormData();
    form.append("file", file);
    form.append("alt", alt);
    form.append("page", ctx.page);
    try {
      const res = await callFn<{ assetId: string; alt: string }>("upload-image", form, abort.signal);
      applySource({ kind: logo || kind === "logo" ? "logo" : "upload", assetId: res.assetId });
      setUpload(null);
    } catch (e) {
      if (e instanceof OpError && e.code === "cancelled") return setUpload(null);
      // Keep the file so "Try again" doesn't need picking it again; nothing was saved to the page.
      setUpload({ file, abort: new AbortController() });
      setErr(e instanceof OpError ? e.message : "The upload was interrupted.");
    }
  };

  const status = statusLine(media, busy);
  const tone = status.tone === "ok" ? "text-ok" : status.tone === "warn" ? "text-gold-light" : "text-danger";

  if (optional && media === undefined && ctx.readOnly) return null;

  return (
    <fieldset className="m-0 flex flex-col gap-2.5 rounded-2xl border border-line p-4" aria-busy={busy || undefined}>
      <legend className="px-1.5 text-sm font-bold">
        {label}
        {optional && <span className="font-normal text-dim"> (optional)</span>}
      </legend>
      <div className="flex flex-wrap items-start gap-4">
        <FocalThumb media={media} readOnly={ctx.readOnly || !media?.resolved?.srcset} onFocal={(focal) => media && set({ ...media, focal })} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
          <span className="font-bold">{sourceLabel(media)}</span>
          <span role="status" className={tone}>
            {busy && <span aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent align-[-1px]" />}
            {status.text}
          </span>
          {!ctx.readOnly && (
            <div className="mt-1 flex flex-wrap gap-2">
              {media && media.source.kind !== "none" && (
                <button type="button" disabled={busy} onClick={() => void resolve(media.source, true)} className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-50">
                  Refresh
                </button>
              )}
              <label className="btn-sm btn-outline cursor-pointer">
                {media?.source.kind === "upload" || media?.source.kind === "logo" ? "Replace upload" : "Replace with upload"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!upload} onChange={(e) => e.target.files?.[0] && void doUpload(e.target.files[0])} />
              </label>
              {optional && media !== undefined && (
                <button type="button" onClick={() => set(undefined)} className="cursor-pointer border-0 bg-transparent text-sm text-danger underline">
                  Remove
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {!ctx.readOnly && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-kind`} className="text-xs text-muted">
            Where the picture comes from
          </label>
          <select
            id={`${id}-kind`}
            className="field w-full"
            value={kind}
            onChange={(e) => {
              const k = e.target.value as Kind;
              setErr("");
              if (k === "none") set({ source: { kind: "none" }, alt: media?.alt ?? "" });
              else if (k === "upload" || k === "logo") set(media ? { ...media, source: media.source.kind === "upload" || media.source.kind === "logo" ? { ...media.source, kind: k } : { kind: "none" } } : { source: { kind: "none" }, alt: "" });
              else set({ source: { kind: k, url: "" } as MediaSource, alt: media?.alt ?? "" });
            }}
          >
            {KINDS.filter((k) => logo || k.kind !== "logo").map((k) => (
              <option key={k.kind} value={k.kind}>
                {k.label}
              </option>
            ))}
          </select>
          {(kind === "instagram" || kind === "drive-album") && (
            <>
              <label htmlFor={`${id}-url`} className="text-xs text-muted">
                {kind === "instagram" ? "Instagram post or reel link" : "Google Drive folder or Google Photos album link"}
              </label>
              <input
                id={`${id}-url`}
                className="field w-full"
                type="url"
                placeholder="https://"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={commitUrl}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), commitUrl())}
              />
            </>
          )}
        </div>
      )}

      {media && media.source.kind !== "none" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-alt`} className="text-xs text-muted">
            Alt text — what the picture shows, for screen readers{media.resolved?.suggestedAlt ? " (suggested from the caption — edit freely)" : ""}
          </label>
          <input id={`${id}-alt`} className="field w-full" disabled={ctx.readOnly} maxLength={200} value={media.alt ?? ""} onChange={(e) => set({ ...media, alt: e.target.value })} aria-invalid={altIssue ? true : undefined} />
        </div>
      )}
      {!media && !ctx.readOnly && (
        <p className="m-0 text-xs text-dim">Choose a source above, or upload. Alt text is asked for before uploading.</p>
      )}
      {media && (media.source.kind === "none" || ((media.source.kind === "upload" || media.source.kind === "logo") && !media.resolved)) && !ctx.readOnly && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-alt0`} className="text-xs text-muted">Alt text for the upload</label>
          <input id={`${id}-alt0`} className="field w-full" maxLength={200} value={media.alt ?? ""} onChange={(e) => set({ ...media, alt: e.target.value })} />
        </div>
      )}

      {(logo || kind === "logo") && media && media.source.kind !== "none" && (
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" disabled={ctx.readOnly} checked={media.brandColor === true} onChange={(e) => set({ ...media, brandColor: e.target.checked || undefined })} />
          Show in brand colour (otherwise monochrome cream, like the rest of the wall)
        </label>
      )}

      {upload && (
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
          {err ? (
            <>
              <button type="button" onClick={() => void doUpload(upload.file, true)} className="btn-sm btn-outline cursor-pointer bg-transparent">
                Try again
              </button>
              <button type="button" onClick={() => (setUpload(null), setErr(""))} className="cursor-pointer border-0 bg-transparent text-sm underline">
                Cancel
              </button>
            </>
          ) : (
            <>
              <span>Uploading “{upload.file.name}”…</span>
              <button type="button" onClick={() => upload.abort.abort()} className="cursor-pointer border-0 bg-transparent text-sm underline">
                Cancel
              </button>
            </>
          )}
        </div>
      )}
      {(err || altIssue) && <p className="m-0 text-sm font-medium text-danger">{err || altIssue}</p>}
    </fieldset>
  );
}

/** Thumbnail; drag (or use the arrow keys) to set the focal point that crops keep in view. */
function FocalThumb({ media, readOnly, onFocal }: { media: Media | undefined; readOnly: boolean; onFocal: (f: { x: number; y: number }) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const f = media?.focal ?? media?.resolved?.focal ?? { x: 0.5, y: 0.5 };
  const at = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const c = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
    onFocal({ x: c((e.clientX - r.left) / r.width), y: c((e.clientY - r.top) / r.height) });
  };
  const key = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
    if (!d) return;
    e.preventDefault();
    const c = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
    onFocal({ x: c(f.x + d[0]), y: c(f.y + d[1]) });
  };
  return (
    <div className="relative w-36 flex-none">
      <div
        ref={box}
        onPointerDown={readOnly ? undefined : (e) => ((drag.current = true), e.currentTarget.setPointerCapture(e.pointerId), at(e))}
        onPointerMove={readOnly ? undefined : (e) => drag.current && at(e)}
        onPointerUp={() => (drag.current = false)}
        className={`relative overflow-hidden rounded-xl border border-line ${readOnly ? "" : "cursor-crosshair touch-none"}`}
      >
        <SmartImage media={media} variant="square" alt="" fallback={{ kind: "poster", title: "No picture" }} sizes="144px" />
        {!readOnly && (
          <span aria-hidden="true" className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold shadow-[0_0_0_2px_rgb(var(--c-graphite))]" style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%` }} />
        )}
      </div>
      {!readOnly && (
        <button type="button" onKeyDown={key} className="mt-1 w-full cursor-pointer border-0 bg-transparent p-0 text-left text-xs text-muted" aria-label={`Focal point ${objectPosition(media)} — use the arrow keys to move it`}>
          Focal point: drag on the picture
        </button>
      )}
    </div>
  );
}
