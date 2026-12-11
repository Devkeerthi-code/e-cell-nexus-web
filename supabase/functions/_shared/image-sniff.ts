export type ImageKind = "jpeg" | "png" | "webp";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const starts = (b: Uint8Array, sig: number[], at = 0) => sig.every((x, i) => b[at + i] === x);

// Decides the type from the file's real signature, never from its name or the browser's claimed type.
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  if (starts(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // RIFF....WEBP
  if (starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  return null;
}

export function checkImage(bytes: Uint8Array, altText: string): { ok: true; kind: ImageKind } | { ok: false; code: string; message: string } {
  if (bytes.byteLength > MAX_IMAGE_BYTES) return { ok: false, code: "too_large", message: `The image is ${(bytes.byteLength / 1048576).toFixed(1)} MB — the limit is 5 MB.` };
  const kind = sniffImage(bytes);
  if (!kind) return { ok: false, code: "bad_type", message: "That file isn’t a JPG, PNG or WebP image." };
  if (!altText.trim()) return { ok: false, code: "alt_required", message: "Add alt text so screen readers can describe this image." };
  return { ok: true, kind };
}
