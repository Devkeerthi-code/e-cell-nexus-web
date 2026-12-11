import { admin, publicFunction, HttpError } from "../_shared/gateway.ts";

// Public, read-only door to the private image bucket: a short-lived signed URL behind a stable link.
publicFunction(async (req) => {
  const path = new URL(req.url).pathname.replace(/^.*\/image\//, "");
  if (!/^content\/[a-z]+\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path)) throw new HttpError("not_found", "No such image.");
  const { data, error } = await admin.storage.from("content-images").createSignedUrl(path, 3600);
  if (error || !data) throw new HttpError("not_found", "No such image.");
  return new Response(null, { status: 302, headers: { Location: data.signedUrl, "Cache-Control": "public, max-age=3000" } });
});
