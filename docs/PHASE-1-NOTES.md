# Phase 1 — public site: notes

Branch: `redesign/phase-1` (local, not pushed). The design source is `design-reference/` (`Obsidian.dc.html` + the `P-*.dc.html` pages), pulled from the "E-Cell RVCE Redesign" design artifact. The kit had no `README.md`.

## Stack (kept)

React 18 · Vite 5 · TypeScript (now `strict`) · Tailwind 3 · React Router 6 · TanStack Query · zod. npm (`package-lock.json`). No backend config existed in the repo (no Supabase, no Vercel files, no env vars).

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on :8080 |
| `npm run lint` | ESLint — zero errors, zero warnings |
| `npm run typecheck` | `tsc` on app + node configs, strict |
| `npm test` | `node --test`: date logic (countdown, ranges, calendar links) and every content file against its schema |
| `npm run build` | Production build |

## What was built

| Route | Page | Source design |
|---|---|---|
| `/` | Home | `Obsidian.dc.html` |
| `/events` | Events | `P-Events.dc.html` |
| `/programs` | Programs | `P-Programs.dc.html` |
| `/join` | Apply & join (`?form=member\|core\|pitch\|partner\|ca` preselects a form) | `P-Join.dc.html` |
| `/gallery` | Gallery | `P-Gallery.dc.html` |
| `/kit` | Student's Resource Kit | `P-Kit.dc.html` |
| `/faq` | FAQ | `P-FAQ.dc.html` |
| `*` | 404 | same style |

The old routes (`/about`, `/initiatives`, `/team`, `/collaborations`, `/contact`, `/verticals/*`) are deleted; unknown paths fall to the 404. The old Lovable pages, the unused shadcn/ui kit (51 files), `src/hooks`, the old team photos in `public/lovable-uploads/` (still in git history) and the Lovable `gptengineer.js` script tag were removed. The E-Cell logo moved to `public/ecell-logo.png` and is the favicon.

**Shared layout** (`src/components/layout/`): nav (Home, Events, Programs, Gallery, Resource Kit, FAQ + Join E-Cell; mobile menu), footer (address, faculty coordinator, `e_cell@rvce.edu.in`, link columns, socials), and the credit line `Engineered and developed for E-Cell RVCE by Dev Keerthi P` (9px, 0.12em, `#141414` on `#0A0A0A`) on every route. A skip link, focus handling for `#hash` links and scroll-to-top on navigation live in `Layout.tsx`.

**Home motion** (`src/components/home/`), all `requestAnimationFrame` + transforms, paused off-screen (IntersectionObserver) and in hidden tabs, with static fallbacks under `prefers-reduced-motion`:

