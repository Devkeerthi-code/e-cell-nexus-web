/** CSV with every cell quoted; leading = + - @ are prefixed so spreadsheets don't run them as formulas. */
export function toCsv(rows: Record<string, string>[], columns: string[]): string {
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return [columns.map(cell).join(","), ...rows.map((r) => columns.map((c) => cell(r[c] ?? "")).join(","))].join("\r\n");
}
