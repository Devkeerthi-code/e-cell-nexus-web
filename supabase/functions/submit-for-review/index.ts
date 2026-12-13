import { operatorFunction, rpc } from "../_shared/gateway.ts";
import { cleanAndValidate, summaryOf } from "../_shared/content-gate.ts";
import { PAGE_NAMES, type PageId } from "../_shared/pages.ts";
import { withResolved } from "../_shared/media-resolve.ts";

interface Body { page: PageId; content: unknown; base_version: number; summary?: string }

// Editors: send a page for a convener to publish. A newer submission replaces the older one.
operatorFunction<Body>({ need: "write", page: (b) => b.page }, async ({ body, actor }) => {
  const content = await withResolved(body.page, cleanAndValidate(body.page, body.content));
  return await rpc<Record<string, unknown>>("op_submit_review", {
    ...actor, p_page: body.page, p_content: content, p_base: Number(body.base_version) || 0,
    p_summary: summaryOf(body.summary, `Changes to ${PAGE_NAMES[body.page]}`),
  });
});
