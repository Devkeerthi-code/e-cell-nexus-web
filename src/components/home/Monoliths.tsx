import type { HomeContent } from "@/content/schema";
import { useReducedMotion } from "@/lib/motion";
import { useTilt } from "@/lib/useTilt";
import { Photo } from "@/components/Photo";
import { SmartLink } from "@/components/SmartLink";
import { Marquee } from "./Marquee";

type Speaker = HomeContent["speakers"]["items"][number];

function SpeakerCard({ sp, tilt }: { sp: Speaker; tilt: boolean }) {
  const t = useTilt<HTMLDivElement>(9, 1, tilt);
  return (
    <div
      ref={t.ref}
      onPointerMove={t.onPointerMove}
      onPointerLeave={t.onPointerLeave}
      className="monolith relative aspect-[3/4] w-[230px] flex-none overflow-hidden rounded-[22px] border border-line bg-panel will-change-transform"
    >
      <Photo src={sp.photo} alt={sp.photoAlt ?? sp.name} placeholder="[B/W photo]" className="absolute inset-x-3 top-3 h-[64%] rounded-[14px] grayscale" />
      <div aria-hidden="true" className="monolith-sheen pointer-events-none absolute inset-0" />
      <div className="absolute inset-x-[18px] bottom-[18px]">
        <div className="break-words font-display text-[28px] leading-none">{sp.name}</div>
        <div className="mt-1 text-sm text-muted">{sp.role}</div>
      </div>
    </div>
  );
}

export function Speakers({ speakers }: { speakers: HomeContent["speakers"] }) {
  const reduced = useReducedMotion();
  return (
    <section id="speakers" className="relative z-[1] py-11 md:py-[120px]">
      <div className="mx-auto flex max-w-page flex-wrap items-end justify-between gap-5 px-6">
        <div>
          <p className="kicker m-0 text-gold">{speakers.kicker}</p>
          <h2 className="m-0 mt-[18px] font-display text-[clamp(52px,6vw,84px)] font-normal leading-[0.95]">{speakers.title}</h2>
        </div>
        <SmartLink href={speakers.allLink.href} className="font-bold">
          {speakers.allLink.label}
        </SmartLink>
      </div>
      {speakers.items.length > 0 ? (
        <Marquee
          items={speakers.items}
          duration={150 / Math.max(1, speakers.items.length / 24)}
          minItems={10}
          pauseOnHover
          className="mt-12 pb-10 pt-6"
          trackClassName="flex gap-5 pl-5"
          staticClassName="px-6"
          render={(sp, i) => <SpeakerCard key={`${sp.name}-${i}`} sp={sp} tilt={!reduced} />}
        />
      ) : (
        <p className="mx-auto mt-12 max-w-page px-6 text-muted">Speaker line-ups are announced on Instagram.</p>
      )}
    </section>
  );
}

function SponsorCard({ name, label, tilt }: { name: string; label: string; tilt: boolean }) {
  const t = useTilt<HTMLLIElement>(8, 0.8, tilt);
  return (
    <li
      ref={t.ref}
      onPointerMove={t.onPointerMove}
      onPointerLeave={t.onPointerLeave}
      className="monolith relative flex h-[52px] w-[calc(33.333%-6px)] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-line bg-panel p-1.5 will-change-transform md:h-24 md:w-[188px] md:rounded-[18px] md:p-3"
    >
      <div aria-hidden="true" className="monolith-sheen pointer-events-none absolute inset-0" />
      <span className="relative hidden text-[11px] font-bold tracking-[0.14em] text-muted md:block">{label}</span>
      <span className="relative break-words text-center font-display text-[17px] leading-none text-gold md:text-[28px]">{name}</span>
    </li>
  );
}

export function Sponsors({ sponsors }: { sponsors: HomeContent["sponsors"] }) {
  const reduced = useReducedMotion();
  return (
    <section id="sponsors" className="relative z-[1] mx-auto max-w-page px-6 py-11 md:py-20">
      <h2 className="kicker m-0 text-center text-muted">{sponsors.kicker}</h2>
      {sponsors.items.length > 0 ? (
        <ul className="m-0 mt-8 flex list-none flex-wrap justify-center gap-2 p-0 md:gap-[18px]">
          {sponsors.items.map((name) => (
            <SponsorCard key={name} name={name} label={sponsors.cardLabel} tilt={!reduced} />
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-center text-muted">Be the first to back E-Summit ’27.</p>
      )}
      <div className="mt-9 flex justify-center">
        <SmartLink href={sponsors.cta.href} className="btn btn-gold">
          {sponsors.cta.label}
        </SmartLink>
      </div>
    </section>
  );
}
