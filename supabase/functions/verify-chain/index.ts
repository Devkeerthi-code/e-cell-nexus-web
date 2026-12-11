import { operatorFunction, rpc } from "../_shared/gateway.ts";

// Recomputes every page's version chain and the security log chain.
operatorFunction<Record<string, never>>({ need: "read", conveners: true }, async ({ actor }) => {
  return await rpc("op_verify_chains", actor);
});
