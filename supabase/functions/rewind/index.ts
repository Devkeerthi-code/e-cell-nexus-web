import { operatorFunction, rpc } from "../_shared/gateway.ts";
import type { PageId } from "../_shared/pages.ts";

interface Body { page: PageId; version: number }

// Restores version N as a new version, after verifying the page's hash chain (refuses if broken).
operatorFunction<Body>({ need: "sensitive", conveners: true, page: (b) => b.page }, async ({ body, actor }) => {
  return await rpc("op_rewind", { ...actor, p_page: body.page, p_version: Number(body.version) });
});
