# Quinn gate — Crops A–Z bar fit fix (PR #121)

**Verdict: PASS WITH NOTES**
Task: `muse-tasks/crops-az-bar-fit-fix.md` · PR head `22f0d00` · Merge-base `71d93c3` · Gate run 2026-12-02 (PT) by the coordinator acting as Quinn, per the QA playbook. No Dustin sign-off — the no-sign-off rule applies; a HOLD would auto-return to the maker.

## Verify accounting (the PR body cited only the v2/ tally — completed here)

- **app/ verify, run by the gate** in a scratch worktree at the PR head (`npm ci`, then `npm run verify` = lint + typecheck + full vitest): lint **exit 0**, typecheck **exit 0**, vitest **96 files / 1,696 tests**. The gate's own full-suite run recorded 1,544 passed / 131 skipped / 22 failed, with every failure confined to two files unrelated to this change — see Note 2 for the flake discrimination and the clean re-runs. PR-branch CI Verify (run 47046019295) is **SUCCESS** end-to-end on the same head, and Lighthouse (47046019289) is **SUCCESS**.
- The bench's pre-PR gate ran v2/ verify (96/1696) — a different tree's suite; only the app/ tally governs this PR. It is appended to the PR body with this record.

## The defect and the chosen fix (option (a) — fit, not arrows)

