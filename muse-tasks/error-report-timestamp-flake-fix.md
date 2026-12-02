# Test cure — error-report.test.ts: the wall-clock timestamp defeats its own redaction assertion

## Why (proven from a live gate failure, 2026-12-02)

Bench run 46829587855 (Slice 9 variety-status mount) completed its
change and then failed the workflow's final gate re-run with NO PR —
on exactly one test, in the chained app suite:

- `app/tests/unit/error-report.test.ts` → `buildErrorReport` →
  "carries no price, account, or token data in any field" asserts the
  serialized report blob does not contain `"350"` (its fixture stack is
  `priceCents=350`, which the redactor must strip).
- `buildErrorReport` stamps `timestamp` from the wall clock. That run's
  report carried `"timestamp":"2026-12-02T07:39:26.350Z"` — millisecond
  field `350` — so the blob contained `350` from the timestamp alone.
  Redaction itself worked correctly (the received blob shows
  `[price]` / `[redacted]` everywhere the data belonged). Suite tally:
  1 failed | 1504 passed (1505); this test the only failure.

The assertion as written fails whenever the clock's millisecond field
(or any other timestamp digit run) collides with a forbidden substring
— roughly 1 in 1000 runs for this fixture. It will keep killing
unrelated bench gates until it is fixed. The defect is in the TEST's
assertion surface, not in the redaction code.

## The change (app/ tests only — no source changes)

In `app/tests/unit/error-report.test.ts`, repair that one test so the
wall-clock timestamp can no longer trip its assertions, WITHOUT
weakening what it proves:

- Preferred shape: serialize the report for the blob assertions with
  the `timestamp` field excluded (e.g. destructure it out before
  `JSON.stringify`), keeping every existing assertion at full strength
  over all remaining fields — `not.toMatch(/\$\d/)`,
  `not.toContain("503-555-0114")`, `not.toContain("350")` — unchanged.
  (Asserting per-field instead is acceptable if it preserves the same
  coverage: every field the report carries, timestamp excepted.)
- The repaired test must still fail if redaction leaks the fixture's
  price, phone, or token data into any non-timestamp field. Do not
  relax a forbidden string, do not drop a field from coverage other
  than `timestamp`, and do not touch the fixture's intent.
- No other test in the file changes unless it carries the identical
  hazard (a whole-blob substring assertion over an object containing
  a wall-clock field). Sweep the rest of the app suite for that same
  pattern; if you find another instance, NAME it in your accounting
  but do not change it — the coordinator dispatches siblings
  separately.
- If you conclude the source (`buildErrorReport`) should change
  instead, STOP and say so in your accounting rather than changing it:
  the evidence says redaction is correct and the test is the defect.

## Verify

- Full `npm run verify` in `app/` green.
- State in your accounting: the exact assertion-surface change, the
  sweep result (pattern searched, files checked, any siblings found),
  and confirmation that no source file changed.
- Files changed expectation: exactly `app/tests/unit/error-report.test.ts`.
  Anything beyond that needs its reason stated in the accounting.
