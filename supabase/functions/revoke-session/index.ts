import { operatorFunction, rpc } from "../_shared/gateway.ts";

interface Body { session?: string; operator?: string; allButMine?: boolean }

// Signs out one session, one operator everywhere, or all of your other devices.
operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  return await rpc("op_revoke_sessions", { ...actor, p_session: body.session ?? null, p_operator: body.operator ?? null, p_all_but_mine: !!body.allButMine });
});
