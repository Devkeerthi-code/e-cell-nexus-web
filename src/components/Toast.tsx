import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

// Toasts for the whole site: one at a time, gone after 4 s (8 s with Undo), paused while hovered or focused,
// and announced through an aria-live region.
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
  const left = useRef(0);
  const startedAt = useRef(0);
  const run = (ms: number) => {
    window.clearTimeout(timer.current);
    left.current = ms;
    startedAt.current = Date.now();
    timer.current = window.setTimeout(() => setToast(null), ms);
  };
  const show = useCallback((t: Toast) => {
    setToast(t);
    run(t.undo ? 8000 : 4000);
  }, []);
  const pause = () => {
    window.clearTimeout(timer.current);
    left.current = Math.max(1000, left.current - (Date.now() - startedAt.current));
  };
  const resume = () => toast && run(left.current);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[70] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {toast && (
          <div
            onPointerEnter={pause}
            onPointerLeave={resume}
            onFocus={pause}
            onBlur={resume}
            className={`pointer-events-auto flex items-center gap-4 rounded-full px-5 py-3 text-sm font-medium shadow-lg ${toast.tone === "error" ? "bg-alarm text-danger" : "bg-cream text-graphite"}`}
          >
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
