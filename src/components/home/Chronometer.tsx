import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { HomeContent } from "@/content/schema";
import { clamp, spring, stepSpring, useFrame, useInView, usePageVisible, useReducedMotion, wrap180 } from "@/lib/motion";

const STOPS = 6; // enforced by the content schema
const STEP = 360 / STOPS;

function polar(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * r, -Math.cos(a) * r];
}
function ticks(r1: number, r2: number, step: number, skip = 0) {
  let d = "";
  for (let a = 0; a < 360; a += step) {
    if (skip && a % skip === 0) continue;
    const [x1, y1] = polar(r1, a);
    const [x2, y2] = polar(r2, a);
    d += `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }
  return d;
}

type Props = { milestones: HomeContent["milestones"] };

export function Chronometer({ milestones }: Props) {
  const items = milestones.items;
  const [ms, setMs] = useState(0);
  const msRef = useRef(0);
  // The milestone being steered to, so repeated presses during a swing keep stepping forward.
  const aim = useRef(0);
  const dialRef = useRef<HTMLDivElement>(null);
  const rings = useRef<(SVGGElement | null)[]>([]);
  const needleRef = useRef<SVGGElement>(null);
  const glowRef = useRef<SVGCircleElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(dialRef, "200px");
  const visible = usePageVisible();
  const c = useRef({ th: 0, w: 0, drag: false, seek: null as number | null, settled: true, glow: 0, nd: spring(420, 14), lastAng: 0, lastT: 0, moved: 0, dirty: true });

  const dial = useMemo(
    () => ({
      minor: ticks(250, 244, 2, 10),
      major: ticks(250, 238, 10),
      nums: Array.from({ length: 12 }, (_, i) => i * 30),
      milTicks: ticks(196, 191, 6, 60),
      inner: ticks(140, 134, 5),
      teeth: ticks(96, 103, 15),
    }),
    [],
  );

  const render = useCallback(() => {
    const s = c.current;
    const [a, b, cc, d] = rings.current;
    a?.setAttribute("transform", `rotate(${(s.th * 0.333).toFixed(3)})`);
    b?.setAttribute("transform", `rotate(${s.th.toFixed(3)})`);
    cc?.setAttribute("transform", `rotate(${(-s.th * 1.618).toFixed(3)})`);
    d?.setAttribute("transform", `rotate(${(s.th * 2.4).toFixed(3)})`);
    needleRef.current?.setAttribute("transform", `rotate(${s.nd.x.toFixed(3)} 0 -277)`);
    if (glowRef.current) {
      glowRef.current.setAttribute("opacity", s.glow.toFixed(3));
      glowRef.current.setAttribute("r", (6 + (1 - s.glow) * 18).toFixed(2));
    }
  }, []);

  const lock = useCallback((i: number) => {
    const s = c.current;
    s.settled = true;
    s.glow = 1;
    s.nd.v += 140;
    aim.current = i;
    if (i !== msRef.current) {
      msRef.current = i;
      setMs(i);
    }
  }, []);

  const goTo = useCallback(
    (n: number) => {
      const s = c.current;
      const idx = ((n % STOPS) + STOPS) % STOPS;
      aim.current = idx;
      const target = s.th + wrap180(-(s.th + idx * STEP));
      if (reduced) {
        s.th = target;
        s.w = 0;
        s.seek = null;
        render();
        msRef.current = idx;
        setMs(idx);
        return;
      }
      s.seek = target;
      s.settled = false;
      s.drag = false;
    },
    [reduced, render],
  );

  useEffect(render, [render]);

  // Scrolling past the dial nudges it; the detent then locks it onto the nearest milestone.
  useEffect(() => {
    if (reduced || !inView) return;
    let lastY = window.scrollY;
    let lastT = performance.now();
    const onScroll = () => {
      const now = performance.now();
      const vel = (window.scrollY - lastY) / (Math.max(16, now - lastT) / 1000);
      lastY = window.scrollY;
      lastT = now;
      const s = c.current;
      if (s.drag || Math.abs(vel) > 6000) return;
      s.seek = null;
      s.settled = false;
      s.w = clamp(s.w + clamp(-vel * 0.03, -28, 28), -260, 260);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reduced, inView]);

  useFrame(
    (dt) => {
      const s = c.current;
      if (s.drag) s.dirty = true;
      else if (s.seek !== null) {
        const e = s.seek - s.th;
        s.w += (16 * e - 8 * s.w) * dt;
        s.th += s.w * dt;
        s.dirty = true;
        if (Math.abs(e) < 0.15 && Math.abs(s.w) < 1) {
          s.th = s.seek;
          s.w = 0;
          s.seek = null;
          lock((((Math.round(-s.th / STEP) % STOPS) + STOPS) % STOPS));
        }
      } else if (!s.settled) {
        s.w *= Math.exp(-0.45 * dt);
        let best = 0;
        let be = 999;
        for (let i = 0; i < STOPS; i++) {
          const ei = wrap180(-(s.th + i * STEP));
          if (Math.abs(ei) < Math.abs(be)) {
            be = ei;
            best = i;
          }
        }
        if (Math.abs(be) < 14) {
          if (Math.abs(s.w) < 110) s.w += (60 * be - 2 * Math.sqrt(60) * s.w) * dt;
          else s.w += (22 * be * (1 - Math.abs(be) / 14) - s.w) * dt;
        }
        s.th += s.w * dt;
        s.dirty = true;
        if (Math.abs(be) < 0.25 && Math.abs(s.w) < 3) {
          s.th += be;
          s.w = 0;
          lock(best);
        }
      }
      if (s.glow > 0.002) {
        s.glow *= Math.exp(-dt * 4.5);
        s.dirty = true;
      } else if (s.glow) {
        s.glow = 0;
        s.dirty = true;
      }
      stepSpring(s.nd, dt);
      if (Math.abs(s.nd.x) > 0.005 || Math.abs(s.nd.v) > 0.005) s.dirty = true;
      if (s.dirty) {
        render();
        s.dirty = false;
      }
    },
    inView && visible && !reduced,
  );

  const angleOf = (e: PointerEvent) => {
    const r = dialRef.current?.getBoundingClientRect();
    if (!r) return 0;
    return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const s = c.current;
    s.lastAng = angleOf(e);
    s.lastT = performance.now();
    s.moved = 0;
    if (reduced) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    s.drag = true;
    s.seek = null;
    s.settled = false;
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = c.current;
    if (!s.drag) return;
    const a = angleOf(e);
    const now = performance.now();
    const d = wrap180(a - s.lastAng);
    const dt = Math.max(0.008, (now - s.lastT) / 1000);
    s.th += d;
    s.moved += Math.abs(d);
    s.w = 0.6 * s.w + 0.4 * (d / dt);
    s.lastAng = a;
    s.lastT = now;
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = c.current;
    s.drag = false;
    s.w = clamp(s.w, -420, 420);
    // A tap (barely moved) jumps to the milestone under the pointer.
    if (s.moved < 3) goTo(Math.round(wrap180(angleOf(e) - s.th) / STEP));
  };
  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: aim.current + 1, ArrowDown: aim.current + 1, ArrowLeft: aim.current - 1, ArrowUp: aim.current - 1, Home: 0, End: STOPS - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    goTo(map[e.key]);
  };

  const cur = items[ms];
  return (
    <section id="journey" className="relative z-[1] mx-auto max-w-page scroll-mt-4 px-6 py-11 md:py-[120px]">
      <p className="kicker m-0 text-gold">{milestones.kicker}</p>
      <h2 className="m-0 mt-[18px] max-w-[620px] font-display text-[clamp(52px,6vw,84px)] font-normal leading-[0.95]">{milestones.title}</h2>
      <div className="mt-14 flex flex-wrap items-center gap-14">
        <div
          ref={dialRef}
          role="slider"
          tabIndex={0}
          aria-label="Milestone dial"
          aria-valuemin={1}
          aria-valuemax={STOPS}
          aria-valuenow={ms + 1}
          aria-valuetext={`${cur.year}: ${cur.title}`}
          onKeyDown={onKey}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => (c.current.drag = false)}
          className="mx-auto max-w-[580px] flex-[1_1_420px] cursor-grab touch-none select-none rounded-full active:cursor-grabbing"
        >
          <svg viewBox="-280 -280 560 560" aria-hidden="true" className="block h-auto w-full">
            <circle r="276" className="fill-graphite" />
            <circle r="264" fill="none" className="stroke-cream" strokeOpacity="0.16" strokeWidth="0.5" />
            <g ref={(el) => (rings.current[0] = el)}>
              <circle r="250" fill="none" className="stroke-cream" strokeOpacity="0.55" strokeWidth="0.6" />
              <path d={dial.minor} className="stroke-cream" strokeOpacity="0.4" strokeWidth="0.5" />
              <path d={dial.major} className="stroke-cream" strokeOpacity="0.85" strokeWidth="0.8" />
              {dial.nums.map((a) => (
                <text key={a} transform={`rotate(${a}) translate(0,-228)`} textAnchor="middle" dominantBaseline="middle" fontSize="8" letterSpacing="1.5" className="fill-muted font-sans">
                  {String(a).padStart(3, "0")}
                </text>
              ))}
            </g>
            <g ref={(el) => (rings.current[1] = el)}>
              <circle r="196" fill="none" className="stroke-gold" strokeWidth="0.8" />
              <circle r="184" fill="none" className="stroke-gold" strokeOpacity="0.3" strokeWidth="0.4" />
              <path d={dial.milTicks} className="stroke-gold" strokeOpacity="0.7" strokeWidth="0.5" />
              {items.map((m, i) => (
                <g key={m.numeral} transform={`rotate(${i * STEP})`}>
                  <circle cy="-196" r="4.5" className="fill-gold" />
                  <text y="-164" textAnchor="middle" fontSize="18" letterSpacing="1" className="fill-cream font-display">
                    {m.numeral}
                  </text>
                </g>
              ))}
            </g>
            <g ref={(el) => (rings.current[2] = el)}>
              <circle r="140" fill="none" className="stroke-cream" strokeOpacity="0.45" strokeWidth="0.5" />
              <path d={dial.inner} className="stroke-cream" strokeOpacity="0.5" strokeWidth="0.5" />
            </g>
            <g ref={(el) => (rings.current[3] = el)}>
              <circle r="96" fill="none" className="stroke-gold" strokeOpacity="0.8" strokeWidth="0.6" />
              <path d={dial.teeth} className="stroke-gold" strokeWidth="2.4" />
            </g>
            <circle r="60" className="fill-panel stroke-gold" strokeOpacity="0.5" strokeWidth="0.5" />
            <text y="0" textAnchor="middle" fontSize="20" letterSpacing="2" className="fill-gold font-display">
              E-CELL
            </text>
            <text y="16" textAnchor="middle" fontSize="7.5" letterSpacing="3" className="fill-muted font-sans">
              KINDLE · CREATE · INCUBATE
            </text>
            <circle ref={glowRef} cy="-196" r="8" fill="none" className="stroke-gold-light" strokeWidth="1" opacity="0" />
            <g ref={needleRef}>
              <path d="M -6 -277 L 6 -277 L 0.7 -202 L -0.7 -202 Z" className="fill-gold" />
              <circle cy="-277" r="3" className="fill-gold-light" />
            </g>
          </svg>
        </div>
        <div aria-live="polite" className="card min-w-0 flex-[1_1_340px] p-6 md:p-10">
          <div className="kicker text-muted">
            MILESTONE {String(ms + 1).padStart(2, "0")} / {String(STOPS).padStart(2, "0")}
          </div>
          <div className="mt-3.5 font-display text-[72px] leading-[0.9] text-gold">{cur.year}</div>
          <h3 className="m-0 mt-4 font-display text-4xl font-normal leading-none">{cur.title}</h3>
          <p className="m-0 mt-3 text-base leading-[1.7] text-muted">{cur.description}</p>
          <div className="mt-7 flex gap-2.5">
            <button type="button" aria-label="Previous milestone" onClick={() => goTo(aim.current - 1)} className="h-[52px] w-[52px] cursor-pointer rounded-full border border-line bg-transparent text-lg text-cream">
              ←
            </button>
            <button type="button" aria-label="Next milestone" onClick={() => goTo(aim.current + 1)} className="h-[52px] w-[52px] cursor-pointer rounded-full border border-gold bg-transparent text-lg text-gold">
              →
            </button>
          </div>
          <p className="m-0 mt-[22px] text-sm text-muted">{milestones.hint}</p>
        </div>
      </div>
    </section>
  );
}
