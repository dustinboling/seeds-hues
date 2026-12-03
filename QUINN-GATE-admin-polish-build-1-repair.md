# Quinn Re-Gate — PR #127: Admin polish — Build 1 REPAIR (supersedes PR #111)

- **PR:** https://github.com/dustinboling/seeds-hues/pull/127 — branch `muse/47151278112` @ `6450a095c0e14264811ca2fbf2418a9946cac9b7`, based on PR #111's branch (`muse/46970894126` @ `16a6fb7`)
- **Task file:** `muse-tasks/admin-polish-build-1.md` on main, including the Repair addendum (final section)
- **Regression baseline:** `QUINN-GATE-admin-polish-build-1.md` (first gate, FAIL/HOLD on F1+F2)
- **Re-gate date:** 2026-12-03 · **Evaluator structure:** single evaluator (Quinn). No second rater — same basis as the first gate (admin visual-system polish, not core/hero interactive work); single-evaluator flag applies.
- **Verdict: PASS WITH NOTES** — all four re-gate criteria met with my own executed evidence. One Minor note (PR-body hygiene, N1 class) that does not block. Cleared for merge by the coordinator.

## Re-gate criteria — evidence (all executed by me, not read from the maker's tests)

### Criterion 1 — Statistics numeric columns right-align in real Chromium — PASS
Built PR #127 tree served by the repo preview server against the stub harness (`app/tests/stub/admin-server.ts` via `tests/stub/api-server.ts`, fixture state), driven in real Chromium (headless shell 1255) via Playwright, viewport 1180×834, DPR 1, CSS pixels via `getComputedStyle`/`getBoundingClientRect`. Signed in through the real browser flow (fixture admin → code step → verify POST → `/admin`), then `/admin/statistics`:
- Every `th.admin-table-num` (2) and `td.admin-table-num` (6) in the Statistics table computes `text-align: right` and `font-variant-numeric: tabular-nums`. (First gate: both computed `left`.)
- Negative control: a non-numeric body cell computes `text-align: left` — the fix is scoped to the numeric class, not a blanket table change.

### Criterion 2 — Code field 20px / 7px at phone AND iPad, dress unchanged — PASS
Same Chromium drive, code step reached through the real sign-in flow at both viewports:
- **390×844 (phone):** `font-size: 20px`, `letter-spacing: 7px`, font-family Source Sans 3 (first in stack), weight 600, `text-align: center`, `font-variant-numeric: tabular-nums`, `max-width: 256px`, rect width 256px.
- **1180×834 (iPad):** identical values — `20px` / `7px` / Source Sans 3 / 600 / center / tabular-nums / max-width 256px / rect 256px.
(First gate: 16px / 5.6px at phone.)

### Criterion 3 — verify + build green at the PR head, reproduced by me — PASS
- `npm run verify` in `app/` on my own checkout of `6450a09` — **exit 0**: lint + typecheck + full vitest, **Test Files 86 passed (86), Tests 1601 passed (1601)**. This matches the PR body's tally exactly (85/1599 at PR #111 + the one new test file / two new tests).
- `npm run build` — **exit 0** (PWA proof passed); `npm run build:server` — **exit 0**.

### Criterion 4 — The maker's rendered-DOM check genuinely discriminates — PASS
- The new file `app/tests/dom/admin-polish-rendered.test.tsx` loads the **real shipped stylesheets** — `readFileSync` of `src/components/admin/admin.css` and `src/forms.css` from the app root, each in its own `<style>` element, appended in the pages' real import order (admin.css first, forms.css second) — no inlined copies that could drift. It renders the **real** `StatisticsView` and the **real** sign-in-code page (`pages/admin/sign-in-code/+Page`) and asserts `getComputedStyle` outcomes, including a left-aligned negative control on the name column and retention assertions (600, center, tabular-nums, max-width 256px).
- **Starting red, established by me:** a fresh worktree at PR #111's head (`16a6fb7`) with **only** the new test file copied in → **2 failed / 2 tests**: F1 fails on `text-align` (expected `right`), F2 fails on `font-size` (expected `20px`, received `16px`). On the PR #127 tree the same file passes inside the full verify (criterion 3).

## Repair diff — what actually changed (verified, not trusted)
- Diff of PR #127 vs PR #111's head: **exactly 2 files** — `app/src/components/admin/admin.css` (5 lines: `.admin-table-num` → `.admin-table th.admin-table-num, .admin-table td.admin-table-num`; `.admin-code-field` → `input.admin-code-field`) and the new test file (+95). Both selector changes are exactly as the task described; both keep every override admin-scoped inside admin.css.
- Diff of PR #127 vs its merge-base with main: **exactly the 6 expected files** (admin.css, AdminShell.tsx, StatisticsView.tsx, tests/dom/admin-polish.test.tsx, tests/unit/admin-polish.test.ts, tests/dom/admin-polish-rendered.test.tsx). `templates.css`/`forms.css` byte-identical to the merge-base; no `v2/`, no `app/pages/`, no ReviewView/HubView/DecideForms; no `.admin-title` size change (the only title hit in the diff is a context line — the Statistics `<h1>` usage); no price string in the diff; `package.json`/`package-lock.json` untouched (no new dependencies).
- **No test weakened:** Build 1's two test files and both component files are byte-identical between PR #111 and PR #127 — the repair adapted none of Build 1's tests.

