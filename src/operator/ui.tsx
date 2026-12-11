import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { OpError } from "./api";
import { totpFactorId, verifyCode } from "./mfa";

/** Centered dialog: traps nothing fancy, but focuses its first control and closes on Escape. */
export function Modal({ title, children, onClose, labelledBy }: { title: string; children: ReactNode; onClose: () => void; labelledBy?: string }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("input, button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-5">
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={labelledBy ?? id} className="w-full max-w-[440px] rounded-[20px] border border-line bg-panel p-7">
        <h2 id={id} className="m-0 font-display text-[34px] font-normal leading-none">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

/** Asks for a 6-digit code. Verifying it refreshes the session with a new 2-step timestamp (step-up). */
export function StepUpModal({
  title = "Confirm it’s you",
  text = "Enter the code from your authenticator app to continue.",
  cta = "Confirm",
  onDone,
  onCancel,
}: {
  title?: string;
  text?: string;
  cta?: string;
  onDone: () => void | Promise<void>;
  onCancel: () => void;
}) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const id = useId();

  const submit = async () => {
    if (!/^\d{6}$/.test(code)) return setErr("Enter all 6 digits.");
    setBusy(true);
    try {
      const factor = await totpFactorId();
      if (!factor) throw new OpError("mfa_required", "Set up 2-step verification first.");
      await verifyCode(factor, code);
      await onDone();
    } catch (e) {
      setCode("");
      if (e instanceof OpError && e.code === "locked") setLocked(true);
      setErr(e instanceof Error ? e.message : "That didn’t work.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onCancel}>
      <p className="m-0 mt-3 text-[15px] leading-relaxed text-muted">{text}</p>
      {locked ? (
        <p role="alert" className="m-0 mt-5 rounded-xl bg-alarm p-4 text-sm font-medium text-danger">
          {err}
        </p>
      ) : (
        <form
          className="mt-5 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label htmlFor={id} className="text-sm font-bold">
            6-digit code from your authenticator app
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
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? `${id}-err` : undefined}
            className="field w-full text-center font-mono text-2xl tracking-[0.5em]"
          />
          {err && (
            <p id={`${id}-err`} role="alert" className="m-0 text-sm font-medium text-danger">
              {err}
            </p>
          )}
          <div className="mt-3 flex justify-end gap-2.5">
            <button type="button" onClick={onCancel} className="btn-sm btn-outline cursor-pointer bg-transparent">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-sm btn-gold cursor-pointer border-0 disabled:opacity-60">
              {busy ? "Checking…" : cta}
            </button>
          </div>
        </form>
      )}
      {locked && (
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onCancel} className="btn-sm btn-outline cursor-pointer bg-transparent">
            Close
          </button>
        </div>
      )}
    </Modal>
  );
}

export function ConfirmModal({ title, text, cta, cancel = "Cancel", onConfirm, onCancel }: { title: string; text: string; cta: string; cancel?: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="m-0 mt-3 text-[15px] leading-relaxed text-muted">{text}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <button type="button" onClick={onCancel} className="btn-sm btn-outline cursor-pointer bg-transparent">
          {cancel}
        </button>
        <button type="button" onClick={onConfirm} className="btn-sm btn-gold cursor-pointer border-0">
          {cta}
        </button>
      </div>
    </Modal>
  );
}

export function Banner({ tone, children }: { tone: "warn" | "alarm" | "info"; children: ReactNode }) {
  const cls = tone === "alarm" ? "bg-alarm border-danger" : tone === "warn" ? "bg-warn border-gold" : "bg-raised border-info";
  return (
    <div role={tone === "info" ? "status" : "alert"} className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-[18px] py-3 text-sm ${cls}`}>
      {children}
    </div>
  );
}

// Toasts: one at a time, optional Undo.
interface Toast {
  text: string;
  undo?: () => void;
  tone?: "ok" | "error";
}
const ToastContext = createContext<(t: Toast) => void>(() => undefined);
// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number>();
  const show = useCallback((t: Toast) => {
    setToast(t);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), t.undo ? 8000 : 4000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[70] -translate-x-1/2">
        {toast && (
          <div className={`pointer-events-auto flex items-center gap-4 rounded-full px-5 py-3 text-sm font-medium shadow-lg ${toast.tone === "error" ? "bg-alarm text-danger" : "bg-cream text-graphite"}`}>
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-inherit underline"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function OperatorBadge({ children = "OPERATOR" }: { children?: ReactNode }) {
  return <span className="rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] text-graphite">{children}</span>;
}
