// deno test: the real image pipeline (ImageMagick WASM). Run with `npm run test:media`.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { type IMagickImage, initializeImageMagick, MagickColor, MagickColors, MagickFormat, MagickImage } from "npm:@imagemagick/magick-wasm@0.0.30";

Deno.env.set("SUPABASE_URL", "https://ref.supabase.co");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "test");
const { processImage } = await import("./media-resolve.ts");
await initializeImageMagick(await Deno.readFile(new URL("magick.wasm", import.meta.resolve("npm:@imagemagick/magick-wasm@0.0.30"))));

const encode = (img: IMagickImage, f: MagickFormat) => { let out = new Uint8Array(); img.write(f, (d) => (out = d.slice())); return out; };

Deno.test("photos: sizes only up to the original width, three formats, tiny LQIP, colour and focal point", async () => {
  const img = MagickImage.create(new MagickColor("#204080"), 1100, 800);
  const p = await processImage(encode(img, MagickFormat.Jpeg), "m/test/abc");
  assertEquals([p.width, p.height], [1100, 800]);
  const widths = p.srcset.webp.split(", ").map((s) => s.split(" ")[1]);
  assertEquals(widths, ["320w", "640w", "960w"]);
  assertEquals(p.files.length, 9);
  assert(p.srcset.avif.startsWith("https://ref.supabase.co/storage/v1/object/public/media/m/test/abc/320.avif 320w"));
  assert(p.blurDataURL.startsWith("data:image/webp;base64,") && p.blurDataURL.length <= 1400, `${p.blurDataURL.length}`);
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  assert(rgb(p.dominantColor).every((v, i) => Math.abs(v - rgb("#204080")[i]) <= 3), p.dominantColor); // JPEG shifts it slightly
  assertEquals(p.focal, { x: 0.5, y: 0.5 });
});

Deno.test("a picture smaller than 320 px keeps its own width", async () => {
  const p = await processImage(encode(MagickImage.create(new MagickColor("#ffffff"), 200, 100), MagickFormat.Png), "m/t/s");
  assertEquals(p.srcset.jpg.split(" ")[1], "200w");
});

Deno.test("logos: margins trimmed, normalised onto a transparent 2:1 canvas, PNG fallback keeps transparency", async () => {
  const canvas = MagickImage.create(MagickColors.Transparent, 900, 900);
  const mark = MagickImage.create(new MagickColor("#e02020"), 300, 60);
  canvas.compositeGravity(mark, 5 /* Center */ as never, 2 /* Over */ as never);
  const p = await processImage(encode(canvas, MagickFormat.Png), "m/t/logo", { logo: true });
  assertEquals([p.width, p.height], [800, 400]);
  assert(p.srcset.jpg.includes(".png "), p.srcset.jpg);
  assertEquals(p.files.find((f) => f.path.endsWith(".png"))?.type, "image/png");
});

Deno.test("EXIF is removed by re-encoding", async () => {
  const img = MagickImage.create(new MagickColor("#808080"), 400, 300);
  img.setAttribute("exif:GPSLatitude", "12/1,58/1,0/1");
  img.comment = "secret location";
  const p = await processImage(encode(img, MagickFormat.Jpeg), "m/t/exif");
  const text = new TextDecoder().decode(p.files.find((f) => f.type === "image/jpeg")!.bytes);
  assert(!text.includes("secret location"));
});
