import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { PAGE_IDS, PAGE_NAMES, scopeLabel, type PageId, type Role } from "../../supabase/functions/_shared/pages.ts";
import { callFn, OpError, rpcRead } from "./api";
import { InstagramBanner, MediaHealth } from "./MediaHealth";
import { useMediaOverview } from "./media-text";
import { useOperator } from "./session";
import { Banner, ConfirmModal, OperatorBadge, useToast } from "./ui";
import { ago } from "./format";

interface OperatorRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  scopes: PageId[];
  status: "invited" | "active";
  lastSignIn: string | null;
  mfa: boolean;
}
interface Overview {
  me: string;
  operators: OperatorRow[];
  requests: { id: string; kind: "invite" | "role" | "scope"; email: string; role: Role; scopes: PageId[]; by: string; mine: boolean; at: string }[];
  reviews: { id: string; page: PageId; summary: string; by: string; mine: boolean; at: string }[];
  sessions: { id: string; operator: string; operatorId: string; userAgent: string | null; ip: string | null; createdAt: string; lastActive: string; here: boolean }[];
  settings: { freeze: boolean; idle_timeout_minutes: number; require_passkey_for_conveners: boolean };
  log: { id: number; at: string; actor_email: string | null; action: string; target: string | null; ip: string | null; hash: string }[];
}

const LAYERS: [string, string, string][] = [
  ["Sign-in", "Google only, RVCE only", "Google sign-in with PKCE. A server-side hook checks every token: verified email, @rvce.edu.in, on the list and active. Anyone else gets no token, and the attempt is logged."],
  ["2-step", "A code on every operator", "TOTP is required before any write; the database only accepts aal2 sessions. First sign-in forces setup. Five wrong codes lock sensitive actions for 15 minutes and alert the conveners."],
  ["Step-up", "Fresh proof for big actions", "Publish, rewind, approvals, operator changes and freeze need a code entered in the last 5 minutes, read from the token's amr claims on the server — or every time, when the passkey rule is on."],
  ["Sessions", "Short and revocable", "Signed out after 30 minutes idle (adjustable) and 8 hours total. Tokens expire every 10 minutes, and every write checks the session still exists, so Revoke takes effect at once."],
  ["Database", "Row-level security everywhere", "Every table has RLS. Visitors can read only the published pages. Editors' page scope is enforced by Postgres policies as well as by the server functions."],
  ["Functions", "One gate for every write", "Each Edge Function verifies the JWT, loads the operator, checks status, role, scope, freeze and 2-step, rate-limits, writes an audit entry and returns a typed error."],
  ["Approvals", "Two conveners, never one", "New operators, role and page changes and editors' submissions need a convener — never the one who asked. At least two conveners must exist, and nobody can change or remove themselves."],
  ["History", "Append-only, hash-chained", "Every published version and every log entry carries a SHA-256 fingerprint chained to the one before. Updates and deletes are refused by triggers, even for the service role; Rewind verifies the chain first."],
  ["Content", "Plain text, checked twice", "Content is validated by the same schema in the browser and on the server, HTML is stripped, links must be https://. Images are checked by their bytes, re-encoded and stripped of location data."],
  ["Browser", "Locked-down headers", "A strict Content Security Policy with no inline scripts, no framing, HSTS preload, nosniff and a camera/microphone/location lockout. Operator pages are never indexed or cached."],
];

