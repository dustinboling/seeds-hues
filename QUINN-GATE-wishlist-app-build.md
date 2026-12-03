# Quinn gate — Seed Directory wishlist, APP BUILD (visitor lists, SPA surfaces)

**Seat:** Quinn, Quality Assurance (independent; no part of this build is my work). **Date:** 2026-12-03.
**Gate target:** PR #130 — `muse/47211021899` at head `12f5c3fdde1a4a8b86195954a8278781396208ca`, "Wishlist — app build (visitor lists, SPA surfaces)".
**Brief:** `muse-tasks/wishlist-app-build.md` (on main). **Governing design set:** `wishlist-design/` — SPEC.md, UI-DESIGN.md, COPY.md (C-1…C-22), ADA-RULINGS.md, DATA-RULINGS.md, and `QA-GATE-design-regate.md` §6 (the binding carry list B-1…B-9 as amended, incl. BB-1…BB-3).
**Method:** scratch worktree of the PR branch (`~/workspace/seeds-gate-wishlist-app`, main tree untouched); the repo gate re-run by me in full (components, below); two-dot and three-dot diff audits against current main (`380d1c0`) and the merge-base (`f0792a3`); test-suite audit incl. the run-47189125826 log artifact; and a real-browser usability drive of the locally built app (headless Chromium 140 via Playwright, locally served production build of the PR tree, catalog data from the live API through the server's own relay, account/lists seams answered by a stateful fake at the browser boundary — run 1's seams are already gated; this drive judges the app surfaces).

**Axes, kept separate (house W2):** Severity = defect impact. Evidence = directly observed / measured / inferred / maker-claimed — labeled per item. Coverage = ledger in §7. Verdict = §1.

---

## 1. Verdict: **PASS WITH NOTES**

One Minor defect (F-1, a state-consistency miss on the post-delete index landing), one Minor process finding (F-2, PR-body hygiene), and two notes (F-3, F-4). No Blocker, Critical, or Major finding; no usability finding above Nielsen severity 2. The workflow's green claim is **confirmed by my own runs** (§2), the diff is inside the brief's scope (§3), the required test series is present at the named strength (§4), and the non-waivable browser drive passes every goal flow (§5), including its error cases.

## 2. Verify — my own runs (the workflow's claim treated as a claim, then confirmed)

`npm run verify` in `v2/` chains lint → typecheck → test → `verify:spa` (app lint → typecheck → test). In this VM the sequential-D1 v2 suite exceeds single-command time budgets (individual files up to 126s under the shared CPU), so the v2 test suite was run to completion in three chunks partitioned by file; every other component ran as a single command. All results below are from logs I read directly.

**PR head (`12f5c3f`):**

| Component | Result |
| --- | --- |
| v2 lint (`eslint .`) | pass (exit 0) |
| v2 typecheck (`tsc --noEmit`) | pass (exit 0) |
| v2 tests | **111 files / 1,656 tests passed, 0 failed, 0 skipped** (85 files / 1,526 tests in the main run before its 1500s budget expired with no failure; the remaining 22 files / 121 tests and 4 dom files / 9 tests run as follow-up chunks, all green) |
| app lint | pass (exit 0) |
| app typecheck (`tsc --noEmit` + `tsconfig.sw.json`) | pass (exit 0) |
| app tests | **118 files / 1,980 passed, 1 skipped (1,981)** — exit 0; this matches the workflow's reported tally exactly |

**Merge-base (`f0792a3`):**

| Component | Result |
| --- | --- |
| app tests | **104 files / 1,821 passed, 1 skipped (1,822)** — exit 0 (baseline green) |
| v2 tree | **byte-identical to the PR head** (recursive diff, build artifacts excluded) — the head v2 tally is the merge-base tally; no separate run needed or performed |

Head-vs-base delta is +14 app test files / +159 app tests, all wishlist and wishlist-adjacent; no baseline test lost.

**The 1 skipped test, identified and judged:** `app/tests/build/slice2-surface.test.ts` — its live-comparison test self-skips via the pre-existing `skip(!liveAssessment.judgeable, reason)` guard; in my run the recorded reason was "live sitemap ≠ live snapshot (varieties: 869 live vs 884 snapshot; catalog moved mid-run?)". The file is untouched by this PR, the guard predates it, and the skip is the guard working as designed against a moving live catalog. **Benign — not a weakening.** No `.skip`/`.todo`/`xit` was added anywhere in the PR diff, and no pre-existing test was deleted (see §4).

