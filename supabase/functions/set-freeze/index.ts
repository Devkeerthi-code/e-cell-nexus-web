import { HttpError, json, errorResponse, admin, rpc, clientIp, corsHeaders } from "../_shared/gateway.ts";

// Freeze must keep working while frozen, so it can't use the shared gate's freeze check. It still verifies the
// JWT here and Postgres (op_set_freeze) re-checks convener, 2-step session and step-up.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  try {
    if (req.method !== "POST") throw new HttpError("bad_request", "Use POST.");
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) throw new HttpError("unauthorized", "Sign in first.");
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "=")));
    const body = await req.json();
    const result = await rpc("op_set_freeze", {
      p_actor: data.user.id,
      p_auth: { aal: claims.aal, amr: claims.amr, session_id: claims.session_id, ip: clientIp(req), ua: req.headers.get("user-agent") ?? "" },
      p_on: body.on === true,
    });
    return json(req, { ok: true, ...(result as Record<string, unknown>) });
  } catch (e) {
    return errorResponse(req, e);
  }
});
