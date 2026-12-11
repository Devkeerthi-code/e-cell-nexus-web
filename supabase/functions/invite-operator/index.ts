import { operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";
import { isPageId } from "../_shared/pages.ts";

interface Body { email: string; name?: string; role: "convener" | "editor"; scopes?: string[] }

// Sends a new operator for a second convener's approval. @rvce.edu.in only.
operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  if (body.role !== "convener" && body.role !== "editor") throw new HttpError("bad_request", "Pick a role.");
  const scopes = (body.scopes ?? []).filter(isPageId);
  return await rpc("op_invite", { ...actor, p_email: String(body.email ?? ""), p_name: String(body.name ?? "").slice(0, 80), p_role: body.role, p_scopes: scopes });
});
