# Phase 2 — Operator mode

Operator mode lets an allowlist of E-Cell heads edit the site's content, publish it and rewind to any earlier version. Everyone else is kept out even if they know every URL and API.

Branch: `redesign/phase-2` (from `redesign/phase-1`). Nothing has been pushed or deployed, and no migration has been run against a remote project.

## What was built

| Area | Where |
| --- | --- |
| Database: tables, hash chains, rules, RLS, auth hooks | `supabase/migrations/2026121100000{1,2,3}_*.sql` |
| Seed: conveners and four placeholder heads | `supabase/seed.sql` |
| Edge Functions, one per action, sharing one gate | `supabase/functions/*/index.ts`, `supabase/functions/_shared/` |
| Content schemas, shared by browser and server | `supabase/functions/_shared/content-schema.ts` (re-exported by `src/content/schema.ts`) |
| Operator UI | `src/operator/` (lazy-loaded at `/operator/*`) |
| Public site reading published content | `src/content/index.ts` → `api/content.ts` (Vercel edge, cached 60 s) |
| Forms and newsletter | `src/lib/forms.ts` + `src/components/FormGuard.tsx` → `submit-form` |
| Security headers | `vercel.json` |
| Tests | `npm test` (unit), `npm run test:db` (database), `npm run test:e2e` (Playwright) |

### Pages

- **`/operator/sign-in`.** Continue with Google, then a server-side check. Refusals have their own states: not on the list, wrong domain, unverified email, and frozen (editors only). On first sign-in the page forces 2-step setup and shows a QR code. Later sign-ins ask for a code. Too many wrong codes show the lockout state.
- **`/operator`.** The editor:
  - a page switcher plus Site-wide, with section links
  - forms generated from the zod schemas (`src/operator/schema-form.ts`), with inline validation using the server's own wording
  - a live preview that renders the real public page component with the draft
  - undo/redo, autosave (to the device at once, to the server after 1.2 s), an offline banner, a leave guard, a presence lock with take-over, and a conflict banner
  - a Rewind drawer with fingerprints, step-up for sensitive actions, a session warning, and toasts with Undo
  - editors get **Submit for review** instead of **Publish**; conveners see review banners with Preview, Send back, and Approve & publish
