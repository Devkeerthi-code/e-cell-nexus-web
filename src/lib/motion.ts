import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const wrap180 = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** A damped spring: x chases t. */
export type Spring = { x: number; v: number; t: number; k: number; c: number };
export const spring = (k: number, c: number, x = 0): Spring => ({ x, v: 0, t: x, k, c });
export function stepSpring(s: Spring, dt: number) {
  s.v += (-s.k * (s.x - s.t) - s.c * s.v) * dt;
  s.x += s.v * dt;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia?.(REDUCED);
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
}
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReduced, () => !!window.matchMedia?.(REDUCED).matches, () => false);
}

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}
export function usePageVisible(): boolean {
  return useSyncExternalStore(subscribeVisibility, () => document.visibilityState !== "hidden", () => true);
}

export function useInView(ref: RefObject<Element>, rootMargin = "0px"): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin, threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

/** Runs step(dt, elapsed) every animation frame while `active`. dt is in seconds and capped so a stall never explodes the physics. */
export function useFrame(step: (dt: number, elapsed: number) => void, active: boolean) {
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;
      stepRef.current(dt, elapsed);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

/** True when an element's animation should run: on screen, tab visible, and motion allowed. */
export function useShouldAnimate(ref: RefObject<Element>, rootMargin?: string): boolean {
  const inView = useInView(ref, rootMargin);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  return inView && visible && !reduced;
}