## 3. Diff audit against the brief (scope 1–8 + out-of-scope list)

Effective change measured two ways: three-dot vs merge-base = 59 files; **two-dot vs current main = 54 files, +5,932/−73, all under `app/`** (account pages/panel/forms, the new lists routes, `SignedOutFrame`, wishlist components + `wishlist.css`, wishlist tests, plus justified touch-points in `VarietyView`, `icons`, `ui/Sheet`, `server/headers`, privacy page, and one test allowlist — F-3/F-4).

- **Coordinator's pre-check: CONFIRMED.** The two-dot diff vs current main for the five named non-wishlist files (`StatisticsView.tsx`, `admin-polish-rendered.test.tsx`, `QUINN-GATE-admin-polish-build-1-followup.md`, `SEASON-FILTER-REPORT.md`, `PROGRAM.md`) is **empty** — they appear in the three-dot stat only because the merge-base predates PR #129.
- **`VarietyCard` / `ListingRow`: EMPTY diff** (name search + content diff both zero). `ListingRow` is imported and reused whole by `ListPage`.
- **No `v2/` changes** (two-dot and three-dot both empty for `v2/`).
- **No new design tokens:** `wishlist.css` defines no new `--*` custom properties; it composes shipped `--sys-*` tokens only.
- **No `--sys-color-danger` on any public wishlist surface:** the only occurrence in the whole diff is a test asserting its absence.
- **No price strings:** no `$`-amount or price field anywhere in the wishlist sources; the rendered list page was also checked live (§5, B1) and the WL-5 payload guard test asserts it at the payload level.
- **COPY.md verbatim — spot checks all word-identical** against `copy.ts`, the build's single copy source (itself pinned character-for-character by `wishlist-copy.test.ts`): C-2's three forms; C-5's one-sentence intro (curly apostrophes included); C-12's reworded twins ("…Undo is here if you need it." / "…Undo is available at its place in the list."); C-14 incl. the n=0 single-segment "0 varieties" exception and the r=1/n=1 forms; C-15 word-identical to the variety page's shipped honesty sentence; C-19's two cap lines (50 lists / 500 varieties, numbers stated); C-22's held line. The ordering line (BB-2) and the delete-confirmation companion body also match COPY.md's companion lines verbatim.
- Scope items spot-verified in source: 72px save block arithmetic (44 button + 0.5rem gap + 1.25rem reserved summary line, CSS-pinned); picker = one component on the shipped Sheet family with a true trap (browser-verified, §5); signed-out return validation incl. forged variants (WL-3 tests + lib tests); account section directly after Alerts with C-13's updated deletion sentence (also mirrored on the privacy page); list-page heading order (back line → h1 → silent C-14 summary → BB-2 ordering line → C-15 last; no heading-block status region); groups ready-first with ListingRow reuse, merged-survivor and terminal rendering (WL-7); remove/Undo anchored notice mechanics (WL-9/WL-12 + browser, §5); rename rules incl. title invariance (WL-8/WL-11 + browser, §5); skeletons static with `aria-busy` + sr-only loading text; cap-coded failures mapped by error code to the C-19 cap lines (WL-15).

## 4. Test audit

