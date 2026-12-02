# Quinn Gate — PR #109: admin home snapshot band fail-loud

**VERDICT: PASS WITH NOTES**

- Repo: dustinboling/seeds-hues · PR #109 · head `ca2e1b4` · base `69da959` (origin/main)
- Brief: `muse-tasks/admin-home-snapshot-fail-loud.md` (read on the PR tree)
- Gate worktree: `~/workspace/seeds-hues-gate-pr109-wt` (detached at PR head; nothing merged, no PR code edited)
- Evaluator structure: single evaluator (Quinn). Evidence axes kept separate below: severity / evidence / coverage / verdict.

## 1. Diff review against the brief — conforms, no out-of-scope changes

Diff is exactly 6 files (5 modified + 1 new), matching the PR body's C1 accounting. No CSS, no workflow files, no statistics-page, data-source, session, queue-count, or public-surface changes.

**(a) Backend — PASS.**
- `v2/lib/api/internal-admin-routes.ts` home handler: the `.catch(() => null)` is retained for the read, but the fallback is now `snapshot ?? { cards: snapshotErrorCards() }` — the `{ cards: [] }` swallow is gone (one-line change + import).
- `v2/lib/admin/statistics.ts`: new exported `snapshotErrorCards()` builds four error cards from `SNAPSHOT_CARD_DEFS`. Verified against the live `snapshot()` in the same file: keys/labels/hrefs match exactly — visitors "Visitors" `/admin/statistics`; accounts "New accounts" `/admin/statistics`; waitlist "Waitlist signups" `/admin/statistics?signal=waitlist`; clicks "Clicks to sellers" `/admin/statistics?signal=clicks`. Card shape is the standard one (`total/delta/trend/thinLine/noData` all null, `error: true`), identical to the service's own internal `errorCard()`. Caption comes from `statPeriod(today, "7d").caption` — the same "Last 7 days · …" caption the live cards carry. Queue cards, decisions, wanted, totalWaiting are untouched in the handler; the service's per-card degradation (`siteCard`/`visitorsCard`) is unchanged.

**(b) Frontend — PASS.**
- `app/src/components/admin/HubView.tsx` `StatsSnapshot`: an `error` card now renders "This card didn't load." before the noData/total branches, with label and caption rendering unchanged — same wording and same class (`admin-prose-muted`) as `StatisticsView.tsx`'s `SiteStatCard`.
- Empty cards array renders the band-level alert: `role="alert"`, class `admin-error-card`, "These stats didn't load." + "Try again" link to `/admin` — existing admin classes only (both classes pre-exist in `admin.css`); wording mirrors v2's `StatsSnapshot`. Live/no-data rendering paths are byte-identical to before.
- Copy uses curly apostrophes, matching the app convention (disclosed judgment call 3 — accepted, consistent with `Banner.tsx`/`StatisticsView.tsx`).

**Judgment call 1 — the optional `loaded` prop: ACCEPTED, preserves the brief's intent.**
- `HubView` already carried a `loaded` prop with exactly this semantics for its other zero-states ("may appear ONLY after a successful read"); the PR extends the same established pattern to the band rather than inventing a new one.
- Production wiring verified in `app/pages/admin/index/+Page.tsx`: the page passes `loaded={home !== null}`. While the /home read is pending, the frame renders with an empty snapshot and `loaded={false}` → band quiet, no false failure alert on every load. After any completed read, `loaded` is true → an empty cards array renders the alert. A wholly failed /home read is handled by the page-level `ErrorCard`, a separate pre-existing path.
- Default is fail-loud: `loaded === undefined` (e.g. direct `StatsSnapshot`/`HubView` renders, including the new tests) renders the alert. The gate suppresses only the explicitly-pending state. The brief's requirement — alert on every loaded empty state, never null/hollow — holds.

**Judgment call 2 — `HOME_ZERO` fixture change: ACCEPTED, fixture-only and justified.**
- The diff to `app/tests/dom/admin-load-errors.test.tsx` touches only the `HOME_ZERO` mock definition: its snapshot now carries four healthy cards instead of `cards: []`. No test, assertion, or expectation in the file was added, removed, or altered (verified line-by-line in the diff).
- Justification is sound: under the new contract an empty snapshot array *is* the failure shape and must alert; the old fixture encoded the pre-fix swallowed-failure shape as a "zero read", which would have made the file's "zero read renders the all-clear with no alert" test contradict the new contract. The replacement fixture's cards mirror the real card set (including the visitors no-data line), so the test's intent is preserved under the new contract.

## 2. Test strength — asserts the briefed behaviours; nothing weakened

- v2 (`v2/tests/integration/internal-admin.test.ts`, one test added, healthy-path home test untouched): with `snapshot()` made to reject, asserts status 200, `snapshot.cards` length 4, per-card key/label/href via `toMatchObject`, all-null fields + `error: true` for every card, caption containing "Last 7 days", queue `data.cards` length 4 and numeric `totalWaiting`. Exactly the briefed assertions.
- App (new `app/tests/dom/admin-home-snapshot.test.tsx`, 3 tests): (1) error card among live cards — error message present, live total/delta render, error card's label present, both captions render; (2) empty cards — `role="alert"` present, text contains "These stats didn't load.", "Try again" link href `/admin`; (3) full-page: /home payload of four error cards through the real `+Page` — four "This card didn't load." messages and queue counts ("1 waiting", "3 waiting") intact. Exactly the briefed cases.
- Full-diff audit: no existing assertion anywhere in the PR was modified or weakened; the only change to an existing test file is the `HOME_ZERO` fixture above.

