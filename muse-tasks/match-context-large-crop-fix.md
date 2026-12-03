# Task: match-context 500s on crops with more than 100 varieties (v2/lib/repositories/ingest.ts only)

## Why (proven live, in D1, and by a local red test — not theory)

Pre-existing v2 defect, discovered 2026-12-02 during PR #113's live verification
(recorded on main at `aa83d58`):

- `GET /api/v1/ingest/match-context?crop=snapdragon` → **500 "Internal error"** on
  BOTH `og.seeds.hues.flowers` (v2 direct) and the apex relay. Auth is not the
  issue: a bogus key on the same route gets 401; a valid key passes auth and the
  handler then errors.
- Live sweep with the production ingest key (og host): snapdragon **500**,
  sweet-pea **500**; zinnia 200, dahlia 200, sunflower 200, marigold 200,
  cosmos 200.
- Production D1, active (non-deleted) varieties per crop: sweet-pea **124**,
  snapdragon **109**, zinnia 55, ornamental-squash 54, everything else ≤20.
  Exactly the two crops over 100 varieties fail.
- Mechanism, read from the code: `matchContextRows` in
  `v2/lib/repositories/ingest.ts` fetches the crop's active varieties, then
  fetches their aliases with `.where(inArray(varietyAliases.varietyId, vs.map((v) => v.id)))`
  — one bound SQL parameter per variety id. D1 caps a statement at 100 bound
  parameters, so the aliases query throws `D1_ERROR: too many SQL variables`
  for any crop past 100 varieties, and the route's catch-all turns it into the
  500. The daily variety scout works the GeoSeed snapdragon pool through this
  route, so the two biggest crops are exactly the ones it cannot read.

## Red proof (coordinator, on origin/main `caf3adc`, before any fix)

A test that builds a 105-variety crop (each variety with a primary + a synonym
alias) and calls `services.ingest.matchContext` fails on the current tree with:

```
D1_ERROR: too many SQL variables at offset 420: SQLITE_ERROR
  at Module.matchContextRows lib/repositories/ingest.ts:206
  at Object.matchContext lib/services/ingest.ts:374
```

(Miniflare's local D1 enforces the same cap, so this reproduces in `npm test`.)

## Outcome (one outcome, gateable)

`match-context` returns the complete context for a crop of ANY size, with the
response byte-shape unchanged:

- Varieties still ordered by variety name ascending; each variety still
  carries `id`, `slug`, `name`, `name_normalized`, and its non-primary
  `aliases` (`{name, normalized, kind}`) exactly as today.
- Unknown crop still 404; invalid slug still 400; auth behavior unchanged.
- No query issued by `matchContextRows` binds a number of parameters that
  grows with the crop's variety count past D1's 100-parameter cap.

## Expected shape (small)

Rewrite the aliases fetch inside `matchContextRows` so its parameter count is
constant: one query that joins `variety_aliases` to the crop's active
varieties (filter on plant id + `status = 'active'` + `deleted_at IS NULL` —
a constant 1–3 bound parameters) and groups rows per variety in code, OR
chunk the existing `inArray` at ≤50 ids per query. The join is preferred.
Scope is `v2/lib/repositories/ingest.ts` (`matchContextRows` only) plus the
new test. Do NOT touch the other `inArray` sites in the file (job leases and
variety lookups are bounded by their callers), the service layer, the route,
or any schema/migration. Grep your diff before finishing: no name referenced
that you did not write, and no change outside the two files above.

## Acceptance — tests first, starting red

Add `v2/tests/integration/match-context-large-crop.test.ts`:

- Builds its own crop with **105 active varieties**, each with a `primary`
  alias (its own name) and a `synonym` alias (`"<name> Alt"`).
- Asserts `matchContext` returns all 105 varieties, that one spot-checked
  variety's `aliases` equal exactly its synonym entry, and that every variety
  carries exactly its one synonym (no truncation of the names payload).
- Fixture inserts must be chunked small (≤5 variety rows / ≤20 alias rows per
  insert): D1's parameter cap applies to inserts too — a single 105-row
  insert trips the same error in the fixture, which is NOT the red we want.
- Record the new test FAILING on the starting tree (the `D1_ERROR` above,
  thrown from `matchContextRows`) in the PR body before/with the fix, then
  passing after it. Do not weaken or delete any existing test; the existing
  zinnia match-context test in `tests/integration/ingest-admin.test.ts` must
  keep passing unchanged.

## Gate

`npm run verify` in `v2/` (lint + typecheck + vitest) fully green in the
workflow. PR body: the starting-red evidence, the fix summary, and the final
verify tally.