## Regression spot-checks (first gate's rendered PASS values, re-measured)
- Card radius: `.admin-root .card` computes **12px** on the shell home and on Statistics. ✓ matches first gate.
- Wrong-code alert: submitting code `999999` in the browser returns the alert "That code doesn't match. Check the email and try again." computing `color: rgb(143, 29, 18)` (= `--sys-color-danger`). ✓ matches first gate.
- Phone tab bar (390×844, signed in): count badge 18 × 17.19px rect, position absolute, 11px / 600 / tabular-nums (mini-pill) ✓; active-tab petal dot 6×6px, background `rgb(142, 42, 82)` = `--comp-tabbar-dot` ✓; the five tab heights equal at 56px ✓. All match the first gate's measurements — the repair disturbed nothing in its neighbourhood.

## Usability / human-interaction pass (real browser)
- **Flow — "Sign in to the admin"** (iPad 1180×834 and phone 390×844, user's goal: get into the admin): email step → code step (full specified dress now including size) → **error case:** wrong code `999999` → danger-dress alert with specific, actionable wording, code step re-presented → correct code `111111` → landed on `/admin` signed in. State comprehension clear at every step. No usability findings.
- **Flow — "Read the statistics tables"** (iPad): numeric columns now read as right-aligned tabular columns against the left-aligned name column — the visual distinction item 7 exists to create is present in the product for the first time.
- **Harness disclosure (same as first gate):** the preview server's literal `http://app` base fails real-browser POST Origin checks; I patched that literal in my scratch copy of the built `dist-server/serve.mjs` only (Host-header base). No PR file was altered. Form construction, transmission, server receipt and readback were otherwise the real chain.

## Notes (non-blocking)
- **N1 — Minor (PR-body hygiene, recurrence of first-gate N1).** PR #127's body is the workflow-generated template: it still carries the boilerplate line "Gate: `npm run verify` in `v2/`" (the tally it quotes — 86 files / 1601 tests — is the `app/` tally, which I reproduced exactly, so this is the standing template mislabel, not a wrong gate), and it omits the addendum's requested conditional-token branch statement and starting-red record. The branch taken is verifiable from the tree itself (no token files in the diff — both tokens skipped, the correct branch), and I established the starting-red myself under criterion 4. Worth fixing the workflow template so the mislabel stops recurring; it does not block this merge.

## Coverage ledger
- **Population:** the four re-gate criteria; the first gate's full regression baseline (6-file census, invariants, rendered PASS values); the sign-in → code → shell → statistics flows.
- **Strata & structured sample:** full repair diff read line by line (2 files vs PR #111; 6 files vs merge-base); verify + build + build:server reproduced at the PR head; starting-red executed on the pre-fix tree; rendered-DOM measurements in real Chromium at 1180×834 and 390×844 for: numeric th/td alignment + tabular-nums, non-numeric negative control, code-field size/spacing/family/weight/alignment/tabular/max-width at both viewports, card radius (two surfaces), wrong-code alert colour + text, tab-bar badge anatomy, petal dot, tab heights.
- **Random/adversarial addition:** the wrong-code submission (invalid input per flow); the negative-control column (guards against an over-broad fix).
- **Exclusions (with reasons):** the rendered sheet and rendered `:focus-visible` state — excluded at the first gate for reasons that stand (sheet stop point belongs to a parallel lane; focus verified at CSS level) and untouched by this repair's two selector changes; production/live site (PR not merged or deployed); 320px spot check (admin is iPad-first; phone pass at 390px).
- **Evaluator structure:** single evaluator (Quinn); no second rater — see header.
- **Residual risk:** the class of defect this coverage could still miss is a cascade collision in a property neither gate measured in the rendered DOM (unchanged by this repair — its diff touches exactly two selectors, both fully measured), and behaviour that only appears against production data or the deployed Worker rather than the stub-backed preview server.

## Four-axis separation (per W2)
- **Severity:** no open defects. N1 Minor. F1 and F2 (both Major at the first gate) are **closed — confirmation-tested by me in the rendered product**.
- **Evidence:** all criterion claims — directly observed (my own Chromium drive, my own verify/build runs, my own starting-red run). Diff census — directly observed (git). Nothing rests on maker-claimed evidence; where the PR body and my runs agree (86/1601), both are recorded.
- **Coverage:** complete against the re-gate criteria and the regression baseline, with the two inherited exclusions named above; the verdict does not rest on any uncovered remainder.
- **Verdict:** **PASS WITH NOTES** — merge cleared for the coordinator. No return conditions.
