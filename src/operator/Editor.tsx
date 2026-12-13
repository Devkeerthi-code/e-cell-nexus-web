import { upgradeContent } from "../../supabase/functions/_shared/media.ts";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { bundledContent, ContentOverrideProvider } from "@/content";
import { supabase } from "@/lib/supabase";
import Home from "@/pages/Home";
import Programs from "@/pages/Programs";
import Events from "@/pages/Events";
import Gallery from "@/pages/Gallery";
import Kit from "@/pages/Kit";
import Faq from "@/pages/Faq";
import Join from "@/pages/Join";
import { Footer } from "@/components/layout/Footer";
import { canEditPage, isPageId, PAGE_IDS, PAGE_NAMES, pageSchemas, type PageId } from "../../supabase/functions/_shared/pages.ts";
import { contentWarnings, pathKey, validateContent } from "../../supabase/functions/_shared/validate.ts";
import { InstagramBanner } from "./MediaHealth";
import { useMediaOverview } from "./media-text";
import { callFn, loadPage, myDraftPages, OpError, operatorNames, versionContent, type ReviewRow, type VersionRow } from "./api";
import { describe } from "./schema-form";
import { Field, type FormCtx } from "./Field";
import { useOperator } from "./session";
import { Banner, ConfirmModal, OperatorBadge, StepUpModal, useToast } from "./ui";
import { ago, fmtClock } from "./format";

const PREVIEW: Record<PageId, ComponentType> = { home: Home, programs: Programs, events: Events, gallery: Gallery, kit: Kit, faq: Faq, join: Join, site: Footer };
const HISTORY_MAX = 100;
const localKey = (page: PageId) => `ecell-op-draft:${page}`;

interface Doc {
  content: unknown;
  liveContent: unknown;
  base: number;
  live: VersionRow | null;
  versions: VersionRow[];
  reviews: ReviewRow[];
  history: unknown[];
  index: number;
  saved: "saved" | "saving" | "local" | "error";
}

