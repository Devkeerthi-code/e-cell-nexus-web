import { operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";
import { cleanDraft } from "../_shared/content-gate.ts";
import type { PageId } from "../_shared/pages.ts";
import { withResolved } from "../_shared/media-resolve.ts";

interface Body { page: PageId; content: unknown; base_version: number }

// Autosave. Stored as plain text; incomplete drafts are kept (they're private) and their issues returned.
// Pictures with a new source are resolved now (within a time budget); a failed resolution never fails the save.
// The write uses the caller's JWT, so Postgres RLS re-checks scope, 2-step and freeze.
operatorFunction<Body>({ need: "write", page: (b) => b.page }, async ({ body, op, asUser, actor }) => {
  const base = Number.isInteger(body.base_version) && body.base_version >= 0 ? body.base_version : 0;
  const { clean, issues } = cleanDraft(body.page, body.content);
  const { error } = await asUser.from("page_drafts").upsert(
    { page: body.page, operator_id: op.id, content: await withResolved(body.page, clean), base_version: base, updated_at: new Date().toISOString() },
    { onConflict: "page,operator_id" },
  );
  if (error) throw new HttpError("forbidden", "The database refused this save.");
  await rpc("op_audit", { ...actor, p_action: "draft.saved", p_target: body.page, p_details: {} });
  return { saved: true, issues };
});
