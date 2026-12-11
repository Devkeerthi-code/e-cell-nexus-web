import { operatorFunction, rpc } from "../_shared/gateway.ts";

interface Body { operator: string }

// Ends access and every session at once. Not yourself; never below 2 conveners. History keeps their name.
operatorFunction<Body>({ need: "sensitive", conveners: true }, async ({ body, actor }) => {
  return await rpc("op_remove_operator", { ...actor, p_operator: body.operator });
});
