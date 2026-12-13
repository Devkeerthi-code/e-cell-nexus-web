import { useState } from "react";
import { Link } from "react-router-dom";
import { usePageContent } from "@/content";
import { eventKinds } from "@/content/schema";
import { googleCalendarUrl, isPastEvent } from "@/lib/dates";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHeader } from "@/components/PageHeader";
import { SmartImage } from "@/components/SmartImage";
import { SmartLink } from "@/components/SmartLink";

const KINDS = ["All", ...eventKinds] as const;
type Kind = (typeof KINDS)[number];

export default function Events() {
  const page = usePageContent("events");
  const site = usePageContent("site");
  usePageMeta(page.meta);
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const [kind, setKind] = useState<Kind>("All");

  const now = Date.now();
  const list = page.items.filter(
    (e) => isPastEvent(e.when, e.iso, e.days, now) === (when === "past") && (kind === "All" || e.kind === kind),
  );
  const toggle = (on: boolean) =>
    `cursor-pointer rounded-full border-0 px-5 py-2.5 text-sm font-bold ${on ? "bg-cream text-graphite" : "bg-transparent text-muted"}`;
  const f = page.flagship;

  return (
    <>
      <PageHeader kicker={page.kicker} title={page.title} lead={page.lead} />

      <section className="mx-auto max-w-page px-6 pt-16">
        <div className="on-gold flex flex-wrap items-center gap-8 rounded-[28px] bg-gold p-6 text-graphite md:p-10">
          <div className="min-w-0 flex-[1_1_300px]">
            <SmartImage media={f.media} variant="cover" priority alt={f.media?.alt || undefined} fallback={{ kind: "poster", title: f.title, date: f.subtitle, label: f.posterLabel }} sizes="(min-width: 1024px) 400px, 90vw" className="rounded-[20px] bg-graphite" />
          </div>
          <div className="min-w-0 flex-[2_1_420px]">
            <span className="inline-block rounded-full bg-graphite px-3.5 py-1.5 text-xs font-bold tracking-[0.08em] text-cream">{f.badge}</span>
            <h2 className="m-0 mt-3.5 font-display text-[clamp(52px,6vw,88px)] font-normal leading-[0.9]">{f.title}</h2>
            <p className="m-0 mt-1.5 font-display text-[30px] leading-none tracking-[0.08em]">{f.subtitle}</p>
            <p className="m-0 mt-3 max-w-[520px] text-[17px] leading-[1.55]">{f.description}</p>
            <ul className="m-0 mt-4 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-[15px] font-bold">
              {f.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <SmartLink href={site.socials.instagram} className="btn btn-dark">
                {f.notifyLabel}
              </SmartLink>
              <a href={`mailto:${site.email}?subject=${encodeURIComponent("Sponsoring E-Summit ’27")}`} className="btn btn-outline-dark">
                {f.sponsorLabel}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="kicker m-0 text-gold">{page.givingBack.kicker}</h2>
          <div className="mt-[18px] grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4">
            {page.givingBack.items.map((g) => (
              <div key={g.title} className="rounded-[22px] border border-line bg-panel p-[22px]">
                <h3 className="m-0 font-display text-[26px] font-normal leading-none">{g.title}</h3>
                <p className="m-0 mt-2 text-sm leading-[1.55] text-muted">{g.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-page px-6 pt-[88px]">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <h2 className="m-0 font-display text-[clamp(48px,5vw,72px)] font-normal leading-[0.95]">{page.list.title}</h2>
          <div role="group" aria-label="Upcoming or past" className="flex gap-1 rounded-full border border-line p-[5px]">
            <button type="button" aria-pressed={when === "upcoming"} onClick={() => setWhen("upcoming")} className={toggle(when === "upcoming")}>
              Upcoming
            </button>
            <button type="button" aria-pressed={when === "past"} onClick={() => setWhen("past")} className={toggle(when === "past")}>
              Past
            </button>
          </div>
        </div>
        <div role="group" aria-label="Filter by type" className="mt-6 flex flex-wrap gap-2.5">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="chip">
              {k}
            </button>
          ))}
        </div>

        <ul className="m-0 mt-8 list-none border-t border-line p-0">
          {list.map((e) => {
            const upcoming = when === "upcoming";
            const cal = upcoming && e.iso ? googleCalendarUrl(`${e.title} · E-Cell RVCE`, e.iso, e.days, "RV College of Engineering, Bengaluru") : null;
            return (
              <li key={`${e.title}-${e.month}`} className="flex flex-wrap items-center gap-x-8 gap-y-[18px] border-b border-line py-[26px]">
                <div className="min-w-24">
                  <div className="font-display text-[52px] leading-[0.85] text-gold">{e.day}</div>
                  <div className="mt-1 text-[13px] font-bold tracking-[0.12em] text-muted">{e.month}</div>
                </div>
                {e.media && e.media.source.kind !== "none" && (
                  <SmartImage media={e.media} variant="poster" fallback={{ kind: "poster", title: e.title, date: `${e.day} ${e.month}` }} sizes="112px" className="w-28 flex-none rounded-2xl border border-line" />
                )}
                <div className="min-w-0 flex-[1_1_320px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-line bg-panel px-3 py-[5px] text-xs font-bold">{e.kind}</span>
                    <span className="text-sm text-muted">{e.where}</span>
                  </div>
                  <h3 className="m-0 mt-2.5 break-words font-display text-4xl font-normal leading-none">{e.title}</h3>
                  <p className="m-0 mt-1.5 text-[15px] leading-normal text-muted">{e.blurb}</p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {!upcoming ? (
                    <Link to="/gallery" className="btn-sm btn-outline">
                      See photos
                    </Link>
                  ) : e.url ? (
                    <SmartLink href={e.url} className="btn-sm btn-gold">
                      Register
                    </SmartLink>
                  ) : (
                    <SmartLink href={site.socials.instagram} className="btn-sm btn-outline">
                      Registration opens soon
                    </SmartLink>
                  )}
                  {cal && (
                    <SmartLink href={cal} className="btn-sm btn-outline" aria-label={`Add ${e.title} to Google Calendar`}>
                      + Calendar
                    </SmartLink>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {list.length === 0 && (
          <p role="status" className="m-0 mt-7 text-[17px] text-muted">
            {page.list.emptyText}{" "}
            <SmartLink href={site.socials.instagram}>Follow {site.instagramHandle}</SmartLink>
          </p>
        )}
      </section>

      <section className="mx-auto max-w-page px-6 pb-24 pt-24">
        <div className="card flex flex-wrap items-center justify-between gap-7 rounded-[28px] p-6 md:px-10 md:py-11">
          <div className="max-w-[520px]">
            <h2 className="m-0 font-display text-[clamp(40px,4vw,56px)] font-normal leading-[0.95]">
              {page.followBlock.title} <span className="text-gold">{page.followBlock.accent}</span>
            </h2>
            <p className="m-0 mt-2.5 text-base text-muted">{page.followBlock.text}</p>
          </div>
          <SmartLink href={site.socials.instagram} className="btn btn-outline">
            Follow on Instagram
          </SmartLink>
        </div>
      </section>
    </>
  );
}
