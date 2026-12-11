import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { OpError, rpcRead, type MyOperator } from "./api";
import { useOperator } from "./session";
import { verifyCode } from "./mfa";

type Step =
  | { kind: "signin" }
  | { kind: "checking"; email?: string }
  | { kind: "enroll"; factorId: string; qr: string; secret: string }
  | { kind: "verify"; factorId: string }
  | { kind: "denied"; reason: string; email: string; text: string }
  | { kind: "locked"; until: string }
  | { kind: "success"; op: MyOperator }
  | { kind: "not-configured" };

/** The access hook refuses with "reason:email:text". */
function parseRefusal(message: string): Step {
  const [reason, email, ...rest] = message.split(":");
  if (!["not_on_list", "wrong_domain", "email_unverified", "frozen"].includes(reason)) {
    return { kind: "denied", reason: "error", email: "", text: "Sign-in didn't complete. Try again." };
  }
  return { kind: "denied", reason, email, text: rest.join(":") };
}

const DENIED_TITLES: Record<string, string> = {
  not_on_list: "No operator access",
  wrong_domain: "Use your RVCE account",
  email_unverified: "Email not verified",
  frozen: "Editing is frozen",
  error: "Sign-in didn't complete",
};

export default function SignIn() {
  const { refreshOperator } = useOperator();
  const [step, setStep] = useState<Step>(supabase ? { kind: "checking" } : { kind: "not-configured" });
  const started = useRef(false);

  // After Google: exchange the code (the hook may refuse), then decide enrol / verify / done.
  useEffect(() => {
    if (!supabase || started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const run = async () => {
      const urlError = params.get("error_description");
      const code = params.get("code");
      if (urlError || code) window.history.replaceState(null, "", window.location.pathname);
      if (urlError) return setStep(parseRefusal(urlError));
      if (code) {
        const { error } = await supabase!.auth.exchangeCodeForSession(code);
        if (error) return setStep(parseRefusal(error.message));
      }
      const { data } = await supabase!.auth.getSession();
      if (!data.session) return setStep({ kind: "signin" });
      setStep({ kind: "checking", email: data.session.user.email });
      await next();
    };
    run().catch(() => setStep({ kind: "denied", reason: "error", email: "", text: "We couldn't reach the sign-in service. Check your connection and try again." }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function next() {
    const db = supabase!;
    const op = await rpcRead<MyOperator | null>("my_operator").catch(() => null);
    if (!op) {
      const email = (await db.auth.getUser()).data.user?.email ?? "";
      await db.auth.signOut();
      return setStep({ kind: "denied", reason: "not_on_list", email, text: "" });
    }
    if (op.lockedUntil && new Date(op.lockedUntil) > new Date()) return setStep({ kind: "locked", until: op.lockedUntil });
    const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal2") {
      await refreshOperator();
      return setStep({ kind: "success", op });
    }
    const { data: factors } = await db.auth.mfa.listFactors();
    const verified = factors?.totp.find((f) => f.status === "verified");
    if (verified) return setStep({ kind: "verify", factorId: verified.id });
    // First sign-in: enrolment is required. Clear half-finished attempts first.
    for (const f of factors?.all ?? []) if (f.status !== "verified") await db.auth.mfa.unenroll({ factorId: f.id });
    const { data: enrolled, error } = await db.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app" });
    if (error || !enrolled) return setStep({ kind: "denied", reason: "error", email: "", text: "Couldn't start 2-step setup." });
    setStep({ kind: "enroll", factorId: enrolled.id, qr: enrolled.totp.qr_code, secret: enrolled.totp.secret });
  }

  const start = async () => {
    setStep({ kind: "checking" });
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/operator/sign-in`,
        // hd is only a hint to Google's account picker; the access hook enforces the domain.
        queryParams: { hd: "rvce.edu.in", prompt: "select_account" },
      },
    });
    if (error) setStep({ kind: "denied", reason: "error", email: "", text: error.message });
  };

  const back = async () => {
    await supabase?.auth.signOut();
    setStep({ kind: "signin" });
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-7 md:px-10">
        <Link to="/" className="font-display text-[30px] leading-none tracking-[0.04em] no-underline">
          E-CELL <span className="text-gold">RVCE</span>
        </Link>
        <Link to="/" className="text-sm text-muted">
          ← Back to site
        </Link>
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-[480px]">
          <div className="kicker mb-5 flex items-center gap-2 text-gold">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            OPERATOR ACCESS
          </div>
          <StepView step={step} onStart={start} onBack={back} onVerified={next} />
          <ul className="m-0 mt-10 flex list-none flex-col gap-2.5 border-t border-line p-0 pt-6 text-sm text-muted">
            {["Approved Google accounts only — no passwords stored here", "2-step verification required for every operator", "Every sign-in is logged and emailed to the conveners"].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span aria-hidden="true" className="text-gold">
                  ✓
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </main>
      <p className="m-0 pb-8 text-center text-sm text-muted">
        Not an E-Cell head? <Link to="/join">Join E-Cell</Link> instead.
      </p>
    </div>
  );
}

const H1 = ({ children }: { children: ReactNode }) => <h1 className="m-0 font-display text-[56px] font-normal leading-[0.95]">{children}</h1>;
const Lead = ({ children }: { children: ReactNode }) => <p className="m-0 mt-3 text-[17px] leading-relaxed text-muted">{children}</p>;

function StepView({ step, onStart, onBack, onVerified }: { step: Step; onStart: () => void; onBack: () => void; onVerified: () => Promise<void> }) {
  switch (step.kind) {
    case "not-configured":
      return (
        <>
          <H1>Operator mode isn't connected</H1>
          <Lead>This build has no Supabase project configured. See docs/PHASE-2-NOTES.md.</Lead>
        </>
      );
    case "signin":
      return (
        <>
          <H1>Sign in to edit the site</H1>
          <Lead>Only E-Cell heads on the approved list can sign in. Use your RVCE Google account.</Lead>
          <button type="button" onClick={onStart} className="btn btn-gold mt-7 inline-flex cursor-pointer items-center gap-2.5 border-0">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="15" r="4" />
              <path d="M10.8 12.2L19 4M16 7l3 3M14 9l2 2" />
            </svg>
            Continue with Google
          </button>
        </>
      );
    case "checking":
      return (
        <>
          <H1>Checking access…</H1>
          <Lead>
            {step.email ? (
              <>
                Signed in with Google as <strong className="text-cream">{step.email}</strong>. Matching against the operator list.
              </>
            ) : (
              "One moment."
            )}
          </Lead>
        </>
      );
    case "enroll":
      return (
        <>
          <H1>Turn on 2-step verification</H1>
          <Lead>Every operator needs it. Scan this with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password…), then enter the 6-digit code it shows.</Lead>
          <img src={step.qr} alt="QR code for your authenticator app" width={180} height={180} className="mt-6 rounded-xl bg-cream p-2" />
          <p className="m-0 mt-3 text-sm text-muted">
            Can't scan? Enter this key: <code className="break-all text-cream">{step.secret}</code>
          </p>
          <CodeForm factorId={step.factorId} cta="Turn on & continue" onVerified={onVerified} />
        </>
      );
    case "verify":
      return (
        <>
          <H1>Confirm it's you</H1>
          <Lead>Enter the 6-digit code from your authenticator app. Operators must have 2-step verification on.</Lead>
          <CodeForm factorId={step.factorId} cta="Verify & continue" onVerified={onVerified} />
        </>
      );
    case "locked":
      return (
        <>
          <H1>Too many wrong codes</H1>
          <div role="alert" className="mt-5 rounded-xl bg-alarm p-4 text-[15px] text-danger">
            Sign-in and sensitive actions are locked until {new Date(step.until).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}. The conveners have been alerted.
          </div>
          <button type="button" onClick={onBack} className="btn-sm btn-outline mt-6 cursor-pointer bg-transparent">
            Sign out
          </button>
        </>
      );
    case "denied":
      return (
        <>
          <H1>{DENIED_TITLES[step.reason]}</H1>
          <div role="alert" className="mt-5 rounded-xl bg-alarm p-4 text-[15px] leading-relaxed text-danger">
            {step.reason === "not_on_list" && (
              <>
                <strong>{step.email || "This account"}</strong> isn't on the operator list. You've been signed out. This attempt has been logged.
              </>
            )}
            {step.reason === "wrong_domain" && (
              <>
                <strong>{step.email}</strong> isn't an RVCE account. Only @rvce.edu.in Google accounts can be operators. You've been signed out. This attempt has been logged.
              </>
            )}
            {step.reason === "email_unverified" && <>Google hasn't verified the email on this account, so it can't be used. This attempt has been logged.</>}
            {step.reason === "frozen" && <>A convener has frozen all editing. Editors can sign in again once it's unfrozen.</>}
            {step.reason === "error" && step.text}
          </div>
          {step.reason === "not_on_list" && <Lead>If you're a new head, ask a convener to add your RVCE email.</Lead>}
          <button type="button" onClick={onBack} className="btn-sm btn-outline mt-6 cursor-pointer bg-transparent">
            Try a different account
          </button>
        </>
      );
    case "success":
      return (
        <>
          <H1>Welcome back, {step.op.name.split(" ")[0]}</H1>
          <Lead>
            Role: <strong className="text-cream">{step.op.role === "convener" ? "Convener" : "Editor"}</strong> · session ends after {step.op.settings.idleTimeoutMinutes} minutes of inactivity.
          </Lead>
          <Link to="/operator" className="btn btn-gold mt-7 inline-block no-underline">
            Open the editor →
          </Link>
        </>
      );
  }
}

function CodeForm({ factorId, cta, onVerified }: { factorId: string; cta: string; onVerified: () => Promise<void> }) {
  const id = useId();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  return (
    <form
      className="mt-6 flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^\d{6}$/.test(code)) return setErr("Enter all 6 digits.");
        setBusy(true);
        try {
          await verifyCode(factorId, code);
          await onVerified();
        } catch (ex) {
          setCode("");
          if (ex instanceof OpError && ex.code === "locked") setLocked(true);
          setErr(ex instanceof Error ? ex.message : "That didn’t work.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor={id} className="text-sm font-bold">
        Verification code
      </label>
      <input
        id={id}
        value={code}
        onChange={(e) => {
          setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
          setErr("");
        }}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        disabled={locked}
        aria-invalid={err ? true : undefined}
        aria-describedby={err ? `${id}-err` : undefined}
        className="field w-full font-mono text-2xl tracking-[0.4em]"
      />
      {err && (
        <p id={`${id}-err`} role="alert" className="m-0 text-sm font-medium text-danger">
          {err}
        </p>
      )}
      <button type="submit" disabled={busy || locked} className="btn btn-gold mt-3 cursor-pointer border-0 disabled:opacity-60">
        {busy ? "Checking…" : cta}
      </button>
    </form>
  );
}
