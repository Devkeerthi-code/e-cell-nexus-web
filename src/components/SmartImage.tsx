import { useEffect, useRef, useState } from "react";
import type { Media } from "@/content/schema";
import { instagramEmbedUrl, objectPosition } from "../../supabase/functions/_shared/media.ts";
import { cn } from "@/lib/utils";

/** Fixed aspect ratios, so nothing ever shifts when a picture arrives. */
const ASPECT = {
  poster: "aspect-[4/5]",
  square: "aspect-square",
  portrait: "aspect-[3/4]",
  logo: "aspect-[2/1]",
  avatar: "aspect-square rounded-full",
  cover: "aspect-[16/10]",
} as const;
export type Variant = keyof typeof ASPECT;

/** What to draw when there's no picture: initials for people, a wordmark for brands, a poster tile for events. */
export type Fallback = { kind: "person"; name: string } | { kind: "wordmark"; name: string } | { kind: "poster"; title: string; date?: string; label?: string };

type Props = {
  media?: Media;
  variant: Variant;
  fallback: Fallback;
  /** Overrides the media's own alt text. Empty string = decorative (hidden from screen readers). */
  alt?: string;
  /** Fill the parent (absolutely positioned) instead of setting its own aspect ratio. */
  fill?: boolean;
  /** The page's one LCP image: loaded eagerly with high priority. */
  priority?: boolean;
  /** The `sizes` attribute: how wide the picture is shown. */
  sizes?: string;
  className?: string;
  /** Instagram's embed is interactive; inside a link it must stay inert. */
  insideLink?: boolean;
};

type Step = "stored" | "embed" | "fallback";

/** The order from the brief: our stored image (also when stale) → Instagram's official embed → designed fallback. */
function firstStep(media: Media | undefined): Step {
  const r = media?.resolved;
  if (r?.srcset && (r.status === "ok" || r.status === "stale")) return "stored";
  return nextStep("stored", media);
}
function nextStep(from: Step, media: Media | undefined): Step {
  if (from === "stored" && media?.source.kind === "instagram" && media.resolved?.status !== "gone") return "embed";
  return "fallback";
}

export function SmartImage({ media, variant, fallback, alt, fill, priority, sizes = "100vw", className, insideLink }: Props) {
  const [step, setStep] = useState<Step>(() => firstStep(media));
  const key = media?.resolved?.sourceHash ?? (media?.source.kind === "instagram" ? media.source.url : "");
  useEffect(() => setStep(firstStep(media)), [key, media?.resolved?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = media?.resolved;
  const text = alt ?? (media?.alt || r?.suggestedAlt || fallbackLabel(fallback));
  const box = cn("relative block overflow-hidden", fill ? "absolute inset-0 h-full w-full" : cn(ASPECT[variant], "w-full"), variant === "avatar" && "rounded-full", className);

  if (step === "stored" && r?.srcset) {
    return (
      <span className={box} style={{ backgroundColor: r.dominantColor }}>
        <Stored media={media!} variant={variant} alt={text} priority={priority} sizes={sizes} onError={() => setStep(nextStep("stored", media))} />
        {r.kind === "video-poster" && <Badge label="Reel">▶</Badge>}
        {r.kind === "carousel" && <Badge label="Carousel">❐</Badge>}
      </span>
    );
  }
  if (step === "embed" && media?.source.kind === "instagram") {
    return (
      <span className={box}>
        <Designed fallback={fallback} variant={variant} alt={text} instagram />
        <Embed url={media.source.url} title={text} inert={insideLink} onBlocked={() => setStep("fallback")} />
      </span>
    );
  }
  return (
    <span className={box}>
      <Designed fallback={fallback} variant={variant} alt={text} />
    </span>
  );
}

function fallbackLabel(f: Fallback): string {
  return f.kind === "poster" ? f.title : f.kind === "wordmark" ? `${f.name} logo` : f.name;
}

function Stored({ media, variant, alt, priority, sizes, onError }: { media: Media; variant: Variant; alt: string; priority?: boolean; sizes: string; onError: () => void }) {
  const r = media.resolved!;
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Already in the browser cache: no fade, no flash.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth) setLoaded(true);
  }, []);
  const logo = variant === "logo" || media.source.kind === "logo";
  const decorative = alt === "";
  return (
    <>
      {r.blurDataURL && !loaded && (
        <span aria-hidden="true" className="absolute inset-0 scale-110 bg-cover bg-center blur-lg" style={{ backgroundImage: `url("${r.blurDataURL}")` }} />
      )}
      <picture>
        {r.srcset!.avif && <source type="image/avif" srcSet={r.srcset!.avif} sizes={sizes} />}
        {r.srcset!.webp && <source type="image/webp" srcSet={r.srcset!.webp} sizes={sizes} />}
        <img
          ref={img}
          srcSet={r.srcset!.jpg}
          sizes={sizes}
          width={r.width}
          height={r.height}
          alt={alt}
          aria-hidden={decorative || undefined}
          loading={priority ? "eager" : "lazy"}
          decoding={priority ? "sync" : "async"}
          {...(priority ? { fetchpriority: "high" } : {})}
          onLoad={() => setLoaded(true)}
          onError={onError}
          style={{ objectPosition: objectPosition(media) }}
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-200 motion-reduce:transition-none",
            logo ? cn("object-contain p-[8%]", !media.brandColor && "logo-mono") : "object-cover",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      </picture>
      {r.videoUrl && <Preview src={r.videoUrl} />}
    </>
  );
}

