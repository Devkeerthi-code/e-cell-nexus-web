import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/lib/motion";

type Props<T> = {
  items: T[];
  render: (item: T, index: number) => ReactNode;
  /** Seconds per loop. */
  duration: number;
  /** Repeat short lists until a copy has at least this many items, so the strip always fills the screen. */
  minItems?: number;
  pauseOnHover?: boolean;
  className?: string;
  trackClassName: string;
  /** Shown instead when motion is reduced: same content, no movement. */
  staticClassName?: string;
};

/** An infinite CSS strip (two identical halves sliding -50%) that pauses off-screen and in hidden tabs. */
export function Marquee<T>({ items, render, duration, minItems = 12, pauseOnHover, className, trackClassName, staticClassName }: Props<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const visible = usePageVisible();
  const reduced = useReducedMotion();

  if (items.length === 0) return null;
  if (reduced) {
    return (
      <div className={cn("no-scrollbar overflow-x-auto", className)}>
        <div className={cn(trackClassName, staticClassName)}>{items.map(render)}</div>
      </div>
    );
  }

  const copies = Math.max(1, Math.ceil(minItems / items.length));
  const half = Array.from({ length: copies }, () => items).flat();
  return (
    <div ref={ref} className={cn("overflow-hidden", pauseOnHover && "marquee-hover", className)}>
      <div
        className={cn("marquee-track w-max", trackClassName)}
        data-paused={!inView || !visible}
        style={{ ["--marquee-duration" as string]: `${duration * copies}s` }}
      >
        {half.map((item, i) => (
          <MarqueeCell key={`a${i}`} hidden={i >= items.length}>
            {render(item, i)}
          </MarqueeCell>
        ))}
        {half.map((item, i) => (
          <MarqueeCell key={`b${i}`} hidden>
            {render(item, i)}
          </MarqueeCell>
        ))}
      </div>
    </div>
  );
}

// Only the first copy of each item is exposed to assistive tech.
function MarqueeCell({ children, hidden }: { children: ReactNode; hidden?: boolean }) {
  return (
    <div className="contents" aria-hidden={hidden || undefined}>
      {children}
    </div>
  );
}