- **Starting-red evidence: EXISTS in run 47189125826's log artifact** (the `muse-run-log` I downloaded and read): the wishlist test files were run against the unbuilt tree and failed wholesale — "Test Files 14 failed (14)" for the new wishlist files, with subsequent red iterations (5 failed, 13 failed, …) recorded as implementation proceeded. The tests-first requirement was honored in fact; it is not, however, recorded in the PR body (F-2).
- **Required series present at the named strength:** WL-2 (save flow, Q-6 in-session counts ±1/revert/born-at-1, 60-char C-2 wrap assertion), WL-3 (signed-out + forged-return variants + no-JS landing + picker-opens-once/nothing-auto-saved after both sign-in and fresh creation), WL-4 (zero save controls on every grid surface + VarietyCard byte-identical), WL-5 (section order + A–Z, ListingRow parity, no price in output or payloads), WL-6 (handoff incl. `already_listed` in-place refresh with no failure line + C-22 held state), WL-7 (merged survivor + dedupe, terminal render + Remove path, BB-1 disambiguation assertion), WL-8 (create/rename/delete incl. unchanged + case-only success, different-list refusal with input preserved), WL-9 (remove + Undo at first/middle/last/only on a 12-group fixture, focus landings, Undo ≤1 tab stop), WL-10 (every §8 state incl. session-expiry mid-use), WL-11 (no-store + noindex routes, generic title before **and** after rename, other-account id → not-found with no leak), WL-12 (one announcement per removal, summary silent, picker-close silence, failed-toggle revert), WL-15 UI half (cap lines at the picker toggle and create forms, never try-again). ADA harness items present: trap cycles + inert + focus return, View slot 52×44, ≥44px targets DOM-measured, skeleton `aria-busy` + hidden loading text, forced-colors Highlight outline rule, wrap-only names.
- **No weakening:** the only pre-existing test file changed in the effective diff is `app/tests/unit/css-coverage.test.ts`, whose change adds one justified allowlist entry (F-4). `admin-polish-rendered.test.tsx` is unchanged two-dot (see §3).

## 5. Usability pass (non-waivable) — real browser, real build

**Evaluator structure:** single evaluator (Quinn). **Product:** production build of the PR tree, served locally (`dist-server/serve.mjs`); catalog data live from production through the server's relay; account/lists seams answered by a stateful fake at the browser boundary (the seams are run 1's gated work; the surfaces, forms, focus, and state comprehension under judgment are the real build's). **Viewports:** phone 390×844 primary, desktop 1280×900, 320×700 spot check; DPR 1 throughout; measurements are DOM border-box CSS px (`getBoundingClientRect`).

### Flow A — "Save this variety to a list" (390px, signed out → sign in → return)
1. Variety page (`/variety/cosmos-apricot-lemonade`, real catalog data): signed-out Save renders as the "Save to a list" link with C-2 reading "Not saved to a list yet". **OK**
2. Tap Save → lands on `/account?return=/variety/cosmos-apricot-lemonade&save=1` with the C-3 named line "Sign in to save Apricot Lemonade to a list." above the forms. **OK**
3. Sign in with the email+phone form → returned to `/variety/cosmos-apricot-lemonade#save`. **OK**
4. The picker is open on arrival, exactly once, and **nothing was auto-saved** (C-2 still "Not saved to a list yet"). **OK**
5. Toggle "Fall planting" → saves immediately; C-2 updates in place to "Saved in Fall planting"; the picker announces "Apricot Lemonade saved in Fall planting." **OK**
6. *Error case:* create-from-picker with the duplicate name "Fall planting" → refused inline with C-8's "You already have a list named…" line, **input preserved**. **OK**
7. Create a second named list ("Summer borders") from the picker → the new row is born Saved at "1 variety" (created and saved in the same act); C-2 updates to "Saved in 2 lists"; rows reorder most-recently-used first. **OK**
8. Escape dismisses; **focus returns to the Save control itself** (measured: the `.btn.btn-secondary.save-control` button). Tab-cycling inside the open picker stays trapped (× → row → create field → Create list → ×…), and the background carries inert subtrees while open (29 observed). **OK**

