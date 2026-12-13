import { json, publicFunction, requireCronSecret, rpc } from "../_shared/gateway.ts";
import { resolveSource, type CacheRow } from "../_shared/media-resolve.ts";

// Scheduled every 6 hours (see docs/PHASE-4-NOTES.md). Re-checks the sources that are due, oldest first:
// deleted or now-private Instagram posts become "gone", changed images are fetched again, failures back off
// exponentially. Stored files are never deleted, so published and rewound versions always load.
publicFunction(async (req) => {
  await requireCronSecret(req);
  const due = await rpc<CacheRow[]>("media_due", { p_limit: 25 });
  const started = Date.now();
  const counts: Record<string, number> = {};
  for (const row of due) {
    if (Date.now() - started > 100_000) break; // stay inside the function's wall-clock limit; the rest waits 6 h
    const r = await resolveSource(row.source, { force: true, prev: row });
    const status = r?.status ?? "none";
    counts[status] = (counts[status] ?? 0) + 1;
  }
  return json(req, { checked: due.length, counts });
});
