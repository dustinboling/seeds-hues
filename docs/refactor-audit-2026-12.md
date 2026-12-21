# Seed Directory — refactor audit, December 2026

Scope: both codebases (`app/` storefront Worker, `v2/` backend Worker), the build tooling
in `app/scripts/` and `v2/scripts/`, the wrangler configs and the CI workflows, as of
`main` at `af61b84` (2026-12-20, "Tab bar stitch v11"). Phase 1 changed nothing. Phase 2
PRs are listed in the closing summary at the end.

Method: every claim below cites a file path and was checked by reference search or by
reading the code, not by naming. Similarity figures come from a line-level comparison
of same-named files across the two trees, then a second pass with comments, imports and
formatting stripped, so a figure of "0 code lines differ" means the executable code is
identical even where header comments differ.

Sizes: **S** = under an hour, one file or a handful; **M** = a few hours, several files,
one concern; **L** = a multi-PR change or one that touches a boundary listed as out of
bounds. L items are proposals only.

---

## 0. Read first

### 0.1 Security-sensitive code: not refactored, nothing alarming found in passing

This was not a security audit. Following the brief, every module that handles auth,
sessions, API keys, admin sign-in or ingest was left out of Phase 2 even where it
carries refactor-worthy duplication:

- `v2/lib/session.ts`, `v2/lib/admin-auth.ts`, `v2/lib/services/{auth,admin-auth,accounts,verification}.ts`,
  `v2/lib/repositories/{accounts,admin-auth,api-keys,ingest}.ts`, `v2/lib/api/{account-routes,ingest-admin-routes,internal-admin-routes}.ts`
- the four admin action routes `v2/app/admin/{accounts,listings,sellers,varieties}/actions/route.ts`
  (origin checks + role enforcement) and the sign-in routes under `v2/app/admin/sign-in/`
- `app/src/server/admin-handlers.ts`, `app/src/server/api-relay.ts`, `app/src/server/form-posts.ts`
  and the admin branches of `app/server/worker-handler.ts`

Nothing seen in passing looked wrong: API keys are stored as SHA-256 hashes and looked up
by hash (`v2/lib/repositories/api-keys.ts`, `v2/lib/services/auth.ts:25`), and a scan of
tracked files for common secret formats found nothing. Findings in this list that sit in
that code (F-07, F-13) are reported for the owner to schedule, not acted on.

### 0.2 One config file is actively hazardous: `v2/wrangler.remote.jsonc`

The fact sheet says three wrangler configs exist. There are four. The fourth,
`v2/wrangler.remote.jsonc`, is used only to point the data scripts at production
(`v2/scripts/import-catalog.ts:6`, `publish-catalog.ts:7`, `farm-summaries.ts:6`,
`v2/README.md:89`, `:112`, `:264`, `:291`). But it is a complete deploy config for the
Worker `seeds-hues` that still claims the apex:

```jsonc
"routes": [{ "pattern": "seeds.hues.flowers", "custom_domain": true }],
"main": ".open-next/worker.js",
```

The apex belongs to `seeds-hues-app` (`app/wrangler.production.jsonc`). A
`wrangler deploy -c wrangler.remote.jsonc` from `v2/` would try to move the custom
domain to the backend Worker, and would deploy an entry with no cron handler
(`.open-next/worker.js`, not `worker.ts`) and no `send_email` binding. Its header comment
("Production Worker for seeds.hues.flowers (deployed separately)") predates the SPA
cut-over. Nothing in CI uses it, so production is not affected today; the risk is a
human or agent following the comment.

