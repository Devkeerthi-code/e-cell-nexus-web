import { usePageContent } from "@/content";
import { SmartLink } from "@/components/SmartLink";
import { useToast } from "@/components/Toast";
import { copyText } from "@/lib/clipboard";

export function Footer() {
  const site = usePageContent("site");
  const toast = useToast();
  const socials = [
    { label: "Instagram", href: site.socials.instagram },
    { label: "LinkedIn", href: site.socials.linkedin },
    { label: "X", href: site.socials.x },
    { label: "Facebook", href: site.socials.facebook },
    { label: "YouTube", href: site.socials.youtube },
  ].filter((s): s is { label: string; href: string } => !!s.href);

  return (
    <>
      <footer className="relative z-[1] border-t border-line-soft bg-graphite">
        <div className="mx-auto grid max-w-page grid-cols-2 gap-6 px-6 pb-8 pt-11 text-[15px] md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] md:gap-9 md:pt-16">
          <div className="col-span-2 md:col-span-1">
            <div className="font-display text-[34px] leading-none">
              E-CELL <span className="text-gold">RVCE</span>
            </div>
            <address className="m-0 mt-2.5 not-italic leading-relaxed text-muted">
              {site.address.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <span className="block">{site.facultyCoordinator}</span>
            </address>
            <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <a href={`mailto:${site.email}`} className="text-gold">
                {site.email}
              </a>
              <button
                type="button"
                onClick={async () => toast((await copyText(site.email)) ? { text: `Copied ${site.email}` } : { text: "Couldn't copy — select the address instead.", tone: "error" })}
                className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-sm text-muted underline active:text-cream"
                aria-label={`Copy ${site.email}`}
              >
                Copy
              </button>
            </span>
          </div>
          {site.footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2.5">
              <div className="kicker text-gold">{col.title.toUpperCase()}</div>
              {col.links.map((l) => (
                <SmartLink key={l.href} href={l.href} className="no-underline">
                  {l.label}
                </SmartLink>
              ))}
            </nav>
          ))}
          <nav aria-label="Social" className="flex flex-col gap-2.5">
            <div className="kicker text-gold">FOLLOW</div>
            {socials.map((s) => (
              <SmartLink key={s.label} href={s.href} className="no-underline">
                {s.label}
              </SmartLink>
            ))}
          </nav>
        </div>
        <div className="mx-auto max-w-page border-t border-line-soft p-6 text-sm text-dim">{site.copyright}</div>
      </footer>
      <p data-credit className="m-0 bg-graphite px-4 pb-2.5 pt-3.5 text-center text-[9px] tracking-[0.12em] text-ghost">{site.credit}</p>
    </>
  );
}
