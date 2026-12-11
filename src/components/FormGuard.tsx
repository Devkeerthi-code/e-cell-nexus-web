import { useEffect, useRef, useState } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

interface TurnstileApi {
  render: (el: HTMLElement, opts: { sitekey: string; theme?: string }) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loader: Promise<void> | null = null;
function loadTurnstile(): Promise<void> {
  loader ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Turnstile failed to load"));
    document.head.appendChild(s);
  });
  return loader;
}

/**
 * Put inside any public form. Adds a honeypot field, the time the form was shown, and the Cloudflare Turnstile
 * check (its widget adds the `cf-turnstile-response` field). submitForm() sends these to the server separately.
 */
export function FormGuard() {
  const box = useRef<HTMLDivElement>(null);
  const [startedAt] = useState(() => String(Date.now()));

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    let id: string | undefined;
    let cancelled = false;
    loadTurnstile()
      .then(() => {
        if (!cancelled && box.current && window.turnstile) id = window.turnstile.render(box.current, { sitekey: SITE_KEY, theme: "dark" });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <input type="hidden" name="startedAt" value={startedAt} />
      {SITE_KEY && <div ref={box} className="col-span-full min-h-[65px]" />}
    </>
  );
}
