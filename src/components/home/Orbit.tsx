import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import type { HomeContent } from "@/content/schema";
import { clamp, useFrame, useInView, usePageVisible, useReducedMotion, wrap180 } from "@/lib/motion";

type Geom = { W: number; H: number; mob: boolean; cw: number; ch: number; hub: number; rx: number; ry: number; cx: number; cy: number };

function geometry(W: number): Geom {
  const mob = W < 700;
  const cw = mob ? 136 : 220;
  const ch = mob ? 96 : 120;
  const rx = mob ? Math.max(70, W / 2 - cw / 2 - 6) : Math.min(W, 880) / 2 - cw / 2 - 10;
  const ry = mob ? rx * 2.3 : rx;
  const H = Math.round(2 * ry + ch + 100);
  return { W, H, mob, cw, ch, hub: mob ? 194 : 210, rx, ry, cx: W / 2, cy: H / 2 };
}

const IDLE_SPEED = 7; // deg/s

export function Orbit({ team }: { team: HomeContent["team"] }) {
  const items = team.items;
  const N = items.length;
  const box = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGEllipseElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const spokes = useRef<(SVGPathElement | null)[]>([]);
  const reduced = useReducedMotion();
  const inView = useInView(box, "100px");
  const visible = usePageVisible();
  const o = useRef({ th: 0, w: IDLE_SPEED, drag: false, hover: false, lastAng: 0, lastT: 0, g: geometry(1232) });

  const render = useCallback(() => {
    const { th, g } = o.current;
    for (let i = 0; i < N; i++) {
      const a = ((i * 360) / N + th) * (Math.PI / 180);
      const px = g.cx + g.rx * Math.sin(a);
      const py = g.cy - g.ry * Math.cos(a);
      const el = cards.current[i];
      if (el) el.style.transform = `translate3d(${(px - g.cw / 2).toFixed(2)}px,${(py - g.ch / 2).toFixed(2)}px,0)`;
      const sp = spokes.current[i];
      if (sp) {
        const dx = px - g.cx, dy = py - g.cy;
        const l = Math.hypot(dx, dy) || 1;
        const r0 = (g.mob ? 120 : g.hub) / 2 + 12;
        sp.setAttribute("d", `M${(g.cx + (dx / l) * r0).toFixed(1)} ${(g.cy + (dy / l) * r0).toFixed(1)}L${px.toFixed(1)} ${py.toFixed(1)}`);
      }
    }
  }, [N]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const layout = () => {
      const g = geometry(el.clientWidth || 1232);
      o.current.g = g;
      el.style.height = `${g.H}px`;
      ring.current?.setAttribute("cx", String(g.cx));
      ring.current?.setAttribute("cy", String(g.cy));
      ring.current?.setAttribute("rx", String(g.rx));
      ring.current?.setAttribute("ry", String(g.ry));
      if (hub.current) {
        const hs = hub.current.style;
        hs.width = hs.height = `${g.hub}px`;
        hs.margin = `${-g.hub / 2}px 0 0 ${-g.hub / 2}px`;
        hs.transform = g.mob ? "scale(0.62)" : "none";
      }
      for (const c of cards.current) {
        if (!c) continue;
        c.style.width = `${g.cw}px`;
        c.style.height = `${g.ch}px`;
        c.style.padding = g.mob ? "10px 12px" : "18px 20px";
      }
      render();
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    return () => ro.disconnect();
  }, [render]);

  useFrame(
    (dt) => {
      const s = o.current;
      if (!s.drag) {
        const target = s.hover ? 0 : IDLE_SPEED;
        s.w += (target - s.w) * (1 - Math.exp(-dt * (s.hover ? 2.4 : 0.8)));
        s.th += s.w * dt;
      }
      render();
    },
    inView && visible && !reduced,
  );

  const angle = (e: PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    const g = o.current.g;
    if (!r) return 0;
    return (Math.atan2((e.clientX - r.left - g.cx) / g.rx, -(e.clientY - r.top - g.cy) / g.ry) * 180) / Math.PI;
  };

  return (
    <section id="team" className="relative z-[1] mx-auto max-w-page scroll-mt-4 px-6 py-11 md:py-[120px]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="kicker m-0 text-gold">{team.kicker}</p>
          <h2 className="m-0 mt-[18px] font-display text-[clamp(52px,6vw,84px)] font-normal leading-[0.95]">{team.title}</h2>
        </div>
        <p className="m-0 max-w-[360px] text-base leading-relaxed text-muted">{team.description}</p>
      </div>
      <div
        ref={box}
        onPointerDown={(e) => {
          if (reduced || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          Object.assign(o.current, { drag: true, lastAng: angle(e), lastT: performance.now() });
        }}
        onPointerMove={(e) => {
          const s = o.current;
          if (!s.drag) return;
          const a = angle(e);
          const now = performance.now();
          const d = wrap180(a - s.lastAng);
          s.th += d;
          s.w = 0.6 * s.w + 0.4 * (d / Math.max(0.008, (now - s.lastT) / 1000));
          s.lastAng = a;
          s.lastT = now;
        }}
        onPointerUp={() => {
          o.current.drag = false;
          o.current.w = clamp(o.current.w, -360, 360);
        }}
        onPointerCancel={() => {
          o.current.drag = false;
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") o.current.hover = true;
        }}
        onPointerLeave={() => {
          o.current.hover = false;
        }}
        className="relative mt-10 h-[860px] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          <ellipse ref={ring} fill="none" className="stroke-line" strokeWidth="1" strokeDasharray="2 6" />
          {items.map((t, i) => (
            <path key={t.name} ref={(el) => (spokes.current[i] = el)} fill="none" className="stroke-gold" strokeOpacity="0.75" strokeWidth="0.5" />
          ))}
        </svg>
        <div
          ref={hub}
          className="absolute left-1/2 top-1/2 -ml-[105px] -mt-[105px] flex h-[210px] w-[210px] flex-col items-center justify-center rounded-full border border-gold bg-panel text-center shadow-[0_0_0_10px_rgb(var(--c-graphite)),0_0_0_11px_rgb(var(--c-line))]"
        >
          <div className="font-display text-[52px] leading-[0.9]">{team.hubTitle}</div>
          <div className="font-display text-[52px] leading-[0.9] text-gold">{team.hubAccent}</div>
          <div className="mt-2 text-[11px] font-bold tracking-kicker text-muted">{team.hubCaption}</div>
        </div>
        <ul className="m-0 list-none p-0">
          {items.map((t, i) => (
            <li
              key={t.name}
              ref={(el) => (cards.current[i] = el)}
              className="absolute left-0 top-0 box-border flex h-[120px] w-[220px] flex-col justify-center overflow-hidden rounded-[20px] border border-line bg-panel px-5 py-[18px] shadow-[0_24px_40px_-24px_rgb(0_0_0/0.9)] will-change-transform"
            >
              <div className="break-words font-display text-[18px] leading-none md:text-[26px]">{t.name}</div>
              <div className="mt-1 text-[11px] font-bold tracking-[0.12em] text-gold">{t.role}</div>
              <div className="mt-2 hidden text-[13px] text-muted md:block">{t.blurb}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
