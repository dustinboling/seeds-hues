# Quinn Gate — PR #129: Admin polish Build 1 follow-up — Movement column alignment + code-field test fidelity

- **PR:** https://github.com/dustinboling/seeds-hues/pull/129 — branch `muse/47175923754` @ `a41c40f`, base main (merge-base `547e9ca`)
- **Brief of record:** `muse-tasks/admin-polish-build-1-followup.md` (on main, commit `547e9ca`), read in full before judging
- **Gate date:** 2026-12-03 · **Evaluator structure:** single evaluator (Quinn). No second rater — admin visual-system polish, not core/hero interactive work; single-evaluator flag applies.
- **Verdict: PASS WITH NOTES** — all six gate criteria met with my own executed evidence. One Minor note (PR-body hygiene, the recurring N1 class) that does not block. Cleared for merge by the coordinator.

## Criterion evidence (all executed by me, not read from the maker's tests)

### 1. Verify + build green on the PR tree — PASS
Fresh worktree of `origin/muse/47175923754` (`a41c40f`), `npm ci`, then:
- `npm run verify` in `app/` — **exit 0**: lint + typecheck + full vitest, **Test Files 104 passed (104), Tests 1822 passed (1822)**. This is the `app/` suite's tally and matches the PR body's quoted tally exactly (see criterion 6 on its label).
- `npm run build` — **exit 0** (postbuild PWA proof passed: sw.js emitted + injected, manifest + icons valid).

### 2. Discrimination — the extended test FAILS on base at the Movement assertions — PASS (starting-red established)
Base worktree at `origin/main` (`547e9ca`) with **only** the PR's extended `app/tests/dom/admin-polish-rendered.test.tsx` copied in, run against main's `StatisticsView`:
- **1 failed | 1 passed (2 tests).** F1 fails at test line 91, the Movement header assertion: `AssertionError: expected 'left' to be 'right'` — exactly the briefed starting-red, on exactly the Movement column. The test discriminates; it is not a change-detector.

### 3. Finding B branch check — six-sheet code-field check PASSES on base — PASS (expected branch)
In the same base-tree run, F2 ("the code input computes 20px font / 7px letter-spacing under the full six-sheet production cascade") **passed on the starting tree**. The coordinator's evidence stands unrebutted: PR #127's fix was already live, the live drive's Finding B was an empty-field measurement artifact, and no CSS change was needed or made. The failure branch did not trigger; no cascade diagnosis is owed.

### 4. Real-Chromium rendered proof on the PR tree, stub harness — PASS
PR tree built (`npm run build` + `build:server`) and served by the repo's Node preview server against the stub harness (`app/tests/stub/admin-server.ts` via `tests/stub/api-server.ts`, fixture state), driven in real Chromium (chromium-1255) via Playwright, DPR 1, CSS pixels via `getComputedStyle`/`getBoundingClientRect`. Full real flow at each viewport: `/admin/sign-in` → fixture admin email submitted → code step → code submitted → `/admin` → `/admin/statistics`. Form construction, transmission, server receipt and session establishment were the real chain (the browser's own verify POST unlocked `/admin`).

**(a) Statistics popularity table (Views), both viewports (1180×834 and 390×844) — identical results:**
- Movement header `th.admin-table-num`: `text-align: right`, `font-variant-numeric: tabular-nums` ✓
- Movement cell `td.admin-table-num` ("▲ 1"): `text-align: right`, `tabular-nums` ✓
- Rank header/cell and Views header/cell: unchanged — `right` / `tabular-nums` ✓
- Negative control: Variety name cell computes `left` / `normal` — the dress is scoped to the numeric class, not a blanket table change ✓

**(b) Code step WITH DIGITS TYPED — both viewports (1180×834 and 390×844), identical results:**
The field was filled by keyboard typing (`value: "111111"` at measurement time — not an empty-box eyeball):
- `font-size: 20px`, `letter-spacing: 7px`, `font-weight: 600`, `text-align: center`, `font-variant-numeric: tabular-nums`, `max-width: 256px`, rect 256×46px, class `field admin-code-field` ✓ — PR #127's specified dress, confirmed on the filled field.

### 5. Regression / scope — PASS
- Diff vs merge-base (`547e9ca`): **exactly the 2 briefed files** — `app/src/components/admin/StatisticsView.tsx` (+2/−2: `admin-table-num` added to the Movement `th` and `td` only) and `app/tests/dom/admin-polish-rendered.test.tsx` (+30/−8: six-sheet load in production link order — tokens, fonts, shell, templates, admin, forms — plus the Movement computed-style assertions; header comment updated to match).
- `forms.css`, `templates.css`, `shell.css`, `tokens.css`, and `admin.css` are **byte-identical** to the merge-base. `package.json`/`package-lock.json` untouched (no new dependencies). No price string anywhere in the two files' diff.
- PR #127's outcomes intact: the rendered-DOM test retains all prior assertions (code-field 20px/7px/600/center/tabular-nums/256px, now under the stronger six-sheet cascade; statistics numeric dress, now including Movement), and criterion 4 re-measured both outcomes live in Chromium.
- Accounting note on the diff census: `origin/main` advanced by one commit (`238ccac`, the PR #128 gate record) after this branch was cut, so a naive diff against current main shows a third file (that gate record, absent from this branch). Against the merge-base the PR is exactly 2 files; the third file is main's own record, not PR content.

### 6. PR body accounting — noted, not a maker failure
- The workflow boilerplate line reads "Gate: `npm run verify` in `v2/`" but the tally it quotes — **104 files / 1,822 tests** — is the **`app/`** suite's, which I reproduced exactly in criterion 1. This is the standing template mislabel (the brief's named trap), recorded here per instructions rather than treated as a maker failure.
- The PR body's gate section is blank; the gate-record text for the coordinator to append is returned with this verdict (I did not edit the PR).