Hue's live proof drive of PR #118 (deploy `361e20d4`, 1919px viewport, both sort modes) found the sticky A–Z bar showing only A–Y: Z sat beyond the right edge with no effective scroll cue — the same hidden-content trap Dustin flagged on the filter pill rows. Root cause, verified at origin/main: `.az-key { flex: 1 0 44px }` (grow, never shrink) floors the keys at 26 × 44px = 1,144px, and `.az-scroll`'s 28px end padding lifts the fit requirement to ≥1,172px, which the /crop content column never reaches at any viewport. Option (b) (PR #114-style scroll arrows) was rejected in the brief and the rejection stands up: the bar is ~96% visible with a ~40px structural overflow, so arrows would permanently bracket it, enter the Tab order, and import JS scroll-state machinery into a component whose design ruling is one bar, one instance, no extra controls — to solve a problem fitting removes entirely.

## Gate check 1 — the fit mechanism genuinely guarantees all 26 letters at ≥768px

The diff adds exactly one `@media (min-width: 768px)` block: `.az-key { flex: 1 1 44px }`, `.az-scroll { padding-inline-end: 0 }`, `.az-sticky::after { display: none }`. The guarantee is arithmetic, from the shipped geometry (`.shell-main`: `max-width: 72rem`, 1rem inline padding each side → column width W = min(viewport, 1152) − 32):

- The strip carries exactly 26 keys, no `gap`, no other fixed extras (start padding 0, end padding now 0 at ≥768px). All keys share grow 1 / shrink 1 / basis 44px, so each key resolves to exactly W/26 and the row total is identically W — `scrollWidth` cannot exceed `clientWidth`; overflow is arithmetically impossible, not merely unlikely. `overflow-x: auto` remains as the safety net.
- **768px viewport:** W = 736 → key ≈ **28.3px** wide × 44px tall — above the WCAG 2.2 AA 2.5.8 target-size floor (24×24 CSS px), the governing standard for this surface.
- **1024px (iPad landscape):** W = 992 → key ≈ **38.2px**.
- **1919px:** W = 1,120 (column capped) → key ≈ **43.1px**; the pre-fix requirement of 1,172px against this same 1,120px column reproduces the observed ~one-key overflow exactly.
- Shrink is never clamped by min-content: `.az-key` declares no `min-width`, box-sizing is border-box with the 4px/2px padding inside, and a single letter glyph's min-content is ~15px — a clamp would need W < ~390px, unreachable at any ≥768px viewport (W ≥ 736px).

## Gate check 2 — no regression to PR #118's behaviour

The diff touches no markup and no JS: sticky positioning, the IntersectionObserver scrollspy (60px line, `aria-current="location"`), letter jumps with 60px scroll-margin, the mode-switch strip reset, and the two-pill Common/Latin selector are structurally untouched, and with no overflow at ≥768px the strip auto-scroll effect becomes a correct no-op. All pre-existing crop-index suites pass **unweakened** in the gate's verify run: `tests/dom/crop-index.test.tsx` (27), `tests/dom/crop-inplace.test.tsx` (2), `tests/build/crop-index-az.test.ts` (9), `tests/unit/crop-index-sort.test.ts` (24), `tests/unit/crop-index-contrast.test.ts` (9). Empty letters keep the identical shared key box (the media rule applies to `.az-key`, which empty spans also carry), muted ≥4.5:1, no link/focus/hover — unchanged in both modes. Forced-colors treatment of keys and the current-letter fill stands (no such rule is touched; the disabled fade is a decorative gradient, removed only where nothing lies beyond the bar).

## Gate check 3 — phone (<768px) unchanged

The base rules are byte-identical apart from two comment blocks: base `.az-key` remains `flex: 1 0 44px`, `.az-scroll` keeps its 28px end padding, hidden scrollbar, `touch-action: pan-x pan-y`, and the 24px right-edge fade still renders. The new test's preservation assertions pin all of this, including `.az-key-empty { position: relative }` (the sr-only containing-block cure — undisturbed).

## Gate check 4 — scope

Exactly 2 files, +331/−5, **all under `app/`**: `app/src/templates.css` (hunks confined to the A–Z bar section: two comment updates + the one media block) and the new `app/tests/unit/crop-index-az-fit.test.ts`. No CropIndex.tsx change (CSS alone met the invariants, as the brief preferred), no v2/, no workflow files, no other page's styles.

## Starting-red / discrimination (independently run by the gate)

The new test is a structural CSS-contract test in the house style of `filter-strip-containment.test.ts` (jsdom has no layout engine; it parses the shipped CSS, comments stripped, media blocks brace-balanced). Run by the gate against the merge-base `templates.css` with the PR's test file: **exactly the 3 fit assertions fail** (shrink permitted at ≥768px; fade disabled at ≥768px; end padding zeroed at ≥768px) and **the 2 preservation assertions pass** — the brief's predicted red state, reproduced. At the PR head all 5 pass (275ms in the gate's verify run).

## Coverage ledger

- **Population:** the shipped /crop A–Z bar behaviour at all widths and both sort modes, plus the full app/ suite as the regression field.
- **Checked:** the complete diff line by line; the flex arithmetic at 768 / 1024 / 1919px from the shipped shell geometry; the new test's discrimination red-on-base / green-on-head, run firsthand; all crop-index suites at head; the full app/ verify (lint, typecheck, 96-file suite); PR-branch CI.
- **Evaluator structure:** single evaluator (the coordinator as Quinn); the change is a 3-declaration CSS block with an arithmetic guarantee, so no second rater was commissioned.
- **Exclusions:** rendered visual proof at real widths — Hue's post-deploy re-drive, per the coordinator split; this gate claims code-, test-, and HTTP-level verification only. Evidence fidelity is labelled accordingly: the fit rests on the structural CSS contract + arithmetic, not on a layout-engine measurement.
- **Residual risk:** a future change to the shell column geometry (max-width or padding) would move the key widths; the structural test would not catch a column change made outside templates.css. The 24px floor holds for any column ≥624px, far below the current 736px minimum at ≥768px viewports.

## Notes (non-blocking)

1. The bench PR body's gate accounting cited the v2/ tally; the gate supplied the app/ accounting above and appended it to the PR body before merge.
2. **Flake discrimination:** the gate's full-suite run failed 21 tests in `tests/build/slice8-hardening.test.ts` (`TypeError: fetch failed — SocketError: other side closed` against the test's own localhost server, killed mid-run under heavy cross-lane box contention) and 1 timing assertion in `tests/dom/waitlist-popup.test.tsx`. Neither file is touched by or reachable from this diff (a templates.css media block cannot affect them). Re-run in isolation at the same PR head: **both files pass, 232/232 tests, exit 0** — and PR-branch CI Verify passed the full suite end-to-end. Recorded as environment flakes, not PR defects.
3. The maker's PR summary did not state the test's red result as the brief asked; the gate reproduced the red state itself (above), so the evidence exists firsthand rather than on the maker's word.
