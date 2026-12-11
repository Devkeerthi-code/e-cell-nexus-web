import { json, publicFunction, requireCronSecret, rpc } from "../_shared/gateway.ts";

// Scheduled weekly (see docs/PHASE-2-NOTES.md). Long-lived tokens last 60 days; refreshing resets that.
publicFunction(async (req) => {
  await requireCronSecret(req);
  const token = (await rpc<string | null>("ig_token_get", {})) ?? Deno.env.get("INSTAGRAM_TOKEN");
  if (!token) return json(req, { refreshed: false, reason: "no token" }, 200);
  const res = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
  if (!res.ok) return json(req, { refreshed: false, status: res.status }, 502);
  const body = await res.json() as { access_token: string; expires_in: number };
  await rpc("ig_token_set", { p_token: body.access_token });
  return json(req, { refreshed: true, expiresIn: body.expires_in });
});