- **`/operator/security`** (conveners only):
  - the freeze switch and operator cards with reasons for disabled buttons
  - the invite form ("Send for approval") and "Waiting for approval" (you can't approve your own request)
  - active sessions with Revoke and "Sign out other devices"
  - rules: idle timeout and the re-verify switch
  - the security log with "Verify chain", and the 10 "How the backend keeps strangers out" cards
- **`/operator/submissions`** (conveners only). Join-form entries and newsletter sign-ups, with CSV export. Cells are quoted, and values that start with `= + - @` are made safe so spreadsheets don't run them as formulas.

### Security rules and where they're enforced

Every rule is checked in Postgres. Most are also checked in the Edge Function gateway, which gives defence in depth and typed errors.

| Rule | Enforcement | Test |
| --- | --- | --- |
| Google only, `@rvce.edu.in`, verified email, on the list and `active` | `hook_access_token` refuses to issue any token (also on refresh), logs the attempt and queues an email | db §8 |
| 2-step (TOTP) before any write | `private.op_assert` needs `aal2`; RLS helper `jwt_operator()` needs `aal2` | db §2 |
| Step-up (code within 5 min) for publish, rewind, approvals, operator changes and freeze | `op_assert(..., 'sensitive')` reads the newest `totp` entry in the JWT `amr` | db §2 |
| 5 wrong codes lock sensitive actions for 15 min and alert conveners | `hook_mfa_verification_attempt` + `mfa_failures` + `operators.locked_until` | db §8 |
| Sessions: 30 min idle, 8 h absolute, revocable | Auth config (`timebox`, `inactivity_timeout`); every write also checks that the session row exists and is < 8 h old; Revoke deletes the row; tokens last 10 min | db §9 |
| Anonymous visitors read only published content | RLS on every table; `anon` can execute only `get_live_page` | db §1 |
| Editors only on their pages | RLS (`jwt_can_write_page`) and gateway (`canEditPage`) and `op_assert` | db §2, unit |
| Versions and log are append-only and hash-chained | Triggers compute SHA-256 over a canonical `jsonb` of `prev_hash` and every field, so no field boundary can be shifted unnoticed; update, delete and truncate are revoked and refused by triggers, **even for the service role** | db §3 |
| At least 2 conveners | Row trigger `keep_two_conveners` | db §4 |
| Only conveners approve, never their own request | `op_decide_*` + table constraints `approved_by <> requested_by` | db §5 |
| Nobody changes their own role or removes themselves | `op_change_role`, `op_remove_operator` | db §4 |
| Freeze refuses every write with a clear message | `op_assert` + RLS `jwt_can_write_page` (drafts too) | db §6 |
| Rewind refuses on a broken chain | `op_rewind` runs `verify_page_chain` first | db §7 |
| HTML stripped, same schema on both sides | `_shared/validate.ts` (`stripHtml`, `validateContent`) | unit |
| Images: real JPG/PNG/WebP, ≤ 5 MB, alt text, EXIF removed | `upload-image` (magic bytes, then re-encode with ImageMagick WASM, `strip()`), private bucket | unit (`checkImage`) |
| Rate limits | Operator functions: 120/min per account. Forms: 5 per 10 min per IP. Sign-in and code checks: Supabase Auth per-IP limits in `config.toml`. Wrong codes: per-account lockout. | — |
| CSP and other headers, `/operator` noindex and no-store | `vercel.json`; e2e checks them against the same headers | e2e |

### Decisions worth knowing

- **Passkeys.** WebAuthn isn't used: Supabase Auth has no WebAuthn MFA factor yet. The "require passkey for conveners" setting therefore means "re-verify for every sensitive action": with it on, a convener's step-up window shrinks from 5 minutes to 60 seconds, so in practice every publish, rewind, approval and operator change asks for a fresh code.
- **Drafts may be saved incomplete.** They're private and always HTML-stripped. Publishing, submitting and approving all validate strictly.
- **Conflicts.** If someone published after you started, the banner offers "Review their change" (opens Rewind) or "Overwrite". "Keep both" from the design isn't offered, because merging two edits of structured content can't be done safely by machine.
- **Remove = disable.** Removing an operator sets them to `disabled` and ends every session. Their name stays in the history, and re-inviting them works.
- **Role changes always need a second convener,** including demotions.
- **Freeze** signs everyone else out, clears edit locks, and blocks every write, including drafts. Conveners can still sign in to unfreeze; editors can't sign in while frozen.
- **Presence lock.** The lock lives in `edit_locks`. The editor claims it every 60 seconds and it expires after 90 seconds, so a closed tab frees it. "Ask to take over" takes it immediately and notifies the previous holder, who sees a toast on their next heartbeat and becomes read-only. Realtime policies for operators are in place, but the UI doesn't use a Realtime channel yet: the heartbeat is the source of truth.
- **Rewind** publishes a copy of the old version as a new version. History is never rewritten, and versions are kept indefinitely.
- **Placeholder heads** are seeded as `invited`, with emails that can't exist. Nobody can sign in as them until a real email is set and they're activated.
- **Announcement bar (`site.ticker`)** is optional and stays empty in the bundled content, so the public site looks the same until someone adds one with dates.

## Setup

### 1. Supabase project

1. Create a project in a region near Bengaluru (Mumbai, `ap-south-1`).
2. Install the CLI, then `supabase link --project-ref <ref>`.
3. Apply the migrations: `supabase db push`. Load the seed once: `psql "$DB_URL" -f supabase/seed.sql`. Before loading it, replace the placeholder emails in `seed.sql` with the real ones (see "What E-Cell must provide").
4. **Auth → Hooks:** enable *Customize Access Token* → `public.hook_access_token`, and *MFA Verification Attempt* → `public.hook_mfa_verification_attempt`. Both are listed in `config.toml` for local use.
5. **Auth → Settings:**
   - JWT expiry 600 s
   - sessions: time-box 8 h, inactivity timeout 30 min
   - enable TOTP MFA
   - turn off email sign-up
   - keep the rate limits from `config.toml`
6. **Auth → URL configuration:** set Site URL to the live domain, and add `https://<domain>/operator/sign-in` to the redirect allow-list.
7. **Edge Functions:**
   - deploy with `supabase functions deploy --import-map supabase/functions/import_map.json`
   - set the secrets from `.env.example` with `supabase secrets set KEY=value`
   - `ALLOWED_ORIGINS` must list the live origin(s)
8. **Scheduled jobs.** Enable `pg_cron` and `pg_net`, then run this once in the SQL editor:
   ```sql
   select cron.schedule('notify-dispatch', '* * * * *', $$select net.http_post(
     url := 'https://<ref>.supabase.co/functions/v1/notify-dispatch',
     headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'))$$);
   select cron.schedule('instagram-refresh', '0 3 * * 1', $$select net.http_post(
     url := 'https://<ref>.supabase.co/functions/v1/instagram-refresh',
     headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'))$$);
   ```

### Cryptography settings to switch on in the dashboard

- **Auth → JWT signing keys:** move to an asymmetric key (ES256 or RS256) and revoke the legacy shared secret. Then a leaked config value can't be used to mint tokens. Every function also checks that the session row exists, so a forged token alone already fails.
- **`CRON_SECRET`:** 32 characters or more (`openssl rand -hex 32`). Shorter values are refused.
- **Chain heads:** a convener should run Security → Verify now and then and keep the newest hashes somewhere outside Supabase. Anyone with full database (superuser) access could rewrite a whole chain and recompute it. A copy kept elsewhere shows that.

### 2. Google OAuth, restricted to RVCE

1. In Google Cloud Console, create a project owned by an RVCE Google Workspace account, if possible.
2. Set the OAuth consent screen to **Internal** if the project belongs to the rvce.edu.in Workspace. That stops non-RVCE accounts at Google. If it has to be External, the access hook still refuses them.
3. Create Credentials → OAuth client ID → Web application. The authorised redirect URI is `https://<ref>.supabase.co/auth/v1/callback`.
4. In Supabase → Auth → Providers → Google, paste the client ID and secret.
5. The app sends `hd=rvce.edu.in`. That's only a hint to Google's account picker; the domain is enforced by `hook_access_token`.

### 3. Vercel

Set these environment variables:
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_TURNSTILE_SITE_KEY` (browser)
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` (used by `api/content.ts`)

Never put the service-role key in Vercel: it exists only in Supabase Edge Functions. `vercel.json` already sets the headers and the SPA rewrites.

If images are ever served from somewhere other than Supabase or Instagram, add that origin to `img-src` in `vercel.json`.

### 4. Instagram feed

1. Connect @ecell_rvce, as a professional account, to a Meta app with *Instagram API with Instagram Login*.
2. Generate a **long-lived** token and set it as the `INSTAGRAM_TOKEN` secret.
3. The weekly `instagram-refresh` job stores refreshed tokens in `app_secrets`, so the env var is only needed once.
4. The feed is cached for 30 minutes. On any error, the site shows the posts listed in the Gallery content.

### 5. Email notifications (Resend)

1. Create a Resend account and verify a sending domain, e.g. `ecellrvce.in`.
2. Set `RESEND_API_KEY` and `NOTIFY_FROM`.
3. Without them, `notify()` only logs, so nothing breaks. Notifications are queued in the `notifications` table and sent every minute by `notify-dispatch`. They cover sign-ins, blocked attempts, lockouts, approvals needed, reviews, freezes, take-overs and broken chains.

### 6. Cloudflare Turnstile

Create a widget for the live domain, then set `VITE_TURNSTILE_SITE_KEY` in Vercel and `TURNSTILE_SECRET_KEY` as a Supabase secret.

## Trying it locally

`npm run demo` serves the whole site at http://localhost:5173 with an in-memory backend on port 54321, so operator mode works without a Supabase project.

- "Continue with Google" opens a pretend account picker. You can choose a convener, an editor (Resource Kit and FAQ), or one of two refused accounts.
- The 2-step code is `123456`. Any other code shows the "didn't match" error.
- Published edits appear on the public pages.
- Nothing is saved: restarting the demo resets it. Image upload needs the real backend.
- The demo backend trusts the browser completely. It's for local use only (`scripts/demo-server.ts` binds to 127.0.0.1).

## Running the tests

```sh
npm run lint && npm run typecheck && npm test && npm run build
npm run check:functions          # deno check of every Edge Function
npm run test:e2e                 # Playwright, uses the installed Chrome; Supabase is mocked
TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:54329/postgres npm run test:db
```

`test:db` needs a throwaway local Postgres (15 or newer) with `pgcrypto`. It creates and drops its own database, `ecell_security_test`. `supabase/tests/sql/00_supabase_shim.sql` adds the small parts of Supabase it depends on (`auth.*`, roles, `storage.buckets`, `realtime.messages`). It runs 77 checks covering every refusal the brief lists. With Docker available, `supabase start` gives a full local stack instead.

## What E-Cell must provide

- [ ] The second convener's RVCE email (replace `co-convener.placeholder@rvce.edu.in` in `seed.sql`).
- [ ] The four heads' RVCE emails and names: HR (Join), Events & Operations (Events), Design & Tech (Home, Gallery), Marketing (Resource Kit, FAQ). Replace the `*.placeholder@rvce.edu.in` rows and set `status = 'active'`, or invite them from the Security page after launch.
- [ ] An RVCE Google Workspace admin to create the OAuth client (ideally Internal).
- [ ] A Supabase organisation owned by an E-Cell account (not a student's personal account), with at least both conveners as members.
- [ ] Access to the @ecell_rvce Instagram professional account, for the API token.
- [ ] A domain for sending email (for Resend), and the live site domain (for `ALLOWED_ORIGINS`, CSP, OAuth and `robots.txt`).
- [ ] A Cloudflare account for Turnstile.
- [ ] Each operator needs an authenticator app on their phone before their first sign-in.
