import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePageContent } from "@/content";
import { getInstagramPosts } from "@/lib/instagram";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";
import { SmartImage } from "@/components/SmartImage";
import { SmartLink } from "@/components/SmartLink";

const PLACEHOLDER_PHOTOS = 12;

export default function Gallery() {
  const page = usePageContent("gallery");
  const site = usePageContent("site");
  usePageMeta(page.meta);
  const { data: posts = page.instagram.posts.slice(0, 8) } = useQuery({ queryKey: ["instagram"], queryFn: () => getInstagramPosts(8) });
  const [year, setYear] = useState("All");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const albums = page.albums.map((a, i) => ({ ...a, i })).filter((a) => year === "All" || a.year === year);
  const current = openIndex === null ? null : page.albums[openIndex];

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (current && !d.open) d.showModal();
    if (!current && d.open) d.close();
  }, [current]);

  return (
    <>
      <PageHeader kicker={page.kicker} title={page.title} lead={page.lead} />

      <section aria-labelledby="ig-h" className="mx-auto max-w-page px-6 pt-[72px]">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="kicker flex items-center gap-2.5 text-gold">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-gold shadow-[0_0_0_4px_rgb(var(--c-gold)/0.2)]" />
              {page.instagram.kicker}
            </div>
            <h2 id="ig-h" className="m-0 mt-3 font-display text-[clamp(48px,5vw,72px)] font-normal leading-[0.95]">
              Latest from <span className="text-gold">{site.instagramHandle}</span>
            </h2>
          </div>
          <SmartLink href={site.socials.instagram} className="btn btn-cream">
            Follow on Instagram
          </SmartLink>
        </div>
        {posts.length > 0 ? (
          <ul className="m-0 mt-8 grid list-none grid-cols-2 gap-3.5 p-0 md:grid-cols-4">
            {posts.map((p) => (
              <li key={p.url}>
                <SmartLink
                  href={p.url}
                  aria-label={`Instagram ${p.kind}, ${p.date}: ${p.caption}`}
                  className="relative block aspect-square overflow-hidden rounded-[18px] border border-line bg-raised no-underline"
                >
                  <SmartImage media={p.media} variant="square" fill insideLink alt="" fallback={{ kind: "poster", title: p.caption, date: p.date }} sizes="(min-width: 768px) 25vw, 50vw" />
                  <span className="absolute right-3 top-3 rounded-full border border-line bg-graphite/80 px-2.5 py-1 text-[11px] font-bold text-cream">{p.kind}</span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-graphite/0 to-graphite/90 p-3.5 text-[13px] leading-snug text-cream">
                    <span className="line-clamp-3">{p.caption}</span>
                    <span className="text-muted">{p.date}</span>
                  </span>
                </SmartLink>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="m-0 mt-8 text-muted">
            No posts to show right now — see them on <SmartLink href={site.socials.instagram}>{site.instagramHandle}</SmartLink>.
          </p>
        )}
        <p className="m-0 mt-4 text-[13px] text-dim">{page.instagram.note}</p>
      </section>

      <section className="mx-auto max-w-page px-6 pb-24 pt-24">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <h2 className="m-0 font-display text-[clamp(48px,5vw,72px)] font-normal leading-[0.95]">{page.albumsTitle}</h2>
          <div role="group" aria-label="Filter by year" className="flex flex-wrap gap-2">
            {page.years.map((y) => (
              <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} className="chip">
                {y}
              </button>
            ))}
          </div>
        </div>
        {albums.length > 0 ? (
          <ul className="m-0 mt-8 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-[18px] p-0">
            {albums.map((a) => (
              <li key={a.i}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(a.i)}
                  className="w-full cursor-pointer overflow-hidden rounded-3xl border border-line bg-panel p-0 text-left text-cream"
                >
                  <span className="grid aspect-[16/10] grid-cols-[2fr_1fr] grid-rows-2 gap-1">
                    <span className="relative row-span-2">
                      <SmartImage media={a.media} variant="cover" fill alt="" fallback={{ kind: "poster", title: a.title, date: a.date }} sizes="(min-width: 768px) 25vw, 66vw" />
                    </span>
                    {[0, 1].map((n) => (
                      <span key={n} className="relative bg-line-soft">
                        {a.photos[n] && <SmartImage media={a.photos[n]} variant="square" fill alt="" fallback={{ kind: "poster", title: "" }} sizes="15vw" />}
                      </span>
                    ))}
                  </span>
                  <span className="block px-[22px] pb-[22px] pt-5">
                    <span className="block text-xs font-bold tracking-[0.12em] text-gold">{a.date}</span>
                    <span className="mt-1.5 block break-words font-display text-[32px] leading-none">{a.title}</span>
                    <span className="mt-1.5 block text-sm text-muted">{a.count} photos · Open album →</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="m-0 mt-8 text-muted">
            No albums for {year} yet.
          </p>
        )}
      </section>

      <dialog
        ref={dialogRef}
        aria-label={current?.title ?? "Album"}
        onClose={() => setOpenIndex(null)}
        className="m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-graphite/95 p-0 text-cream backdrop:bg-graphite/80"
      >
        {current && (
          <div className="mx-auto max-w-[1180px] px-6 pb-16 pt-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold tracking-[0.12em] text-gold">{current.date}</div>
                <h2 className="m-0 font-display text-5xl font-normal leading-none">{current.title}</h2>
              </div>
              <button
                type="button"
                aria-label="Close album"
                onClick={() => setOpenIndex(null)}
                className="h-[52px] w-[52px] flex-none cursor-pointer rounded-full border border-line-strong bg-transparent text-[22px] text-cream"
              >
                ×
              </button>
            </div>
            <ul className="m-0 mt-6 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5 p-0">
              {(current.photos.length > 0 ? current.photos : Array.from({ length: PLACEHOLDER_PHOTOS }, () => undefined)).map((src, n) => (
                <li key={n}>
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-xl">
                    <SmartImage media={src} variant="cover" fill alt={src ? undefined : ""} fallback={{ kind: "poster", title: `Photo ${n + 1}`, label: current.title }} sizes="(min-width: 768px) 25vw, 50vw" />
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {current.url ? (
                <SmartLink href={current.url} className="btn-sm btn-outline">
                  Open the full album
                </SmartLink>
              ) : (
                <span className="text-sm text-muted">The full-resolution album will be linked here.</span>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