/** Reels: the stored muted preview plays on hover (desktop) or while in view (phone). Never under reduced motion. */
function Preview({ src }: { src: string }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hover = window.matchMedia("(hover: hover)").matches;
    const play = () => void el.play().catch(() => {});
    const stop = () => el.pause();
    if (hover) {
      const host = el.closest("a,button,li") ?? el.parentElement!;
      host.addEventListener("pointerenter", play);
      host.addEventListener("pointerleave", stop);
      return () => {
        host.removeEventListener("pointerenter", play);
        host.removeEventListener("pointerleave", stop);
      };
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <video ref={v} src={src} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />;
}

function Badge({ label, children }: { label: string; children: string }) {
  return (
    <span className="absolute bottom-3 left-3 flex h-7 min-w-7 items-center justify-center rounded-full bg-graphite/80 px-2 text-xs text-cream" title={label}>
      <span aria-hidden="true">{children}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/**
 * Instagram's official embed, for posts we can't copy (other accounts', or before the resolver has run). Loaded only
 * when scrolled near, and dropped for good if the page's CSP blocks it: the designed placeholder underneath stays.
 */
function Embed({ url, title, inert, onBlocked }: { url: string; title: string; inert?: boolean; onBlocked: () => void }) {
  const host = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  const [shown, setShown] = useState(false);
  const src = instagramEmbedUrl(url);
  useEffect(() => {
    const el = host.current;
    if (!el || !src) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: "300px" });
    io.observe(el);
    const blocked = (e: SecurityPolicyViolationEvent) => e.blockedURI.includes("instagram.com") && onBlocked();
    document.addEventListener("securitypolicyviolation", blocked);
    return () => {
      io.disconnect();
      document.removeEventListener("securitypolicyviolation", blocked);
    };
  }, [src, onBlocked]);
  return (
    <span ref={host} className="absolute inset-0">
      {near && src && (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-popups"
          scrolling="no"
          tabIndex={inert ? -1 : undefined}
          aria-hidden={inert || undefined}
          onLoad={() => setShown(true)}
          // The embed has a 54 px header; shifting it up lets the photo fill the tile.
          className={cn("absolute left-0 top-[-54px] h-[calc(100%+260px)] w-full border-0 bg-transparent transition-opacity duration-200", inert && "pointer-events-none", shown ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}

function initials(name: string): string {
  const words = name.replace(/\[[^\]]*\]/g, "").trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((w) => [...w][0] ?? "").join("").toUpperCase() || "E";
}

function Designed({ fallback, variant, alt, instagram }: { fallback: Fallback; variant: Variant; alt: string; instagram?: boolean }) {
  const label = alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true };
  if (fallback.kind === "person") {
    return (
      <span {...label} className="absolute inset-0 flex items-center justify-center bg-raised">
        <span aria-hidden="true" className={cn("flex aspect-square items-center justify-center rounded-full border-2 border-gold bg-graphite font-display leading-none text-cream", variant === "avatar" ? "h-full" : "h-[58%] text-[clamp(28px,6vw,56px)]")}>
          {initials(fallback.name)}
        </span>
      </span>
    );
  }
  if (fallback.kind === "wordmark") {
    return (
      <span {...label} className="absolute inset-0 flex items-center justify-center bg-panel px-[10%] text-center">
        <span aria-hidden="true" className="line-clamp-2 break-words font-display text-[clamp(18px,2.2vw,28px)] leading-none tracking-[0.04em] text-cream">
          {fallback.name.replace(/^\[|\]$/g, "")}
        </span>
      </span>
    );
  }
  return (
    <span {...label} className="absolute inset-0 flex flex-col justify-between bg-[radial-gradient(120%_90%_at_100%_0%,rgb(var(--c-gold)/0.28),transparent_60%),linear-gradient(160deg,rgb(var(--c-raised)),rgb(var(--c-graphite)))] p-[7%]">
      <img src="/ecell-logo.png" alt="" aria-hidden="true" width={40} height={40} className="h-9 w-9 object-contain opacity-80" />
      <span aria-hidden="true" className="min-w-0">
        {fallback.date && <span className="block text-[11px] font-bold tracking-[0.14em] text-gold">{fallback.date}</span>}
        <span className="mt-1 line-clamp-3 block break-words font-display text-[clamp(22px,3vw,40px)] leading-[0.95] text-cream">{fallback.title}</span>
        {instagram && <span className="mt-2 block text-xs font-bold text-muted">View on Instagram →</span>}
        {!instagram && fallback.label && <span className="mt-2 block text-xs text-muted">{fallback.label}</span>}
      </span>
    </span>
  );
}
