import { operatorFunction, rpc } from "../_shared/gateway.ts";
import { cleanAndValidate, summaryOf } from "../_shared/content-gate.ts";
import { PAGE_NAMES, type PageId } from "../_shared/pages.ts";
import { withResolved } from "../_shared/media-resolve.ts";

interface Body { page: PageId; content: unknown; base_version: number; summary?: string }

// Conveners only, with a 2-step check from the last 5 minutes. A stale base_version is a 409 conflict.
operatorFunction<Body>({ need: "sensitive", conveners: true, page: (b) => b.page }, async ({ body, actor }) => {
  const content = await withResolved(body.page, cleanAndValidate(body.page, body.content));
  const result = await rpc<Record<string, unknown>>("op_publish", {
    ...actor, p_page: body.page, p_content: content, p_base: Number(body.base_version) || 0,
    p_summary: summaryOf(body.summary, `Published ${PAGE_NAMES[body.page]}`),
  });
  return result;
});
