import { operatorFunction, rpc } from "../_shared/gateway.ts";
import type { PageId } from "../_shared/pages.ts";

interface Body { page: PageId; action: "claim" | "takeover" | "release" }

// Presence lock behind the "[name] is editing this page" banner. The editor calls "claim" every 60 seconds.
operatorFunction<Body>({ need: "read", page: (b) => b.page }, async ({ body, actor }) => {
  if (body.action === "release") {
    await rpc("op_release_lock", { ...actor, p_page: body.page });
    return { released: true };
  }
  return await rpc("op_claim_lock", { ...actor, p_page: body.page, p_takeover: body.action === "takeover" });
});
