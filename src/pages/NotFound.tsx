import { Link, useLocation } from "react-router-dom";
import { usePageContent } from "@/content";
import { usePageMeta } from "@/lib/usePageMeta";
import { ErrorScreen } from "@/components/ErrorScreen";

export default function NotFound() {
  const { notFound, nav, joinCta } = usePageContent("site");
  const { pathname } = useLocation();
  usePageMeta(notFound.meta);
  return (
    <ErrorScreen code="404" kicker={notFound.kicker} title={notFound.title} text={notFound.text}>
      <p className="m-0 mt-3 text-sm text-dim">
        No page at <code className="break-all text-muted">{pathname}</code>
      </p>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link to={notFound.cta.href} className="btn btn-gold">
          {notFound.cta.label}
        </Link>
        <Link to={joinCta.href} className="btn btn-outline">
          {joinCta.label}
        </Link>
      </div>
      <nav aria-label="Popular pages" className="mt-14 max-w-[640px]">
        <h2 className="kicker m-0 text-dim">OR TRY ONE OF THESE</h2>
        <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-x-6 p-0 sm:grid-cols-3">
          {nav
            .filter((l) => l.href !== "/")
            .map((l) => (
              <li key={l.href} className="border-t border-line-soft">
                <Link to={l.href} className="flex items-center justify-between py-3.5 font-medium no-underline hover:text-gold">
                  {l.label} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </ErrorScreen>
  );
}
