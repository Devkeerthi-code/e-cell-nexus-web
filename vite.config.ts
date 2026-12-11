import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

// `vite preview` serves the same headers as Vercel, so the e2e tests exercise the real CSP.
type VercelHeaders = { headers: { source: string; headers: { key: string; value: string }[] }[] };
const vercel = JSON.parse(fs.readFileSync(path.resolve(__dirname, "vercel.json"), "utf8")) as VercelHeaders;
const previewHeaders = Object.fromEntries(vercel.headers.flatMap((h) => (h.source === "/(.*)" ? h.headers : [])).map((h) => [h.key, h.value]));

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  preview: {
    headers: previewHeaders,
  },
  plugins: [
    // Path-specific Vercel headers for /operator (noindex, no-store) in preview.
    {
      name: "operator-headers",
      configurePreviewServer(server: { middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void }, next: () => void) => void) => void } }) {
        const op = vercel.headers.find((h) => h.source === "/operator(.*)")!.headers;
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/operator")) {
            op.forEach((h) => res.setHeader(h.key, h.value));
            // The static handler sets its own Cache-Control afterwards; keep ours.
            const set = res.setHeader.bind(res);
            res.setHeader = (k: string, v: string) => (k.toLowerCase() === "cache-control" ? undefined : set(k, v));
          }
          next();
        });
      },
    },
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
