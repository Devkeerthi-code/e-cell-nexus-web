import { useRef } from "react";
import { usePageContent } from "@/content";
import { usePageMeta } from "@/lib/usePageMeta";
import { SmartLink } from "@/components/SmartLink";
import { Hero } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { Summit } from "@/components/home/Summit";
import { Chronometer } from "@/components/home/Chronometer";
import { Maglev } from "@/components/home/Maglev";
import { Speakers, Sponsors } from "@/components/home/Monoliths";
import { Orbit } from "@/components/home/Orbit";
import { DropLine } from "@/components/home/DropLine";

export default function Home() {
  const home = usePageContent("home");
  usePageMeta(home.meta);
  const page = useRef<HTMLDivElement>(null);

  return (
    <div ref={page} className="relative overflow-hidden">
      <Hero hero={home.hero} />
      <div aria-hidden="true" className="relative z-[1] bg-cream text-graphite">
        <Marquee
          items={home.hero.ticker}
          duration={24 / 2}
          minItems={5}
          trackClassName="flex gap-10 py-[18px] pr-10 font-display text-[40px] leading-none tracking-[0.04em]"
          staticClassName="justify-center"
          render={(word, i) => (
            <span key={`${word}-${i}`} className="flex gap-10">
              <span>{word}</span>
              <span className="text-gold-deep">✦</span>
            </span>
          )}
        />
      </div>
      <Summit summit={home.summit} />
      <Chronometer milestones={home.milestones} />
      <Maglev startups={home.startups} />
      <Speakers speakers={home.speakers} />
      <Orbit team={home.team} />
      <Sponsors sponsors={home.sponsors} />
      <section id="contact" className="relative z-[1] px-6 py-11 text-center md:py-[120px]">
        <div className="mx-auto max-w-[900px] bg-graphite py-6">
          <h2 className="m-0 font-display text-[clamp(64px,9vw,136px)] font-normal leading-[0.88]">
            {home.contact.line1}
            <br />
            <span className="text-gold">{home.contact.line2}</span>
          </h2>
          <div className="mt-11 flex flex-wrap justify-center gap-3">
            <SmartLink href={home.contact.primaryCta.href} className="btn btn-gold px-8">
              {home.contact.primaryCta.label}
            </SmartLink>
            <SmartLink href={home.contact.secondaryCta.href} className="btn btn-outline px-8">
              {home.contact.secondaryCta.label}
            </SmartLink>
          </div>
        </div>
      </section>
      <DropLine page={page} />
    </div>
  );
}
