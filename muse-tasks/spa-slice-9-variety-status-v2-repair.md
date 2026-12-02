# Slice 9 Phase C fix — variety-status mount in v2: COMPLETION (repair) brief

## State you are continuing from

The original run (46829587855, brief
`muse-tasks/spa-slice-9-variety-status-v2.md` — read it; it remains the
spec) completed the change and pushed it as the pre-gate WIP checkpoint
on `muse/wip-46829587855` (4 files, +205/−0, all additive):

- `v2/app/api/internal/variety-status/[slug]/route.ts` (new)
- `v2/lib/repositories/catalog-read.ts` (+10: `varietyStatusRow`,
  `mergedVarietyTarget`)
- `v2/lib/services/catalog.ts` (+21: `catalog.varietyStatus`)
- `v2/tests/integration/internal-variety-status.test.ts` (new, 154 lines)

The run then failed at the workflow's final gate re-run and created no
PR. The failure was NOT in this change. It was one pre-existing flake in
the chained app suite, with the mechanism proven from the run log and
the test source:

- `app/tests/unit/error-report.test.ts` → "carries no price, account, or
  token data in any field" asserts the serialized error report does not
  contain the string `"350"` (its fixture stack is `priceCents=350`,
  which redaction must remove).
- `buildErrorReport` stamps `timestamp` from the wall clock. The failing
  run's report carried `"timestamp":"2026-12-02T07:39:26.350Z"` — the
  millisecond field was `350`, so the blob contains `350` from the
  timestamp alone. Suite tally on that re-run: 1 failed | 1504 passed
  (1505) — this test the only failure.

## Your job

1. Confirm the starting tree (this WIP branch) still contains exactly
   the change above and nothing else (diff against main: the same 4
   files, +205/−0). Do not rewrite the implementation. If — and only
   if — the full verify surfaces a REAL failure in the new
   variety-status tests or the v2 suite, fix that minimally and say
   what it was.
2. Run the full `npm run verify` in `v2/` (it chains the app verify).
   - If the ONLY failure is the named error-report flake above (same
     test, same assertion, timestamp carrying the colliding digits),
     re-run the app suite once (`npm --prefix ../app run verify`) to
     clear it and proceed. **Do not edit that test or any other
     unrelated file** — the flake is a pre-existing suite defect owned
     by a separate test-cure decision, not by this task.
   - Any other failure is a stop: report it in your accounting instead
     of working around it.
3. Finish the normal way: PR against main with the accounting below.

## Accounting (append to the PR body)

- The 4-file census and confirmation the diff is purely additive (no
  existing route, service behavior, or schema changed; no migrations).
- The service function used/added (`catalog.varietyStatus`) and the
  classification statement: the mount mirrors
  `app/src/server/variety-status.ts` exactly — absent, soft-deleted,
  draft/discontinued, and merged-without-a-live-survivor slugs are the
  `unknown` class; the wire body is `{status, merged_into}` with status
  in `active | merged | unknown` (the app's `parseVarietyStatus` throws
  on any other value, so no `deleted` status may ever be emitted).
- Starting-red evidence for the new integration tests: state whether
  they were written tests-first in the original run; the coordinator
  will independently re-prove starting red at the gate either way.
- The flake disposition: whether the gate hit the named error-report
  flake, and if so, the re-run tally that cleared it.
- Final verify tallies (v2 suite and chained app suite).

## Addendum (2026-12-02, successor coordinator — read first)

Two things changed since this brief was written:

1. **The named flake is FIXED.** The error-report timestamp collision
   was cured on main by PR #95 (merge `85eea14`;
   `app/tests/unit/error-report.test.ts` now serializes the report
   with `timestamp` excluded; Quinn gate record
   `QUINN-GATE-error-report-flake-fix.md`). Step 2's flake paragraph
   above is therefore moot history: if that test fails in your gate
   now, treat it as a REAL stop and report it — do not re-run past it.
2. **Ride on current main.** This WIP branch predates PR #94 (slash
   fix) and PR #95 (flake cure). Before anything else, merge current
   `main` into your working tree (the file sets are disjoint — this
   task is v2-only, those were app-only — so no conflicts are
   expected; if any appear, stop and report). Your PR must be based
   on current main, and the chained app verify should then read
   78 files / 1,513 tests.