### Flow B — "Open my list and see what I can order" (desktop 1280px, then error cases)
Fixture: 5 groups (2 ready, sold-out-only, preorder-only, zero-seller).
1. Heading block reads in ruled order; C-14 line "5 varieties · 2 ready to order"; BB-2 ordering line directly under it; C-15 honesty line verbatim last. Groups render ready-first, A–Z within each band (Aster Alpha, Ready Rose → Preorder Plum, Soldout Skye → Lonely Bloom). **No price string anywhere on the page.** Zero-seller group carries C-16's sentence. **OK**
2. *Handoff:* "Join the waiting list" on the zero-seller group → joined in place, replaced by C-10's "You're on the waiting list for Lonely Bloom." + the Your alerts door. **OK**
3. Remove the middle not-ready group (Soldout Skye) → the anchored notice takes its exact slot with the C-12 visible twin; focus lands on the next group's `<h2>` (Lonely Bloom); Undo restores the group at its §7.2 position and lands focus on the restored `<h2>`. **OK**
4. *Error case:* a remove whose seam fails (500) → the group reverts in place with C-19's "That change didn't save — Preorder Plum is still on this list. Try again." beside the control. **OK**
5. *Error case:* rename the list to the other list's name ("Spring sowing") → refused inline with C-8's duplicate line naming the existing list, **input preserved**; `document.title` stays the generic "Your wishlists | seeds.hues.flowers" (WL-11 in the browser). **OK**
6. *Error case:* an unknown/other-account list id (`/account/lists/999`) → C-20 "That list isn't here." + the "Go to your wishlists" door, leaking nothing. **OK**
7. Delete: the resting "Delete this list" opens a confirmation naming the list with the companion body verbatim ("Delete “Fall planting”? The list goes away for good. Its varieties stay in the directory…"), **Cancel focused first**; committing lands on the index with focus on its `<h1>` and the C-12 line "“Fall planting” deleted." in the index's status region. **OK — but see F-1 for what that landing omits when it was the last list.**

