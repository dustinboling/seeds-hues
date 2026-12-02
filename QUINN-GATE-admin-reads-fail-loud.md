# Quinn Gate — admin-reads-fail-loud (PR #98)

**Verdict: PASS WITH NOTES** — 2026-12-02. Gate run by Quinn
(independent reproduction, not the maker's claims).

## The defect under repair (diagnosed 2026-12-02, post-flip)

Every admin page container initialized empty state and replaced it
only `if (r.ok)` on `getAdmin()` — any failed read (401, 500,
network, unparseable) silently rendered the designed zero states.
That fail-open is what turned the session-cookie defect (see
QUINN-GATE-admin-session-cookie-path-fix.md) into a confident
all-clear over 1,155 pending review items. Severity of the repaired
defect class: Major (an important function failing silently — the
harm is the false signal, and it would mask any future read failure
the same way).

## What was checked

- **Diff vs brief** — exact: `getAdmin()` now requires the `{data}`
  envelope on an HTTP-ok response (envelope-less 200 →
  `bad_response`, never `{ok:true, data:undefined}`); all seven
  admin page containers (home, review, sellers, listings, varieties,
  accounts, statistics) hold load state as unknown-until-success and
  render the existing `ErrorCard` (extended with the failure message
  + a query-preserving retry href) in place of list/zero-state
  content on a failed primary read; detail reads fail in the pane;
  queue counts stay unrendered until the home read succeeds (never
  fabricated `(0)`s); the stub's session-cookie mirror updated to
  `Path=/` to match the fixed v2.
- **Full app verify reproduced locally** (gate worktree, PR head):
  exit 0 — **80 files / 1,544 tests** (baseline 78 / 1,513; +2
  files, +31 tests).
- **Targeted suites**: admin-get + admin-load-errors + admin-stub +
  slice7-admin — 123/123 pass. The DOM suite MOUNTS the real page
  containers: failed read → error state and NOT the all-clear;
  envelope-less 200 → error state; pending read → no all-clear;
  **successful zero read → the all-clear still renders** (the
  control case — the fix distinguishes failure from empty, it does
  not merely suppress zero states).
- **Starting red, reproduced by the gate**: the two new test files
  alone on the pre-fix tree → **23 behavioral failures** (mounted
  pre-fix pages render the all-clear where the error state is
  required); the true-zero control passes on both trees, as designed.

## Notes

1. **Merge conflict, mechanical**: the only conflict vs main is
   `app/tests/build/slice2-surface.test.ts`, where this PR and
   PR #100 independently made the same post-cutover sitemap-index
   adaptation (see that gate's note 1). Resolution goes through a
   bench repair run from this PR's branch after PR #100 merges;
   the gate re-runs on the repaired tree before merge.
2. **Coverage boundary (return condition)**: same as the cookie
   gate — Hue's signed-in live-domain drive post-deploy (admin home
   total vs D1, duplicates queue listing 1242 + 1243, listings
   total vs D1). The fail-loud half is additionally provable in that
   drive only by a forced failure, which is NOT required: the
   mounted-DOM evidence covers it at component fidelity, and the
   live drive covers the success path end to end.
3. Evaluator structure: single evaluator (Quinn).

## Merge + deploy

Merge on this verdict after the note-1 repair re-gates green.
Deploy = seeds-hues-app redeploy from merged main (the v2 cookie
fix deploys separately and first — it alone restores the queue).
