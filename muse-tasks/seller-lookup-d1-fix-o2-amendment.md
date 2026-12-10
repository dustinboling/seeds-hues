# Task: Seller-lookup D1 fix — amendment: O1+O2 robots block, O3 cache-purge wiring, O4 denormalised count column

Standing auto-approval (Dustin, 2026-12-04, MEMORY.md): running OUR OWN repos' code through documented commands (installs, builds, tests, local preview) is auto-approved. Never stall for an execution approval. Scope is this repo's own code only.

## Start from the main fix's branch — this is a stacked change

The main seller-lookup fix (task `muse-tasks/seller-lookup-d1-fix.md`, bench run 48647762569) lives on branch `muse/48647762569` (PR #144). This amendment builds ON TOP of it:

1. `git fetch origin muse/48647762569`
2. `git switch -c amendment-work origin/muse/48647762569`
3. Confirm `sellerRow` in `v2/lib/repositories/catalog-read.ts` already uses the correlated scalar subquery (the main fix). If that branch cannot be fetched/checked out, or the correlated rewrite is not there, STOP and say so in your final summary — do NOT re-implement the main fix from `main`; a duplicate would conflict.
4. Make all changes below in the working tree and leave them UNCOMMITTED (the workflow stages and commits everything at the end).

## Why this task exists

The main seller-lookup fix deliberately made NO robots.txt changes and skipped the denormalised column, because those decisions were still open when it was dispatched. Dustin has now made them all (voice call, Thu 2026-12-10):

- **O1 — hosts: BOTH.** The seller-page crawler block goes on BOTH hosts: apex `seeds.hues.flowers` (`app/src/data/robots.ts`) AND og `og.seeds.hues.flowers` (`v2/app/robots.ts`).
- **O2 — crawlers: ALL THREE.** Block GPTBot, OAI-SearchBot, AND ChatGPT-User from seller pages. A rule naming GPTBot alone does not cover the other two.
- **O3 — purge token: YES.** Already created by Hue and stored as the Worker secret `CF_CACHE_PURGE_TOKEN` on the og Worker; you only write the code that uses it (§2 below).
- **O4 — denormalised count column: YES** ("Do whatever needs to be done the best way") — prepare migration 0022, locally tested only (§3 below).

This is Option A from the source brief (`Muse-Fix-Brief-seeds-hues-seller-lookup.md` §6.5): seller pages ONLY. The whole-site block (Option B) was **rejected** — do NOT disallow `/` for these bots; the rest of the site stays open to them.

## Context: OG retirement (Dustin, 2026-12-10 — does not change this PR's scope)

og.seeds.hues.flowers / the v2 Worker is being retired entirely (public domain detached first — Phase 1 already shipped 2026-12-10 — backend ported into `seeds-hues-app`, then the v2 Worker deleted; a separate coordinator owns that program). The og-side pieces in this PR and the main fix — the Cache API wrapper in `v2/worker.ts`, the v2 robots crawler group, the purge wiring — are therefore time-boxed, but they are STILL built here: og's backend lives until the port completes. Say in the PR body (accounting section below) that these og-side pieces re-home to the app at retirement Phase 2. Do NOT put the purge secret or purge wiring on the app Worker in this PR — og only.

## Required changes — 1. robots (O1 + O2)

Robots.txt detail that matters: a group naming a specific bot REPLACES the `*` group for that bot, so each named bot's group must repeat every carried disallow, plus `/seller/`.

### 1a. Apex — `app/src/data/robots.ts` (`renderRobotsTxt`)

The apex `*` group carries nine `CARRIED_DISALLOWS` plus three `PARAMETER_DISALLOWS`. For EACH of `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, the rendered robots.txt must contain a group equivalent to:

```
User-agent: <bot>
Disallow: /seller/
Disallow: /go/
Disallow: /admin
Disallow: /api/v1/ingest/
Disallow: /api/v1/admin/
Disallow: /api/internal/
Disallow: /api/v1/internal/
Disallow: /api/v1/account
Disallow: /account
Disallow: /unsubscribe
Disallow: /*?*sort=*
Disallow: /*?*limit=*
Disallow: /*?*session=*
```

(One group per bot, or one group listing all three `User-agent:` lines above the same disallow set — either is acceptable, as the brief allows; the rendered effect per bot must be identical.) Groups go after the `*` group, before the `Host`/`Sitemap` lines. The `*` group itself is unchanged.

Also update:
- The comment at the top of `app/src/data/robots.ts` that says the site is deliberately "open to search + AI crawlers per the 5.1 ruling": record Dustin's 2026-12-10 decision — GPTBot, OAI-SearchBot and ChatGPT-User are blocked from `/seller/` only, on both hosts; the rest of the site stays open.
- `app/tests/unit/robots.test.ts`: update it to expect the new group(s). READ the test first; extend it so it would FAIL if any of the three bots lost its `/seller/` disallow or any carried disallow.

### 1b. og — `v2/app/robots.ts`

The og `*` group has the nine carried disallows and NO `?*` parameter lines. Add rule entries so the rendered og robots.txt contains, for EACH of the same three bots, a group repeating those nine disallows plus `/seller/`:

```
User-agent: <bot>
Disallow: /seller/
Disallow: /go/
Disallow: /admin
Disallow: /api/v1/ingest/
Disallow: /api/v1/admin/
Disallow: /api/internal/
Disallow: /api/v1/internal/
Disallow: /api/v1/account
Disallow: /account
Disallow: /unsubscribe
```

(Next's `MetadataRoute.Robots` rules accept a `userAgent` array — one entry naming all three bots is fine if the rendered output matches.) Update the "allow search and AI crawlers" comment in this file with the same 2026-12-10 ruling note as the apex file.

## Required changes — 2. purge-by-URL wiring (O3)

The token already exists as the og Worker secret `CF_CACHE_PURGE_TOKEN` (account token "Seeds seller cache purge", Zone > Cache Purge > Purge on the hues.flowers zone only). Never hardcode any token value; read it from the Worker env binding/secret at runtime, and if the secret is absent the purge call must quietly no-op (local/preview/tests run without it).

- Hook point: the revalidation path — `v2/lib/api/revalidate.ts` (`withVariantPaths`) and the `/api/revalidate` route, per brief §6.3. When a seller is revalidated/changed/removed, ALSO purge by URL:
  - `https://og.seeds.hues.flowers/seller/{slug}`
  - `https://og.seeds.hues.flowers/api/v1/sellers/{slug}`
  via `POST https://api.cloudflare.com/client/v4/zones/0e2fd06883e26d0de9308ed684443ebc/purge_cache` with `{"files":[...]}` and `Authorization: Bearer <CF_CACHE_PURGE_TOKEN>`. Fire-and-forget with error logging; a purge failure must never fail the revalidation request.
- Test (brief §6.3 TODO): prove purge-by-URL removes entries written through the Cache API — in the local/Miniflare harness, write a seller page/API response through the cache wrapper from the main fix, call the purge path with a mocked Cloudflare API endpoint, and assert the next GET re-runs the handler (cache miss). If the harness cannot intercept the outbound fetch, mock at the module boundary and say exactly which boundary you mocked in the PR body.

## Required changes — 3. denormalised count column (O4)

Dustin approved preparing this (production run still waits for his yes after the PR report — local testing only here).

- **Hand-write** `v2/migrations/0022_seller_visible_variety_count.sql` (do NOT use drizzle-kit generate — the journal tops at 0010 and cannot be trusted):
  - `ALTER TABLE sellers ADD COLUMN visible_variety_count integer NOT NULL DEFAULT 0;`
  - Backfill `UPDATE` computing the same count the correlated subquery computes (visible listings: status IN ('active','published'), listings.deleted_at IS NULL, variety status 'active', varieties.deleted_at IS NULL; COUNT DISTINCT variety_id per seller).
  - Keep-current triggers, each recomputing the one affected seller's count with that same expression:
    - `AFTER INSERT ON listings` (NEW.seller_id)
    - `AFTER DELETE ON listings` (OLD.seller_id)
    - `AFTER UPDATE OF seller_id, variety_id, status, deleted_at ON listings` (OLD.seller_id AND NEW.seller_id)
    - `AFTER UPDATE OF status, deleted_at ON varieties` (every seller holding a listing of NEW.id)
- Add `visibleVarietyCount` to the `sellers` table in `v2/lib/db/schema.ts`.
- Switch `sellerRow`'s `varietyCount` to read the column (`sellers.visible_variety_count`) instead of running the correlated subquery — target ~2 rows read per lookup (the strict 2x bar). Keep the output shape identical. `listSellerRows` may keep the grouped subquery (unchanged, as the main fix left it).
- Tests:
  - A test comparing the column against the live correlated count for EVERY seller in the fixture set (including 0-listing and removed sellers), after exercising insert/delete/update trigger paths.
  - Prove the migration + triggers apply cleanly to the local test DB from scratch (the harness's db:setup path) and do not break bulk import: run or extend an import-path test around `v2/scripts/import-catalog.ts` (at minimum, bulk-insert listings in a transaction in a test and assert counts stay correct and no trigger error occurs).
  - A rows-read assertion for the column-based `sellerRow` where the harness supports `meta.rows_read` (report the actual number in the PR body).
- Do NOT run migration 0022 against any remote/production database. Local only.

## Out of scope — do NOT do these

- NO production deploy, NO production migration, NO Cloudflare WAF/rate-limit rules. PR only. (The WAF/rate-limit enforcement in brief §6.5 is a separate, unapproved step — do not create it. The purge TOKEN already exists — do not create tokens or secrets.)
- NO whole-site block for any bot (Option B rejected). No bare `Disallow: /` in any new group.
- Do NOT touch `v2/wrangler.jsonc` routes.
- Do not redo any other part of the main fix (status-check rewrite, cache wrapper) beyond the O4 `sellerRow` count switch and the O3 purge hook into the revalidation path.

## Tests

- Apex: the updated `app/tests/unit/robots.test.ts` passes (run it if the app test harness is runnable in this environment; if it is not, say so in the PR body and make sure the rendered-output assertions are correct by rendering `renderRobotsTxt` directly).
- og: add or extend a test under `v2/` asserting the rendered robots rules include all three bots with `/seller/` plus the nine carried disallows, if a robots test exists or fits the existing test layout; at minimum verify the rendered output shape in a unit test for the rules object.
- O3 purge test and O4 column/trigger tests as specified above.
- `npm run verify` in `v2/` must pass in full (the workflow gate).

## PR body accounting (required)

- State plainly: this PR carries Dustin's 2026-12-10 decisions — O1 (robots block on both hosts) + O2 (all three OpenAI crawlers, seller pages only, Option A; whole-site block rejected and not implemented), O3 (purge-by-URL wired to the existing `CF_CACHE_PURGE_TOKEN` secret), O4 (migration 0022 prepared and locally tested only, NOT run on production).
- Show the rendered robots.txt group for one bot on each host as evidence, and name the tests updated/run with their results.
- Report the column-based `sellerRow` rows-read number you measured locally vs the correlated rewrite's 65 and the old ~4,971.
- Note robots rules are advisory and a queued crawl can take a day or more to re-read robots.txt (expectation-setting only).
- Note the OG-retirement time-box: the og-side pieces (v2 Cache API wrapper, v2 robots group, purge wiring) re-home to `seeds-hues-app` at retirement Phase 2; the query rewrite, status check and 0022 column land wherever the API lives.
