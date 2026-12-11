import { defineConfig } from "@playwright/test";

// Runs against a production build served with the same security headers as Vercel (see vite.config.ts),
// with Supabase mocked in e2e/mock-supabase.ts. Uses the installed Chrome; no browser download needed.
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4173", channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: "npx vite build --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    timeout: 180_000,
    reuseExistingServer: false,
    env: { VITE_SUPABASE_URL: "https://e2e.supabase.co", VITE_SUPABASE_ANON_KEY: "anon-e2e-not-a-secret" },
  },
});