export default function Security() {
  const { withStepUp, signOut } = useOperator();
  const toast = useToast();
  const [data, setData] = useState<Overview | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ title: string; text: string; cta: string; run: () => Promise<void> } | null>(null);
  const [chain, setChain] = useState<string>("");
  const media = useMediaOverview();

  const reload = useCallback(async () => {
    try {
      setData(await rpcRead<Overview>("admin_overview"));
      setErr("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't load.");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  /** Every change here is sensitive: step-up, then reload. */
  const act = async (fn: string, body: unknown, done: string) => {
    setBusy(true);
    try {
      await withStepUp(() => callFn(fn, body));
      toast({ text: done });
      await reload();
    } catch (e) {
      if (e instanceof OpError && e.code === "cancelled") return;
      if (e instanceof OpError && (e.code === "session_revoked" || e.code === "session_expired")) void signOut();
      toast({ text: e instanceof Error ? e.message : "That didn't work.", tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <p className="p-10 text-muted">{err || "Loading…"}</p>;
  const conveners = data.operators.filter((o) => o.role === "convener" && o.status === "active").length;
  const frozen = data.settings.freeze;

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <Link to="/operator" className="font-display text-[26px] leading-none tracking-[0.04em] no-underline">
          E-CELL <span className="text-gold">RVCE</span>
        </Link>
        <OperatorBadge>CONVENERS ONLY</OperatorBadge>
        <nav className="ml-auto flex gap-4 text-sm">
          <Link to="/operator">← Editor</Link>
          <Link to="/operator/submissions">Form submissions</Link>
        </nav>
      </header>
      <InstagramBanner overview={media} />
      {frozen && <Banner tone="alarm">Editing is frozen for every operator. The live site is untouched; nobody can save, publish or rewind until a convener unfreezes it.</Banner>}

      <main id="main" className="mx-auto flex max-w-[1100px] flex-col gap-12 px-5 py-10">
        <h1 className="m-0 font-display text-[64px] font-normal leading-none">Operators &amp; security</h1>

        <section aria-labelledby="em-h" className={`flex flex-wrap items-center justify-between gap-5 rounded-[20px] border p-6 ${frozen ? "border-danger" : "border-line"}`}>
          <div>
            <h2 id="em-h" className="m-0 font-display text-[34px] font-normal">
              Emergency freeze
            </h2>
            <p className="m-0 mt-1 max-w-[560px] text-muted">Something looks wrong? Freeze all editing instantly, sign everyone else out, then rewind from the editor once you're sure.</p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void act("set-freeze", { on: !frozen }, frozen ? "Editing unfrozen" : "Editing frozen — everyone else is signed out")}
            className={`btn cursor-pointer ${frozen ? "btn-outline bg-transparent" : "border-0 bg-danger text-graphite"}`}
          >
            {frozen ? "Unfreeze editing" : "Freeze all editing"}
          </button>
        </section>

        <Section title="Media health">
          <p className="m-0 mb-4 max-w-[640px] text-muted">Pictures on the live site that need someone: deleted or private posts, failed fetches, private albums, missing alt text, and anything still on the designed fallback.</p>
          <MediaHealth />
        </Section>

        <Section title="Operators">
          <div className="grid gap-4 md:grid-cols-2">
            {data.operators.map((o) => (
              <OperatorCard key={o.id} o={o} me={data.me} conveners={conveners} busy={busy} act={act} confirm={setConfirm} />
            ))}
          </div>
        </Section>

        <Section title="Add an operator">
          <InviteForm existing={data.operators.map((o) => o.email)} pending={data.requests.map((r) => r.email)} busy={busy} onSend={(b) => act("invite-operator", b, "Sent for approval by another convener")} />
        </Section>

        <Section title="Waiting for approval">
          {data.requests.length + data.reviews.length === 0 && <p className="m-0 text-muted">Nothing waiting.</p>}
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {data.requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
                <div>
                  <strong>{r.email}</strong>
                  <p className="m-0 mt-1 text-sm text-muted">
                    {r.kind === "invite" ? "New operator" : r.kind === "role" ? "Role change" : "Page access"} · {r.role === "convener" ? "Convener" : `Editor: ${scopeLabel({ role: r.role, scopes: r.scopes })}`} · asked by {r.by} {ago(r.at)}
                  </p>
                  {r.mine && <p className="m-0 mt-1 text-sm text-gold-light">You asked for this, so a different convener has to approve it.</p>}
                </div>
                <span className="flex gap-2">
                  <button type="button" disabled={busy} onClick={() => void act("reject", { type: "access", id: r.id, cancel: r.mine }, r.mine ? "Request cancelled" : "Declined")} className="btn-sm btn-outline cursor-pointer bg-transparent">
                    {r.mine ? "Cancel request" : "Decline"}
                  </button>
                  <button
                    type="button"
                    disabled={busy || r.mine}
                    title={r.mine ? "You asked for this, so a different convener has to approve it." : undefined}
                    onClick={() => void act("approve", { type: "access", id: r.id }, "Approved")}
                    className="btn-sm btn-gold cursor-pointer border-0 disabled:opacity-40"
                  >
                    Approve
                  </button>
                </span>
              </li>
            ))}
            {data.reviews.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
                <div>
                  <strong>{PAGE_NAMES[r.page]} changes</strong>
                  <p className="m-0 mt-1 text-sm text-muted">
                    “{r.summary}” · sent by {r.by} {ago(r.at)}
                  </p>
                </div>
                <Link to="/operator" className="btn-sm btn-outline no-underline">
                  Review in the editor
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Active sessions">
          <div className="mb-3 flex justify-end">
            <button type="button" disabled={busy} onClick={() => void act("revoke-session", { allButMine: true }, "Signed out of your other devices")} className="btn-sm btn-outline cursor-pointer bg-transparent">
              Sign out other devices
            </button>
          </div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {data.sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm">
                <span>
                  <strong>{s.operator}</strong> · {browserName(s.userAgent)} · {s.ip ?? "unknown IP"} · active {ago(s.lastActive)}
                  {s.here && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[11px] text-graphite">THIS DEVICE</span>}
                </span>
                {!s.here && (
                  <button type="button" disabled={busy} onClick={() => void act("revoke-session", { session: s.id }, `Signed ${s.operator} out of that device`)} className="btn-sm btn-outline cursor-pointer bg-transparent">
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Rules">
          <div className="grid gap-4 md:grid-cols-2">
            <Rule label="Sign out after inactivity">
              <div role="radiogroup" aria-label="Idle timeout" className="flex gap-2">
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={data.settings.idle_timeout_minutes === m}
                    disabled={busy}
                    onClick={() => void act("update-settings", { idle: m }, `Idle timeout set to ${m} minutes`)}
                    className={`btn-sm cursor-pointer ${data.settings.idle_timeout_minutes === m ? "btn-gold border-0" : "btn-outline bg-transparent"}`}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            </Rule>
            <Rule label="Re-verify for every sensitive action (conveners)">
              <label className="flex items-start gap-2.5 text-sm text-muted">
                <input
                  type="checkbox"
                  role="switch"
                  checked={data.settings.require_passkey_for_conveners}
                  disabled={busy}
                  onChange={(e) => void act("update-settings", { passkey: e.target.checked }, e.target.checked ? "Conveners now confirm every sensitive action" : "5-minute confirmation window restored")}
                />
                Passkeys aren't available yet, so this asks conveners for a fresh 2-step code on every publish, rewind, approval and operator change instead of once every 5 minutes.
              </label>
            </Rule>
            <Rule label="Allowed sign-in domain">
              <span className="text-sm">rvce.edu.in · locked</span>
            </Rule>
            <Rule label="Wrong 2-step codes before lockout">
              <span className="text-sm">5, then 15 min</span>
            </Rule>
          </div>
        </Section>

        <Section title="Security log">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-sm text-muted">Append-only: entries can't be edited or deleted, even by conveners. Showing the latest 100.</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  const r = await callFn<{ ok: boolean; versions: number; log: { checked: number } }>("verify-chain", {});
                  setChain(r.ok ? `Chain intact · ${r.versions} versions and ${r.log.checked} log entries check out.` : "Chain broken — something was changed outside the app. The conveners have been alerted.");
                  await reload();
                } catch (e) {
                  setChain(e instanceof Error ? e.message : "Couldn't verify.");
                }
              }}
              className="btn-sm btn-outline cursor-pointer bg-transparent"
            >
              Verify chain
            </button>
          </div>
          {chain && (
            <p role="status" className={`m-0 mb-3 text-sm font-medium ${chain.startsWith("Chain intact") ? "text-ok" : "text-danger"}`}>
              {chain}
            </p>
          )}
          <ol className="m-0 flex max-h-[480px] list-none flex-col overflow-auto rounded-xl border border-line p-0 text-sm">
            {data.log.map((l) => (
              <li key={l.id} className="grid grid-cols-[110px_1fr] gap-3 border-b border-line-soft px-4 py-2.5 last:border-0">
                <span className="text-dim">{ago(l.at)}</span>
                <span>
                  <strong>{l.action}</strong> {l.target && <span className="text-muted">· {l.target}</span>} <span className="text-muted">· {l.actor_email ?? "system"}</span>
                  <span className="ml-2 font-mono text-xs text-dim">{l.hash.slice(0, 10)}</span>
                </span>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="How the backend keeps strangers out">
          <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
            {LAYERS.map(([k, t, d], i) => (
              <li key={k} className="rounded-[20px] border border-line p-5">
                <div className="kicker text-gold">
                  {String(i + 1).padStart(2, "0")} · {k.toUpperCase()}
                </div>
                <h3 className="m-0 mt-2 text-lg font-bold">{t}</h3>
                <p className="m-0 mt-1.5 text-sm leading-relaxed text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </Section>
      </main>

      {confirm && (
        <ConfirmModal
          title={confirm.title}
          text={confirm.text}
          cta={confirm.cta}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const c = confirm;
            setConfirm(null);
            void c.run();
          }}
        />
      )}
    </div>
  );
}

function browserName(ua: string | null): string {
  if (!ua) return "Unknown device";
  const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${b} on ${os}` : b;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="m-0 mb-4 font-display text-[40px] font-normal leading-none">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Rule({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <span className="text-sm font-bold">{label}</span>
      {children}
    </div>
  );
}

function ScopePicker({ value, onChange }: { value: PageId[]; onChange: (v: PageId[]) => void }) {
  return (
    <fieldset className="m-0 flex flex-wrap gap-3 border-0 p-0">
      <legend className="mb-2 text-sm font-bold">Pages they can edit</legend>
      {PAGE_IDS.map((p) => (
        <label key={p} className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={value.includes(p)} onChange={(e) => onChange(e.target.checked ? [...value, p] : value.filter((x) => x !== p))} />
          {p === "site" ? "Site-wide" : PAGE_NAMES[p]}
        </label>
      ))}
    </fieldset>
  );
}

type Act = (fn: string, body: unknown, done: string) => Promise<void>;

function OperatorCard({ o, me, conveners, busy, act, confirm }: { o: OperatorRow; me: string; conveners: number; busy: boolean; act: Act; confirm: (c: { title: string; text: string; cta: string; run: () => Promise<void> }) => void }) {
  const self = o.id === me;
  const lastConveners = o.role === "convener" && conveners <= 2;
  const lockReason = self ? "Another convener has to change your role" : lastConveners ? "At least two conveners are required" : undefined;
  const [editing, setEditing] = useState<{ role: Role; scopes: PageId[] } | null>(null);

  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-line p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="m-0 text-lg font-bold">
            {o.name}
            {self && <span className="ml-2 text-sm font-normal text-dim">(you)</span>}
          </h3>
          <p className="m-0 text-sm text-muted">{o.email}</p>
        </div>
        {o.status === "invited" && <span className="rounded-full bg-line px-2 py-0.5 text-[11px]">NOT SIGNED IN YET</span>}
      </div>
      <dl className="m-0 grid grid-cols-2 gap-2 text-sm">
        <Def k="ROLE" v={o.role === "convener" ? "Convener" : "Editor"} />
        <Def k="CAN EDIT" v={scopeLabel(o)} />
        <Def k="2-STEP" v={o.mfa ? "On" : "Off"} />
        <Def k="LAST SIGN-IN" v={o.lastSignIn ? ago(o.lastSignIn) : "Never"} />
      </dl>
      {!o.mfa && <p className="m-0 text-sm text-gold-light">Can't edit anything until 2-step verification is turned on.</p>}
      {editing ? (
        <div className="flex flex-col gap-3 rounded-xl bg-raised p-4">
          {editing.role === "editor" && <ScopePicker value={editing.scopes} onChange={(scopes) => setEditing({ ...editing, scopes })} />}
          <div className="flex gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-sm btn-outline cursor-pointer bg-transparent">
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await act("change-role", { operator: o.id, role: editing.role, scopes: editing.scopes }, "Sent for approval by another convener");
                setEditing(null);
              }}
              className="btn-sm btn-gold cursor-pointer border-0"
            >
              Send for approval
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !!lockReason}
            title={lockReason}
            onClick={() => setEditing(o.role === "convener" ? { role: "editor", scopes: [] } : { role: "convener", scopes: [] })}
            className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-40"
          >
            Make {o.role === "convener" ? "Editor" : "Convener"}
          </button>
          {o.role === "editor" && (
            <button type="button" disabled={busy || self} onClick={() => setEditing({ role: "editor", scopes: o.scopes })} className="btn-sm btn-outline cursor-pointer bg-transparent disabled:opacity-40">
              Change pages
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => void act("revoke-session", { operator: o.id }, `${o.name} is signed out everywhere`)} className="btn-sm btn-outline cursor-pointer bg-transparent">
            Sign out everywhere
          </button>
          <button
            type="button"
            disabled={busy || !!lockReason}
            title={self ? "You can't remove yourself" : lockReason}
            onClick={() =>
              confirm({
                title: `Remove ${o.name}?`,
                text: "Their access ends and every session is signed out immediately. Their name stays in the history.",
                cta: "Remove",
                run: () => act("remove-operator", { operator: o.id }, `${o.name} removed`),
              })
            }
            className="btn-sm cursor-pointer border border-danger bg-transparent text-danger disabled:opacity-40"
          >
            Remove
          </button>
        </div>
      )}
    </article>
  );
}

function Def({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[11px] tracking-[0.1em] text-dim">{k}</dt>
      <dd className="m-0">{v}</dd>
    </div>
  );
}

function InviteForm({ existing, pending, busy, onSend }: { existing: string[]; pending: string[]; busy: boolean; onSend: (b: unknown) => Promise<void> }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [scopes, setScopes] = useState<PageId[]>([]);
  const [err, setErr] = useState("");

  const check = (): string => {
    const e = email.trim().toLowerCase();
    if (!e) return "Enter an email address.";
    if (!/^[a-z0-9._%+-]+@rvce\.edu\.in$/.test(e)) return "Only @rvce.edu.in accounts can be operators.";
    if (existing.includes(e)) return "That person is already an operator.";
    if (pending.includes(e)) return "There's already a request for this email.";
    if (role === "editor" && scopes.length === 0) return "Pick at least one page they can edit.";
    return "";
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4 rounded-[20px] border border-line p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const problem = check();
        setErr(problem);
        if (problem) return;
        await onSend({ email: email.trim().toLowerCase(), name: name.trim(), role, scopes: role === "editor" ? scopes : [] });
        setEmail("");
        setName("");
        setScopes([]);
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-e`} className="text-sm font-bold">
            RVCE email
          </label>
          <input id={`${id}-e`} type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={err ? true : undefined} aria-describedby={err ? `${id}-err` : undefined} placeholder="name@rvce.edu.in" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-n`} className="text-sm font-bold">
            Name
          </label>
          <input id={`${id}-n`} className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-r`} className="text-sm font-bold">
            Role
          </label>
          <select id={`${id}-r`} className="field" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="editor">Editor</option>
            <option value="convener">Convener</option>
          </select>
        </div>
      </div>
      {role === "editor" && <ScopePicker value={scopes} onChange={setScopes} />}
      {err && (
        <p id={`${id}-err`} role="alert" className="m-0 text-sm font-medium text-danger">
          {err}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn-sm btn-gold cursor-pointer self-start border-0">
        Send for approval
      </button>
    </form>
  );
}