interface Conflict {
  liveVersion: number;
  publishedBy: string;
  publishedAt: string;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const todayIst = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export default function Editor() {
  const { op, remainingMs, staySignedIn, signOut, withStepUp } = useOperator();
  const toast = useToast();
  const navigate = useNavigate();
  const me = op!;
  // `?page=gallery#sec-albums` (from Media health) opens that page at that section.
  const [page, setPage] = useState<PageId>(() => {
    const asked = new URLSearchParams(window.location.search).get("page");
    if (isPageId(asked) && canEditPage(me, asked)) return asked;
    return me.role === "convener" ? "home" : (me.scopes[0] ?? "home");
  });
  const [docs, setDocs] = useState<Partial<Record<PageId, Doc>>>({});
  const [loadError, setLoadError] = useState("");
  const [online, setOnline] = useState(() => navigator.onLine);
  const [names, setNames] = useState<Record<string, string>>({});
  const [draftPages, setDraftPages] = useState<PageId[]>([]);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [lock, setLock] = useState<{ mine: boolean; holder: string } | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [rewindOpen, setRewindOpen] = useState(false);
  const [previewOverride, setPreviewOverride] = useState<{ label: string; content: unknown } | null>(null);
  const [modal, setModal] = useState<null | { kind: "publish" } | { kind: "leave"; to: string } | { kind: "restore"; v: VersionRow } | { kind: "approve"; r: ReviewRow }>(null);
  const [requested, setRequested] = useState<Set<PageId>>(new Set());
  const [busy, setBusy] = useState(false);
  const saveTimer = useRef<number>();

  const doc = docs[page];
  const mediaOverview = useMediaOverview(); // null for editors: the renewal banner is for conveners only
  // Opened from Media health with #sec-…: jump there once the page has loaded.
  useEffect(() => {
    if (!doc || !window.location.hash.startsWith("#sec-")) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [!!doc]); // eslint-disable-line react-hooks/exhaustive-deps
  const frozen = me.settings.freeze;
  const inScope = canEditPage(me, page);
  const readOnly = !inScope || frozen || (lock !== null && !lock.mine) || !!previewOverride;
  const isConvener = me.role === "convener";

  // ---- loading
  const load = useCallback(
    async (p: PageId) => {
      setLoadError("");
      try {
        const data = await loadPage(p, me.id);
        const liveContent = upgradeContent(p, data.liveContent) ?? bundledContent(p);
        const local = (() => {
          try {
            return JSON.parse(localStorage.getItem(localKey(p)) ?? "null") as { content: unknown; base: number; at: string } | null;
          } catch {
            return null;
          }
        })();
        const serverAt = data.draft ? new Date(data.draft.updated_at).getTime() : 0;
        const useLocal = local && new Date(local.at).getTime() > serverAt;
        const content = upgradeContent(p, useLocal ? local.content : (data.draft?.content ?? liveContent));
        const base = useLocal ? local.base : (data.draft?.base_version ?? data.live?.version ?? 0);
        setDocs((d) => ({
          ...d,
          [p]: { content, liveContent, base, live: data.live, versions: data.versions, reviews: data.reviews, history: [content], index: 0, saved: useLocal ? "local" : "saved" },
        }));
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Couldn't load this page.");
      }
    },
    [me.id],
  );

  useEffect(() => {
    if (!docs[page]) void load(page);
    setTouched(new Set());
    setShowAll(false);
    setConflict(null);
    setPreviewOverride(null);
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void operatorNames().then(setNames).catch(() => undefined);
    void myDraftPages(me.id).then(setDraftPages).catch(() => undefined);
  }, [me.id]);

  // ---- online / offline
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // ---- presence lock: claim every 60 s while the page is open; release on leave.
  useEffect(() => {
    if (!inScope || frozen || !supabase) {
      setLock(null);
      return;
    }
    let alive = true;
    const claim = async (takeover = false) => {
      try {
        const res = await callFn<{ mine: boolean; holder: string; holderId: string }>("edit-lock", { page, action: takeover ? "takeover" : "claim" });
        if (!alive) return;
        setLock((prev) => {
          if (prev?.mine && !res.mine) toast({ text: `${res.holder} took over editing ${PAGE_NAMES[page]}. You're read-only now; your draft is kept.` });
          return { mine: res.mine, holder: res.holder };
        });
      } catch {
        /* offline or signed out: the banner for that shows elsewhere */
      }
    };
    void claim();
    const t = window.setInterval(() => void claim(), 60_000);
    takeoverRef.current = () => void claim(true);
    return () => {
      alive = false;
      window.clearInterval(t);
      void callFn("edit-lock", { page, action: "release" }).catch(() => undefined);
    };
  }, [page, inScope, frozen]); // eslint-disable-line react-hooks/exhaustive-deps
  const takeoverRef = useRef<() => void>(() => undefined);

  // ---- validation
  const result = useMemo(() => (doc ? validateContent(page, doc.content) : null), [page, doc]);
  const issues = useMemo(() => new Map((result && !result.ok ? result.issues : []).map((i) => [pathKey(i.path), i.message])), [result]);
  const warnings = useMemo(() => new Map((doc ? contentWarnings(page, doc.content, todayIst()) : []).map((i) => [pathKey(i.path), i.message])), [page, doc]);
  const lastValid = useRef<Partial<Record<PageId, unknown>>>({});
  if (result?.ok) lastValid.current[page] = result.data;
  const dirty = doc ? !same(doc.content, doc.liveContent) : false;

  // ---- edits, undo/redo, autosave
  const saveNow = useCallback(
    async (p: PageId, content: unknown, base: number) => {
      localStorage.setItem(localKey(p), JSON.stringify({ content, base, at: new Date().toISOString() }));
      if (!navigator.onLine) return setDocs((d) => (d[p] ? { ...d, [p]: { ...d[p]!, saved: "local" } } : d));
      setDocs((d) => (d[p] ? { ...d, [p]: { ...d[p]!, saved: "saving" } } : d));
      try {
        await callFn("save-draft", { page: p, content, base_version: base });
        setDocs((d) => (d[p] ? { ...d, [p]: { ...d[p]!, saved: "saved" } } : d));
        setDraftPages((ps) => (ps.includes(p) ? ps : [...ps, p]));
      } catch (e) {
        setDocs((d) => (d[p] ? { ...d, [p]: { ...d[p]!, saved: "local" } } : d));
        if (e instanceof OpError && e.code === "frozen") toast({ text: e.message, tone: "error" });
      }
    },
    [toast],
  );

  const commit = (content: unknown, fromHistory?: number) => {
    if (!doc) return;
    let history = doc.history;
    let index = doc.index;
    if (fromHistory === undefined) {
      history = [...history.slice(0, index + 1), content].slice(-HISTORY_MAX);
      index = history.length - 1;
    } else index = fromHistory;
    setDocs((d) => ({ ...d, [page]: { ...doc, content, history, index, saved: "saving" } }));
    window.clearTimeout(saveTimer.current);
    const p = page;
    const base = doc.base;
    localStorage.setItem(localKey(p), JSON.stringify({ content, base, at: new Date().toISOString() }));
    saveTimer.current = window.setTimeout(() => void saveNow(p, content, base), 1200);
  };

  // Async work (picture resolution) applies its result to the newest content, never to a stale copy.
  const latest = useRef<{ page: PageId; content: unknown; commit: typeof commit }>();
  latest.current = { page, content: doc?.content, commit };

  const canUndo = !!doc && doc.index > 0 && !readOnly;
  const canRedo = !!doc && doc.index < doc.history.length - 1 && !readOnly;
  const undo = () => canUndo && commit(doc!.history[doc!.index - 1], doc!.index - 1);
  const redo = () => canRedo && commit(doc!.history[doc!.index + 1], doc!.index + 1);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      if ((e.target as HTMLElement).closest("input, textarea")) return; // native text undo there
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Sync anything saved only on this device once back online.
  useEffect(() => {
    if (!online) return;
    for (const p of PAGE_IDS) {
      const d = docs[p];
      if (d?.saved === "local" && canEditPage(me, p) && !frozen) void saveNow(p, d.content, d.base);
    }
  }, [online]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- leave guard
  const unsynced = Object.values(docs).some((d) => d && (d.saved === "saving" || d.saved === "local"));
  const dirtyPages = PAGE_IDS.filter((p) => (docs[p] ? !same(docs[p]!.content, docs[p]!.liveContent) : draftPages.includes(p)));
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!unsynced) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [unsynced]);
  const leave = (to: string) => (dirtyPages.length ? setModal({ kind: "leave", to }) : navigate(to));

  // ---- actions
  const fail = (e: unknown) => {
    if (e instanceof OpError && e.code === "cancelled") return;
    if (e instanceof OpError && e.code === "conflict") return setConflict(e.extra as unknown as Conflict);
    if (e instanceof OpError && e.code === "invalid_content") {
      setShowAll(true);
      return toast({ text: `${e.issues.length} things need fixing on ${PAGE_NAMES[page]} before it can be published.`, tone: "error" });
    }
    if (e instanceof OpError && (e.code === "session_revoked" || e.code === "session_expired")) void signOut();
    toast({ text: e instanceof Error ? e.message : "Something went wrong.", tone: "error" });
  };

  const startPublish = () => {
    if (!result?.ok) {
      setShowAll(true);
      return;
    }
    setModal({ kind: "publish" });
  };

  const afterPublish = async (v: number) => {
    localStorage.removeItem(localKey(page));
    setConflict(null);
    await load(page);
    toast({ text: `${PAGE_NAMES[page]} is live · v${v}` });
  };

  const publish = async (base = doc!.base) => {
    setBusy(true);
    try {
      const res = await withStepUp(() => callFn<{ version: number }>("publish", { page, content: doc!.content, base_version: base }));
      await afterPublish(res.version);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const submitForReview = async () => {
    if (!result?.ok) return setShowAll(true);
    setBusy(true);
    try {
      await callFn("submit-for-review", { page, content: doc!.content, base_version: doc!.base });
      toast({ text: `Sent to the conveners. You'll hear back when it's approved or sent back.` });
      await load(page);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const restore = async (v: VersionRow) => {
    setBusy(true);
    try {
      const res = await withStepUp(() => callFn<{ version: number }>("rewind", { page, version: v.version }));
      setRewindOpen(false);
      setPreviewOverride(null);
      localStorage.removeItem(localKey(page));
      await load(page);
      toast({ text: `Restored v${v.version} as v${res.version}` });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const decideReview = async (r: ReviewRow, approve: boolean) => {
    setBusy(true);
    try {
      await withStepUp(() => callFn(approve ? "approve" : "reject", { type: "review", id: r.id }));
      setPreviewOverride(null);
      await load(page);
      toast({ text: approve ? `Approved — ${PAGE_NAMES[r.page]} is live` : `Sent back to ${names[r.requested_by] ?? "the editor"}` });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const requestAccess = async () => {
    try {
      await callFn("request-access", { page });
      setRequested((s) => new Set(s).add(page));
    } catch (e) {
      fail(e);
    }
  };

  // ---- render
  const form = useMemo(() => describe(pageSchemas[page]), [page]);
  const ctx: FormCtx | null = doc
    ? {
        root: previewOverride?.content ?? doc.content,
        onChange: commit,
        issues,
        warnings,
        touched,
        touch: (k) => setTouched((s) => (s.has(k) ? s : new Set(s).add(k))),
        showAll,
        readOnly,
        page,
        apply: (forPage, fn) => {
          const l = latest.current;
          if (l && l.page === forPage && l.content !== undefined) l.commit(fn(l.content));
        },
      }
    : null;
  const statusText = !online ? "Offline · saved on this device" : doc?.saved === "saving" ? "Saving…" : dirty ? "Draft saved · not live yet" : `Live · v${doc?.live?.version ?? 0}`;
  const Preview = PREVIEW[page];
  const previewContent = previewOverride ? validateContent(page, previewOverride.content) : null;
  const previewData = previewContent?.ok ? previewContent.data : (lastValid.current[page] ?? bundledContent(page));
  const myReviews = doc?.reviews ?? [];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex flex-wrap items-center gap-3 border-b border-line bg-graphite px-5 py-3">
        <button type="button" onClick={() => leave("/")} className="cursor-pointer border-0 bg-transparent p-0 font-display text-[26px] leading-none tracking-[0.04em] text-cream">
          E-CELL <span className="text-gold">RVCE</span>
        </button>
        <OperatorBadge />
        <span role="status" className="text-sm text-muted">
          {statusText}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" onClick={undo} disabled={!canUndo} className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-40">
            Undo
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-40">
            Redo
          </button>
          <button type="button" onClick={() => setRewindOpen(true)} disabled={!doc} className="btn-sm btn-outline cursor-pointer bg-transparent">
            Rewind
          </button>
          {isConvener && (
            <button type="button" onClick={() => leave("/operator/security")} className="btn-sm btn-outline cursor-pointer bg-transparent">
              Operators &amp; security
            </button>
          )}
          {inScope &&
            (isConvener ? (
              <button type="button" onClick={startPublish} disabled={!doc || busy || frozen || !online || !dirty || readOnly} className="btn-sm btn-gold cursor-pointer border-0 disabled:opacity-50">
                Publish {PAGE_NAMES[page]}
              </button>
            ) : (
              <button type="button" onClick={submitForReview} disabled={!doc || busy || frozen || !online || !dirty || readOnly} className="btn-sm btn-gold cursor-pointer border-0 disabled:opacity-50">
                Submit for review
              </button>
            ))}
          <button type="button" onClick={() => void signOut()} className="cursor-pointer border-0 bg-transparent text-sm text-muted underline">
            Sign out
          </button>
        </div>
      </header>

      {isConvener && <InstagramBanner overview={mediaOverview} />}
      {!online && <Banner tone="warn">You're offline. Edits stay saved on this device and sync when you reconnect. Publishing is paused.</Banner>}
      {frozen && <Banner tone="alarm">Editing is frozen by a convener. Nothing can be saved or published until it's unfrozen.</Banner>}
      {remainingMs !== null && remainingMs < 2 * 60_000 && (
        <Banner tone="warn">
          <span>
            Your session ends in <strong>{fmtClock(remainingMs)}</strong> for safety. Drafts are saved either way.
          </span>
          <button type="button" onClick={staySignedIn} className="btn-sm btn-gold cursor-pointer border-0">
            Stay signed in
          </button>
        </Banner>
      )}
      {lock && !lock.mine && (
        <Banner tone="info">
          <span>
            <strong>{lock.holder}</strong> is editing this page right now. You're viewing it read-only so neither of you overwrites the other.
          </span>
          <button type="button" onClick={() => takeoverRef.current()} className="btn-sm btn-outline cursor-pointer bg-transparent">
            Ask to take over
          </button>
        </Banner>
      )}
      {conflict && (
        <Banner tone="alarm">
          <span>
            The live {PAGE_NAMES[page]} changed after you started this draft. v{conflict.liveVersion} was published by {conflict.publishedBy} {ago(conflict.publishedAt)}. Publishing now would overwrite their change.
          </span>
          <span className="flex gap-2">
            <button type="button" onClick={() => setRewindOpen(true)} className="btn-sm btn-outline cursor-pointer bg-transparent">
              Review their change
            </button>
            <button type="button" onClick={() => void publish(conflict.liveVersion)} className="btn-sm btn-gold cursor-pointer border-0">
              Overwrite
            </button>
          </span>
        </Banner>
      )}
      {isConvener &&
        myReviews.map((r) => (
          <Banner key={r.id} tone="info">
            <span>
              <strong>{names[r.requested_by] ?? "An editor"}</strong> sent {PAGE_NAMES[r.page]} for review {ago(r.created_at)}: “{r.summary}”
            </span>
            <span className="flex gap-2">
              <button type="button" onClick={() => setPreviewOverride({ label: `Review from ${names[r.requested_by] ?? "editor"}`, content: r.content })} className="btn-sm btn-outline cursor-pointer bg-transparent">
                Preview
              </button>
              <button type="button" onClick={() => void decideReview(r, false)} disabled={busy || r.requested_by === me.id} className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-40">
                Send back
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: "approve", r })}
                disabled={busy || r.requested_by === me.id || frozen}
                title={r.requested_by === me.id ? "A different convener has to approve your own request" : undefined}
                className="btn-sm btn-gold cursor-pointer border-0 disabled:opacity-40"
              >
                Approve &amp; publish
              </button>
            </span>
          </Banner>
        ))}
      {previewOverride && (
        <Banner tone="info">
          <span>
            Previewing <strong>{previewOverride.label}</strong>. Read-only.
          </span>
          <button type="button" onClick={() => setPreviewOverride(null)} className="btn-sm btn-outline cursor-pointer bg-transparent">
            Back to my draft
          </button>
        </Banner>
      )}
      {showAll && issues.size > 0 && (
        <Banner tone="alarm">
          {issues.size} {issues.size === 1 ? "thing needs" : "things need"} fixing on {PAGE_NAMES[page]} before it can be published.
        </Banner>
      )}

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,1fr)]">
        <nav aria-label="Pages" className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <h2 className="kicker m-0 mb-2 text-dim">PAGES</h2>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {PAGE_IDS.map((p) => {
              const badge = !canEditPage(me, p) ? "Locked" : p === page && lock && !lock.mine ? "In use" : p === page && issues.size ? `${issues.size} to fix` : dirtyPages.includes(p) ? "Draft" : null;
              return (
                <li key={p}>
                  <button
                    type="button"
                    aria-current={p === page ? "page" : undefined}
                    onClick={() => setPage(p)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg border-0 px-3 py-2 text-left text-sm ${p === page ? "bg-raised font-bold text-cream" : "bg-transparent text-muted"}`}
                  >
                    {p === "site" ? "Site-wide" : PAGE_NAMES[p]}
                    {badge && <span className={`rounded-full px-2 py-0.5 text-[11px] ${badge.includes("fix") ? "bg-alarm text-danger" : "bg-line text-cream"}`}>{badge}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          {form.kind === "object" && inScope && (
            <>
              <h2 className="kicker m-0 mb-2 mt-6 text-dim">SECTIONS</h2>
              <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                {form.fields
                  .filter((f) => f.node.kind !== "fixed")
                  .map((f) => (
                    <li key={f.key}>
                      <a href={`#sec-${f.key}`} className="block rounded-lg px-3 py-1.5 text-muted no-underline hover:text-cream">
                        {f.label}
                      </a>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </nav>

        <main id="main" className="min-w-0 p-5">
          {!inScope ? (
            <div className="py-10">
              <h1 className="m-0 font-display text-[44px] font-normal leading-none">{PAGE_NAMES[page]} is outside your access</h1>
              <p className="m-0 mt-3 text-muted">You can see it, but only the conveners or the head who looks after it can change it.</p>
              <button type="button" onClick={() => void requestAccess()} disabled={requested.has(page)} className="btn-sm btn-gold mt-5 cursor-pointer border-0 disabled:opacity-60">
                {requested.has(page) ? "Request sent to the conveners" : "Request edit access"}
              </button>
            </div>
          ) : loadError ? (
            <p role="alert" className="text-danger">
              {loadError}{" "}
              <button type="button" onClick={() => void load(page)} className="cursor-pointer border-0 bg-transparent text-cream underline">
                Try again
              </button>
            </p>
          ) : !ctx || form.kind !== "object" ? (
            <p className="text-muted">Loading {PAGE_NAMES[page]}…</p>
          ) : (
            <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5" aria-label={`Edit ${PAGE_NAMES[page]}`}>
              <h1 className="m-0 font-display text-[44px] font-normal leading-none">{page === "site" ? "Site-wide" : PAGE_NAMES[page]}</h1>
              {form.fields.map((f) => (
                <section key={f.key} id={`sec-${f.key}`} className="scroll-mt-24">
                  <Field ctx={ctx} node={f.node} path={[f.key]} label={f.label} />
                </section>
              ))}
            </form>
          )}
        </main>

        <aside aria-label="Preview" className="hidden border-l border-line lg:block">
          <div className="sticky top-[57px] flex h-[calc(100vh-57px)] flex-col">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-xs">
              <span className="kicker text-dim">PREVIEW · {previewOverride ? "REVIEW" : dirty ? "DRAFT" : "LIVE"}</span>
              <span className="text-dim">
                THIS PAGE · v{doc?.live?.version ?? 0} · {doc?.versions.length ?? 0} versions
              </span>
            </div>
            <div className="relative flex-1 overflow-auto">
              <div ref={(el) => el?.setAttribute("inert", "")} aria-hidden="true" className="pointer-events-none origin-top-left" style={{ width: "200%", transform: "scale(0.5)" }}>
                <ContentOverrideProvider value={{ [page]: previewData }}>
                  <Preview />
                </ContentOverrideProvider>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {rewindOpen && doc && (
        <RewindDrawer
          page={page}
          versions={doc.versions}
          liveId={doc.live?.id ?? null}
          names={names}
          canRestore={isConvener && !frozen}
          onClose={() => setRewindOpen(false)}
          onPreview={(v) => versionContent(v.id).then((content) => setPreviewOverride({ label: `v${v.version}`, content }), fail)}
          onRestore={(v) => setModal({ kind: "restore", v })}
        />
      )}

      {modal?.kind === "publish" && (
        <StepUpModal
          title={`Publish ${PAGE_NAMES[page]}?`}
          text="Confirm it’s you. This change goes live for everyone immediately and is saved as a new version you can rewind."
          cta="Confirm & publish"
          onCancel={() => setModal(null)}
          onDone={async () => {
            setModal(null);
            await publish();
          }}
        />
      )}
      {modal?.kind === "restore" && (
        <StepUpModal
          title={`Restore v${modal.v.version}?`}
          text="Confirm it’s you. A copy of this version goes live for everyone as a new version. Nothing is deleted."
          cta="Confirm & restore"
          onCancel={() => setModal(null)}
          onDone={async () => {
            const v = modal.v;
            setModal(null);
            await restore(v);
          }}
        />
      )}
      {modal?.kind === "approve" && (
        <StepUpModal
          title={`Publish ${PAGE_NAMES[modal.r.page]}?`}
          text="Confirm it’s you. The submitted changes go live for everyone immediately."
          cta="Confirm & publish"
          onCancel={() => setModal(null)}
          onDone={async () => {
            const r = modal.r;
            setModal(null);
            await decideReview(r, true);
          }}
        />
      )}
      {modal?.kind === "leave" && (
        <ConfirmModal
          title="Leave the editor?"
          text={`${dirtyPages.length} ${dirtyPages.length === 1 ? "page has" : "pages have"} unpublished drafts. They stay saved and will be here when you come back — visitors keep seeing the live site.`}
          cta="Leave"
          cancel="Stay"
          onCancel={() => setModal(null)}
          onConfirm={() => navigate(modal.to)}
        />
      )}
    </div>
  );
}


function RewindDrawer({
  page,
  versions,
  liveId,
  names,
  canRestore,
  onClose,
  onPreview,
  onRestore,
}: {
  page: PageId;
  versions: VersionRow[];
  liveId: string | null;
  names: Record<string, string>;
  canRestore: boolean;
  onClose: () => void;
  onPreview: (v: VersionRow) => Promise<void>;
  onRestore: (v: VersionRow) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label={`Rewind ${PAGE_NAMES[page]}`} onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[460px] flex-col overflow-auto border-l border-line bg-panel p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="m-0 font-display text-[40px] font-normal leading-none">Rewind {PAGE_NAMES[page]}</h2>
          <button type="button" onClick={onClose} autoFocus className="btn-sm btn-outline cursor-pointer bg-transparent">
            Close
          </button>
        </div>
        <p className="m-0 mt-3 text-sm leading-relaxed text-muted">
          Every publish is kept. Restoring publishes a copy of the old version as a new one, so nothing is ever lost. Each version carries a fingerprint chained to the one before it; Rewind refuses to run if the chain doesn't check out.
        </p>
        {versions.length <= 1 && <p className="m-0 mt-5 rounded-xl bg-raised p-4 text-sm text-muted">Only one version exists so far. Once this page is published again you can rewind to earlier versions here.</p>}
        <ol className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
          {versions.map((v) => (
            <li key={v.id} className="rounded-xl border border-line p-4">
              <div className="flex items-baseline justify-between gap-2">
                <strong>
                  v{v.version}
                  {v.id === liveId && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[11px] text-graphite">LIVE</span>}
                </strong>
                <span className="text-xs text-dim">{ago(v.created_at)}</span>
              </div>
              <p className="m-0 mt-1 text-sm">{v.summary}</p>
              <p className="m-0 mt-1 text-xs text-muted">
                {names[v.published_by] ?? "Someone"}
                {v.approved_by && ` · approved by ${names[v.approved_by] ?? "a convener"}`}
                {v.restored_from && ` · restored from v${v.restored_from}`}
              </p>
              <div className="mt-1 font-mono text-xs text-dim">Fingerprint {v.hash.slice(0, 16)}</div>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void onPreview(v)} className="btn-sm btn-outline cursor-pointer bg-transparent">
                  Preview
                </button>
                {canRestore && v.id !== liveId && (
                  <button type="button" onClick={() => onRestore(v)} className="btn-sm btn-gold cursor-pointer border-0">
                    Restore this version
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
