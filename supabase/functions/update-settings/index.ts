import { operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";

interface Body { idle?: number; passkey?: boolean }

operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  if (body.idle !== undefined && ![15, 30, 60].includes(body.idle)) throw new HttpError("bad_request", "Pick 15, 30 or 60 minutes.");
  return { settings: await rpc("op_update_settings", { ...actor, p_idle: body.idle ?? null, p_passkey: typeof body.passkey === "boolean" ? body.passkey : null }) };
});
