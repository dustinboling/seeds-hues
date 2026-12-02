# Fix — Verify gate: the slice2 surface test must judge the tree, not production's transient state

Repo: dustinboling/seeds-hues. Scope: `app/tests/**` ONLY. No production code
(`app/src`, `app/server`, `app/pages`), no `v2/`, no `.github/workflows/`.
If you conclude production code must change, stop and say so in the PR body
instead of changing it.

## Why (evidence, 2026-12-02)

The repo's Verify workflow went red six times today on pushes whose trees were
fine. Every identified failure is `app/tests/build/slice2-surface.test.ts`:

- **Mode 1 (five runs: 46915828889, 46918197347, 46920303496, 46920542969,
  46929151814):** the assertion `(a) live sitemap == live snapshot (varieties)`
  failed with `expected [] to deeply equal [ …869 slugs ]` — the live sitemap
  segment fetches in `beforeAll` returned content with zero extractable slugs
  while the live API snapshot fetched in the same `beforeAll` was healthy.
  The same trees passed on other runs the same day, and a direct fetch of the
  six segment files returns clean XML with exactly 869 variety slugs. The
  test's own comment already documents the intent: if live sitemap and live
  snapshot disagree, "the catalog moved mid-run and (b) below cannot judge" —
  a *cannot-judge* condition is currently wired as a hard failure of the gate.
- **Mode 2 (run 46940779593, merge of PR #98):** `beforeAll`'s
  `npm run build` was killed at its 280s `execFileSync` timeout; the captured
  output ends after the client build's "rendering chunks…" + config warnings,
  before "✓ built in" — the stall sits in the machine-files plugin's
  `generateBundle` hook, which reads the live catalog API
  (`app/src/data/api.ts` has no fetch timeout) to generate the sitemaps.
  A healthy build of the same tree takes ~20s locally, and that exact tree
  passed Verify on the next push (run 46941167434, records-only diff).

The gate's job is to judge the tree being pushed. Production's transient
state (a deploy window, a throttled or garbled live read from a CI runner)
must not turn it red — and a live read that cannot judge must say so loudly,
not fail, and not silently pass either.

## The fix

1. **A pure, unit-testable judgeability helper.** Add
   `app/tests/build/live-sitemap.ts` exporting
   `assessLiveSitemap(segments: { file: string; body: string }[], snapshotVarietySlugs: string[])`
   returning `{ judgeable: boolean; reason: string; liveVarietySlugs: string[] }`.
   Not judgeable when: any segment body is not sitemap XML (contains neither
   `<urlset` nor `<sitemapindex`); the extracted live variety slug set is
   empty; or the live variety slug set differs from the snapshot's indexable
   variety slug set (catalog moved mid-run). The reason must name the cause
   specifically (which file + first 80 chars of the offending body, or
   "live sitemap ≠ live snapshot"). Write the unit tests for this helper
   FIRST and record them failing on the starting tree: HTML body → not
   judgeable; empty body → not judgeable; valid XML with mismatched slugs →
   not judgeable; valid XML with matching slugs → judgeable with the slugs.

2. **Use it in `slice2-surface.test.ts`.** Keep per-file segment bodies from
   `beforeAll` (today they are joined anonymously — keep the file name with
   each body). The existing test "matches the live URL set per segment
   (slugs generated == slugs live)" keeps every current assertion at full
   strength when judgeable; when not judgeable it skips via the vitest test
   context (`async ({ skip }) => { … }` or the equivalent this vitest version
   supports — prove the skip engages, see acceptance) with the helper's
   reason, and `beforeAll` also `console.warn`s the reason so a skipped live
   comparison is visible in the Verify log.

3. **An always-on hermetic sitemap test.** In the same "machine files"
   describe, add a test that never skips: the GENERATED segment slug sets
   read from `dist` equal the slug sets derived from the API snapshot
   already fetched in `beforeAll` — varieties (listed + zero-seller combined
   == snapshot varieties with `indexable`), sellers, crops, series (all
   present in `SyncSnapshotData`). This judges the tree's sitemap generation
   on every run, including runs where the live comparison cannot judge.
   States are not in the snapshot; leave states in the live test only.

4. **Hook budget.** The shared build helper (companion task
   `verify-build-harness-hardening.md`, run 46950268185 — that run lands
   FIRST; this brief is dispatched only after it merges) budgets the build
   itself at 480_000. The slice2 `beforeAll` hook timeout is still 290_000,
   which would kill the hook before the helper's budget can ever be used
   and before the live reads that follow the build complete. Raise the
   `beforeAll` hook timeout from 290_000 to 520_000, with a comment
   recording why: a healthy build is ~20–60s; the budget absorbs production
   deploy/throttle windows during the build's live reads (Mode 2), it does
   not mask a slow build. If the harness run already raised the hook
   timeout to at least the helper budget plus headroom, verify that and
   say so in the PR body instead of changing it again. Do NOT add fetch
   retries anywhere. Do NOT touch the shared build helper or
   `pwa-build.test.ts` — they are the companion task's surface.

## Invariants

- No existing assertion is weakened, removed, or reworded to pass. The live
  test's assertions run unchanged whenever the live read is judgeable.
- The skip path is exercised only by the cannot-judge conditions in (1) —
  never by a failure of the built output.
- Nothing outside `app/tests/**` changes. No workflow files in the tree.
- Before finishing, grep your own diff for every helper/function name you
  reference and confirm each one exists and is imported correctly.

## Acceptance (record all of it in the PR body)

- The new helper unit tests fail on the starting tree and pass on yours
  (show both).
- A forced cannot-judge demonstration: run the surface test with the live
  segment read made unjudgeable (e.g. a temporary local stub or an env
  override you add for the purpose and keep — your choice, document it) and
  show the live test reported as **skipped with the reason**, the rest of
  the file green.
- `npm run verify` in `app/` green on the final tree; the workflow's own
  gate (v2 verify, which includes the app suite via `verify:spa`) is the
  certifying run — builder accounting appended to the PR body per house
  standard.
