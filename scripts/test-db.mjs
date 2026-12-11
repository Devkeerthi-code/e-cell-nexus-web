// Runs the database security tests against a throwaway Postgres (never a Supabase project).
//   TEST_DATABASE_URL  server to use, default postgresql://postgres@127.0.0.1:54329/postgres (a superuser is needed)
//   PSQL               path to psql, default "psql"
// It creates (and drops) only the database named "ecell_security_test".
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const server = process.env.TEST_DATABASE_URL ?? "postgresql://postgres@127.0.0.1:54329/postgres";
const psql = process.env.PSQL ?? "psql";
const DB = "ecell_security_test";
const testUrl = server.replace(/\/[^/?]*(\?|$)/, `/${DB}$1`);

function run(url, args, label) {
  const r = spawnSync(psql, ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", url, ...args], { encoding: "utf8" });
  if (r.error) throw new Error(`Could not start psql (${psql}): ${r.error.message}`);
  const out = `${r.stdout}${r.stderr}`;
  if (r.status !== 0) {
    console.error(out);
    console.error(`\n✖ ${label} failed`);
    process.exit(1);
  }
  return out;
}

run(server, ["-c", `drop database if exists ${DB}`, "-c", `create database ${DB}`], "create test database");

const files = [
  "supabase/tests/sql/00_supabase_shim.sql",
  ...readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort().map((f) => join("supabase/migrations", f)),
  "supabase/seed.sql",
  "supabase/tests/sql/01_helpers.sql",
];
for (const f of files) run(testUrl, ["-f", f], f);

let passed = 0;
for (const f of readdirSync("supabase/tests/sql").filter((x) => x.endsWith(".test.sql")).sort()) {
  const out = run(testUrl, ["-f", join("supabase/tests/sql", f)], f);
  const oks = out.split("\n").filter((l) => l.includes("NOTICE:  ok"));
  for (const l of oks) console.log("  ✔", l.replace(/^.*NOTICE:\s+ok\s+/, ""));
  passed += oks.length;
}

run(server, ["-c", `drop database if exists ${DB}`], "drop test database");
console.log(`\n✔ ${passed} database security checks passed`);
