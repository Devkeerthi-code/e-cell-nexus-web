import { test } from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "./csv.ts";

test("CSV export quotes cells and defuses spreadsheet formulas", () => {
  const csv = toCsv([{ name: '=HYPERLINK("x")', note: 'say "hi"' }, { name: "@SUM(A1)", note: "-1" }], ["name", "note"]);
  assert.equal(csv, '"name","note"\r\n"\'=HYPERLINK(""x"")","say ""hi"""\r\n"\'@SUM(A1)","\'-1"');
});