## Notes (non-blocking)
- **N1 — Minor (PR-body hygiene, recurrence of the PR #111/#127 N1 class).** The PR body is the workflow-generated template: beyond the `v2/` mislabel above, it omits the brief's requested starting-tree outputs for both test items and the Finding B branch statement. Both are established by my own runs in criteria 2–3 (Finding A starting-red: F1 fails on base at the Movement header; Finding B branch taken: green-as-expected on base, no CSS touched), so nothing about the verdict rests on the omission. Worth fixing the workflow template so the mislabel and the missing accounting stop recurring; it does not block this merge.

## Usability / human-interaction pass (real browser)
- **Flow — "Sign in to the admin"** (1180×834 and 390×844; goal: get into the admin): email step → code step (filled-field dress measured, criterion 4b) → correct fixture code → landed on `/admin` signed in; session persisted to `/admin/statistics`. State comprehension clear at every step. No usability findings. (The wrong-code error case was exercised and passed at the PR #127 gate on this same flow and is untouched by this PR's diff, which changes no sign-in code or CSS.)
- **Flow — "Read the statistics tables"** (both viewports): the Movement column now reads as a right-aligned tabular column alongside Rank and Views, against the left-aligned Variety column — Finding A's live defect is closed in the rendered product.
- **Harness disclosure (same as prior gates):** the preview server's literal `http://app` base fails real-browser POST Origin checks (serve.ts:330); I patched that literal to a Host-header base in my scratch worktree copy of `server/serve.ts` only, rebuilt the server bundle from it, and reverted the patch before removing the worktree. No PR file was altered. The production Worker handler has no such check (verified at the first gate).

## Coverage ledger
- **Population:** the six gate criteria; the brief's scope fence; PR #127's two outcomes as regression neighbourhood.
- **Strata & structured sample:** full PR diff read line by line (2 files vs merge-base); verify + build reproduced at the PR head; starting-red and Finding-B-branch runs executed on the base tree with only the test file transplanted; real-Chromium measurements at 1180×834 and 390×844 for: Movement header + cell alignment/tabular-nums, Rank/Views unchanged, Variety negative control, filled code field (size, spacing, weight, alignment, tabular-nums, max-width, rect); byte-identity checks on the five fenced stylesheets; dependency-file and price-string checks on the diff.
- **Random/adversarial addition:** the Variety negative control (guards against an over-broad fix); the base-tree transplant run doubles as the adversarial check on the test itself.
- **Exclusions (with reasons):** the Clicks popularity table's Movement column was not separately driven in Chromium — it renders through the same `PopularityTables` views/clicks branch and the same two elements the diff touches, and the rendered-DOM test covers the component; production/live site (PR not merged or deployed); 320px spot check (admin is iPad-first; phone pass at 390px); wrong-code error case (passed at PR #127 gate, untouched by this diff).
- **Evaluator structure:** single evaluator (Quinn); no second rater — see header.
- **Residual risk:** the class of defect this coverage could still miss is behaviour that only appears against production data or the deployed Worker rather than the stub-backed preview server, and a cascade collision in a property this gate did not measure (the diff touches no CSS at all, so that risk is inherited, not introduced).

## Four-axis separation (per W2)
- **Severity:** no open defects. N1 Minor (PR-body hygiene). Finding A (Major at live proof) is **closed — confirmation-tested by me in the rendered product**; Finding B is closed as a measurement artifact, on evidence (criteria 3 + 4b).
- **Evidence:** all criterion claims — directly observed (my own verify/build runs, my own base-tree transplant runs, my own Chromium drive with a filled code field). Diff census — directly observed (git, against the merge-base). Nothing rests on maker-claimed evidence; where the PR body and my runs agree (104/1,822), both are recorded.
- **Coverage:** complete against the six gate criteria and the brief, with the exclusions named in the ledger; the verdict does not rest on any uncovered remainder.
- **Verdict:** **PASS WITH NOTES** — merge cleared for the coordinator. No return conditions.

## Gate-record text for the PR body (for the coordinator to append)

> ## Gate record — Quinn, 2026-12-03
>
> **Verdict: PASS WITH NOTES** — full record: `QUINN-GATE-admin-polish-build-1-followup.md` (goal hidden_files).
>
> - Verify reproduced by Quinn in `app/` on the PR head: exit 0 — 104 test files / 1,822 tests passed; `npm run build` exit 0. (The boilerplate above labels this tally "v2/"; it is the `app/` suite's — standing template mislabel, noted not held against the build.)
> - Starting-red established by Quinn on the base tree: the extended rendered-DOM test fails on main at the Movement header assertion (expected `right`, got `left`); the six-sheet code-field check passes on main — Finding B branch taken: **green-as-expected, no CSS change** (PR #127's fix was live; the live drive's report was an empty-field measurement artifact).
> - Real-Chromium proof (stub harness, 1180×834 and 390×844): Movement header and cells compute `text-align: right` + `tabular-nums`, Rank/Views unchanged, Variety left (negative control); code field measured **with digits typed in** — 20px font / 7px letter-spacing / 600 / centred / tabular-nums / max-width 256px at both viewports.
> - Scope: exactly the 2 briefed files vs the merge-base; all five fenced stylesheets byte-identical; no price string; no dependency changes.
> - Note (Minor, non-blocking): PR body omits the brief's starting-tree outputs and branch statement; both were established by the gate itself (above). Template hygiene, recurring class.
