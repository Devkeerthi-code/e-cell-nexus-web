import { ImageMagick, initializeImageMagick, MagickFormat } from "npm:@imagemagick/magick-wasm@0.0.30";
import { admin, operatorFunction, rpc, HttpError } from "../_shared/gateway.ts";
import { checkImage, type ImageKind } from "../_shared/image-sniff.ts";

const wasm = await Deno.readFile(new URL("magick.wasm", import.meta.resolve("npm:@imagemagick/magick-wasm@0.0.30")));
await initializeImageMagick(wasm);

const FORMAT: Record<ImageKind, { format: MagickFormat; ext: string; type: string }> = {
  jpeg: { format: MagickFormat.Jpeg, ext: "jpg", type: "image/jpeg" },
  png: { format: MagickFormat.Png, ext: "png", type: "image/png" },
  webp: { format: MagickFormat.WebP, ext: "webp", type: "image/webp" },
};

// JPG, PNG or WebP by real signature, 5 MB max, alt text required. Re-encoded server-side, which also drops
// EXIF/GPS metadata, then stored in the private bucket and served through the `image` function.
operatorFunction<FormData>({ need: "write", multipart: true, page: (f) => f.get("page") }, async ({ body, actor }) => {
  const file = body.get("file");
  const alt = String(body.get("alt") ?? "").replace(/<[^>]*>/g, "").trim().slice(0, 200);
  if (!(file instanceof File)) throw new HttpError("bad_request", "Choose an image.");
  if (file.size > 5 * 1024 * 1024) throw new HttpError("bad_request", `“${file.name}” is ${(file.size / 1048576).toFixed(1)} MB — the limit is 5 MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = checkImage(bytes, alt);
  if (!check.ok) throw new HttpError("bad_request", check.message);

  const target = FORMAT[check.kind];
  let clean: Uint8Array | null = null;
  ImageMagick.read(bytes, (img) => {
    img.strip(); // removes EXIF, GPS, comments and colour profiles
    if (img.width > 2400) img.resize(2400, 0);
    img.write(target.format, (data) => { clean = data.slice(); });
  });
  if (!clean) throw new HttpError("bad_request", "That image couldn't be read.");

  const path = `content/${String(body.get("page"))}/${crypto.randomUUID()}.${target.ext}`;
  const { error } = await admin.storage.from("content-images").upload(path, clean, { contentType: target.type, upsert: false });
  if (error) throw new Error(`upload failed: ${error.message}`);
  await rpc("op_audit", { ...actor, p_action: "image.uploaded", p_target: path, p_details: { alt } });
  return { assetId: path, url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/image/${path}`, alt };
});
