import { operatorFunction, rpc } from "../_shared/gateway.ts";

interface Body { page: string }

// An editor asks the conveners for one more page.
operatorFunction<Body>({ need: "write" }, async ({ body, actor }) => {
  return await rpc("op_request_scope", { ...actor, p_page: String(body.page) });
});
