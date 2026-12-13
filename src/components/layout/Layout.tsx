import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Nav } from "./Nav";
import { Footer } from "./Footer";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ToastProvider } from "@/components/Toast";

/** Shared shell for every route: nav, page, footer and the credit line. */
export default function Layout() {
  const { pathname, hash } = useLocation();

  // The router does not scroll on navigation: go to the #hash target if there is one, else to the top.
  useEffect(() => {
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <ToastProvider>
    <div className="relative flex min-h-screen flex-col">
      <a
        href="#main"
        className="btn-sm btn-gold absolute left-4 top-4 z-50 -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Nav overlay={pathname === "/"} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {/* A page crash keeps the nav and footer; navigating away clears it. */}
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
    </ToastProvider>
  );
}
