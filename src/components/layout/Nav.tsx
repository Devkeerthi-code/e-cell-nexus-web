import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { usePageContent } from "@/content";
import { cn } from "@/lib/utils";
import { SmartLink } from "@/components/SmartLink";

// Today in India, as YYYY-MM-DD.
const todayIst = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export function Nav({ overlay }: { overlay: boolean }) {
  const site = usePageContent("site");
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className={cn("z-30 w-full", overlay ? "absolute inset-x-0 top-0" : "relative border-b border-line-soft")}>
      {site.ticker && site.ticker.from <= todayIst() && todayIst() <= site.ticker.until && (
        <p className="m-0 bg-gold px-6 py-2 text-center text-sm font-bold text-graphite on-gold">
          {site.ticker.url ? <SmartLink href={site.ticker.url} className="text-graphite">{site.ticker.text} →</SmartLink> : site.ticker.text}
        </p>
      )}
      <nav aria-label="Main" className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-[18px] px-6 py-7">
        <Link to="/" className="font-display text-[30px] leading-none tracking-[0.04em] no-underline" aria-label="E-Cell RVCE home">
          E-CELL <span className="text-gold">RVCE</span>
        </Link>
        <ul className="m-0 hidden list-none flex-wrap gap-[26px] p-0 text-sm font-medium md:flex">
          {site.nav.map((l) => (
            <li key={l.href}>
              <NavLink
                to={l.href}
                end
                className={({ isActive }) => cn("no-underline", isActive ? "font-bold text-gold" : "text-muted")}
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <NavLink
          to={site.joinCta.href}
          className={({ isActive }) => cn("btn-sm hidden md:inline-flex", isActive ? "btn-cream" : "btn-gold")}
        >
          {site.joinCta.label}
        </NavLink>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-transparent px-4 text-sm font-bold text-cream md:hidden"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      {open && (
        <div id="mobile-menu" className="relative z-10 flex flex-col border-b border-line-soft bg-graphite px-5 pb-5 md:hidden">
          {site.nav.map((l) => (
            <NavLink
              key={l.href}
              to={l.href}
              end
              className={({ isActive }) => cn("block border-t border-line-soft px-1 py-3.5 font-display text-[30px] leading-none no-underline", isActive && "text-gold")}
            >
              {l.label}
            </NavLink>
          ))}
          <Link to={site.joinCta.href} className="btn btn-gold mt-3.5">
            {site.joinCta.label}
          </Link>
        </div>
      )}
    </div>
  );
}
