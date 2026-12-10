# QUINN GATE — PR #143, seeds-hues: seller-lookup D1 fix

- **Gate:** Quinn (quality-assurance specialist), solo, single evaluator.
- **Target:** PR #143 in `dustinboling/seeds-hues` — "Fix seller-lookup D1 overage: correlated sellerRow + cheap status/listings + 24h edge cache", branch `fix/seller-lookup-d1`.
- **Head SHA checked at start AND end of gate:** `828491b748bd966a9cc64b32412f09bd0dcbf101` — identical both times; PR still OPEN at gate close. Exactly this head was gated.
- **Task file:** `muse-tasks/seller-lookup-d1-fix.md` (on main).
- **Method:** isolated detached worktree (`~/workspace/seeds-hues-quinn-pr143-wt`, never the main tree), `npm ci`, full diff read line by line, `npm run verify` in `v2/`, new tests read as code and their logged measurements compared against the PR body.

## Verdicts

- **Overall verdict: PASS WITH NOTES**
- **Functional verdict: PASS** (with the minor notes below; no Blocker / Critical / Major defects)
- **Visual verdict: NOT APPLICABLE** — this is a backend/API change: D1 query rewrites in the repository/service layers plus a Worker fetch wrapper. No page, component, style, or rendered surface is changed. The seller pages' rendered output being unchanged is a functional property, and it is covered by output-parity tests (full-object equality of old vs new `sellerRow` for every fixture seller; `sellerListings` equality against `getSeller`'s listings), not by screenshots. No screenshot pass was owed or run.

## Verify output (directly observed, this gate)

