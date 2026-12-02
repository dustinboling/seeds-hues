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

---

# Repair gate addendum — PR #90: PASS (2026-12-01)

Repair: bench run 46803352223 (fresh dispatch, `start_from=muse/46792190956`, repair brief
`muse-tasks/spa-homepage-gaps-fix-repair.md` on main at `017724d`) → PR #90, head `2e3ffcb`,
5 files +315/−17 on top of PR #88's work: shared `shouldBypassStaticAsset`
(`app/src/server/edge-cache.ts`) consulted by both entries at the asset step — bypass when the
path is `/` or `/index` with `season`/`method` present, or the path ends in
`.pageContext.json` and any query string is present; the Node serve's dev fallthrough for `/`
with `?season=`/`?method=` now renders instead of reading the resting prerender from disk.
New tests: `tests/build/home-filter-routing.test.ts` (+191) and worker handler tests (+67).

Delta gate (Quinn, 2026-12-01 evening), PR #88's passing results carried forward:

- **Starting-red proven:** the repair's 2 test files copied onto PR #88's tree fail there —
  5 failed / 38 passed of 43 (the guard tests pass on both trees by design).
- **App verify on PR #90 head: 78 files / 1,504 tests, all passing** (gate-run locally; the
  builder's in-run v2-gate tally matches). PR checks: Verify SUCCESS, Lighthouse SUCCESS.
- **Workerd A/B (local `wrangler dev`, live production API):** `/?season=cool` now renders
  "52 crops · Cool Season Hardy Annuals"; `/index.pageContext.json?season=cool` returns
  dynamic data (33,385 bytes; total 52, state season=cool); unparameterized `/` and
  pageContext still serve the prerender ("124 crops", 54,716 bytes, total 124).
- **Full headless-Chromium drive of the Worker build:** chips exact; Cool tap → 52 in place,
  cap lifts, applied row ("Season: Cool Season Hardy Annuals", remover + Clear all);
  + Direct Sow → "21 crops · Cool Season Hardy Annuals · Direct Sow"; Back restores the
  cool-only state; Clear all restores the capped resting grid (12 + cap line);
  SSR `?season=warm&method=trays` = "35 crops", grid 35 — SSR and client agree.
- **Overflow sweep:** scrollWidth == clientWidth at 390px (rest / cool / cool+direct) and
  1280px (rest / SSR filtered). No regression of the PR #85 guard.
- **Item 2 (restocked):** computed style on live data — variety link textDecoration none,
  weight 500; seller context link none. Production parity.
- **Item 3 (hero) CLOSED by measurement:** app hero text column 358px @ x16 (390px) and
  544px @ x80 (1280px) — identical to production's geometry (72rem container, 1rem inline
  padding, two-column hero, 32px gap → (1152−32−32)/2 = 544 @ x80; 390−32 = 358 @ x16).
  No width difference exists; the screenshot impression was an artifact. No hero change.

**Verdict: PASS.** Merged as PR #90 (merge commit `1413174`); PR #88 auto-closed as merged
(its commits reached main through #90).

**Preview redeploy (2026-12-01):** built from merged main in the preview worktree; final
Worker `seeds-hues-preview` version **589bd8a9-3056-4c7a-89b2-88f162617ab4** (an earlier
deploy in the same hour, beeef93d, served a stale bundle — caught because the served
homepage's md5/bundle hashes did not match the local build; the redeploy's served homepage
is byte-identical to the local build, md5 0338defb4e3b14c1dff7acf5d4565310 — deploys must be
hash-verified, not just version-reported). Live verification: noindex shield on; homepage
re-baked to **869 varieties / 124 crops** (live snapshot seq 4901, 1,546 listings — unchanged
since dispatch); chip strips live with counts 52/36 · 50/114; `/?season=cool` SSR "52 crops ·
Cool Season Hardy Annuals"; `?season=warm&method=trays` "35 crops"; pageContext dynamic
(total 52, season=cool); restocked section current (Monaco Yellow, Dec 1). Production
seeds.hues.flowers untouched (200, Next.js asset headers, no noindex).

Also this job: per-project bench watchdog cron `seeds-bench-watchdog` created before dispatch
(20-minute interval; merges only on a PASS gate record; log in the goal's hidden_files).
Slice 9 cutover is NOT part of this job and has not been dispatched.
