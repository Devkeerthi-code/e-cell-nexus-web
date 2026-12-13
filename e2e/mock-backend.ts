// In-memory stand-in for the Supabase project: Auth, the REST reads the app makes, and the Edge Functions.
// Used by the Playwright tests (e2e/mock-supabase.ts) and by the local demo server (scripts/demo-server.ts).
// It is NOT a security boundary: it trusts the client and checks nothing a real attacker couldn't fake.

import { createHash } from "node:crypto";
import { canonicalSource, instagramShortcode } from "../supabase/functions/_shared/media.ts";
import type { MediaSource } from "../supabase/functions/_shared/content-schema.ts";

export type Role = "convener" | "editor";

export interface MockRequest {
  method: string;
  url: URL;
  accept: string;
  body: unknown;
}
export interface MockResponse {
  status: number;
  body?: unknown;
  contentType?: string;
  headers?: Record<string, string>;
}

interface Version {
  id: string;
  page: string;
  version: number;
  summary: string;
  created_at: string;
  published_by: string;
  approved_by: string | null;
  restored_from: number | null;
  hash: string;
  content: unknown;
}

export interface Identity {
  role: Role;
  scopes: string[];
  name: string;
  email: string;
}

export const IDENTITIES: Record<"convener" | "editor", Identity> = {
  convener: { role: "convener", scopes: [], name: "Test Convener", email: "ecell@rvce.edu.in" },
  editor: { role: "editor", scopes: ["kit", "faq"], name: "Test Editor", email: "marketing.placeholder@rvce.edu.in" },
};

const USER_ID = "00000000-0000-4000-8000-000000000001";
const OP_ID = "00000000-0000-4000-8000-0000000000aa";
const OTHER_ID = "00000000-0000-4000-8000-0000000000bb";
const SESSION_ID = "11111111-1111-4111-8111-111111111111";
export const DEMO_CODE = "123456";

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const nowS = () => Math.floor(Date.now() / 1000);
const iso = (minutesAgo = 0) => new Date(Date.now() - minutesAgo * 60_000).toISOString();

