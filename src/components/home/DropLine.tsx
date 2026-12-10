import { useRef, type RefObject } from "react";
import { clamp, useFrame, usePageVisible, useReducedMotion } from "@/lib/motion";

/**
 * The thin gold line (place it last inside the page, whose first child is the hero) down the centre of the page. It starts under the hero and extends to just past the
 * middle of the viewport as you scroll, easing to catch up. Transforms only: the line scales, the bead moves.
 * Reduced motion: drawn at full length, static.
 */
export function DropLine({ page }: { page: RefObject<HTMLElement> }) {
  const wrap = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const bead = useRef<HTMLDivElement>(null);
  const st = useRef({ h: 0, top: -1, max: -1 });
  const reduced = useReducedMotion();
  const visible = usePageVisible();

  useFrame((dt) => {
    const pg = page.current, w = wrap.current;
    const hr = pg?.firstElementChild as HTMLElement | null; // the hero
    if (!pg || !hr || !w || !line.current || !bead.current) return;
    const s = st.current;
    // Reads first, writes after.
    const top = hr.offsetHeight;
    const max = Math.max(1, pg.offsetHeight - top - 40);
    const target = clamp(window.innerHeight * 0.55 - pg.getBoundingClientRect().top - top, 0, max);
    if (top !== s.top || max !== s.max) {
      s.top = top;
      s.max = max;
      w.style.top = `${top}px`;
      w.style.height = `${max}px`;
    }
    if (Math.abs(target - s.h) < 0.1) return;
    s.h += (target - s.h) * (1 - Math.exp(-dt / 0.22));
    line.current.style.transform = `scaleY(${(s.h / max).toFixed(4)})`;
    bead.current.style.transform = `translate3d(0,${s.h.toFixed(1)}px,0)`;
  }, visible && !reduced);

  return (
    <div
      ref={wrap}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 z-0 -ml-px w-px"
      style={reduced ? { top: 880, bottom: 40 } : { top: 880, height: 0 }}
    >
      <div ref={line} className="h-full w-full origin-top bg-gradient-to-b from-gold/0 to-gold/90 to-[140px]" style={{ transform: reduced ? "none" : "scaleY(0)" }} />
      <div
        ref={bead}
        className="absolute -left-1 -top-1 h-[9px] w-[9px] rounded-full bg-gold-light shadow-[0_0_16px_4px_rgb(var(--c-gold)/0.5)]"
        style={reduced ? { top: "auto", bottom: -4 } : undefined}
      />
    </div>
  );
}
