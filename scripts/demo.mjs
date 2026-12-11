// `npm run demo`: the whole site on http://localhost:5173 with a local, in-memory backend, so operator mode
// works without a Supabase project. Nothing is saved: restarting resets every edit.
// Ports: DEMO_PORT (site, default 5173) and DEMO_API_PORT (backend, default 54321).
import { spawn } from "node:child_process";

const PORT = process.env.DEMO_PORT ?? "5173";
const API_PORT = process.env.DEMO_API_PORT ?? "54321";
const API = `http://127.0.0.1:${API_PORT}`;
const env = {
  ...process.env,
  DEMO_API_PORT: API_PORT,
  VITE_SUPABASE_URL: API,
  VITE_SUPABASE_ANON_KEY: "local-demo-not-a-secret",
  VITE_CONTENT_API: `${API}/api/content`, // published edits show on the public pages
};

// Node runs both directly (no shell), so stopping this script stops them too, on Windows as well.
const run = (args) => spawn(process.execPath, args, { env, stdio: "inherit" });
const children = [run(["scripts/demo-server.ts"]), run(["node_modules/vite/bin/vite.js", "--port", PORT, "--strictPort"])];

let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  children.forEach((c) => c.kill());
  process.exit(code);
};
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
children.forEach((c) => c.on("exit", (code) => stop(code ?? 0)));