- `Hero` — WebGL caustics (the design's shader), lens follows the pointer; the brushed-metal title's light follows the same pointer on a spring. WebGL failure (no context, compile/link error, context loss) never throws: the canvas stays hidden over a CSS gradient.
- Ticker and speakers — `Marquee`: CSS strip, works with any item count (short lists are repeated to fill), duplicates hidden from screen readers.
- `DropLine` — gold centre line that extends with scroll (scaleY + a moving bead).
- `Summit` — countdown from `home.summit.startDate` (09:00 IST) for `days` days: *Dates announced soon* / *Starts in* / *Happening now* / *That's a wrap*. Bad or empty dates fall to "announced soon".
- `Chronometer` — 6-stop dial: drag (with inertia and detents), click/tap a stop, arrow/Home/End keys (`role="slider"`), prev/next buttons, scroll nudges it.
- `Maglev` — startups on a magnetic rail with eddy-current damping; drag or buttons.
- `Monoliths` — speaker and sponsor cards that tilt toward the pointer with specular sheen and gold edge light (spring loop runs only while a card moves).
- `Orbit` — "E-Cell RVCE" hub with the core team + 5 verticals; drag to spin, hover to rest; any item count.

## Where content lives

Components never import content files. They call `usePageContent(page)` → `getPageContent(page)` in `src/content/index.ts`, which today parses the local file with its zod schema. **Phase 2:** make `getPageContent` fetch the published version and fall back to the local file; nothing else changes.

| File | Holds |
|---|---|
| `src/content/schema.ts` | zod schemas + types for everything below (milestones must be exactly 6) |
| `src/content/site.ts` | name, email, address, socials, nav, footer columns, copyright, 404 text, credit line |
| `src/content/home.ts` | hero, ticker, E-Summit block + `startDate`/`days`, milestones, startups, 24 speakers, team orbit, 29 sponsors, contact |
| `src/content/events.ts` | flagship banner, giving-back cards, events (an event with `iso` moves to Past by itself after its last day) |
| `src/content/programs.ts` | the four stages and their programs, help block |
| `src/content/join.ts` | common fields, the five forms, steps, verticals |
| `src/content/gallery.ts` | Instagram posts (static list), years, albums |
| `src/content/kit.ts` | featured post, blogs, resources, opportunities, mentors, newsletter |
| `src/content/faq.ts` | categories, questions, E-Summit notice, contact |

Seams for phase 2: `submitForm()` in `src/lib/forms.ts` (stub, always succeeds after 0.5s; used by every Join form, the closed-form "Notify me" and the newsletter) and `getInstagramPosts()` in `src/lib/instagram.ts` (returns the static list).

## Placeholders still waiting on E-Cell

Search the content files for `[` to find them all.

- **site.ts** — `[Facebook page URL]` (the link is hidden until set).
- **home.ts** — milestone I year `[Year]` and description `[Who started the cell…]`; all six startups: `[Startup one]`…`[Startup six]`, `[One line on the problem it solves and for whom.]`, `Batch [20XX]`, stats `₹[0]Cr`, `[00]K users`, `[00] schools`, `[0] patents`; logos; speaker photos.
- **events.ts** — Hult Prize and Embark day/month/venue/time (`[DD]`, `[MON] 2027`, `[Venue] · [Time]`); TRADEVERSE 2026 and Beyond AI Systems day `[DD]`; `[E-Summit ’27 poster]`; registration URLs (none yet, so every event shows "Registration opens soon").
- **programs.ts** — Embark and Exuberance `[DD MON]`; Hult Prize `[Weeks]` / `[MON 2027]`; 8th Mile `[Days]` / `[MON 2027]`; `[Incubation / investor partner]` card and its description.
- **join.ts** — core recruitment reopens `[Oct 2027]`; Campus Ambassador reopens `[MON]`; field placeholders `[Your name]`, `[Startup]`, `[Company or startup]`.
- **gallery.ts** — album photo counts `[00]` / `[000]`, album covers, photos and full-album URLs; Instagram post images.
- **kit.ts** — all opportunities except Hult are placeholders (`[Product intern]`, `[RVCE startup]`, `[Smart India Hackathon]`, `[Host]`, `[Student founder grant]`, `[Government / foundation scheme]`, `[Incubator]`), all deadlines `[DD MON]`, opportunity URLs; six mentors (`[Mentor name]`, `[Founder, Company]`, `[Partner, Fund]`, `[Engineering lead, Company]`, `[Lawyer, Firm]`, `[Alumni founder, Startup]`, `[Faculty, Dept.]`); `[Founder talk]` recording; first newsletter `[Month 2027]`; featured image.
- **faq.ts** — membership fee and eligible years (`[To confirm with E-Cell: …]`), `[incubator / investor partners — to confirm]`.
- **Launch** — `public/sitemap.xml` and `public/robots.txt` use `https://example.com`; replace with the live domain. `og:image` should become an absolute URL to a 1200×630 share image.

## Where this differs from the design, and why

- **Partner form added on /join.** The brief asks for a Partner form; the design has Member / Join E-Cell / Pitch / Campus Ambassador. All four design forms are kept and "Partner with us" is added (organisation, name, work email, interest, message). Its copy is new, not from the design.
- **No "Operator login" link** in the footer: the design links it, but `/operator` doesn't exist until phase 2 and the brief says not to link operator pages publicly. `robots.txt` already disallows `/operator`.
- **Nav adds "Home"** (the brief's list); the design relies on the logo only.
- **Footer socials**: the brief lists Instagram, X, Facebook, YouTube; the design has Instagram, LinkedIn, X, YouTube. All are kept; Facebook appears once its URL is filled in.
- **Footer email** shows `e_cell@rvce.edu.in` instead of the design's `[ecell email]` text, as the brief specifies.
- **One footer everywhere**: the design's inner pages use a slim footer; the brief asks for one shared layout, so every page gets the full home footer.
- **Countdown "during"/"after"** show the words in a single panel instead of four `00` tiles; the "none" state shows "Dates announced soon" rather than `—` tiles. Dates crossing a month read "28 FEB – 1 MAR 2027" (the design dropped the end date).
- **Gallery lightbox** is a native `<dialog>` (focus trap, Esc, inert page) rather than a fixed `div`.
- **Kit tab counts** are computed: Blogs 7, Resources "12 soon", Opportunity board "5 listed", Mentors 6, Newsletter "1 issue" (the design hard-coded "Soon" for Resources and Mentors).
- **Mentors' "Request a session"** and the Kit's "Post an opportunity" deep-link to `/join?form=pitch` and `/join?form=partner`.
- **Credit line contrast** (`#141414` on `#0A0A0A`) is deliberately below WCAG AA, as specified. All other text passes AA.
- The milestone dial's pointer **click-to-jump** is new (the brief asks for drag, click or keys; the design had drag and buttons).

## Verified

At 1440×900 in headless Chrome: every route loads with an empty console (also with `prefers-reduced-motion: reduce`, and at 390 px wide), no `href="#"` or empty links, every external link has `target="_blank" rel="noopener noreferrer"`, one `h1` per page, per-page title and description, no "undefined" text, no horizontal overflow. Scripted checks covered: event filters, the empty state, Upcoming/Past, the calendar link (`20270226/20270228`), Join validation (errors announced, first invalid field focused, non-RVCE email rejected, submitting → success), `?form=` preselect, the closed form's notify state, tab arrow keys, FAQ search + "no results", the gallery year filter + lightbox, Kit filters + newsletter success, Programs CTA routing, and the dial and startup rail.

Not verified: real devices, Safari/Firefox, a screen reader pass, or Lighthouse scores.
