# QUINN GATE — PR #156, seeds-hues: Safari 13.1.2 rendering compatibility

- **Gate target:** https://github.com/dustinboling/seeds-hues/pull/156 — head branch `muse/50091096045`
- **Head SHA, start and end of gate:** `04c5c8ec65b4f3bef453aba049850f52d0a067af` (unchanged throughout)
- **Acceptance standard:** `muse-tasks/safari-13-compat.md` on main (read in full)
- **Bench run:** 50091096045 — PR created 2026-12-17 17:08 UTC; gate dispatched under the stall protocol after ~2h41m ungated
- **Evaluator structure:** single evaluator (Quinn). All checks below were executed locally in a clean worktree of the PR head, not taken from the workflow's accounting.
- **Merge state at gate close:** MERGED by another actor during this gate — 2026-12-17T20:39:23Z, merge commit `86215b94d49b1376aafe60a951ee675ad35a0d06`. This gate did not merge it. The F1 defect below is therefore live on main and needs a repair dispatch.

## VERDICT: FAIL (do not merge — merged by another actor mid-gate; repair required on main)

- **Functional verdict (build/tests/scan): PASS** — `npm run verify` in `v2/` (which chains lint + typecheck + tests for BOTH trees via `verify:spa`) exited 0 on the PR head in this gate's own run:
  - v2: lint ✓, typecheck ✓, 119 test files / 1,732 tests passed, including `tests/integration/safari13-compat.test.ts` (3 tests — runs the real `next build`, then scans built output).
  - app: lint ✓, typecheck ✓, 132 test files / 2,193 passed + 1 skipped, including `tests/build/safari13-compat.test.ts` (2 tests — runs the real production build, then scans `dist/client`).
  - Independent grep scan of built output (this gate, not the repo's tests): zero bare `inset:` shorthands in built CSS of either tree; zero zero-tolerance JS patterns in app `dist/client`; `.no-flex-gap` fallback rules present (182 mentions in app CSS, 111 in v2 CSS). The only `Object.hasOwn` hits in v2 built JS are 3 guarded polyfill definitions in Next runtime chunks (`Object.hasOwn||function…`, `Object.hasOwn||(Object.hasOwn=function…)`) — feature-detecting, as the v2 guard documents; not a finding.
- **Visual verdict: FAIL** — modern-browser rendering moved (F1). Desktop home rendered identically to main, but phone (390×844) and iPad (768×1024) home and phone /crop all differ from the main build: the header title truncates ("Seed Directo…") where main shows "Seed Directory" in full, and text reflows from doubled header spacing. A moved baseline is a defect under the task file ("Visual baselines must not move").
- **Gate verdict: FAIL** — F1 is a blocking defect in the shipped mechanism itself, present in both trees. Everything else in the PR (PostCSS transforms, source rewrites, regression guards) is sound and verified; the repair is small and targeted (fix the flex-gap detection so the class is added only where flex gap is genuinely missing).

---

## Findings (severity-ranked)

### F1 — Major (blocking) — flex-gap detection always engages: `.no-flex-gap` is added in EVERY browser, so the margin fallbacks also apply in modern browsers, doubling spacing and moving modern baselines

- **Evidence (directly measured, Chromium 1255 / Playwright, PR build served locally):**
  - On the PR build's home page in modern Chromium, `document.documentElement.className` is `" no-flex-gap"` after load. On the main build it is `""`.
  - The shipped detection (`app/src/pwa.ts` `buildSafari13Script()`, byte-identical logic in `v2/lib/safari13.ts`) measures a test div appended to `document.head`: `document.head.appendChild(d); var ok = d.scrollHeight === 1`. A `<head>` subtree is never laid out (`display: none`), so the measurement is always 0. Reproduced directly: the identical snippet appended to `document.head` returns scrollHeight **0**; appended to `document.body` returns **1** (correct for a gap-capable browser).
  - Consequence measured on the PR build: `.site-header-inner` computes `gap: normal 16px` (the real flex gap, active) AND its second child computes `margin-left: 16px` (the `.no-flex-gap` sibling fallback, also active) — spacing is doubled wherever a nowrap flex container carries a gap.
  - Rendered consequence (screenshots, this gate): PR phone/iPad home and PR phone /crop truncate the header title to "Seed Directo…" and reflow text vs the main build at the same viewports; main shows the full title. PR desktop home happened to render identically to main.
- **Standard violated:** task file Goal + Required approach §1 — fallbacks must engage "only where the modern feature is missing, via cascade order or `@supports`", with "ZERO change to modern-browser rendering (visual baselines must NOT move)". The class-gated margin technique is the right design; its trigger is broken, so the gate condition never holds.
- **Scope:** both trees — the snippet is duplicated (`app/src/pwa.ts`, `v2/lib/safari13.ts` line 27 carries the identical `document.head.appendChild` line). The v2 tree could not be re-measured live in this sandbox (`next start` returns 500 here for unrelated runtime-data reasons); the v2 finding rests on the identical code and the browser-invariant mechanism (a head subtree has no layout in any browser, at any execution time), labelled as such.
- **Why the repo's own guard did not catch it:** both regression tests assert the class-adding marker string exists in built HTML; neither executes the detection in a gap-capable browser and asserts the class stays OFF. The guard's CSS/JS pattern scans are unaffected and pass.
- **Repair direction (for the repair dispatch, not this gate):** run the detection against a laid-out tree (append to `document.body`, deferring to DOMContentLoaded if needed) in both snippet copies, and add a guard case that loads a built page in a gap-capable browser and asserts `<html>` does NOT carry `no-flex-gap`.

### No other findings

- Diff-vs-scope — PASS. 40 files, +2664/−61 vs origin/main; no `.github/workflows/*` change; no sandbox-residue dotfiles; no visual-baseline/snapshot files touched or regenerated.
- PostCSS transform (`app/scripts/safari13-postcss.mjs`, byte-identical copy in v2, identity asserted by the v2 guard and re-diffed in this gate) — PASS by inspection: color-mix fallbacks are inserted before the modern declaration (custom-property originals move behind `@supports (color: color-mix(…))`); inset shorthands expand 1:1 to longhands; dvh/svh/lvh get preceding vh fallbacks; individual translate/rotate/scale get `@supports not` copies folded into `transform`; flex-gap margin rules are correctly gated on `.no-flex-gap` (the gate condition is F1's subject, not the rules themselves).
- Aspect-ratio fallbacks — PASS by inspection: `@supports not (aspect-ratio: 1 / 1)` padding-frame fallbacks in `app/src/templates.css`, `app/src/variety.css`, `v2/app/globals.css`; rendered crop-card frames hold their 1:2 proportions in the PR phone /crop screenshot.
- JS source rewrites — PASS by inspection: `.at(-1)` → index access, `Object.hasOwn` → `hasOwnProperty.call`, `structuredClone` → JSON round-trip for wire-format snapshots, `??=` → explicit assignment (the `farm-summary.ts` `about === null` rewrite verified exactly equivalent — the variable is typed `URL | null` and initialized to `null`), and the RegExp lookbehind in `v2/lib/services/farm-summary.ts` replaced with a manual split verified equivalent; `farm-summary.test.ts` passes in the suite.
- Build targets — PASS: Vite builds pinned to `target: "safari13.1"` (app client + worker client), service worker lowered to es2020 with the guard scanning `sw.js` at zero tolerance, v2 browserslist pinned to `safari 13.1`.
- Safari 13 itself: the class IS added there (for the wrong reason), so the fallbacks engage and the Safari-13 rendering goal is plausibly met — but no real Safari 13.1.2 was available in this sandbox, so Safari-13 rendering is UNVERIFIED by direct observation; the FAIL rests on the modern-baseline move, which is directly measured.

---

## Coverage ledger

- Task file read in full; full PR diff read (all 40 files, including the 931-line transform and both guard tests).
- Executed locally on the PR head: `npm ci` (v2), full `npm run verify` in v2/ (exit 0; both trees' lint/typecheck/tests, both production builds inside the guard tests), independent built-output scans, baseline build of origin/main's app tree, rendered screenshots of PR and main app builds at 390×844 / 768×1024 / 1440×900 (home + /crop), computed-style measurements of the header in both builds, and a head-vs-body scrollHeight reproduction of the detection snippet.
- Not executed: a live v2 page measurement (sandbox `next start` 500, noted in F1); a real Safari 13.1.2 rendering check (no such browser in this sandbox). Neither gap softens F1, which is measured in a modern browser against the task's zero-change requirement.
- Deploy: not attempted — Seed Directory deploys are blocked on a Cloudflare credential unavailable to this environment, and the verdict is FAIL in any case.
