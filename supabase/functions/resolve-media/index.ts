import { operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";
import { mediaSourceSchema } from "../_shared/content-schema.ts";
import { isAllowedSource } from "../_shared/media.ts";
import { resolveSource } from "../_shared/media-resolve.ts";
import type { PageId } from "../_shared/pages.ts";

interface Body { page: PageId; source: unknown; force?: boolean }

// The editor calls this when an operator sets or changes a picture source ("Refresh" forces a re-check).
// Only Instagram posts, Drive/Photos albums and our own uploads are accepted; every other host is refused (SSRF).
operatorFunction<Body>({ need: "write", page: (b) => b.page }, async ({ body, userId }) => {
  const parsed = mediaSourceSchema.safeParse(body.source);
  if (!parsed.success || !isAllowedSource(parsed.data)) throw new HttpError("bad_request", "Use an Instagram post, a Google Drive or Photos album, or an uploaded image.");
  if (!(await rpc<boolean>("hit_rate_limit", { p_key: `media:${userId}`, p_limit: 30, p_window_seconds: 60 }))) {
    throw new HttpError("rate_limited", "That's a lot of pictures at once. Wait a minute and try again.");
  }
  const resolved = await resolveSource(parsed.data, { force: body.force === true });
  return { resolved };
});
