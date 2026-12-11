// `npm run demo`: the whole site on http://localhost:8080 with a local, in-memory backend, so operator mode
// works without a Supabase project. Nothing is saved: restarting resets every edit.
import { spawn } from "node:child_process";

const API = "http://127.0.0.1:54321";
const env = {
  ...process.env,
  VITE_SUPABASE_URL: API,
  VITE_SUPABASE_ANON_KEY: "local-demo-not-a-secret",
  VITE_CONTENT_API: `${API}/api/content`, // published edits show on the public pages
};

const run = (cmd, args) => spawn(cmd, args, { env, stdio: "inherit", shell: process.platform === "win32" });
const children = [run("node", ["scripts/demo-server.ts"]), run("npx", ["vite", "--port", "8080", "--strictPort"])];

const stop = () => children.forEach((c) => c.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
children.forEach((c) => c.on("exit", (code) => code && (stop(), process.exit(code))));
