import { useEffect, useState } from "react";
import type { HomeContent } from "@/content/schema";
import { formatDateRange, getCountdown, type Countdown } from "@/lib/dates";
import { SmartLink } from "@/components/SmartLink";
import { EventActions } from "@/components/EventActions";

const LABEL: Record<Countdown["state"], string> = {
  none: "DATES ANNOUNCED SOON",
  before: "STARTS IN",
  during: "HAPPENING NOW",
  after: "THAT’S A WRAP — SEE YOU NEXT YEAR",
};

const pad = (n: number) => String(n).padStart(2, "0");

function useCountdown(startDate: string, days: number): Countdown {
  const [now, setNow] = useState(() => Date.now());
  const cd = getCountdown(startDate, days, now);
  const ticking = cd.state === "before" || cd.state === "during";
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [ticking]);
  return cd;
}

export function Summit({ summit }: { summit: HomeContent["summit"] }) {
  const cd = useCountdown(summit.startDate, summit.days);
  const dates = formatDateRange(summit.startDate, summit.days) || "DATES TBA";
  const cells =
    cd.state === "before"
      ? [
          [pad(cd.days), "DAYS"],
          [pad(cd.hours), "HRS"],
          [pad(cd.minutes), "MIN"],
          [pad(cd.seconds), "SEC"],
        ]
      : null;

  return (
    <section id="summit" className="on-gold relative z-[1] scroll-mt-4 bg-gold text-graphite">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-14 px-6 py-14 md:py-28">
        <div className="min-w-0 flex-[1.2_1_480px]">
          <p className="kicker m-0">
            FLAGSHIP · {dates} · {summit.location}
          </p>
          <h2 className="m-0 mt-2.5 font-display text-[clamp(84px,13vw,190px)] font-normal leading-[0.82]">{summit.title}</h2>
          <p className="m-0 mt-2 font-display text-[clamp(30px,3.4vw,44px)] leading-none tracking-[0.08em]">{summit.subtitle}</p>
          <p className="m-0 mt-[22px] max-w-[540px] text-[19px] leading-[1.55]">{summit.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <SmartLink href={summit.primaryCta.href} className="btn btn-dark px-[30px]">
              {summit.primaryCta.label}
            </SmartLink>
            <SmartLink href={summit.secondaryCta.href} className="btn btn-outline-dark">
              {summit.secondaryCta.label}
            </SmartLink>
          </div>
          {cd.state === "before" && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              <EventActions dark title={summit.title} iso={summit.startDate} days={summit.days} location={summit.location} url={`${window.location.origin}/#summit`} />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-[1_1_340px]">
          <div role="timer" aria-live="off" aria-label={`Countdown to ${summit.title}`}>
            <div className="kicker mb-3.5">{LABEL[cd.state]}</div>
            {cells ? (
              <div className="grid grid-cols-4 gap-2.5">
                {cells.map(([v, unit]) => (
                  <div key={unit} className="rounded-[20px] bg-graphite px-2 py-[18px] text-center text-cream">
                    <div className="font-display text-[38px] leading-[0.9] tabular-nums md:text-[60px]">{v}</div>
                    <div className="text-xs font-bold tracking-[0.1em] text-muted">{unit}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[20px] bg-graphite px-6 py-7 font-display text-[clamp(36px,4vw,56px)] leading-[0.9] text-cream">
                {cd.state === "during" ? "Happening now" : cd.state === "after" ? "That’s a wrap" : "Dates announced soon"}
              </div>
            )}
          </div>
          <dl className="m-0 mt-2.5 grid grid-cols-3 gap-2.5">
            {summit.stats.map((s) => (
              <div key={s.label} className="flex min-w-0 flex-col-reverse rounded-[20px] border-[1.5px] border-graphite p-4">
                <dt className="text-[13px] font-bold">{s.label}</dt>
                <dd className="m-0 break-words font-display text-[26px] leading-[0.9] md:text-[40px]">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
