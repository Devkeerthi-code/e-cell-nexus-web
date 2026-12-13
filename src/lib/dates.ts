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

// Events start at 00:00 IST on the start date (18:30 UTC the day before). Every date on the site is IST.
const START_OFFSET_MS = -5.5 * 3_600_000;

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

const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/**
 * An all-day calendar file for Apple Calendar and Outlook. All-day dates carry no timezone, so they are the IST
 * dates whatever the visitor's own timezone. The end date is exclusive, like Google's.
 */
export function icsFile(title: string, startDate: string, days: number, location: string, url = ""): string | null {
  const start = parseIsoDay(startDate);
  if (start === null) return null;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//E-Cell RVCE//Events//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${compact(start)}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@ecell-rvce`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(start)}`,
    `DTEND;VALUE=DATE:${compact(start + Math.max(1, days) * DAY_MS)}`,
    `SUMMARY:${icsText(title)}`,
    `LOCATION:${icsText(location)}`,
    ...(url ? [`URL:${url}`] : []),
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

/** Starts a download of an .ics file in the browser. */
export function downloadIcs(name: string, ics: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "event"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
