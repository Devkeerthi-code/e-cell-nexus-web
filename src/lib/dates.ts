const DAY_MS = 86_400_000;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Parses a strict YYYY-MM-DD date (rejecting 2027-02-31) to a UTC midnight timestamp, or null. */
export function parseIsoDay(raw: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const t = Date.UTC(y, mo, d);
  const back = new Date(t);
  return back.getUTCFullYear() === y && back.getUTCMonth() === mo && back.getUTCDate() === d ? t : null;
}

export type Countdown =
  | { state: "none" }
  | { state: "before"; days: number; hours: number; minutes: number; seconds: number }
  | { state: "during" }
  | { state: "after" };

// Events open at 09:00 IST (03:30 UTC) on the start date.
const START_OFFSET_MS = 3.5 * 3_600_000;

export function getCountdown(startDate: string, days: number, now: number): Countdown {
  const day = parseIsoDay(startDate);
  if (day === null) return { state: "none" };
  const start = day + START_OFFSET_MS;
  if (now >= start + days * DAY_MS) return { state: "after" };
  if (now >= start) return { state: "during" };
  const left = Math.floor((start - now) / 1000);
  return {
    state: "before",
    days: Math.floor(left / 86_400),
    hours: Math.floor((left % 86_400) / 3_600),
    minutes: Math.floor((left % 3_600) / 60),
    seconds: left % 60,
  };
}

/** "26–27 FEB 2027", "28 FEB – 1 MAR 2027", "31 DEC 2026 – 1 JAN 2027"; empty string for an invalid date. */
export function formatDateRange(startDate: string, days: number): string {
  const start = parseIsoDay(startDate);
  if (start === null) return "";
  const a = new Date(start);
  const b = new Date(start + (Math.max(1, days) - 1) * DAY_MS);
  const fmt = (d: Date, withYear: boolean) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ""}`;
  if (days <= 1) return fmt(a, true);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${fmt(a, true)} – ${fmt(b, true)}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${fmt(a, false)} – ${fmt(b, true)}`;
  return `${a.getUTCDate()}–${fmt(b, true)}`;
}

const compact = (t: number) => new Date(t).toISOString().slice(0, 10).replace(/-/g, "");

/** Google Calendar all-day event link. The end date is exclusive, so a 2-day event on the 26th ends on the 28th. */
export function googleCalendarUrl(title: string, startDate: string, days: number, location: string): string | null {
  const start = parseIsoDay(startDate);
  if (start === null) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${compact(start)}/${compact(start + Math.max(1, days) * DAY_MS)}`,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** An event with a date is past once its last day is over (end of day, IST); without a date the authored value wins. */
export function isPastEvent(fallback: "upcoming" | "past", startDate: string | undefined, days: number, now: number): boolean {
  const day = startDate ? parseIsoDay(startDate) : null;
  if (day === null) return fallback === "past";
  return now >= day + days * DAY_MS - 5.5 * 3_600_000;
}
