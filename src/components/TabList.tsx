import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { panelId, tabId } from "./tabIds";

export type TabItem = { key: string; content: ReactNode };

type Props = {
  label: string;
  idPrefix: string;
  tabs: TabItem[];
  selected: string;
  onSelect: (key: string) => void;
  className?: string;
  tabClassName: (selected: boolean) => string;
};


/** WAI-ARIA tabs: arrow keys, Home and End move between tabs. Render the panel with panelId()/tabId(). */
export function TabList({ label, idPrefix, tabs, selected, onSelect, className, tabClassName }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowDown: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, ArrowUp: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onSelect(tabs[next].key);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className={className}>
      {tabs.map((t, i) => {
        const on = t.key === selected;
        return (
          <button
            key={t.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={tabId(idPrefix, t.key)}
            aria-selected={on}
            aria-controls={panelId(idPrefix)}
            tabIndex={on ? 0 : -1}
            onClick={() => onSelect(t.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={tabClassName(on)}
          >
            {t.content}
          </button>
        );
      })}
    </div>
  );
}
