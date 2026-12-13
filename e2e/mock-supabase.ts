import type { Page } from "@playwright/test";
import { createMockBackend, IDENTITIES, type Role } from "./mock-backend";

/** Serves the in-memory backend through Playwright's network interception, signed in at aal2. */
export const SUPABASE = "https://e2e.supabase.co";

export async function mockSupabase(page: Page, role: Role, scopes?: string[]) {
  const backend = createMockBackend({ ...IDENTITIES[role], ...(scopes ? { scopes } : {}) });

  // Hermetic: no real network for fonts.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  // Top window only: embedded frames (e.g. a blocked Instagram embed) have no storage access.
  await page.addInitScript((s) => globalThis === (globalThis as unknown as { top: unknown }).top && localStorage.setItem("sb-e2e-auth-token", JSON.stringify(s)), backend.session());

  await page.route(`${SUPABASE}/**`, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    }
    const raw = req.postData();
    let body: unknown = raw;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      /* multipart or plain text */
    }
    const res = backend.handle({ method: req.method(), url: new URL(req.url()), accept: req.headers()["accept"] ?? "", body });
    if (!res) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ message: `unmocked ${req.url()}` }) });
    return route.fulfill({ status: res.status, contentType: res.contentType ?? "application/json", body: res.body === undefined ? "" : JSON.stringify(res.body) });
  });
  return backend.state;
}