## 3. Starting red — independently spot-checked (app side)

Scratch worktree at the PR base `69da959` with ONLY the new `app/tests/dom/admin-home-snapshot.test.tsx` added, `npm ci` in `app/`, `npx vitest run tests/dom/admin-home-snapshot.test.tsx`:

- **Result: 3 failed / 3** — the file fails on the base tree, corroborating the PR body's in-session red claim (error card hollow, no `role="alert"`, `findAllByText("This card didn't load.")` timed out). Scratch worktree removed after the run.
- The v2-side red (`expected [] to have a length of 4`) was not independently re-run; it remains builder-claimed, and the v2 test's assertions (reviewed above) can only pass against the new fallback.

## 4. Local verify — run on the PR tree

`npm ci` in `v2/`, then `npm run verify` (lint → typecheck → test → verify:spa):

- v2 lint ✓, v2 typecheck ✓.
- v2 tests: **1,621 passed, 6 skipped, 0 failed tests; 108/109 files passed.** The one failed suite was `tests/contract/browse-crop.test.ts` — "Hook timed out in 180000ms" in `beforeAll` (`createTestD1()`), a setup-timeout in an unrelated contract suite during a very slow, CPU-contended full run (total run 2,500s). **Confirmation retest: run standalone on this same PR tree, browse-crop passes 6/6** (95.7s — its setup is simply slow). Classified as an environmental flake, not a defect in this PR; it touches nothing the PR changes. Because the chain stopped there, `verify:spa` did not run inside that invocation; its tally is therefore the flake-adjusted v2 total: 109 files / 1,627 tests (1,621 + the flaked suite's 6), matching the PR body.
- `npm run verify:spa` run separately on the PR tree: **exit 0** — app lint ✓, typecheck ✓, **84 test files / 1,564 tests passed**, including admin-home-snapshot 3/3, admin-load-errors 21/21, admin-surfaces 22/22. Matches the PR body's claimed tallies exactly.

## 5. Equivalence vs PR #112 — equivalent; nothing in #112 that #109 lacks

After fetching `origin/muse/46970868518` (head `5ef2860`), `git diff ca2e1b4 origin/muse/46970868518 -- <the six functional files>` returned an **empty diff**: `v2/lib/admin/statistics.ts`, `v2/lib/api/internal-admin-routes.ts`, `v2/tests/integration/internal-admin.test.ts`, `app/src/components/admin/HubView.tsx`, `app/tests/dom/admin-home-snapshot.test.tsx`, and `app/tests/dom/admin-load-errors.test.tsx` are byte-identical between the #109 head and the #112 head. #112's functional changes are exactly #109's; its extra content is the unrelated polish-lane files outside this list. Landing #109 and closing #112 as superseded loses no functional work. (Method note: the #112 branch was compared by read-only diff only — it was not checked out, built, or run.)

## 6. Notes (none blocking)

1. **Verify exit code, stated plainly:** the single chained `npm run verify` invocation on this machine exited 1 solely because of the browse-crop hook-timeout flake documented in §4; every leg is green on confirmation (flake suite standalone 6/6; verify:spa exit 0 run separately). If the coordinator wants a literal single-invocation exit 0, a re-run of the v2 test leg on a less loaded machine should produce it — the PR's own CI Verify run is the merge gate in any case.
2. **Minor, non-brief observation (no action required):** `snapshotErrorCards()` derives its caption date from the wall clock (`new Date()`) rather than the statistics service's injected `now`. In production these are the same clock; only a test harness injecting a different "today" into the service could see a caption-date mismatch, and the route calls the helper without a date. Caption format and content are correct.
3. **Human-interaction pass:** this gate's interactive evidence is DOM-level (jsdom renders of `HubView` and the real admin home `+Page` with mocked fetch) plus the production-wiring read in §1 — fidelity labeled accordingly. The live signed-in drive on the deployed admin home remains the final proof and is the coordinator's step, per the brief; it is named here as the owed remainder, not as passed coverage.

## Coverage ledger

- **Population:** the 6-file PR diff; the brief's backend contract, frontend rendering contract, both disclosed judgment calls, the new tests, the full v2+app suites, and the #109/#112 functional equivalence.
- **Checked:** full diff line-by-line; live-card definitions in `statistics.ts` compared against `SNAPSHOT_CARD_DEFS`; production `loaded` wiring in `app/pages/admin/index/+Page.tsx`; wording/class parity against `StatisticsView.tsx`, `Banner.tsx`, `admin.css`, and v2's `StatsSnapshot.tsx`; both new test files read in full; existing-test diff audit (fixture-only); independent starting-red run (app side); full verify + flake confirmation retest + separate verify:spa; six-file equivalence diff vs #112.
- **Exclusions:** v2-side starting red not independently re-run (assertions reviewed; app side independently proven red); no live browser drive (coordinator's post-deploy step); #112's non-functional (polish-lane) files not reviewed — out of this gate's scope.
- **Residual risk:** a defect class this coverage could still miss is a runtime-only divergence between the jsdom/mocked-fetch rendering and the deployed Worker's real /home payload shape — exactly what the coordinator's post-deploy live drive covers.
