import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import type { HomeContent } from "@/content/schema";
import { clamp, useFrame, useInView, usePageVisible, useReducedMotion } from "@/lib/motion";
import { SmartImage } from "@/components/SmartImage";

const GAP = 28;

export function Maglev({ startups }: { startups: HomeContent["startups"] }) {
  const items = startups.items;
  const N = items.length;
  const rail = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const reduced = useReducedMotion();
  const inView = useInView(rail, "100px");
  const visible = usePageVisible();
  const m = useRef({ x: 0, v: 0, drag: false, sx: 0, x0: 0, lpx: 0, lt: 0, W: 1232, cw: 340, dirty: true });
  const pitch = () => m.current.cw + GAP;

  const render = useCallback(() => {
    const s = m.current;
    const p = s.cw + GAP;
    if (track.current) {
      track.current.style.left = `${s.W / 2 - s.cw / 2}px`;
      track.current.style.transform = `translate3d(${s.x.toFixed(2)}px,0,0)`;
    }
    let near = 0;
    let nd = Infinity;
    cards.current.forEach((el, i) => {
      if (!el) return;
      const d = s.x + i * p;
      const f = Math.exp(-Math.pow(d / (p * 0.55), 2));
      if (Math.abs(d) < nd) {
        nd = Math.abs(d);
        near = i;
      }
      el.style.transform = `translate3d(0,${(-12 * f).toFixed(2)}px,0)`;
      // Cards away from the rail centre fade, but never below text contrast (WCAG AA).
      el.style.opacity = (0.72 + 0.28 * f).toFixed(3);
      el.style.boxShadow = `0 44px 46px -30px rgb(var(--c-gold) / ${(0.42 * f).toFixed(3)}), 0 0 0 1px rgb(var(--c-gold) / ${(0.35 * f).toFixed(3)})`;
    });
    if (near !== activeRef.current) {
      activeRef.current = near;
      setActive(near);
    }
  }, []);

  // Card width follows the rail width; keep the current card centred across resizes.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const layout = () => {
      const s = m.current;
      const idx = Math.round(-s.x / (s.cw + GAP));
      s.W = el.clientWidth || 1232;
      s.cw = Math.min(340, s.W - 72);
      for (const c of cards.current) if (c) c.style.width = `${s.cw}px`;
      s.x = -clamp(idx, 0, N - 1) * (s.cw + GAP);
      render();
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    return () => ro.disconnect();
  }, [N, render]);

  useFrame(
    (dt) => {
      const s = m.current;
      const p = pitch();
      if (!s.drag) {
        const h = dt / 2;
        for (let k = 0; k < 2; k++) {
          const i = clamp(Math.round(-s.x / p), 0, N - 1);
          const d = s.x + i * p;
          // Magnetic well at each card; eddy-current damping strongest near the well.
          const kk = 14 * Math.exp(-Math.pow(d / (p * 0.18), 2));
          const cc = 0.2 + 10 * Math.exp(-Math.pow(d / (p * 0.28), 2));
          let a = -kk * d - cc * s.v;
          if (s.x > 40) a += -30 * (s.x - 40) - 12 * s.v;
          const lo = -(N - 1) * p - 40;
          if (s.x < lo) a += -30 * (s.x - lo) - 12 * s.v;
          s.v += a * h;
          s.x += s.v * h;
        }
        if (Math.abs(s.v) > 0.05) s.dirty = true;
      }
      if (s.dirty) {
        render();
        s.dirty = false;
      }
    },
    inView && visible && !reduced,
  );

  const go = (dir: number) => {
    const s = m.current;
    const n = clamp(activeRef.current + dir, 0, N - 1);
    if (reduced) {
      s.x = -n * pitch();
      s.v = 0;
      render();
      return;
    }
    s.v += n === activeRef.current ? -dir * 300 : -dir * 1550;
    s.dirty = true;
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = m.current;
    Object.assign(s, { drag: true, sx: e.clientX, x0: s.x, lpx: e.clientX, lt: performance.now(), v: 0 });
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (!s.drag) return;
    const now = performance.now();
    const dt = Math.max(0.008, (now - s.lt) / 1000);
    s.x = s.x0 + (e.clientX - s.sx);
    s.v = 0.65 * s.v + 0.35 * ((e.clientX - s.lpx) / dt);
    s.lpx = e.clientX;
    s.lt = now;
    s.dirty = true;
  };
  const onUp = () => {
    const s = m.current;
    if (!s.drag) return;
    s.drag = false;
    s.v = clamp(s.v, -4500, 4500);
  };

  const arrow = "h-[52px] w-[52px] cursor-pointer rounded-full border bg-graphite text-lg disabled:cursor-default disabled:opacity-40";
  return (
    <section id="startups" aria-roledescription="carousel" aria-label={startups.title} className="relative z-[1] py-11 md:py-[120px]">
      <div className="mx-auto flex max-w-page flex-wrap items-end justify-between gap-6 px-6">
        <div>
          <p className="kicker m-0 text-gold">{startups.kicker}</p>
          <h2 className="m-0 mt-[18px] font-display text-[clamp(52px,6vw,84px)] font-normal leading-[0.95]">{startups.title}</h2>
        </div>
        <div className="flex items-center gap-3.5">
          <span className="kicker text-muted" aria-live="polite">
            {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
          </span>
          <button type="button" aria-label="Previous startup" disabled={active === 0} onClick={() => go(-1)} className={`${arrow} border-line text-cream`}>
            ←
          </button>
          <button type="button" aria-label="Next startup" disabled={active === N - 1} onClick={() => go(1)} className={`${arrow} border-gold text-gold`}>
            →
          </button>
        </div>
      </div>
      <div
        ref={rail}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="relative mt-14 h-[470px] cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing"
      >
        <div aria-hidden="true" className="absolute inset-x-0 bottom-16 h-1.5 bg-gold shadow-[0_0_30px_rgb(var(--c-gold)/0.2)]" />
        <div aria-hidden="true" className="absolute bottom-[50px] left-1/2 -ml-px h-[34px] w-px bg-cream" />
        <ul ref={track} className="absolute top-6 m-0 flex list-none gap-7 p-0 will-change-transform" style={{ left: "calc(50% - 170px)" }}>
          {items.map((s, i) => (
            <li
              key={`${s.name}-${i}`}
              ref={(el) => (cards.current[i] = el)}
              aria-current={i === active ? "true" : undefined}
              className="flex h-[330px] w-[340px] flex-none flex-col gap-3 rounded-3xl border border-line bg-panel p-7 will-change-transform"
            >
              <div className="flex items-center justify-between gap-3">
                <SmartImage media={s.media} variant="square" alt={s.media?.alt || ""} fallback={{ kind: "wordmark", name: s.name.slice(0, 2) }} sizes="46px" className="!w-[46px] flex-none rounded-xl border border-line" />
                <span className="rounded-full border border-line bg-graphite px-3 py-1.5 text-xs font-bold">{s.sector}</span>
              </div>
              <h3 className="m-0 mt-2 break-words font-display text-[38px] font-normal leading-none">{s.name}</h3>
              <p className="m-0 text-[15px] leading-[1.55] text-muted">{s.blurb}</p>
              <div className="mt-auto flex items-end justify-between border-t border-line pt-3.5">
                <div>
                  <div className="text-xs font-bold tracking-[0.1em] text-muted">{startups.metaLabel}</div>
                  <div className="mt-1 text-sm">{s.founded}</div>
                </div>
                <div className="font-display text-[28px] leading-none text-gold">{s.stat}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