### Flow C — phone + small-phone spot checks
- 390px list page: rail measured 56×112 CSS px border-box (Mina §5.3: 112 tall × 56 wide; the §12/B-3 "112×56" shorthand is height×width — the build matches the governing §5.3 text and Elena's 1:2 plate aspect); `alt=""` at every tier; no horizontal overflow. Save button 44px tall; picker View link slot measured **exactly 52×44**; picker rows 46px; close × 44×44. **OK**
- 320px: the rail does not render (Ada G1 hard rule — 0 visible rail images), no horizontal overflow. **OK**
- Fresh zero-lists index (390px): C-18's full sentence, the `empty-no-sellers` ThemeArt in its `.art-frame` at the family's 220px height, and the create form inside the state. **OK**

**Usability findings summary:** counts by Nielsen severity — sev 4: 0; sev 3: 0; sev 2: 1 (F-1); sev 1: 0. Every goal flow completed; every flow included at least one error/empty case.

**Boundaries:** sign-in was completed against the fake seam, not a real account — the real sign-in round trip (code delivery, session cookie) is run 1's/shipped account work and was not re-proven here; production deployment does not exist yet for this PR, so no live-surface drive was possible (the brief assigns deploy + live verification to the coordinator after merge). Screen-reader announcement behavior was verified at the DOM/live-region level, not with a live screen reader. Reduced-motion and 200%-text states were covered by the jsdom/CSS harness, not re-driven in the browser.

## 6. Findings

### F-1 — Minor (Nielsen sev 2) — Deleting the last list suppresses the no-lists state on the landing index
- **Evidence (directly observed, real browser + source):** after deleting the only list, the index landing shows the C-12 deleted line and a bare create form, but **not** the C-18 sentence and **not** the `empty-no-sellers` ThemeArt that a fresh zero-lists visit to the same page does show (both probed in this drive). Cause in source: `ListsIndexPage.tsx` renders the no-lists state only when `lists.length === 0 && !deletedName`, so the deleted-name status suppresses it for exactly the arrival path that most directly produces an empty index.
- **Standard violated:** brief scope 5 / SPEC §8.2 — the no-lists state (C-18 words + ThemeArt at the shipped `.art-frame` presentation, create form inside the state) is the state of having no lists; two visibly different states for the identical underlying condition, differing only by arrival path, also breaks Nielsen heuristic 4 (consistency). The task remains completable (the create form is present), so this is Minor, not Major.
- **Axes:** Severity Minor · Evidence directly observed (browser) and read in source · Coverage complete for this state pair · No workaround needed.

### F-2 — Minor (process) — PR body hygiene does not meet the brief
- **Evidence (directly observed):** PR #130's body reports "Files changed: 12 (+294/−22)" — that is only the final repair commit's delta against the WIP checkpoint; the PR's effective diff vs current main is 54 files (+5,932/−73). The body also omits three items the brief's PR-body-hygiene section requires: the starting-red evidence (it exists in run 47189125826's log — §4 — but is recorded nowhere in the body), branch-vs-merge-base verify counts, and the empty `VarietyCard`/`ListingRow` diff assertion. No test-changed note appears either (one allowlist entry did change — F-4).
- **Standard violated:** brief §"PR body hygiene". The generated accounting is the workflow's, and the gate record section was correctly pre-templated; the gap is record accuracy, not build quality.

### F-3 — Note (not a defect) — Shared `Sheet.tsx` gained an optional prop
`app/src/components/ui/Sheet.tsx` (the app tree's shared sheet — which already carries the trap + inert the brief requires) gained an optional `initialFocusRef`, used by the picker's zero-lists state and by the delete confirmation (Cancel-first, B-4). The brief's "do not reuse as-is" was aimed at a trap-less sheet; this sheet has the trap, the change is additive with default behavior unchanged, and the full suite (incl. the admin/waitlist sheet consumers) passes. Recorded for transparency; no return required.

### F-4 — Note (not a defect) — One test-file change, justified
`app/tests/unit/css-coverage.test.ts` adds a single allowlist entry for the `save-control` hook class with its justification inline (the dress lives on `.btn.btn-secondary` + `.save-control-saved`). This is the allowlist's designed use, not a weakening: the test still fails on any other unstyled class.

## 7. Coverage ledger (house W2)

- **Population:** the brief's scope items 1–8 and out-of-scope list; COPY C-1…C-22 + companion lines; the amended WL series (WL-2…WL-12, WL-15 UI half) and the ADA harness items; the §6 carry list B-1…B-9/BB-1…BB-3; the full repo test suites at head and merge-base; the interactive flows a visitor can take through the wishlist surfaces.
- **Strata + structured sample:** diff audit over the full effective diff (54 files, two-dot) with targeted audits (tokens, danger color, prices, card components, v2/); copy spot-checks at the brief's named slots (C-2, C-5, C-12 twins, C-14, C-15, C-19 caps, C-22) against the single copy source + its pinning test; every WL/ADA item located in the test tree and read at its assertions for the load-bearing ones (WL-9, WL-12 read in full); verify run in full at head and at merge-base for the app suite, in full (chunked) for v2.
- **Random / adversarial additions:** forged-return handling read in lib + tests; the other-account list id driven in the browser (B6); a failing remove seam forced mid-drive (B4); duplicate-name attacks on both create and rename in the browser; the post-delete last-list landing probed after the scripted flows (which is where F-1 surfaced); the rail-orientation question resolved against UI-DESIGN §5.3's governing text rather than the §12 shorthand.
- **Exclusions, with reasons:** the run-1 data/API seams were not re-gated (already gated at PR #128; this run's brief forbids touching them, and the browser drive fakes them at the boundary); Elena 1/4 as *artistic* re-runs were discharged at the geometry level only (rail bands, contain, 320px drop, art-frame presentation) — plate artwork quality is Elena's seat, not this gate's; live production behavior is post-merge coordinator work per the brief.
- **Evaluator structure:** single evaluator (Quinn) for both the desk audit and the browser drive; per the evaluator-effect rule, a single pass finds only a fraction of the problems present, and no second rater was commissioned for this gate — that is stated, not rounded away.
- **Residual risk:** the class this coverage could still miss is behavior that only appears against the real account seams in production — session-expiry timing, real cap enforcement at 50/500 through these surfaces, and live-region behavior in specific screen-reader/browser pairs — plus any defect in flows reachable only with real multi-list, merged, or terminal data at production scale (merged/terminal rendering is covered by the WL-7 harness and fixtures, not by a live-data drive).

## 8. Disposition

**PASS WITH NOTES.** F-1 and F-2 go back to the maker/coordinator as a fix list; neither blocks merge under the house rule for Minor findings, and both are cheap to close (F-1 is one condition in one component; F-2 is a body edit). The gate record is filed at the repo root as `QUINN-GATE-wishlist-app-build.md` and the verdict is appended to PR #130's Gate record section.

*— Quinn, Quality Assurance. Playbook: `specialist_quality_assurance/SKILL.md` read in full. Drive artifacts (script + screenshots) retained in the gate session's scratch (`/tmp/pwdriver/`); key measurements are recorded in §5 above.*