**Not fixed here**: it changes deploy topology, which the brief keeps out of a
behavior-preserving refactor. Recommended (S, owner's call): delete `routes`, set
`main` to `worker.ts` or rename the file to make its scripts-only purpose plain, and
rewrite the header comment.

---

## 1. Ranked findings

Ordered by what I would do first. "Done" marks items executed in Phase 2.

| # | Finding | Area | Size | Status |
|---|---|---|---|---|
| F-01 | v2 still carries a complete second storefront + admin UI (~18,200 lines) that the apex no longer serves | Duplication / module shape | L | Proposal (§4) |
| F-02 | Code-identical rule modules duplicated across trees with no guard against drift | Duplication | S | **Done**, #176 |
| F-03 | Five copies of "query string → filter record" inside `app/` | Duplication | S | **Done**, #174 |
| F-04 | `/api/browse/varieties` re-implements the shared browse plumbing | Duplication | S | **Done**, #178 |
| F-05 | CI workflow header comments describe a state that is no longer true | Config drift / docs | S | **Done**, #175 |
| F-06 | `v2/wrangler.remote.jsonc` claims the apex (see §0.2) | Config drift | S | Reported, not changed |
| F-07 | 75 `as unknown as AtomicOp` casts at the D1 batch boundary | Type safety | M | Reported (most sit in auth/ingest code) |
| F-08 | Divergent copies of the same rule across trees (format, names, browse, crop-detail, jsonld, paging…) | Duplication | M–L | Reported; guarded where identical |
| F-09 | Dependency drift: 3 shared packages at different versions | Duplication | S | Reported (upgrade, not refactor) |
| F-10 | Repo root: 104 Markdown files, 26 working directories, some read by tests | Hygiene | M | Proposal (§3) |
| F-11 | The Node test server and the Worker handler mirror each other route for route | Module shape | L | Proposal (§4) |
| F-12 | Bare `catch {}` blocks in the storefront relay drop the underlying error | Error handling | S | Reported (adds log output = behavior) |
| F-13 | Admin sheets/action routes repeat the same fetch/JSON plumbing four times | Duplication | M | Reported (auth-adjacent) |
| F-14 | Dead in production: three `app/` modules only tests import | Dead code | S | Reported (removal deletes tests) |
| F-15 | Oversized modules | Module shape | L | Proposal (§4) |
| F-16 | Storefront Worker reaches the backend over the public internet, not a service binding | Config / layering | L | Proposal (§4) |
| F-17 | The storefront production build fetches live production data, so it is not reproducible offline | Build tooling | M | Reported |

### F-01 — v2 still carries a second storefront and admin UI (L)

**Evidence.** The apex is served by `app/` (`app/wrangler.production.jsonc` `routes`);
`v2` is workers.dev only. Yet `v2/app/` still holds every public page and the full admin
(`/`, `/variety`, `/variety/[slug]`, `/seller/[slug]`, `/crop/[slug]`, `/series`, `/state`,
`/search`, `/account`, `/admin/(protected)/*`, …) plus `v2/components/` (80 files,
8,944 lines). Line counts: public pages 2,855, admin UI 6,414, components 8,944 — about
18,200 lines — plus the UI-only parts of `v2/lib` (`browse.ts`, `shop-browse.ts`,
`crop-detail.ts`, `seller-browse.ts`, `color-chip.ts`, `grower-guide.ts`, `small-farm.ts`…).
`app/src` re-implements all of it: 78 same-named file pairs are more than 50% similar,
most marked "ported from v2/…" in their headers. Every UI rule now has two homes. The
v2 pages are still live on workers.dev, still crawlable (`v2/app/robots.ts` allows `/`),
and their `/api/browse/*` endpoints exist only to serve them.

**Risk if refactored.** High. Retiring the v2 UI changes what workers.dev serves (a public
surface), touches the robots contract on that host, and the safari13 guard builds v2
(`v2/tests/integration/safari13-compat.test.ts`). Admin traffic must be confirmed to go
through the apex only.
**Risk if left.** Every UI change is made twice or the copies drift (F-08 already shows
drift). CI time: `v2` verify runs a full `next build` for the safari13 guard. Bot traffic
that finds workers.dev pages costs Worker CPU on a duplicate site.
**Plan.** §4, item L-1.

### F-02 — Identical rule modules with no drift guard (S, done)

**Evidence.** Six module pairs have *zero* differing code lines across trees (only header
comments differ):

| app/ | v2/ |
|---|---|
| `app/src/lib/zero-seller.ts` | `v2/lib/zero-seller.ts` |
| `app/src/lib/legacy.ts` | `v2/lib/legacy.ts` |
| `app/src/lib/admin/accounts.ts` | `v2/lib/admin/accounts.ts` |
| `app/src/lib/admin/listings.ts` | `v2/lib/admin/listings.ts` |
| `app/src/lib/admin/sellers.ts` | `v2/lib/admin/sellers.ts` |
| `app/src/lib/admin/varieties.ts` | `v2/lib/admin/varieties.ts` |

They cannot simply be merged: `v2` is built by Turbopack, which confines imports to the
`v2/` root (documented in `v2/postcss.config.mjs`), and `app/src` imports nothing from
`v2/` today. The repo already has one precedent for this situation — the Safari 13
PostCSS plugin lives byte-identical in `app/scripts/` and `v2/scripts/` and a test
asserts the copies match (`v2/tests/integration/safari13-compat.test.ts:73`).
**Change made.** The same arrangement for these six: a parity test that compares the
code with comments stripped (TypeScript printer), plus a "twin copy" note in all twelve
headers. No runtime code changed.
**Risk if refactored.** None at runtime; adds 6 tests to the app tally.
**Risk if left.** A copy edit or rule change lands in one tree only; the admin and the
storefront then disagree silently.

### F-03 — Five "query string → filter record" copies in app/ (S, done)

**Evidence.** The same loop (`new URLSearchParams` → `getAll` → string-or-array) appears in
`app/src/server/browse-route.ts:33` and `app/src/server/shop-route.ts:55` (identical
`searchToParams`), and as a keyed variant in `app/src/lib/browse.ts:419`,
`app/src/lib/crop-detail.ts:257` and `app/src/lib/shop-browse.ts:322`. The `RawParam` type
is also declared four times (`paging.ts`, `browse.ts:315`, `crop-detail.ts:206`,
`shop-browse.ts:263`).
**Change made.** One module, `app/src/lib/query-params.ts`, with `searchToParams` and
`searchParamReader`; the five sites call it and import `RawParam` from `paging.ts`.
**Hot path.** Yes (browse/search route resolvers and popstate re-sync). In-memory only, no
D1 involvement. Spot measurement in the PR.

### F-04 — `/api/browse/varieties` duplicates shared plumbing (S, done)

**Evidence.** `v2/lib/api/browse-route.ts` exists so the browse endpoints "can never
disagree on the guard rules". Three of them use it
(`v2/app/api/browse/{crops,crops/[slug],sellers}/route.ts`). The fourth,
`v2/app/api/browse/varieties/route.ts`, predates it and keeps private copies of all four
pieces: `NO_INDEX`, `searchParamsRecord`, `strictPage`, and the 405 handler — each
identical to the shared one.
**Change made.** The route imports the shared helpers. Same keys, same rules, same headers,
same bodies.

### F-05 — Stale CI workflow comments (S, done)

**Evidence.** `.github/workflows/deploy-production.yml` opens with "AUTO-DEPLOY STATUS
(2026-12-17): PREPARED BUT NOT ACTIVE. This workflow is DISABLED". The GitHub API reports
the workflow `active`, and it deployed `af61b84`, `4e79f5a` and `34f671e` on 2026-12-20.
`.github/workflows/verify.yml` says "the root `app/` is a legacy static site", but `app/`
is the live storefront and `v2`'s `verify` script already runs `app`'s verify
(`v2/package.json` `verify:spa`).
**Change made.** Comments corrected. No YAML keys changed.

### F-06 — `v2/wrangler.remote.jsonc` (S, reported)

See §0.2. Also diverges from `v2/wrangler.jsonc` on `CORS_ALLOWED_ORIGINS` (no workers.dev
origin), has no `triggers`, no `send_email`, no `TURNSTILE_SITE_KEY`.

Other config drift checked and found justified: the three deploy configs share
`compatibility_date` (2026-11-01), account and D1 id. `app` lacks
`global_fetch_strictly_public` that `v2` sets — `app` fetches the backend's workers.dev
URL, which that flag would not block, so the difference is harmless. The preview config
points `SEEDS_API_BASE` at the apex rather than workers.dev; that is deliberate (preview
reads production data through the public path) and documented in its comments.

### F-07 — `as unknown as AtomicOp` at the D1 batch boundary (M, reported)

**Evidence.** 75 casts of drizzle builders to `AtomicOp` (`BatchItem<"sqlite">`) before
handing them to `atomic()` (`v2/lib/repositories/atomic.ts`): `admin.ts` 42,
`accounts.ts` 16, `ingest.ts` 4, `admin-auth.ts` 4, `catalog-write.ts` 3, `events.ts` 2,
`wishlists.ts` 2, `seq.ts` 1, `catalog/importer.ts` 1. They hide type errors exactly
where writes happen.
**Why not done.** Two-thirds of the casts are in `accounts.ts`, `admin-auth.ts` and
`ingest.ts` (security-sensitive, §0.1). A typed `op()` helper or a generic `atomic` should
be tried first in `admin.ts` and `catalog-write.ts`, then the owner can decide on the rest.
**Otherwise, type safety is good.** Explicit `any`: zero in both trees (every grep hit is
in a comment). `@ts-ignore`: zero. `@ts-expect-error`: four, all on imports of the
generated `.open-next/worker.js` (`v2/worker.ts:7`, `:13`) or justified in place. API
inputs go through zod (`v2/lib/validators/index.ts`).

### F-08 — Divergent copies of the same rule across trees (M–L, reported)

Code-only differing lines, after stripping comments and imports:

| module (app ↔ v2) | differing code lines |
|---|---|
| `lib/admin/statistics.ts` | 353 (v2 has the full service; app has the view helpers) |
| `lib/crop-detail.ts` | 98 |
| `seo/jsonld.ts` ↔ `lib/seo/jsonld.ts` | 62 |
| `lib/browse.ts` | 59 |
| `lib/grower-guide.ts` | 40 |
| `lib/shop-browse.ts`, `lib/format.ts` | 30 each |
| `lib/paging.ts` | 23 |
| `lib/names.ts` | 19 (`slugify`, `hostOf`, `hostOnDomain` exist in v2 only) |
| `lib/small-farm.ts` | 16 |
| `lib/seller-browse.ts` | 14 |
| `account-errors.ts`, `farm-errors.ts` | 10 each |
| `lib/images.ts` | 8 |
| `lib/waitlist-floor.ts`, `lib/color-chip.ts`, `report-errors.ts` | 4 each |

Some differences are framework adaptation (Next `notFound()` vs a returned `null`); some
are features that landed in one tree. Robots rules are a special case: written twice
(`v2/app/robots.ts`, `app/src/data/robots.ts`) with separate tests, and are a public
contract — not touched.
**Recommendation.** Do not reconcile these one by one; F-01 (retiring v2's UI) deletes
most of them. Until then, any copy that becomes code-identical should be added to the
parity guard from F-02.

### F-09 — Dependency drift (S, reported)

Packages in both `package.json` files at different installed versions:

| package | app | v2 |
|---|---|---|
| `vitest` | 5.1.1 | 5.1.0 |
| `wrangler` | ^4.168.0 (4.168.0) | 4.162.0 |
| `@cloudflare/workers-types` | ^5.20261125.1 | 5.20261116.1 |

Range style also differs: `app` uses caret ranges for `wrangler`, `workers-types`,
`postcss`, `@cloudflare/vite-plugin`; `v2` pins exact versions. All other shared packages
(React 19.3.1, TypeScript 5.9.3, ESLint 9.39.5, jsdom, Testing Library) match.
**Why not done.** Aligning means upgrading `v2`'s test runner and the CLI that deploys
production. That is a dependency change, not a behavior-preserving refactor; it deserves
its own PR with a deploy dry run. Recommended: pin both trees to the same exact versions.

### F-10 — Repo root (M, proposal)

**Evidence.** The root holds 104 Markdown files (73 `QUINN-GATE-*.md` gate records, 10
`V2-*` specs, briefs, reports), 8 data JSON files and 26 working directories
(`variety-page-overhaul/` alone is 10 MB; ~19 MB in all). `v2/` adds 19 more
`*-REPORT.md`/`*-PROMPT.txt` files. There is no root README.

Some of it is load-bearing and must not simply move:

- Tests read root files: `app/tests/unit/structured-data-inventory.test.ts:31` and
  `app/tests/build/slice8-hardening.test.ts:588` (`structured-data-inventory.md`),
  `v2/tests/unit/role-data.test.ts:19` (`role-classification.json`),
  `v2/tests/unit/tranche-3-3-mapping-account.test.ts:176`
  (`backlog-2026-11-21/tranche-3/COPY-3-3.md`), `v2/tests/unit/life-cycle.test.ts:58`
  (`seed-saving/classifications.json`, skipped if absent).
- Data scripts read root JSON: `v2/scripts/add-{role,color,method,reviews}-data.py`,
  `import-floret-names.ts`, `gen-state-paths.py` (`state-shapes/`).
- `v2/CLAUDE.md` names `SPEC-CANONICAL.md` and `SEASON-FILTER-REPORT.md` as canonical and
  tells agents to append to the latter.

**Proposal.**
1. Keep at root: a new `README.md` (map of the repo), `SPEC-CANONICAL.md`,
   `SEASON-FILTER-REPORT.md`, `PROJECT-BRIEF.md`.
2. Move to `docs/archive/` with `git mv` (history kept): the 73 `QUINN-GATE-*.md`, the
   superseded `V2-*` specs, dated reports and amendments, and v2's `*-PROMPT.txt` /
   `*-REPORT.md`.
3. Move inputs that code reads into `data/` and update the six readers above in the
   same PR.
4. Design/research working folders (`*-design/`, `tab-bar-redesign*/`, `reviews-work/`,
   `muse-tasks/`…): archive, or delete if their content is captured in a PR.

**Why held.** Gate records are written to the root by the review agents' workflow, which
lives outside this repo (out of scope per the brief). Moving them without changing that
workflow just restarts the sprawl. Owner's call on step 2's destination; steps 1 and 3
are safe whenever.

### F-11 — Two routers that mirror each other (L, proposal)

`app/server/serve.ts` (706 lines, the Node harness the build tests drive) and
`app/server/worker-handler.ts` (775 lines, production) implement the same routes "route
for route" (header of `worker-handler.ts`). Shared pieces are already factored out
(`app/src/server/edge-cache.ts`, `admin-scrub.ts`, `api-relay.ts`), but the dispatch,
relay and error branches are written twice and are only 9% textually similar. A route
added to one and not the other is caught only if a build test happens to hit it.
**Plan.** §4, item L-2.

### F-12 — Bare catches in the storefront relay lose the error (S, reported)

`app/server/worker-handler.ts` maps backend failures to clean responses — good — but
several catches discard the error without logging: `:315` (form posts → "backend
unreachable"), `:356` (`/go/` → 502), `:403` (admin actions → "didn't go through"), `:447`
(admin gate treats a failure as signed out), `:499` (variety-status → 500), `:521` and
`:546` (API relays → 502). When the backend is down the logs say nothing about why.
`app/server/serve.ts` mirrors them.
**Why not done.** Adding `console.error` changes observable output, and three of the
sites are in admin code (§0.1). Recommended S change, separately approved.

Elsewhere error handling is deliberate and consistent: v2 route handlers log and return
RFC 9457 problems through `jsonError`; `.catch(() => null)` on `req.json()`/`formData()`
feeds explicit validation; `tryBrowseSnapshot` (`app/src/data/load.ts:204`) returns null
to trigger the walked fallback, not an empty page. I found no failure that renders as a
silent empty state on public pages.

### F-13 — Admin plumbing repeated four times (M, reported)

`v2/app/admin/(protected)/{accounts,listings,sellers,varieties}/_components/*-sheets.tsx`
each re-declare the same JSON-post helper and an identical `ErrorIcon`; the four
`actions/route.ts` files share their skeleton (origin check, role gate, JSON-or-form,
303 redirect). Auth-adjacent, and inside the UI that F-01 would retire. Leave.

### F-14 — Dead in production, alive in tests (S, reported)

By reference search, these `app/` modules are imported only by tests:

- `app/src/components/admin/SignIn.tsx` — only `app/tests/dom/admin-busyform.test.tsx`.
  The admin sign-in page (`app/pages/admin/sign-in/+Page.tsx`) renders its own
  `BusyForm`-based form instead. Auth code; leave for the owner.
- `app/src/lib/seller-counts.ts` — only `app/tests/unit/variety-builders.test.ts`.
- `app/src/og/render-edge.ts` is **not** dead: `app/server/worker.ts` imports it.

Removing a dead module means removing its tests, which the brief forbids as a refactor
side effect. Recommended: delete each with its test in one owner-approved PR, tally
change explained.

No dead routes, flags or config keys were found: every `vars` key in the wrangler configs
is read (`SEEDS_API_BASE`, `SEEDS_TURNSTILE_SITE_KEY`, `SEEDS_PREVIEW` in
`app/server/worker-handler.ts`; `SITE_URL`, `CORS_ALLOWED_ORIGINS`, `TURNSTILE_SITE_KEY` via
`v2/lib/api/env-config.ts`), and every `package.json` script points at a file that exists (or, for `serve`, at build output).

### F-15 — Oversized modules (L, proposal)

| file | lines | shape |
|---|---|---|
| `v2/lib/repositories/admin.ts` | 1,834 | 74 exports, one per admin query/write, across five admin sections |
| `v2/lib/services/catalog.ts` | 1,395 | the whole public read service |
| `v2/lib/repositories/catalog-read.ts` | 1,375 | 65 exports — every public read query |
| `v2/lib/db/schema.ts` | 1,300 | the drizzle schema (fine as one file) |
| `app/src/data/api.ts` | 1,226 | the storefront's API client, all endpoints |
| `app/src/components/variety/WaitlistBlock.tsx` | 959 | one component with form, states and copy |

Size alone is not a defect; these files are internally ordered and commented. Splitting
`admin.ts` by section (sellers / listings / varieties / accounts / review, mirroring
`v2/lib/admin/*-service.ts`) and `catalog-read.ts` by entity are the two worth doing.
Both are hot or write paths, so each split needs per-query row-count checks.
`WaitlistBlock.tsx` is visual code — out of bounds for this engagement.

### F-16 — No service binding between the Workers (L, proposal)

`app` reaches `v2` by URL (`SEEDS_API_BASE` = the workers.dev address in
`app/wrangler.production.jsonc`), so every relayed `/api/v1` call leaves the Worker and
comes back through the public edge. A `services` binding would keep it internal.
Changes deploy config and the relay path; a performance change, not a refactor.

### F-17 — The storefront build is not hermetic (M, reported)

`npm run build` in `app/` runs the machine-files Vite plugin
(`app/scripts/vite-plugin-machine-files.ts`), which calls the live catalog API at
`DEFAULT_API_BASE_URL` = `https://seeds.hues.flowers/api/v1` (`app/src/data/load.ts:51`)
to write the sitemap, llms.txt and related files. Consequences: the build — and the four
build test files that run it — fail without network access to production (observed in
this sandbox, §6); a build's output depends on catalog state at build time; and a
production outage would block deploying the fix for it. The Node harness already has a
hermetic stub (`SEEDS_API_BASE=stub:parity`, `app/server/serve.ts:187`) but the build
has no equivalent.
**Recommendation.** Let the build tests pass `SEEDS_API_BASE` pointing at a local
fixture server (or teach `load.ts` the `stub:` scheme), keeping production builds on the
live API. Test-infrastructure change; M.

---

## 2. Test shape — where coverage is thin near the code I touched or would touch

Tallies (baseline): see §6. Both suites are broad; most "untested" modules below are
covered indirectly through route or integration tests. Named because they are close to
the proposals:

- `app/server/worker.ts` (130 lines) and most of `app/server/worker-handler.ts` are
  exercised only through `serve.ts`-driven build tests, not directly — the production
  entry's own branches (preview shield, variety-status mount) have no unit test of
  their own.
- `app/src/server/admin-handlers.ts` (483 lines): no direct test import.
- `v2/lib/api/internal-admin-routes.ts` (727 lines) and `account-routes.ts` (305): no
  direct test import; covered through `v2/tests/integration/internal-admin.test.ts` and
  `accounts.test.ts`.
- `v2/lib/services/wishlists.ts` + `repositories/wishlists.ts` (659 lines together): one
  integration file (`v2/tests/integration/wishlist.test.ts`) — this is the suite with the
  known intermittent flake.
- `app/src/components/useHideTabBar.ts` (363 lines) and `TabBar.tsx`: geometry/visual —
  out of scope, noted only.

---

## 3. Checked and sound — do not touch

- **Safari 13 pipeline.** `app/scripts/safari13-postcss.mjs` and
  `v2/scripts/safari13-postcss.mjs` are byte-identical on purpose (Turbopack root limit),
  and a test enforces it. The duplication is the correct design.
- **Within-tree duplication is low.** A function-body hash across each tree found only
  the items fixed in F-03/F-04, plus trivial type guards in v2 UI components and the
  admin icons in F-13.
- **The variety-status D1 mount in the storefront** (`app/src/server/variety-status.ts`)
  is a deliberate, documented layering exception: SELECT-only by interface, two bound
  single-row queries. It couples `app` to the `varieties` columns `status`,
  `merged_into_id`, `deleted_at` — keep that in mind when migrating them, but do not
  move it back behind the API (it was moved for D1 cost).
- **Edge caching.** `v2/lib/edge-cache.ts` (seller lookups, 24h) and
  `app/src/server/edge-cache.ts` (detail routes) do different jobs on different Workers;
  similar names, not duplicates.
- **OG rendering twice** (`app/src/og/render.ts` Node / `render-edge.ts` Worker): same
  card, two runtimes; required by workerd's WASM rules (explained in the file header).
- **`atomic()` as the only `db.batch` caller** (`v2/lib/repositories/atomic.ts`) is a good
  rule with a guard test; keep it whatever is done about F-07.
- **Sync scripts** (`app/scripts/sync-image-keys.mjs`, `sync-fonts.mjs`,
  `sync-theme-assets.mjs`) are the existing, working answer to cross-tree assets.
- **packages/**: the brief names a `packages/` directory with the lifted `@hues` tokens,
  fonts and UI. It does not exist on `main`; the lifted tokens live in
  `app/src/design-system/` (`tokens/*.json`, `tokens.ts`, `tokens.css`) and fonts in
  `app/public/fonts/` and `v2/app/fonts/`. Treated as vendored either way; not touched.
- **Generated output and migrations** (`.open-next/`, `dist*/`, `v2/migrations/`, 23
  files): not touched.

---

## 4. L proposals (not started — each needs a go-ahead)

**L-1. Retire v2's UI (F-01).** Make `v2` an API-only Worker.
1. Confirm from Worker analytics that workers.dev HTML and `/api/browse/*` get no human
   traffic, and that admins use only `seeds.hues.flowers/admin`.
2. Add a workers.dev catch-all that 301s every non-API, non-`/go/` path to the apex
   (one PR; reversible; preserves link equity; robots on workers.dev becomes the apex's).
3. Delete `v2/app/{page,variety,seller,crop,series,state,search,account,about,…}`,
   `v2/app/admin/**` UI, `v2/components/**`, the UI-only `v2/lib` modules and their tests
   (several PRs, each tally change explained). Move the safari13 guard to app only.
4. F-08 and F-13 disappear with it; the F-02 parity list shrinks to what the API shares.

**L-2. One route table for both storefront hosts (F-11).** Extract the dispatch in
`worker-handler.ts` into a runtime-neutral `handle(request, deps)` that `serve.ts` calls
with Node adapters, so the harness cannot drift from production. Two to three PRs; the
build tests are the safety net.

**L-3. Split `v2/lib/repositories/admin.ts` and `catalog-read.ts` (F-15)** by section and
entity, with a re-exporting index so no import changes in the first PR. Needs per-query
row-count spot checks (D1 local with `EXPLAIN QUERY PLAN`) before/after.

**L-4. Service binding app → v2 (F-16).**

**L-5. A shared `common/` package (alternative to F-02 guards)** that both trees can
import — requires setting `turbopack.root` to the repo root in `v2/next.config.ts`. Only
worth it if L-1 is rejected.

---

## 5. What I would explicitly not touch

Everything visual (CSS, markup, `TabBar`, `useHideTabBar`, `WaitlistBlock` layout);
robots in either tree; the `/api/v1` surface and OpenAPI document
(`v2/lib/api/openapi.ts`); the snapshot builder and format
(`v2/scripts/build-snapshot-file.ts`, `v2/lib/repositories/snapshot*.ts`); the
`atomic()` rule; the security-sensitive modules in §0.1.

---

## 6. Baseline

Recorded before the first change, on `main` at `af61b84`.

| run | v2 (`npm run verify`) | app (`npm run verify`, via v2's `verify:spa`) |
|---|---|---|
| **GitHub CI**, Verify run 50673000613 (2026-12-20) | 119 files passed; **1,733 passed, 1 skipped (1,734)** | 134 files passed; **2,215 passed (2,215)** |
| **This sandbox**, 2026-12-21 | 119 files passed; 1,733 passed, 1 skipped (1,734) — identical to CI | 130 files passed, 4 failed; 2,176 passed, 1 failed, 38 skipped (2,215) |

- The fact sheet's 2,210 app tests have since grown to 2,215 (other merged work); v2's
  1,734 is unchanged.
- v2's one skip is the in-browser flex-gap probe in
  `v2/tests/integration/safari13-compat.test.ts:213`, which calls `ctx.skip()` when the
  optional `playwright` package is not installed in `v2/`. It skips in CI too.
- **The four sandbox-only app failures are environmental**, and are the baseline Phase 2
  is held to (exception 1 in the brief: no *new* failures). They are
  `tests/build/{safari13-compat,slice2-surface,stylesheet-single-set,pwa-build}.test.ts`,
  and each fails the same way: `npm run build` dies with
  `getaddrinfo ENOTFOUND seeds.hues.flowers`, because this sandbox's network policy does
  not allow that host and the production build fetches live catalog data (see F-17).
  Their 38 dependent tests report as skipped. In GitHub CI, with network, all 134 files
  pass. Every Phase 2 PR is therefore checked twice: locally (expect exactly these four)
  and by the PR's own CI run (expect full green).
- **CI drift seen during Phase 2.** On 2026-12-21 every PR's CI run, including the
  docs-only #173, reported app as 2,214 passed + 1 skipped. The skip is
  `tests/build/slice2-surface.test.ts`'s live-sitemap comparison, which skips loudly when
  production's live sitemap and live snapshot disagree ("1141 live vs 1174 snapshot;
  catalog moved mid-run?"). It depends on production state, not on the branch, which is
  more evidence for F-17. Read it as "no change" wherever it appears.
- Lint: app reports one pre-existing warning (unused `eslint-disable` in
  `app/tests/dom/admin-polish-rendered.test.tsx:31`), zero errors. v2: clean.


---

## 7. Closing summary

Written 2026-12-21, at the end of Phase 2.

### What changed

| PR | Finding | What | Tally effect |
|---|---|---|---|
| #173 | — | This report; creates `docs/` and allowlists it in `.gitignore` | none |
| #174 | F-03 | `app/src/lib/query-params.ts` replaces five copies of the query-string → filter-record loop; `RawParam` declared once | none |
| #175 | F-05 | Workflow header comments corrected (deploy workflow is active; app is not legacy) | none |
| #176 | F-02 | Parity test for the six code-identical app/v2 module pairs, plus "twin copy" header notes | app +1 file, +6 tests |
| #178 | F-04 | `/api/browse/varieties` uses `lib/api/browse-route.ts` like its siblings | none |

Each PR is independent and branches from `af61b84`; they touch disjoint files, so they
can merge in any order. Each PR was verified locally against the sandbox baseline (no
new failures, same tallies or an explained change) and by its own CI run. No test was
deleted, skipped or weakened. The perf spot checks on the two hot-path PRs (#174, #178)
show no measurable change (within ±2%, run-to-run noise), and neither touches a D1 query.
Nine private duplicates were removed: five in `app/` (#174) and four in `v2/` (#178). The
net line savings are small because the new shared module carries its own comments. The
larger value is the guard in #176 and the corrected docs. The remaining duplication is mostly F-01, which only the
L-1 plan can remove.

### What I deliberately left alone

- **Everything in §0.1** (auth, sessions, API keys, admin sign-in, ingest), including the
  F-07 casts, the F-13 admin plumbing and the dead admin `SignIn.tsx`.
- **`v2/wrangler.remote.jsonc`** (§0.2): a deploy-topology change, so it's the owner's call.
- **Dependency alignment** (F-09): it's an upgrade, not a refactor.
- **Logging in bare catches** (F-12): it changes observable output.
- **Dead modules with tests** (F-14): removing them means deleting tests.
- **The root-file archive** (F-10): it depends on review-agent conventions that live outside this repo.
- **All L items** (F-01, F-11, F-15, F-16): written up in §4, none started.

### What I would do next with another pass

1. **Decide on L-1 (retire v2's UI).** It is the one change that removes thousands of
   lines and most of F-08/F-13 in one move. Step 1 (analytics check) and step 2
   (workers.dev → apex redirects) are cheap and reversible.
2. **Fix `wrangler.remote.jsonc`** (S) and **align the three drifted dependencies** (S),
   each in its own PR with a deploy dry run.
3. **Make the build tests hermetic** (F-17, M), so local and CI verify runs agree and
   live catalog changes stop showing up as skips.
4. **F-07 in the non-auth repositories:** a typed `op()` helper for `admin.ts` and
   `catalog-write.ts`, removing about 45 of the 75 casts.
5. **F-10 steps 1 and 3:** a root README and a `data/` folder for the files code reads.


---

## Completion summary — Phase 2 closeout (2026-12-21)

Executed 2026-12-21 under Dustin's direction ("Get to work on it"), one PR at
a time, each merge sequenced behind deploy verification.

### Merged

- **PR #173** — this audit (docs only). Squash `bac0058`.
- **PR #174** — F-03: one shared helper for reading query strings into
  filter records (app/). Squash `de57a51`.

### Prepared, held for merge (see Blocker)

- **PR #183** — F-06: removes the apex custom-domain claim from
  `v2/wrangler.remote.jsonc` (one line; the file's remote-binding job is
  unchanged).
- **PR #184** — F-01 / L-1: retires v2's dead second storefront + admin
  UI — 225 files / 32,830 lines removed. Deadness proven by a census of
  the apex's backend calls plus an import-graph classification over v2;
  the live OG route and all 51 API route handlers are kept, as is
  app/globals.css — app/tests/unit/token-mapping.test.ts parses its
  @theme block live as a token source of truth (evidence in the PR). Five surviving test files were surgically trimmed — only
  assertions about deleted surfaces removed; the image-CDN confinement
  guard was carried over intact.
- **PRs #175 (F-05), #176 (F-02), #178 (F-04)** — open, previously
  CI-green, held in the merge sequence behind the blocker.

### Blocker — pre-existing test time bomb (found 2026-12-21)

`v2/tests/integration/admin-sellers.test.ts` → "counts exactly and holds
the three sort orders" fails on unmodified `main` since 2026-12-21
~10:00 UTC (deploy runs 50782836618 and 50784270929: 1 failed / 1,738
passed / 1 skipped, the identical assertion
`expected 'dawn-creek-farm' to be 'floret'`). Mechanism, documented in
the test itself: seed rows carry real wall-clock `updated_at`; the probe
write advances a fake clock (starting 2026-11-21) by 30 days, landing at
2026-12-21 ~10:00 UTC — real time has now passed that point, so a seed
seller outranks the probe. Both merges above are on `main` but their
deploy jobs were skipped by the failed Verify job; **production remains
at `51e1025` (PR #181)** and is unaffected.

Proposed fix (one line; NOT applied here — the test guards the live
admin sellers service and sits outside this engagement's scope): make
the advance clear real time with margin, e.g.
`advance(Math.max(30 * 86_400_000, Date.now() - clock.t + 30 * 86_400_000))`,
so the probe always lands 30 days ahead of wall-clock seed stamps. Once
it lands: merge #183, #184, #175, #176, #178 in sequence, verifying each
deploy run, and this section's "prepared" items become "merged".

### F-17 — non-hermetic build: proposal (not started; architectural)

As §5 found: the app production build fetches live production data
(`app/scripts/vite-plugin-machine-files.ts` → `DEFAULT_API_BASE_URL =
https://seeds.hues.flowers/api/v1`, `app/src/data/load.ts:51`); the stub
scheme (`SEEDS_API_BASE=stub:parity`, `app/server/serve.ts:187`) covers
only the Node harness. The audit's recommendation stands: let build
tests pass `SEEDS_API_BASE` pointing at a local fixture server, or teach
`load.ts` the `stub:` scheme — keeping production builds on the live
API. Sized M, test infrastructure; schedule as its own item.

### Remains proposed (unchanged from the audit)

F-07 (atomic casts — security-adjacent, reported only), F-08 (largely
overtaken by #184), F-09 (dependency drift — owner's upgrade call),
F-10 (repo-root sprawl — proposal only), F-11 (mirroring routers — L),
F-12, F-13 (auth-adjacent, reported only), F-14, F-15 (L), F-16 (L).
