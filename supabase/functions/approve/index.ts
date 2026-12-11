import { admin, operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";
import { cleanAndValidate } from "../_shared/content-gate.ts";
import { isPageId } from "../_shared/pages.ts";

interface Body { type: "review" | "access"; id: string }

// Conveners, with step-up. Never your own request (checked again in Postgres and by a table constraint).
operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  if (body.type === "access") return await rpc("op_decide_access", { ...actor, p_request: body.id, p_decision: "approve" });
  if (body.type !== "review") throw new HttpError("bad_request", "Say what to approve.");
  const { data: review } = await admin.from("review_requests").select("page, content").eq("id", body.id).maybeSingle();
  if (!review || !isPageId(review.page)) throw new HttpError("not_found", "That request isn't waiting any more.");
  cleanAndValidate(review.page, review.content); // re-validate before it goes live
  return await rpc("op_decide_review", { ...actor, p_review: body.id, p_approve: true, p_reason: null });
});
