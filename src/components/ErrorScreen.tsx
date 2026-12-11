import type { ReactNode } from "react";

type Props = { code: string; kicker: string; title: string; text: string; children?: ReactNode };

/** Full-width error block in the site's language: an outlined display numeral behind the message. */
export function ErrorScreen({ code, kicker, title, text, children }: Props) {
  return (
    <section className="relative overflow-hidden border-b border-line-soft">
      <p aria-hidden="true" className="numeral-outline pointer-events-none absolute -right-6 top-1/2 m-0 -translate-y-1/2 select-none font-display text-[clamp(220px,38vw,560px)] leading-none">
        {code}
      </p>
      <div className="relative mx-auto max-w-page px-6 pb-24 pt-20 md:pt-28">
        <p className="kicker m-0 text-gold">{kicker}</p>
        <h1 className="m-0 mt-3.5 max-w-[11ch] font-display text-[clamp(64px,10vw,150px)] font-normal leading-[0.88]">{title}</h1>
        <p className="m-0 mt-5 max-w-[560px] text-lg leading-relaxed text-muted">{text}</p>
        {children}
      </div>
      <div aria-hidden="true" className="absolute bottom-0 left-1/2 h-14 w-px bg-gradient-to-b from-gold/0 to-gold" />
    </section>
  );
}
