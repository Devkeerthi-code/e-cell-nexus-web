import { operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";

interface Body { type: "review" | "access"; id: string; reason?: string; cancel?: boolean }

// Conveners, with step-up. "cancel" withdraws your own access request.
operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  if (body.type === "access") return await rpc("op_decide_access", { ...actor, p_request: body.id, p_decision: body.cancel ? "cancel" : "decline" });
  if (body.type !== "review") throw new HttpError("bad_request", "Say what to reject.");
  const reason = typeof body.reason === "string" ? body.reason.replace(/<[^>]*>/g, "").slice(0, 500) : null;
  return await rpc("op_decide_review", { ...actor, p_review: body.id, p_approve: false, p_reason: reason });
});
