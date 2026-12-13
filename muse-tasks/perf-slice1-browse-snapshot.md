# Task: Performance Slice 1 — versioned browse snapshot consumed by the app's home/browse/seller/search loaders

Standing auto-approval (Dustin, 2026-12-04, MEMORY.md): running OUR OWN repos' code through documented commands (installs, builds, tests, local preview) is auto-approved. Never stall for an execution approval. Scope is this repo's own code only. No sign-off checkpoints.

## Why (governing document)

This build implements Slice 1 of the Performance Engineering seat's code review of the high-traffic caching plan:

`~/workspace/goals/seeds-hues-flowers-seed-finder-directory/hidden_files/PERFORMANCE-REVIEW-2026-12-12.md` (§5, Slice 1)

Read §2 (corrections C1–C8), §4 (risks), and §5 Slice 1 of that review before writing code — where any other plan or instinct conflicts with the review, the review governs. The measured problem: production D1 rows read ran 1.73B–3.04B/day (Dec 9–12), driven by crop-coverage counts (~33,000 executions/day) and browse/search aggregations (~10,000/day each, ~6,600 rows scanned per call). The app's read-side model walks the full v1 list/coverage endpoints per isolate, per data center, per cache expiry, and re-runs the aggregations behind them every time. The fix is a **shared, versioned, precomputed** read model — not another per-isolate cache.

## Topology facts (do not re-derive; the review established them)

- The apex `seeds.hues.flowers` is served by the **app Worker** (`seeds-hues-app`, Vike/React in `app/`). The **v2 Worker** (`seeds-hues`, Next.js/OpenNext in `v2/`) is a backend only, reached by the app at `SEEDS_API_BASE = https://seeds-hues.dustin-boling.workers.dev/api/v1`. v2 serves no public pages.
- The versioning primitive already exists: `v2/lib/repositories/seq.ts` maintains `catalog_seq` in the `catalog_meta` key/value table, bumped inside the same atomic batch as every write. `/sync/snapshot` already serves `ETag: "seq-{seq}"` with 304 handling, and the app client (`app/src/data/api.ts`, `snapshot()`) already consumes it. **Do not build a new version table or new write-path plumbing.**
- The R2 snapshot bucket already exists: binding `SNAPSHOTS`, bucket `seeds-hues-snapshots`, already bound in `v2/wrangler.jsonc` and used by the sync system. **No new storage, no new bindings, no wrangler config changes.**
- Full-text search already exists (`v2/lib/repositories/fts.ts`). Search ranking stays on the existing search API; only the app's walked search **corpus** moves to the snapshot.
- The app already has a per-isolate data cache (`app/src/data/cache.ts`, keyed with `catalogSeq`) — the snapshot plugs into the existing loader/cache shape; do not build a parallel caching layer.

## Scope — build exactly this

### A. v2: browse snapshot builder + endpoint

1. **New snapshot builder service** beside `v2/lib/services/sync.ts` (e.g. `v2/lib/services/browse-snapshot.ts`). It builds, in **one bounded pass** over the catalog, a compact browse snapshot containing everything the app's read-side loaders currently derive from walking `/varieties`, `/crops`, `/sellers`, and `/coverage`:
   - variety list items with **all** fields the app's browse/search filtering and counting uses (every filter/count field the walked loaders read — audit `app/src/data/load.ts` and the v1 list payloads and carry the full set; a missing field that silently changes a count is the failure mode this slice exists to prevent),
   - crop list + crop coverage,
   - seller list items,
   - catalog counts/totals the home and browse loaders surface.
2. **Storage:** serialize as one immutable JSON object in the existing R2 bucket via the `SNAPSHOTS` binding, under a key containing the `catalog_seq` it was built from (e.g. `browse/browse-{seq}.json`). Immutability is by key: a new seq writes a new object; never overwrite an existing seq's object.
3. **Build trigger:** lazily on first request after a seq change, guarded so concurrent builders collapse to one build per seq (single-flight within the isolate plus an R2 existence check before building — if the object for the current seq already exists, serve it; do not rebuild). Building from the existing scheduled handler instead is acceptable if it achieves the same collapse guarantee; state which you chose in the PR body.
4. **New read route** under `v2/app/api/v1/` (e.g. `app/api/v1/browse-snapshot/route.ts`) that serves the current seq's snapshot with the existing ETag discipline: `ETag: "seq-{seq}"`, honouring `If-None-Match` with a 304. The response identifies its `catalog_seq` so the app can validate the payload against the seq it asked for.
5. **No schema migration.** No changes to write paths or to `seq.ts` semantics.

### B. app: consume the snapshot in the loaders

