import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { OpError, rpcRead, tokenClaims, type MyOperator } from "./api";
import { StepUpModal } from "./ui";

const ABSOLUTE_MS = 8 * 3600_000;

type Status = "loading" | "not-configured" | "signed-out" | "needs-mfa" | "ready";

interface Ctx {
  status: Status;
  session: Session | null;
  op: MyOperator | null;
  /** ms until the session ends (idle or absolute, whichever is first); null when not signed in. */
  remainingMs: number | null;
  staySignedIn: () => void;
  refreshOperator: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Runs a sensitive action; if the server asks for a fresh 2-step code, asks for one and retries once. */
  withStepUp: <T>(action: () => Promise<T>) => Promise<T>;
}

const SessionContext = createContext<Ctx | null>(null);

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export function useOperator(): Ctx {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useOperator outside OperatorSessionProvider");
  return ctx;
}

/** Sign-in time from the token's amr claims (the first-factor entry). */
function signedInAt(session: Session): number {
  const amr = tokenClaims(session.access_token).amr ?? [];
  const first = amr.filter((a) => a.method !== "totp").map((a) => a.timestamp * 1000);
  return first.length ? Math.min(...first) : Date.now();
}

export function OperatorSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [op, setOp] = useState<MyOperator | null>(null);
  const [status, setStatus] = useState<Status>(supabase ? "loading" : "not-configured");
  const [now, setNow] = useState(() => Date.now());
  const lastActive = useRef(Date.now());
  const [stepUp, setStepUp] = useState<{ resolve: () => void; reject: (e: unknown) => void } | null>(null);

  const refreshOperator = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const s = data.session;
    setSession(s);
    if (!s) {
      setOp(null);
      setStatus("signed-out");
      return;
    }
    const me = await rpcRead<MyOperator | null>("my_operator").catch(() => null);
    if (!me) {
      // Not on the list (or removed): the server already refuses every call; drop the session here too.
      await supabase.auth.signOut();
      setOp(null);
      setStatus("signed-out");
      return;
    }
    setOp(me);
    setStatus(tokenClaims(s.access_token).aal === "aal2" ? "ready" : "needs-mfa");
  }, []);

  useEffect(() => {
    if (!supabase) return;
    void refreshOperator();
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_OUT") {
        setOp(null);
        setStatus("signed-out");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshOperator]);

  // Activity resets the idle timer; a 1 s tick drives the countdown.
  useEffect(() => {
    const bump = () => (lastActive.current = Date.now());
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, bump));
      window.clearInterval(t);
    };
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setOp(null);
    setStatus("signed-out");
  }, []);

  let remainingMs: number | null = null;
  if (session && op) {
    const idleEnd = lastActive.current + op.settings.idleTimeoutMinutes * 60_000;
    const absEnd = signedInAt(session) + ABSOLUTE_MS;
    remainingMs = Math.min(idleEnd, absEnd) - now;
  }
  useEffect(() => {
    if (remainingMs !== null && remainingMs <= 0) void signOut();
  }, [remainingMs, signOut]);

  const staySignedIn = useCallback(() => {
    lastActive.current = Date.now();
    void supabase?.auth.refreshSession();
  }, []);

  const withStepUp = useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
    try {
      return await action();
    } catch (e) {
      if (!(e instanceof OpError) || e.code !== "step_up_required") throw e;
      await new Promise<void>((resolve, reject) => setStepUp({ resolve, reject }));
      return await action();
    }
  }, []);

  return (
    <SessionContext.Provider value={{ status, session, op, remainingMs, staySignedIn, refreshOperator, signOut, withStepUp }}>
      {children}
      {stepUp && (
        <StepUpModal
          onDone={() => {
            stepUp.resolve();
            setStepUp(null);
          }}
          onCancel={() => {
            stepUp.reject(new OpError("cancelled", "Cancelled."));
            setStepUp(null);
          }}
        />
      )}
    </SessionContext.Provider>
  );
}

/** Only for signed-in operators with a 2-step session; conveners-only pages pass `conveners`. */
export function RequireOperator({ children, conveners = false }: { children: ReactNode; conveners?: boolean }) {
  const { status, op } = useOperator();
  if (status === "loading") return <p className="p-10 text-muted">Checking your session…</p>;
  if (status !== "ready" || !op) return <Navigate to="/operator/sign-in" replace />;
  if (conveners && op.role !== "convener") return <Navigate to="/operator" replace />;
  return <>{children}</>;
}
