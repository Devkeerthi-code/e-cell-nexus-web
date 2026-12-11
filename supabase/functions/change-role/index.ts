import { operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";
import { isPageId } from "../_shared/pages.ts";

interface Body { operator: string; role: "convener" | "editor"; scopes?: string[] }

// Role and scope changes are requests a different convener approves. Never your own; never below 2 conveners.
operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  if (body.role !== "convener" && body.role !== "editor") throw new HttpError("bad_request", "Pick a role.");
  return await rpc("op_change_role", { ...actor, p_operator: body.operator, p_role: body.role, p_scopes: body.scopes ? body.scopes.filter(isPageId) : null });
});
