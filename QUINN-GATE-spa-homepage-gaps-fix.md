# Quinn gate — SPA homepage gaps fix (PR #88, run 46792190956)

Gate run by the twelfth coordinator acting as Quinn, 2026-12-01.
Brief: `muse-tasks/spa-homepage-gaps-fix.md` (main `7826796`).
PR head: `f76a7c1` on `muse/46792190956`. 12 files, +886/−66.

## VERDICT: FAIL — one Critical (F1). Do not merge. Repair dispatch follows.

### F1 (Critical) — the homepage's static prerender captures its own filtered requests on the deployment path; the new filter layer never renders filtered data in a real browser

The homepage is prerendered, so the build emits static `index.html` and
`index.pageContext.json` (resting-state data) into the client assets.
Both serving entries try the static assets BEFORE the renderer
(`app/server/worker-handler.ts` assets.fetch precedes renderVike;
`app/server/serve.ts` static handling likewise), and asset matching
ignores the query string. Consequences, all reproduced at this gate:

- Local `wrangler dev` (real workerd, preview config, live API):
  `GET /?season=cool` returns the resting prerendered HTML —
  count line "124 crops", All chip `aria-current` — not the filtered
  render. `GET /index.pageContext.json?season=cool` returns the static
  file byte-for-byte (54,716 bytes; browse state all-null, total 124).
- Headless-Chromium drive of the locally served build (both live-mode
  and stub:parity mode): tapping "Cool Season Hardy Annuals" changes
  the URL to `/?season=cool` but the page keeps rendering the resting
  grid and the bare count line — no label suffix, no applied row, cap
  line still present. The filter layer is inert end-to-end.
- The other browse surfaces are NOT affected: their routes emit no
  static pageContext.json (only about/privacy/terms/api-docs/offline,
  the homepage, and the filterless /crop index do), which is why the
  Slice 4 / F2 client filtering works on the deployed preview. The
  homepage is the first prerendered surface to gain query-driven data.

The builder's suite cannot see this class (data layer + DOM with mocked
navigation). The brief's acceptance test 4 (SSR/pageContext agreement)
was implemented against the data layer, where it passes; the defect
lives in the asset pipeline above it.

**Repair direction (named in the repair brief):** in both serving
entries, a request for the homepage path carrying filter query params
(`season`/`method`), and any `.pageContext.json` request carrying a
query string, must bypass the static asset and reach the renderer —
mirroring the entries' existing pageContext edge-cache bypass. The
unparameterized homepage keeps serving its prerender (Bea's contract
stands). Handler-level tests must pin the bypass in both entries, red
on this PR's tree first.

## What passed (verified at this gate, stands for the repair gate)

- **Builder suite:** app `npm run verify` green in the gate worktree —
  77 files / 1,495 tests (one earlier local run showed a single
  file-level failure with zero failing tests; the full re-run and the
  workflow's own gate are both clean). PR checks: Verify run
  46800288483 SUCCESS, Lighthouse run 46800288548 SUCCESS (both
  approved at PR opening by the coordinator).
- **Starting-red proven:** the three new test files
  (tests/dom/home-browse, tests/dom/home-recent, tests/unit/home-browse)
  fail on the starting tree — 13 failed / 2 skipped of 15.
- **Data-layer correctness:** facet counts exclude their own group in
  both directions (DOM + unit tests, hand-computed fixtures);
  combined filters, applied removers, Clear all, filtered-empty state
  ("No crops match."), cap lift, and count-line wording all covered
  and passing.
- **SSR against the live API (Node serve):** resting chips read
  All 124 / Cool 52 / Warm 36 and All 124 / Direct Sow 50 /
  Start indoors 114 — exactly production's live counts;
  `/?season=cool` SSR renders "52 crops · Cool Season Hardy Annuals".
- **Item 2 (restocked):** `.recent-variety-link` and `.recent-context a`
  now carry `text-decoration: none` with the cause correctly identified
  (no anchor reset in the app cascade); DOM test asserts the computed
  style. (Rendered confirmation rides the repair gate's drive, which
  F1 blocked mid-flow.)
- **Item 3 (hero):** at 390px the app's hero text column measures
  358px at x=16 — exactly production's own formula
  (`calc(100vw - 32px)` below 672px, 640px above, per production's
  image `sizes`). No width difference at phone width; the desktop
  measurement completes at the repair gate. No hero change made —
  correct under the brief's measure-first rule.
- **Scope/invariants:** diff confined to the homepage page/data, the
  new HomeBrowse component, shared browse plumbing used read-only by
  other surfaces (their tests pass unmodified), and the two CSS rules.
  No prices anywhere. Overflow guard untouched.

## Gate bookkeeping

- Builder accounting is in PR #88's body (workflow-generated). The
  brief also asked for hero measurements and starting-red records in
  the PR body; both are recorded here instead (coordinator-measured),
  and the repair's PR body must carry the gate-required sections.
- Watchdog: `seeds-bench-watchdog` cron created before dispatch
  (20-minute checks, reports to the Seed Directory chat) — the repo
  had no per-project watchdog before this run.
