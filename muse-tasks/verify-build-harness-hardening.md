# Task: Verify build harness — no more silent 280s build kills (app/tests only)

## Why (proven from CI, not theory)

Verify run 46940779593 (push to main, "Merge pull request #98", 2026-12-02T18:29Z)
failed in `app/tests/build/slice2-surface.test.ts`. The vitest file line reads:

`tests/build/slice2-surface.test.ts (33 tests | 33 skipped) 280099ms`

The file's `beforeAll` runs `npm run build` via `execFileSync` with
`timeout: 280_000`. The build was **killed at exactly the 280s timeout** while
the machine-files plugin's `generateBundle` hook was reading live catalog data
from the production API (the captured build output ends mid client-build at
"rendering chunks...", which is when that hook runs; the API was mid-redeploy
for PR #98/#100 and slow). The thrown error embeds the partial output but
**drops the child's exit signal/status**, so the log reads as an unexplained
build failure and cost a manual log excavation to diagnose. The identical tree
passed Verify two minutes later (run 46941167434) — this is a harness
diagnosability/budget defect, not an app defect.

`app/tests/build/pwa-build.test.ts` carries a second copy of the same inline
pattern (build `timeout: 280_000`).

## Outcome (one outcome, gateable)

Both build tests run their build through ONE shared helper that:

1. Budgets the build at **480_000 ms** (up from 280_000). The Verify job cap is
   30 minutes; observed worst full suites on 2026-12-02 were v2 596s + app
   508s + ~2 min install, so 480s leaves the job inside its cap. Confirm this
   arithmetic in the PR body; if it does not hold, say so in the PR body
   instead of silently picking a different number.
2. On ANY build failure, throws an error whose message names **how the child
   ended** — exit status, or the signal when killed (e.g. `SIGTERM`), plus
   that it was a timeout kill when the timeout fired, plus elapsed ms —
   BEFORE the captured stdout/stderr. A future stall must be diagnosable from
   the CI log in one look.

## Acceptance — tests first, starting red

- Add a unit test for the helper (place it with the app unit tests) that:
  - runs a child that sleeps past a tiny timeout and asserts the error names
    the timeout/signal — this MUST fail on the current tree (no helper exists;
    the current inline code produces an error that names neither) — record the
    red output in the PR body;
  - runs a child that exits non-zero after printing output and asserts the
    error carries the exit status and the output.
- Both `slice2-surface.test.ts` and `pwa-build.test.ts` consume the helper;
  neither file keeps its own inline `execFileSync` build call.
- NO existing assertion in either file is weakened, removed, or re-scoped;
  `fileParallelism: false` in `app/vitest.config.ts` stays as is.

## Out of scope (do not touch)

- `app/src/**`, `v2/**`, `.github/**` (workflow files never ride the bench),
  the catalog API client, prerender/machine-files behavior, and the
  live-equality assertions themselves. This task changes only how the two
  build tests invoke and report the build.

## Gate

- `npm run verify` in `v2/` (which chains the app suite) green on the final
  tree, run by the workflow loop as usual.
- PR body accounting: starting-red evidence for the new helper test, the
  timeout arithmetic from the Outcome section, and the final verify tallies
  for both suites (v2 + app).
