import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import { clamp } from "./motion";

type TiltState = { rx: number; ry: number; wx: number; wy: number; tx: number; ty: number; raf: number; last: number };

/** Writes rotation plus the specular sheen and gold edge-light CSS variables for a tilted card. */
function render(el: HTMLElement, rxDeg: number, ryDeg: number) {
  const rx = (rxDeg * Math.PI) / 180;
  const ry = (ryDeg * Math.PI) / 180;
  const nx = Math.sin(ry) * Math.cos(rx);
  const ny = -Math.sin(rx);
  const nz = Math.cos(rx) * Math.cos(ry);
  const [Lx, Ly, Lz] = [-0.35, -0.55, 0.758];
  let [Hx, Hy, Hz] = [Lx, Ly, Lz + 1];
  const hl = Math.hypot(Hx, Hy, Hz);
  Hx /= hl;
  Hy /= hl;
  Hz /= hl;
  const spec = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 48);
  const ndl = nx * Lx + ny * Ly + nz * Lz;
  const proj = (-Lx + 2 * ndl * nx) * 0.82 + (-Ly + 2 * ndl * ny) * 0.57;
  const edge = (ex: number, ey: number, ez: number) => {
    const x = ex + nx, y = ey + ny, z = ez + nz - 1;
    const l = Math.hypot(x, y, z) || 1;
    return 0.05 + 0.9 * Math.pow(Math.max(0, (x * Hx + y * Hy + z * Hz) / l), 10);
  };
  const s = el.style;
  s.transform = `perspective(1100px) rotateX(${rxDeg.toFixed(3)}deg) rotateY(${ryDeg.toFixed(3)}deg)`;
  s.setProperty("--gp", `${(20 + (0.6 - proj) * 320).toFixed(1)}%`);
  s.setProperty("--ga", clamp(0.06 + spec * 0.4 + (1 - nz) * 6, 0, 0.55).toFixed(3));
  s.setProperty("--et", edge(0, -0.707, 0.707).toFixed(3));
  s.setProperty("--eb", edge(0, 0.707, 0.707).toFixed(3));
  s.setProperty("--el", edge(-0.707, 0, 0.707).toFixed(3));
  s.setProperty("--er", edge(0.707, 0, 0.707).toFixed(3));
}

/**
 * Spring-damped tilt toward the pointer. The frame loop only runs while the card is moving,
 * so a wall of idle cards costs nothing. Disabled when `enabled` is false (reduced motion).
 */
export function useTilt<T extends HTMLElement>(maxDeg: number, inertia: number, enabled: boolean) {
  const ref = useRef<T>(null);
  const st = useRef<TiltState>({ rx: 0, ry: 0, wx: 0, wy: 0, tx: 0, ty: 0, raf: 0, last: 0 });

  const tick = useCallback(
    (now: number) => {
      const s = st.current;
      const el = ref.current;
      const dt = Math.min(0.033, Math.max(0, (now - s.last) / 1000));
      s.last = now;
      const K = 70, C = 2 * 0.95 * Math.sqrt(K * inertia);
      s.wx += ((K * (s.tx - s.rx) - C * s.wx) / inertia) * dt;
      s.rx += s.wx * dt;
      s.wy += ((K * (s.ty - s.ry) - C * s.wy) / inertia) * dt;
      s.ry += s.wy * dt;
      if (el) render(el, s.rx, s.ry);
      const settled = Math.abs(s.rx - s.tx) < 0.005 && Math.abs(s.ry - s.ty) < 0.005 && Math.abs(s.wx) < 0.01 && Math.abs(s.wy) < 0.01;
      s.raf = settled ? 0 : requestAnimationFrame(tick);
    },
    [inertia],
  );

  const kick = useCallback(() => {
    const s = st.current;
    if (s.raf) return;
    s.last = performance.now();
    s.raf = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    if (ref.current) render(ref.current, 0, 0);
    const s = st.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent<T>) => {
      const el = ref.current;
      if (!enabled || !el || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width, 0, 1);
      const py = clamp((e.clientY - r.top) / r.height, 0, 1);
      st.current.ty = (px - 0.5) * 2 * maxDeg;
      st.current.tx = -(py - 0.5) * 2 * maxDeg * 0.8;
      kick();
    },
    [enabled, maxDeg, kick],
  );

  const onPointerLeave = useCallback(() => {
    if (!enabled) return;
    st.current.tx = 0;
    st.current.ty = 0;
    kick();
  }, [enabled, kick]);

  return { ref, onPointerMove, onPointerLeave };
}