`npm run verify` in `v2/` on the PR head, run in two sequential stages because the shared-CPU VM needed ~19 min for the v2 suite alone (first combined run was cut by this gate's own 1500 s wrapper timeout while already inside `verify:spa`, after lint/typecheck/v2-test had all exited 0; the spa stage was then re-run separately to completion):

- **lint:** clean (eslint, exit 0 — the run proceeded past it)
- **typecheck:** clean (`tsc --noEmit`, exit 0 — the run proceeded past it)
- **v2 suite: Test Files 115 passed (115); Tests 1701 passed (1701)** — exactly the PR body's claim.
- **apex suite (`verify:spa`): exit 0; Test Files 128 passed (128); Tests 2107 passed | 1 skipped (2108 total)** — see Note 2 on the PR body's wording.
- New PR tests observed passing in the run: `tests/unit/edge-cache.test.ts` (16), `tests/integration/seller-row-rewrite.test.ts` (8), `tests/integration/seller-status.test.ts` (9).

## Diff-vs-scope review (against the task file)

Diff = 7 files, +783 / −12, all under `v2/`: `lib/edge-cache.ts` (new), `lib/repositories/catalog-read.ts`, `lib/services/catalog.ts`, `worker.ts`, and the three new test files. Findings:

- **`sellerRow` rewrite — conforms.** `sellerSelect` split into `sellerBaseSelect` + count; new `sellerRowQuery` projects the base columns plus `sellerVarietyCount`, a correlated scalar subquery counting distinct varieties over the outer seller's own visible listings only (`"l"."seller_id" = "sellers"."id"`, listing status IN visible set, listing not deleted, variety active/not deleted — the same predicates as the grouped form). `sellerRow` never constructs `sellerVarietyCountsSq`. The browse list (`listSellerRows`) still uses `sellerSelect(svc)` over the grouped subquery, unchanged, as the task required.
- **Cheap `sellerStatus` — conforms, parity verified by reading the predicate.** `sellerEligibility` widened to also select `status` and `deletedAt`. The in-code visible check (`eligibility === "approved" && status === "active" && listingPolicy !== "removed" && deletedAt === null`) is exactly the `visibleSeller` predicate in `catalog-read.ts`. Outcome order preserved: no row → "missing"; `removed_by_request` eligibility or `removed` listing policy → "gone" (checked before visibility, as before); visible → "ok"; otherwise "missing". No `sellerRow` call.
- **`sellerListings` — conforms.** Uses new id-only `visibleSellerId` (id column only, `visibleSeller` predicate, LIMIT 1); null → null. No `sellerRow` call.
- **One lookup per request — conforms.** `getSeller` still executes `sellerRow` exactly once; middleware file untouched (0-line diff), so the 410 path rides on the now-cheap status call.
- **Edge cache — conforms.** New `v2/lib/edge-cache.ts`; `v2/worker.ts` wraps the OpenNext fetch with `withEdgeCache` over `caches.default`, `waitUntil` wired, scheduled handler kept. Keying: GET only; path regexes exactly `^/seller/[a-z0-9]+(?:-[a-z0-9]+)*$` and `^/api/v1/sellers/[a-z0-9]+(?:-[a-z0-9]+)*$`; key = origin + pathname, plus a single `?page=N` only; any other query parameter, a repeated `page`, a non-GET method, or an `If-None-Match` header bypasses (so API ETag/304 revalidation happens at origin, untouched). Storage: 200-only, no `set-cookie`; `toStorableResponse` stamps `Cache-Control: public, max-age=86400` (86400 s TTL) and copies every other header through, so ETag and `X-Robots-Tag` survive (both pinned by test).
- **Forbidden scope — all absent, verified in the diff:** NO `app/` changes, NO `v2/wrangler.jsonc` change (0-line diff; routes untouched), NO migration files, NO `robots.txt` change, NO `coverageByPlant` / `listingStatsSq` change (the grouped `sellerVarietyCountsSq` itself also remains for the browse list, as specified).

## Rows-read accounting assessment

The PR's tests genuinely prove the accounting claims — they are behaviour/measurement tests, not change detectors:

- **SQL shape:** `sellerRowQuery(...).toSQL()` asserted to contain the correlated count and `"sellers"."id"`, and to contain **no `group by`** and no `svc` subquery.
- **Measured rows-read (Miniflare D1 `meta.rows_read`), observed in this gate's own verify run:** `sellerRow rows_read for songbird-seed-co: legacy=1255 rewritten=20`; `sellerEligibility rows_read: 1`. These match the PR body exactly (sellerRow 1,255 → 20; sellerStatus 1,256 → 1, i.e. 1 eligibility + 1,255 legacy sellerRow before). The test asserts legacy > 200 and rewritten < 200, so the fixture cannot pass vacuously if it loses discriminating power.
- **Result parity:** old-vs-new `sellerRow` compared as full objects for **all 25 fixture sellers**, with the one intentional delta handled explicitly (0-listing seller: legacy NULL → rewritten 0, compared post-coalescing; `getSeller` coalesces `varietyCount ?? 0`, verified in the service code, so public output is identical); removed seller → null from both; unknown slug → null from both.
- **`sellerStatus` parity:** ok / gone (both `removed_by_request` and `removed` policy) / missing (unknown, inactive, unapproved, soft-deleted) all asserted; call-count tests (mock-wrapped repository) prove status and listings execute **0** `sellerRow`s and a full page request (status + `getSeller`) executes exactly **1**.
- **Cache wrapper:** hit behaviour (second identical GET served, origin called once), `?page=N` key separation, non-200 (404/410/500) never stored, 200-with-set-cookie never stored, bypass for other params/paths/POST, conditional-request passthrough with 304 never stored, `waitUntil` deferral — all asserted against a Map-backed fake cache.
- **Unsupported claim check:** every number in the PR body that the local fixture can support was reproduced by this gate's run. The production figures in the PR body (4,971 → 65 rows for `hudson-valley-seed-co`; the 65-vs-60-row bar and the O4 denormalised-column note) are maker-reported production measurements — not reproducible from the local fixture and not claimed by the tests; they are consistent in shape (~60×) with the locally proven 1,255 → 20. Flagged here as maker-claimed, not gate-verified.

## Defects

**None at Blocker, Critical, or Major severity.**

Minor notes (do not block; maker's / lead's call):

1. **Minor — PR body fixture description inaccuracy.** The PR body says the 400 bulk listings are spread "across 7 sellers"; the test inserts them across **5** sellers (80 each: floret, hudson-valley-seed-co, dawn-creek-farm, wild-west-seed, select-seeds). The measured numbers themselves are exact; only the fixture narration is off.
2. **Minor — PR body apex count wording.** "apex suite 2108 passed" — actual: **2107 passed | 1 skipped (2108 total)**, 128 files. The v2 claim (1701 passed, 115 files) is exact.
3. **Minor — first-response Cache-Control delta, disclosed but worth naming.** `withEdgeCache` returns the *storable* copy to the first (cache-miss) caller too, so that caller's response also carries `Cache-Control: public, max-age=86400`, overwriting the origin's own header — for the seller API that replaces the origin's `public, max-age=3600, stale-while-revalidate=86400`. The PR body discloses the stamping ("while every other header survives"); the task requires the stamped header on the *stored* response. Impact is limited to public catalog data being browser-cacheable for 24 h instead of 1 h on a miss — consistent with the 24 h edge-cache intent, but it is a live-response behaviour change beyond the stored copy, and no test pins the first response's Cache-Control either way.
4. **Note (test design) — rows-read assertions self-skip if `meta.rows_read` is unsupported** by a future harness (they log a warning and pass). In this gate's harness the values were returned and the assertions ran live (numbers above), so the evidence stands for this head; the skip path is a future-harness coverage risk, not a gap in this gate.
5. **Note (test design) — the worker-wiring test is a string-presence check** on `worker.ts` (contains "withEdgeCache" / "caches" / "scheduled"). It is a change-detector in isolation; it is supplementary only — the wrapper's behaviour is properly covered by the `withEdgeCache` tests — so it does not weaken the gate, but it should not be cited as behaviour evidence.

## Coverage ledger

- **Population:** the 7-file diff; the task file's acceptance items (query rewrite, cheap call sites, one-lookup-per-request, cache wrapper rules, forbidden scope); the PR body's stated claims.
- **Structured sample checked:** every changed production line read in file context (including the `visibleSeller` predicate and `getSeller` coalescing the count); all 33 new tests read as code; full `npm run verify` executed on the gated head (lint, typecheck, 115 v2 files / 1701 tests, 128 apex files / 2108 tests).
- **Adversarial/boundary additions:** removed seller, unknown slug, 0-listing seller, soft-deleted / inactive / unapproved sellers, repeated `?page=`, mixed query params, uppercase/trailing-slash/child paths, 304/404/410/500 responses, set-cookie 200s — all covered by the new tests and re-read against the implementation.
- **Exclusions:** no live production or preview deployment was exercised (gate is pre-merge; production rows-read figures are maker-claimed, see above). The real Workers `caches.default` was not exercised — cache behaviour is proven against the PR's Map-backed fake plus the pure key/store helpers (evidence fidelity: unit/integration doubles, not the real Cache API). No browser/human-interaction pass: no interactive flow, form, or rendered surface changed, so that pass has nothing to act on; the internal seller-status route and API handlers are unchanged code riding on parity-tested services.
- **Evaluator structure:** single evaluator (Quinn). No second rater was commissioned — this is a backend data-path change with measurement evidence, not hero interactive or identity work. Local double-rating count remains zero, per the playbook's standing note.
- **Residual risk (qualitative — no second independent pass over the same ground exists, so no capture–recapture sizing is lawful):** the class this coverage could still miss is real-Cache-API behaviour that differs from the fake (e.g. platform handling of the cloned storable response under concurrent misses), and production-data shapes absent from the 25-seller fixture (e.g. a seller whose listings join multiplies rows differently). Both are bounded by the parity + rows-read design and would surface in the post-deploy D1 rows-read numbers, which remain the production check.

## Bottom line

The change does exactly what the task file scopes — correlated `sellerRow`, cheap status/listings, one lookup per request, 24 h edge cache on the two seller shapes only — with parity and rows-read claims proven by its own tests and reproduced by this gate's verify run (1,255 → 20 rows for `sellerRow`; 1 row for the status lookup). **PASS WITH NOTES** on the three minor items above; nothing returns to the maker as a required fix.
