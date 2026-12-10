import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = { kicker: string; title: ReactNode; lead?: string; center?: boolean; children?: ReactNode; after?: ReactNode };

/** The intro block that opens every inner page, with the short gold drop line at its foot. */
export function PageHeader({ kicker, title, lead, center, children, after }: Props) {
  return (
    <header className="relative border-b border-line-soft">
      <div className={cn("mx-auto px-6 pb-[72px] pt-14", center ? "max-w-[900px] text-center" : "max-w-page")}>
        <p className="kicker m-0 text-gold">{kicker}</p>
        <h1 className="m-0 mt-3.5 font-display text-[clamp(64px,10vw,150px)] font-normal leading-[0.88]">{title}</h1>
        {lead && <p className={cn("m-0 mt-5 max-w-[600px] text-lg leading-relaxed text-muted", center && "mx-auto")}>{lead}</p>}
        {children}
      </div>
      {after}
      {!after && <div aria-hidden="true" className="absolute bottom-0 left-1/2 h-14 w-px bg-gradient-to-b from-gold/0 to-gold" />}
    </header>
  );
}