1. **Snapshot client** in `app/src/data/api.ts` alongside the existing sync-snapshot client: fetch the browse snapshot conditionally (ETag/`If-None-Match`), validate its shape and its `catalog_seq` before use (reuse the file's existing validation style — `ApiShapeError` on malformed payloads).
2. **Swap the walked loaders to the snapshot** in `app/src/data/load.ts`:
   - `loadHomeData`,
   - `loadVarietyBrowse`,
   - `loadSellerBrowse`,
   - the walked corpus inside `loadSearchResults` (the variety walk + crop index it joins against). Search ranking stays on the existing search API (`api.searchWide`); only the corpus changes source.
   One snapshot fetch per isolate per catalog version replaces the walks of `/varieties`, `/crops`, `/sellers`, and `/coverage` behind those loaders.
3. **Automatic fallback:** the current walked loaders remain in place and are used automatically when the snapshot fetch fails, returns 304-with-nothing-cached, or fails validation. A snapshot outage must never take a page down (acceptance test 4).

### C. In passing (small, exact)

1. **Retire the dead cache-purge call** (review C2): `v2/lib/api/cache-purge.ts` purges URLs on the detached `og.seeds.hues.flowers` host, and the entries it targets are keyed by an origin outside the hues.flowers zone — the purge has been a silent no-op since the 2026-12-10 OG retirement. Remove the purge call from the revalidation path. Do **not** "fix" it by changing the hostname. If removing the call leaves `cache-purge.ts` with no callers, remove the file and its now-dead wiring; keep the 24h TTL behaviour of the edge cache exactly as is.
2. **Fix the stale comment** in `app/wrangler.production.jsonc` that claims the backend "stays on the og host" — the backend is the v2 Worker's workers.dev address. **Comment text only: routes, bindings, and every other value in that file stay byte-identical.**

## Out of scope — do NOT do these

- **No deploy.** Deployment is blocked on a Cloudflare credential and handled separately. Build, test, and open the PR only.
- **No robots changes** (PR #148 already handled them; review C8).
- **No Workers Cache** enablement (that is Slice 2, behind a Preview experiment).
- **No wrangler route/binding/config changes** in either Worker (the comment-only fix in C2 above is the single exception). In particular do not touch `v2/wrangler.jsonc`'s routes — deploys use a routes:[] variant for a reason (review R1).
- **No work on the internal `v2/app/api/browse/*` routes** — the app does not consume them (review C6).
- **No new `catalog_meta` table, no FTS work** — both exist (review C4, C5).
- **No query-shape/summary-table work** — that is Slice 3.
- No changes to per-user, account, waitlist, or admin surfaces or their `no-store` header classes (review R4).

## Tests first (discriminating)

Write the new tests **before** the implementation and record their starting-red state in the PR body (they must fail on the starting tree for the right reason — snapshot route/client absent, loaders walking). Then implement until green. Required test coverage:

1. **Parity (unit/integration):** on the fixture catalog, the snapshot-backed loaders return identical counts matrices, totals, and page windows to the current walked loaders for: home, variety browse (each filter group), seller browse, and search. Byte-identical where the walked loader's output is deterministic.
2. **Call-count (integration):** with the API layer instrumented/mocked, a cold app isolate rendering home + variety browse + seller browse issues **exactly one** snapshot GET and **zero** calls to the walked `/varieties`, `/crops`, `/sellers`, `/coverage` list endpoints; a second load at the same seq is served from the conditional request (304) or the isolate cache — no second full fetch, and the v2 side does not rebuild an existing seq's object.
3. **Invalidation:** after a catalog write bumps `catalog_seq`, the next app load fetches the new seq's snapshot exactly once; the previous seq's snapshot is never served after the seq moves.
4. **Degradation:** snapshot endpoint erroring, unreachable, or returning an invalid payload → loaders fall back to the walked path and every affected loader still returns correct data (no throw to the page).
5. **Builder collapse:** concurrent first requests for a new seq produce exactly one snapshot build (one R2 put for that seq).

## Acceptance criteria

- All five test groups above pass, with starting-red evidence recorded.
- `npm run verify` passes in **both** `v2/` and `app/` on the final tree.
- The call-count tests demonstrate the aggregation-path collapse this slice is for: the walked list/coverage endpoints — whose v2 aggregations ran ~33k (coverage) and ~10k/day (browse/search) at the Dec 12 baseline — are no longer called by the home/browse/seller/search loaders, so per-isolate aggregation executions for those surfaces fall by ≥90% against that baseline pattern. (The production D1 rows/day confirmation — trending under the 150M interim budget — is a post-deploy measurement taken separately; it is NOT part of this build's gate, because this build does not deploy.)
- No file outside the scope above changes. If you believe another file must change, STOP and say so in your final summary instead of changing it.

## PR body accounting (required)

The PR body must carry the builder's accounting: files changed (grouped v2 / app / tests), tests added with their starting-red and final-green results, the build-trigger choice from A3, verify output summary for both packages, and a scope statement confirming none of the out-of-scope items were touched.
