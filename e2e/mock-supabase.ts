import type { Page, Route } from "@playwright/test";

/** In-memory stand-in for the Supabase project, served through Playwright's network interception. */
export const SUPABASE = "https://e2e.supabase.co";

type Role = "convener" | "editor";

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");

function jwt(userId: string, sessionId: string, totpAt: number) {
  const now = Math.floor(Date.now() / 1000);
  // Unsigned: the client only decodes claims for display; the real server verifies signatures.
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({
    sub: userId,
    aud: "authenticated",
    role: "authenticated",
    exp: now + 3600,
    iat: now,
    aal: "aal2",
    session_id: sessionId,
    amr: [
      { method: "oauth", timestamp: now - 60 },
      { method: "totp", timestamp: totpAt },
    ],
  })}.sig`;
}

export interface MockState {
  role: Role;
  versions: { id: string; page: string; version: number; summary: string; created_at: string; published_by: string; approved_by: string | null; restored_from: number | null; hash: string; content: unknown }[];
  live: Record<string, string>;
  drafts: Record<string, { content: unknown; base_version: number; updated_at: string }>;
  reviews: { id: string; page: string; summary: string; base_version: number; requested_by: string; created_at: string; content: unknown; status: string }[];
  calls: { fn: string; body: unknown }[];
  stepUps: number;
}

export async function mockSupabase(page: Page, role: Role, scopes: string[] = []): Promise<MockState> {
  const userId = "00000000-0000-4000-8000-000000000001";
  const opId = "00000000-0000-4000-8000-0000000000aa";
  const email = role === "convener" ? "ecell@rvce.edu.in" : "marketing.placeholder@rvce.edu.in";
  const name = role === "convener" ? "Test Convener" : "Test Editor";
  const user = {
    id: userId,
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: new Date().toISOString(),
    app_metadata: { provider: "google" },
    user_metadata: {},
    factors: [{ id: "factor-1", factor_type: "totp", status: "verified", friendly_name: "Authenticator app", created_at: "", updated_at: "" }],
    created_at: "",
  };
  const session = (totpAt = Math.floor(Date.now() / 1000)) => ({
    access_token: jwt(userId, "11111111-1111-4111-8111-111111111111", totpAt),
    refresh_token: "refresh-e2e",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  });

  const state: MockState = { role, versions: [], live: {}, drafts: {}, reviews: [], calls: [], stepUps: 0 };
  let seq = 0;

  // Hermetic: no real network for fonts.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await page.addInitScript((s) => localStorage.setItem("sb-e2e-auth-token", JSON.stringify(s)), session());

  const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  const fnError = (route: Route, status: number, code: string, message: string, extra: Record<string, unknown> = {}) =>
    json(route, { error: { code, message, ...extra } }, status);

  const publish = (pageId: string, content: unknown, extra: Partial<MockState["versions"][number]> = {}) => {
    const version = state.versions.filter((v) => v.page === pageId).length + 1;
    const v = {
      id: `v-${pageId}-${version}`,
      page: pageId,
      version,
      summary: `Published ${pageId}`,
      created_at: new Date().toISOString(),
      published_by: opId,
      approved_by: null,
      restored_from: null,
      hash: `${(++seq).toString(16).padStart(4, "0")}e2e0fingerprint0000000000000000`,
      content,
      ...extra,
    };
    state.versions.push(v);
    state.live[pageId] = v.id;
    delete state.drafts[pageId];
    return v;
  };

  await page.route(`${SUPABASE}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    const body = req.postData() ? (() => { try { return JSON.parse(req.postData()!); } catch { return req.postData(); } })() : null;
    const eq = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, "");
    const wantsObject = (req.headers()["accept"] ?? "").includes("vnd.pgrst.object");
    const rows = (list: unknown[]) => (wantsObject ? (list[0] ? json(route, list[0]) : json(route, { code: "PGRST116", message: "no rows" }, 406)) : json(route, list));

    // ---- auth
    if (path === "/auth/v1/user") return json(route, user);
    if (/\/auth\/v1\/factors\/[^/]+\/challenge$/.test(path)) return json(route, { id: "challenge-1", type: "totp", expires_at: Math.floor(Date.now() / 1000) + 300 });
    if (/\/auth\/v1\/factors\/[^/]+\/verify$/.test(path)) {
      if (body?.code !== "123456") return json(route, { code: "mfa_verification_rejected", msg: "wrong_code:That code didn’t match. 4 tries left.", message: "wrong_code:That code didn’t match. 4 tries left." }, 422);
      state.stepUps++;
      return json(route, session());
    }
    if (path === "/auth/v1/logout") return route.fulfill({ status: 204 });
    if (path === "/auth/v1/token") return json(route, session());

    // ---- reads
    if (path === "/rest/v1/rpc/my_operator") {
      return json(route, { id: opId, name, email, role, scopes, status: "active", lockedUntil: null, settings: { freeze: false, idleTimeoutMinutes: 30, requirePasskeyForConveners: false } });
    }
    if (path === "/rest/v1/rpc/admin_overview") {
      return json(route, {
        me: opId,
        operators: [
          { id: opId, name, email, role: "convener", scopes: [], status: "active", lastSignIn: new Date().toISOString(), mfa: true },
          { id: "op-2", name: "[Co-convener]", email: "co-convener.placeholder@rvce.edu.in", role: "convener", scopes: [], status: "invited", lastSignIn: null, mfa: false },
        ],
        requests: [{ id: "req-1", kind: "invite", email: "new.head@rvce.edu.in", role: "editor", scopes: ["faq"], by: name, mine: true, at: new Date().toISOString() }],
        reviews: [],
        sessions: [{ id: "s1", operator: name, operatorId: opId, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/130", ip: "127.0.0.1", createdAt: new Date().toISOString(), lastActive: new Date().toISOString(), here: true }],
        settings: { freeze: false, idle_timeout_minutes: 30, require_passkey_for_conveners: false },
        log: [{ id: 1, at: new Date().toISOString(), actor_email: email, action: "signin", target: null, ip: "127.0.0.1", hash: "abcdef0123456789" }],
      });
    }
    if (path === "/rest/v1/page_versions") {
      const id = eq("id");
      const pageId = eq("page");
      const list = state.versions.filter((v) => (!id || v.id === id) && (!pageId || v.page === pageId)).sort((a, b) => b.version - a.version);
      return rows(list);
    }
    if (path === "/rest/v1/live_pages") {
      const pageId = eq("page")!;
      return rows(state.live[pageId] ? [{ version_id: state.live[pageId] }] : []);
    }
    if (path === "/rest/v1/page_drafts") {
      const pageId = eq("page");
      if (pageId) return rows(state.drafts[pageId] ? [state.drafts[pageId]] : []);
      return rows(Object.keys(state.drafts).map((p) => ({ page: p })));
    }
    if (path === "/rest/v1/review_requests") return rows(state.reviews.filter((r) => r.page === eq("page") && r.status === "pending"));
    if (path === "/rest/v1/edit_locks") return rows([]);
    if (path === "/rest/v1/form_submissions") return rows([{ id: "f1", form: "member", data: { name: "=cmd", email: "a@rvce.edu.in" }, created_at: new Date().toISOString() }]);
    if (path === "/rest/v1/newsletter_subscribers") return rows([]);
    if (path === "/rest/v1/operators") return rows([{ id: opId, name }]);

    // ---- Edge Functions
    const fn = path.match(/^\/functions\/v1\/([a-z-]+)/)?.[1];
    if (fn) {
      state.calls.push({ fn, body });
      switch (fn) {
        case "edit-lock":
          return json(route, { ok: true, mine: true, holder: name, holderId: opId });
        case "save-draft":
          state.drafts[body.page] = { content: body.content, base_version: body.base_version, updated_at: new Date().toISOString() };
          return json(route, { ok: true, saved: true, issues: [] });
        case "publish": {
          if (role !== "convener") return fnError(route, 403, "forbidden", "Only conveners can publish.");
          const liveVersion = state.versions.filter((v) => v.page === body.page).length;
          if (body.base_version !== liveVersion) {
            return fnError(route, 409, "conflict", "The live page changed.", { liveVersion, publishedBy: name, publishedAt: new Date().toISOString() });
          }
          const v = publish(body.page, body.content);
          return json(route, { ok: true, version: v.version, id: v.id, hash: v.hash });
        }
        case "rewind": {
          const src = state.versions.find((v) => v.page === body.page && v.version === body.version);
          if (!src) return fnError(route, 404, "not_found", "That version doesn't exist.");
          const v = publish(body.page, src.content, { restored_from: src.version, summary: `Restored v${src.version}` });
          return json(route, { ok: true, version: v.version, id: v.id });
        }
        case "submit-for-review":
          state.reviews.push({ id: `r-${++seq}`, page: body.page, summary: "Changes", base_version: body.base_version, requested_by: opId, created_at: new Date().toISOString(), content: body.content, status: "pending" });
          return json(route, { ok: true, id: `r-${seq}` });
        case "request-access":
          return json(route, { ok: true, id: "req-2" });
        default:
          return json(route, { ok: true });
      }
    }
    return json(route, { message: `unmocked ${method} ${path}` }, 404);
  });
  return state;
}
