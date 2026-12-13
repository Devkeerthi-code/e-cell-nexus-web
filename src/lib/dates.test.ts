import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDateRange, getCountdown, googleCalendarUrl, icsFile, isPastEvent, parseIsoDay } from "./dates.ts";

const ist = (s: string) => Date.parse(`${s}+05:30`);

test("parseIsoDay rejects bad and impossible dates", () => {
  assert.equal(parseIsoDay(""), null);
  assert.equal(parseIsoDay("soon"), null);
  assert.equal(parseIsoDay("2027-02-31"), null);
  assert.equal(parseIsoDay("2027-2-26"), null);
  assert.equal(parseIsoDay("2027-02-26"), Date.UTC(2027, 1, 26));
});

test("countdown covers all four states", () => {
  assert.deepEqual(getCountdown("", 2, Date.now()), { state: "none" });
  assert.deepEqual(getCountdown("not a date", 2, Date.now()), { state: "none" });
  // The countdown ends at 26 Feb 2027 00:00 IST; the two days end at 28 Feb 00:00 IST.
  assert.deepEqual(getCountdown("2027-02-26", 2, ist("2027-02-25T00:00:00")), { state: "before", days: 1, hours: 0, minutes: 0, seconds: 0 });
  assert.deepEqual(getCountdown("2027-02-26", 2, ist("2027-02-25T23:59:59")), { state: "before", days: 0, hours: 0, minutes: 0, seconds: 1 });
  assert.deepEqual(getCountdown("2027-02-26", 2, ist("2027-02-26T00:00:00")), { state: "during" });
  assert.deepEqual(getCountdown("2027-02-26", 2, ist("2027-02-27T23:59:59")), { state: "during" });
  assert.deepEqual(getCountdown("2027-02-26", 2, ist("2027-02-28T00:00:00")), { state: "after" });
  assert.deepEqual(getCountdown("2027-02-26", 2, ist("2027-02-28T00:00:01")), { state: "after" });
  assert.deepEqual(getCountdown("2020-01-01", 2, Date.now()), { state: "after" });
});

test("date ranges read naturally across months and years", () => {
  assert.equal(formatDateRange("2027-02-26", 2), "26–27 FEB 2027");
  assert.equal(formatDateRange("2027-02-28", 2), "28 FEB – 1 MAR 2027");
  assert.equal(formatDateRange("2026-12-31", 2), "31 DEC 2026 – 1 JAN 2027");
  assert.equal(formatDateRange("2027-02-26", 1), "26 FEB 2027");
  assert.equal(formatDateRange("bad", 2), "");
});

test("calendar end date is exclusive and spans multi-day events", () => {
  const url = googleCalendarUrl("Business Marathon", "2027-02-26", 2, "RVCE");
  assert.ok(url);
  assert.equal(new URL(url).searchParams.get("dates"), "20270226/20270228");
  const oneDay = googleCalendarUrl("X", "2027-02-28", 1, "RVCE");
  assert.ok(oneDay);
  assert.equal(new URL(oneDay).searchParams.get("dates"), "20270228/20270301");
  assert.equal(googleCalendarUrl("X", "", 1, "RVCE"), null);
});

test("events move to past after their last day ends in IST", () => {
  assert.equal(isPastEvent("upcoming", "2027-02-26", 2, ist("2027-02-27T23:59:59")), false);
  assert.equal(isPastEvent("upcoming", "2027-02-26", 2, ist("2027-02-28T00:00:00")), true);
  assert.equal(isPastEvent("past", undefined, 1, 0), true);
  assert.equal(isPastEvent("upcoming", undefined, 1, Date.now()), false);
});

test("ics: all-day IST dates with an exclusive end, escaped text", () => {
  const ics = icsFile("Business Marathon, Day; 1", "2027-02-26", 2, "RVCE, Bengaluru");
  assert.ok(ics);
  assert.match(ics, /DTSTART;VALUE=DATE:20270226\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270228\r\n/);
  assert.ok(ics.includes("SUMMARY:Business Marathon\\, Day\\; 1\r\n"), ics);
  assert.equal(icsFile("X", "bad", 1, "RVCE"), null);
});
