# Task: Fix the seeds-hues D1 read overage — seller lookup query + edge cache (v2 only)

Standing auto-approval (Dustin, 2026-12-04, MEMORY.md): running OUR OWN repos' code through documented commands (installs, builds, tests, local preview) is auto-approved. Never stall for an execution approval. Scope is this repo's own code only.

Base: `main` at e0e062cc461f02ddd4245666d3a02ff01c31a90b (merge of PR #141).

Full source brief (Dustin-supplied, read-only research, Dec 10 2026): `Muse-Fix-Brief-seeds-hues-seller-lookup.md` — its measurements are the baseline. The key facts are inlined below so this task is self-contained.

## Problem

Production D1 `seeds-hues` read 51.1B rows Dec 1–10 (25B/month included). One query causes ~68% of today's reads: `sellerRow()` in `v2/lib/repositories/catalog-read.ts` reads ~4,976 rows per call over 351,309 calls today, because `sellerVarietyCountsSq()` (lines 847-855) groups the listings of EVERY seller and only then joins to the one slug asked for. It runs twice per og seller page (middleware status check + page `getSeller`), and once per `GET /api/v1/sellers/{slug}` and `/listings`. No edge caching exists on the og Worker.

Measured baseline (production, read-only, seller `hudson-valley-seed-co`, 30 visible listings):
- Current `sellerRow` SQL: **4,971 rows read** per call.
- Correlated-subquery rewrite (below): **65 rows read**, same answer (varietyCount 30).
- Cheap visibility check for `sellerStatus`: **1 row read**.
- Listing rows for the page: ~150 rows for 30 listings.

## Scope — implement ALL of this, v2/ only

### 1. Rewrite `sellerRow` (catalog-read.ts)
- Split `sellerSelect` (lines 857-884) into base columns + count; keep `sellerSelect(svc)` for `listSellerRows` UNCHANGED (the browse list may keep the grouped subquery).
- `sellerRow` must use a correlated scalar subquery for `varietyCount` and must NOT construct or execute `sellerVarietyCountsSq`. Target generated SQL shape:
  `SELECT s..., (SELECT count(DISTINCT l.variety_id) FROM listings l INNER JOIN varieties v ON v.id = l.variety_id WHERE l.seller_id = s.id AND l.status IN ('active','published') AND l.deleted_at IS NULL AND v.status = 'active' AND v.deleted_at IS NULL) AS variety_count FROM sellers s WHERE s.slug = ? AND <visibleSeller predicate> LIMIT 1`
- Same output shape and visibility predicate as today.

### 2. Cheaper call sites (v2/lib/services/catalog.ts)
- `sellerStatus`: widen `repo.sellerEligibility` (catalog-read.ts lines 965-972) to also select `status` and `deletedAt`; decide visibility in code (visible = eligibility 'approved' && status 'active' && listingPolicy !== 'removed' && deletedAt === null). Remove the heavy `sellerRow` call. Keep outcomes identical: no row → "missing"; eligibility 'removed_by_request' or listingPolicy 'removed' → "gone"; visible → "ok"; otherwise "missing".
- `sellerListings`: it only needs the seller id — use an id-only lookup with the `visibleSeller` predicate instead of full `sellerRow`.

### 3. One lookup per request
- Acceptance: at most one `sellerRow` execution per seller page/API request. Middleware 410 behaviour in `v2/middleware.ts` stays as-is (with fix 2 its status call costs 1 row).

### 4. Edge cache in the og Worker entry (v2/worker.ts)
- Wrap `fetch` with the Workers Cache API (`caches.default`) for GET requests matching `^/seller/[a-z0-9]+(?:-[a-z0-9]+)*$` and `^/api/v1/sellers/[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Cache key: origin + pathname, plus `?page=N` only when a `page` param is present; any other query parameter bypasses the cache entirely.
- TTL 86,400s (24h, Dustin's decision). Store only 200 responses with no `set-cookie` header; never cache 404/410/errors. Stored response carries `Cache-Control: public, max-age=86400`.
- For the API path, preserve the existing ETag/304 behaviour (do not strip `If-None-Match` handling).
- The seller page's existing `X-Robots-Tag: noindex, nofollow` header must survive caching.

## Out of scope — do NOT do these
- NO production deploy, NO production migration, NO Cloudflare rule/WAF/rate-limit changes, NO cache purge token. PR only.
- NO denormalised `sellers.visible_variety_count` column or migration (open decision O4 — Dustin has not approved it). Note in the PR body that the correlated rewrite reads 65 rows for hudson-valley-seed-co vs the strict 60-row (2x) bar, and that only the denormalised column closes that last gap.
- NO robots.txt changes (GPTBot host choice is Dustin's open decision O1).
- NO changes to `coverageByPlant`/`listingStatsSq` (secondary offender — measurement only if time permits; do not rewrite).
- NO changes under `app/` (apex app untouched).
- Do NOT touch `v2/wrangler.jsonc` routes.

## Tests — write/extend FIRST, prove red on the starting tree where practical
- Extend the seller-count tests (`v2/tests/integration/variety-seller-counts.test.ts`, `v2/tests/unit/variety-seller-counts.test.ts`, `v2/tests/contract/browse-sellers.test.ts` as fits):
  - `sellerRow` returns identical results (including `varietyCount`) to the old implementation for every seller in the fixture set, including a seller with 0 visible listings and a removed seller (null).
  - `sellerRow`'s generated SQL contains no grouped all-sellers subquery (assert via `.toSQL()` or equivalent: no `GROUP BY` over listings by seller_id in the sellerRow statement).
  - A rows-read assertion against the Miniflare/local D1 where the harness supports reading `meta.rows_read`: sellerRow for a multi-seller fixture reads a small constant (well under the old ~5,000; assert < 200 and report the actual number in the PR body).
  - `sellerStatus` outcomes unchanged for ok / gone / missing cases.
  - Cache wrapper: second identical GET is served from cache (handler not re-invoked / no second origin fetch in the test double), non-200 responses are not cached, requests with non-`page` query params bypass.
- `npm run verify` in `v2/` must pass in full.

## PR body accounting (required)
- Before/after rows-read numbers you actually measured locally (sellerRow old vs new; status check old vs new), the test evidence, and the out-of-scope notes above (65 vs 60 bar + O4 note).
- Grep your own diff for every function/route you reference — nothing left unwritten.