export function createMockBackend(initial: Identity) {
  let me = initial;
  let aal: "aal1" | "aal2" = "aal2";
  let totpAt = nowS();
  let seq = 0;
  const versions: Version[] = [];
  const live: Record<string, string> = {};
  const drafts: Record<string, { content: unknown; base_version: number; updated_at: string }> = {};
  const reviews: { id: string; page: string; summary: string; base_version: number; requested_by: string; created_at: string; content: unknown; status: string }[] = [];
  const requests = [{ id: "req-1", kind: "invite", email: "new.head@rvce.edu.in", role: "editor", scopes: ["faq"], by: "[Co-convener]", requested_by: OTHER_ID, at: iso(42), status: "pending" }];
  const submissions: { id: string; form: string; data: Record<string, string>; created_at: string }[] = [];
  const subscribers: { email: string; created_at: string }[] = [];
  const settings = { freeze: false, idle_timeout_minutes: 30, require_passkey_for_conveners: false };
  const log: { id: number; at: string; actor_email: string | null; action: string; target: string | null; ip: string | null; hash: string }[] = [];
  const calls: { fn: string; body: unknown }[] = [];
  let stepUps = 0;
  const media = { instagram: "ok" as "ok" | "needs_renewal" | "unknown" };

  const audit = (action: string, target: string | null = null) =>
    log.unshift({ id: log.length + 1, at: iso(), actor_email: me.email, action, target, ip: "127.0.0.1", hash: (log.length + 1).toString(16).padStart(8, "0") + "c0ffee00" });

  const user = () => ({
    id: USER_ID,
    aud: "authenticated",
    role: "authenticated",
    email: me.email,
    email_confirmed_at: iso(),
    app_metadata: { provider: "google" },
    user_metadata: {},
    factors: [{ id: "factor-1", factor_type: "totp", status: "verified", friendly_name: "Authenticator app", created_at: iso(), updated_at: iso() }],
    created_at: iso(),
  });

  function session() {
    const amr = [{ method: "oauth", timestamp: nowS() - 60 }, ...(aal === "aal2" ? [{ method: "totp", timestamp: totpAt }] : [])];
    // Unsigned: the app only decodes claims for display; a real server verifies the signature.
    const access_token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: USER_ID, aud: "authenticated", role: "authenticated", exp: nowS() + 3600, iat: nowS(), aal, session_id: SESSION_ID, amr })}.sig`;
    return { access_token, refresh_token: "refresh-mock", token_type: "bearer", expires_in: 3600, expires_at: nowS() + 3600, user: user() };
  }

  function publish(page: string, content: unknown, extra: Partial<Version> = {}) {
    const version = versions.filter((v) => v.page === page).length + 1;
    const v: Version = {
      id: `v-${page}-${version}`,
      page,
      version,
      summary: `Published ${page}`,
      created_at: iso(),
      published_by: OP_ID,
      approved_by: null,
      restored_from: null,
      hash: `${(++seq).toString(16).padStart(4, "0")}e2e0fingerprint0000000000000000`,
      content,
      ...extra,
    };
    versions.push(v);
    live[page] = v.id;
    delete drafts[page];
    audit(extra.restored_from ? "page.rewound" : "page.published", page);
    return v;
  }

  const ok = (body: unknown): MockResponse => ({ status: 200, body });
  const fail = (status: number, code: string, message: string, extra: Record<string, unknown> = {}): MockResponse => ({ status, body: { error: { code, message, ...extra } } });

  function handle(req: MockRequest): MockResponse | null {
    const { url, accept } = req;
    const path = url.pathname;
    const body = (req.body ?? {}) as Record<string, unknown> & { page: string };
    const eq = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, "");
    const rows = (list: unknown[]): MockResponse =>
      accept.includes("vnd.pgrst.object") ? (list[0] ? ok(list[0]) : { status: 406, body: { code: "PGRST116", message: "no rows" } }) : ok(list);

    // ---- Auth
    if (path === "/auth/v1/user") return ok(user());
    if (/\/auth\/v1\/factors\/[^/]+\/challenge$/.test(path)) return ok({ id: "challenge-1", type: "totp", expires_at: nowS() + 300 });
    if (/\/auth\/v1\/factors\/[^/]+\/verify$/.test(path)) {
      if ((body as { code?: string }).code !== DEMO_CODE) {
        const message = "wrong_code:That code didn’t match. 4 tries left.";
        return { status: 422, body: { code: "mfa_verification_rejected", msg: message, message } };
      }
      aal = "aal2";
      totpAt = nowS();
      stepUps++;
      audit("mfa.verified");
      return ok(session());
    }
    if (path === "/auth/v1/logout") return { status: 204 };
    if (path === "/auth/v1/token") return ok(session());

    // ---- Public content (the demo's stand-in for Vercel's /api/content)
    if (path === "/api/content") {
      const v = versions.find((x) => x.id === live[url.searchParams.get("page") ?? ""]);
      return ok(v ? { version: v.version, content: v.content } : { content: null });
    }

    // ---- Database reads (RLS-protected in the real project)
    if (path === "/rest/v1/rpc/my_operator") {
      return ok({ id: OP_ID, name: me.name, email: me.email, role: me.role, scopes: me.scopes, status: "active", lockedUntil: null, settings: { freeze: settings.freeze, idleTimeoutMinutes: settings.idle_timeout_minutes, requirePasskeyForConveners: settings.require_passkey_for_conveners } });
    }
    if (path === "/rest/v1/rpc/admin_overview") {
      if (me.role !== "convener") return { status: 400, body: { message: "forbidden", details: "Only conveners can see this." } };
      return ok({
        me: OP_ID,
        operators: [
          { id: OP_ID, name: me.name, email: me.email, role: "convener", scopes: [], status: "active", lastSignIn: iso(), mfa: true },
          { id: OTHER_ID, name: "[Co-convener]", email: "co-convener.placeholder@rvce.edu.in", role: "convener", scopes: [], status: "invited", lastSignIn: null, mfa: false },
          { id: "op-mkt", name: "[Marketing head]", email: "marketing.placeholder@rvce.edu.in", role: "editor", scopes: ["kit", "faq"], status: "invited", lastSignIn: null, mfa: false },
        ],
        requests: requests.filter((r) => r.status === "pending").map((r) => ({ ...r, mine: r.requested_by === OP_ID })),
        reviews: reviews.filter((r) => r.status === "pending").map((r) => ({ id: r.id, page: r.page, summary: r.summary, by: me.name, mine: r.requested_by === OP_ID, at: r.created_at })),
        sessions: [{ id: SESSION_ID, operator: me.name, operatorId: OP_ID, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/130", ip: "127.0.0.1", createdAt: iso(5), lastActive: iso(), here: true }],
        settings,
        log: log.slice(0, 100),
      });
    }
    if (path === "/rest/v1/rpc/get_live_page") {
      const page = (body as { p_page?: string }).p_page ?? "";
      const v = versions.find((x) => x.id === live[page]);
      return ok(v ? { version: v.version, content: v.content, media: {} } : null);
    }
    if (path === "/rest/v1/rpc/media_overview") {
      if (me.role !== "convener") return ok(null);
      return ok({ instagram: { status: media.instagram, at: iso() }, counts: {} });
    }
    if (path === "/rest/v1/page_versions") {
      const id = eq("id");
      const page = eq("page");
      return rows(versions.filter((v) => (!id || v.id === id) && (!page || v.page === page)).sort((a, b) => b.version - a.version));
    }
    if (path === "/rest/v1/live_pages") return rows(live[eq("page")!] ? [{ version_id: live[eq("page")!] }] : []);
    if (path === "/rest/v1/page_drafts") {
      const page = eq("page");
      return page ? rows(drafts[page] ? [drafts[page]] : []) : rows(Object.keys(drafts).map((p) => ({ page: p })));
    }
    if (path === "/rest/v1/review_requests") return rows(reviews.filter((r) => r.page === eq("page") && r.status === "pending"));
    if (path === "/rest/v1/edit_locks") return rows([]);
    if (path === "/rest/v1/operators") return rows([{ id: OP_ID, name: me.name }, { id: OTHER_ID, name: "[Co-convener]" }]);
    if (path === "/rest/v1/form_submissions") return rows([...submissions].reverse());
    if (path === "/rest/v1/newsletter_subscribers") return rows([...subscribers].reverse());

    // ---- Edge Functions
    const fn = path.match(/^\/functions\/v1\/([a-z-]+)/)?.[1];
    if (!fn) return null;
    calls.push({ fn, body: req.body });
    const writes = ["save-draft", "publish", "submit-for-review", "approve", "reject", "rewind", "invite-operator", "change-role", "remove-operator", "request-access", "upload-image"];
    if (settings.freeze && writes.includes(fn)) return fail(423, "frozen", "Editing is frozen by a convener. Nothing can be saved or published until it's unfrozen.");
    switch (fn) {
      case "edit-lock":
        return ok({ ok: true, mine: true, holder: me.name, holderId: OP_ID });
      case "save-draft":
        drafts[body.page] = { content: body.content, base_version: body.base_version as number, updated_at: iso() };
        return ok({ ok: true, saved: true, issues: [] });
      case "publish": {
        if (me.role !== "convener") return fail(403, "forbidden", "Only conveners can publish.");
        const liveVersion = versions.filter((v) => v.page === body.page).length;
        if (body.base_version !== liveVersion) return fail(409, "conflict", "The live page changed.", { liveVersion, publishedBy: me.name, publishedAt: iso() });
        const v = publish(body.page, body.content);
        return ok({ ok: true, version: v.version, id: v.id, hash: v.hash });
      }
      case "rewind": {
        const src = versions.find((v) => v.page === body.page && v.version === body.version);
        if (!src) return fail(404, "not_found", "That version doesn't exist.");
        const v = publish(body.page, src.content, { restored_from: src.version, summary: `Restored v${src.version}` });
        return ok({ ok: true, version: v.version, id: v.id });
      }
      case "submit-for-review":
        reviews.push({ id: `r-${++seq}`, page: body.page, summary: "Changes from the editor", base_version: body.base_version as number, requested_by: OP_ID, created_at: iso(), content: body.content, status: "pending" });
        audit("review.submitted", body.page);
        return ok({ ok: true, id: `r-${seq}` });
      case "approve":
      case "reject": {
        const r = requests.find((x) => x.id === body.id);
        if (r) {
          if (fn === "approve" && r.requested_by === OP_ID) return fail(403, "self_approval", "A different convener has to approve your own request.");
          r.status = fn === "approve" ? "approved" : "declined";
          audit(`access.${r.status}`, r.email);
          return ok({ ok: true, status: r.status });
        }
        const rv = reviews.find((x) => x.id === body.id);
        if (!rv) return fail(404, "not_found", "That request isn't waiting any more.");
        rv.status = fn === "approve" ? "approved" : "rejected";
        if (fn === "approve") publish(rv.page, rv.content, { approved_by: OP_ID, summary: "Approved review" });
        return ok({ ok: true, status: rv.status });
      }
      case "invite-operator": {
        const email = String(body.email);
        requests.push({ id: `req-${++seq}`, kind: "invite", email, role: String(body.role), scopes: (body.scopes as string[]) ?? [], by: me.name, requested_by: OP_ID, at: iso(), status: "pending" });
        audit("access.requested", email);
        return ok({ ok: true });
      }
      case "set-freeze":
        settings.freeze = body.on === true;
        audit(settings.freeze ? "editing.frozen" : "editing.unfrozen");
        return ok({ ok: true });
      case "update-settings":
        if (typeof body.idle === "number") settings.idle_timeout_minutes = body.idle;
        if (typeof body.passkey === "boolean") settings.require_passkey_for_conveners = body.passkey;
        audit("settings.updated");
        return ok({ ok: true, settings });
      case "verify-chain":
        return ok({ ok: true, versions: versions.length, pages: [], log: { ok: true, checked: log.length } });
      case "upload-image":
        return fail(400, "bad_request", "Image uploads need the real Supabase backend; the local demo doesn't store files.");
      case "submit-form": {
        if (body.kind === "newsletter") subscribers.push({ email: String(body.email), created_at: iso() });
        else submissions.push({ id: `f-${++seq}`, form: String(body.form), data: body.data as Record<string, string>, created_at: iso() });
        return ok({ ok: true });
      }
      case "resolve-media": {
        // The demo has no Instagram token or Drive key: it answers the way the real resolver does without them.
        const source = body.source as MediaSource;
        const sourceHash = createHash("sha256").update(canonicalSource(source)).digest("hex");
        const base = { width: 4, height: 5, blurDataURL: "", dominantColor: "#141414", kind: "image", suggestedAlt: "", resolvedAt: iso(), sourceHash };
        if (source?.kind === "instagram" && instagramShortcode(source.url)) return ok({ ok: true, resolved: { ...base, status: "error", reason: "no_token" } });
        if (source?.kind === "drive-album") return ok({ ok: true, resolved: { ...base, status: "error", reason: "not_public" } });
        return ok({ ok: true, resolved: { ...base, status: "error", reason: "processing_failed" } });
      }
      case "instagram-feed":
        return ok({ posts: null, fallback: true });
      default:
        return ok({ ok: true });
    }
  }

  return {
    handle,
    session,
    /** For the demo's sign-in screen: become a convener or an editor, at aal1 until a code is entered. */
    signInAs(identity: Identity) {
      me = identity;
      aal = "aal1";
    },
    /** Live view for assertions (arrays are shared; stepUps is read on access). */
    state: {
      versions,
      reviews,
      calls,
      drafts,
      settings,
      media,
      get stepUps() {
        return stepUps;
      },
    },
  };
}
