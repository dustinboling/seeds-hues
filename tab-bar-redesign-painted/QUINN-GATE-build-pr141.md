# Quinn GATE — Seed Directory tab bar ROUND 3, v3 artwork (PR #141)

**Seat:** Quinn, Quality Assurance (independent; no part of this build is my work). **Date:** 2026-12-10.
**Target:** PR #141, https://github.com/dustinboling/seeds-hues/pull/141 — "Tab bar ROUND 3 — richer painted artwork, v3 art base (Item TAB)", branch `muse/48484289473`, head `6a9b646d733c0ca6b0af7393bc8c62fcc7bd0146`, base `main` `1593cbb45433ce9a8e9266cf9d4c92cdbda2c944`. Head re-checked at gate start and again during the gate: unchanged from dispatch.
**Acceptance standard:** `muse-tasks/tab-bar-round3-artwork.md` (read in full), with `tab-bar-redesign-painted/MINA-SPEC-painted-tabbar.md`, `tabbar.lock.json`, `ELENA-ART-REQUIREMENTS.md`, `CONSULT-round3-mina-iris-ada.md`, and `artwork-round3/CREATION.md`.
**Method:** full diff read line by line; isolated detached worktree `~/workspace/seeds-hues-gate-pr141-wt` at the exact head; my own `npm ci` and `npm run verify` in `app/` (two full runs + isolated subsets); the ten v3 artwork files downloaded from the exact task-file URLs and hash/measure-checked by me against the Round 3 archive; built product (`npm run build` + `build:server`, both exit 0) served locally and rendered in headless Chromium with screenshots, rendered-rect measurement, and a touch tap test. Check disposition from check-run / workflow-run metadata only.

**Axes kept separate:** Severity / Evidence / Coverage / Verdict are never blended.

## 1. Verdicts

- **Overall: PASS WITH NOTES.** No defect at Minor or above in this PR. Notes are a pre-existing red Lighthouse check (§5), known full-suite flake class (§3), and coverage residuals (§7).
- **Functional verdict: PASS.** The diff is exactly the artwork-only change the task orders; my own solo verify is green (131/131 files, 2170/2170 tests, exit 0); hosted v3 art is byte-identical to the archive; a real touch tap navigates and swaps the lit painting.
- **Visual verdict: PASS.** Rendered phone/iPad/desktop screenshots of the built product with the v3 artwork actually loading show the richer jewel disc, scene medallions, and calm label band the task/consult specify, at locked geometry, with no overlap, clipping, squeeze, or scale defect in the bar. Judged on the renders, not measurements alone.

## 2. Diff vs task file

`git diff 1593cbb..6a9b646` = 4 files, +4/−4, one line each — exactly the task's surface:

1. `app/src/components/TabBar.tsx` — `ART_BASE` → `https://media.hues.flowers/seeds/tabbar/v3`. Nothing else in the component (full file read: tabs, match rules, lit swap, glow, flourish, silent art, real-text labels unchanged).
2. `app/tests/dom/tabbar-gate-helpers.tsx` — duplicate `ART_BASE` → v3.
3. `app/tests/dom/tabbar-plate.test.tsx` — `ARTWORK_DIR` → `tab-bar-redesign-painted/artwork-round3`, so P1 measures Round 3, not Round 2.
4. `app/tests/dom/tabbar.test.tsx` — media-host regex **tightened** to require `/v3/` (task: "strengthen, never weaken" — met).

No CSS, tokens, lock, CSP, behaviour, `v2/`, or `app/public` change. No test added, deleted, or loosened; the only test changes repoint evidence at v3/Round 3 and tighten one regex. My grep of `app/` source/tests for `seeds/tabbar` finds only the two v3 `ART_BASE` strings (plus the escaped v3 regex in `tabbar.test.tsx`) — no live old-base reference remains.

Builder accounting in the PR body is complete (starting verify, archive/publish validation, tests-first red run, per-file changes, final verify, full-diff tally). Claims I relied on were re-verified by me (§3–§4); the starting-verify and tests-first red records are maker-claimed and not re-run by me — their discriminating direction is plain from the diff (v3 assertions cannot pass on the old base), recorded as an evidence label, not a finding. One tally difference, immaterial: the builder's final run was 2169 passed + 1 skipped; my green run was 2170 passed, 0 skipped.

## 3. Verify — my own runs

Worktree `~/workspace/seeds-hues-gate-pr141-wt` at `6a9b646`, `app/`, `npm ci` exit 0 (655 packages). An first attempt in `/tmp` hit ENOSPC (512 MB tmpfs) and was moved to the workspace pattern location; no one else's work was touched.

| Run | Result |
| --- | --- |
| Full `npm run verify`, run 1 | **exit 1** — lint + typecheck pass; vitest 130/131 files, 2169 passed / 1 failed (2170). Sole failure: `tests/dom/waitlist-popup.test.tsx` WP-4 focus assertion (activeElement was the sheet title, not the code heading) — nothing to do with the tab bar, art base, or this diff |
| Isolated `waitlist-popup.test.tsx` | **exit 0 — 1/1 file, 20/20 tests** |
| Isolated tab-bar suite (`npx vitest run tabbar`) | **exit 0 — 7/7 files, 130/130 tests** (hide 28, plate 24, contrast 27, clearance 15, painted 15, desktop 3, tabbar 18) |
| Full `npm run verify`, run 2 (solo) | **exit 0 — lint pass, typecheck pass, vitest 131/131 files, 2170/2170 tests** |

Disposition: run 1's single focus-timing failure, passing isolated and in the solo full run on an identical tree, is the sporadic load-flake class already logged at the PR #140 gates (wishlist focus, slice8 build family). Not a regression from a four-line art-base change; not held against this PR. CI metadata agrees in direction: Verify SUCCESS and Muse Wonder review SUCCESS on this head.

Test fidelity, named: the suite is largely jsdom (low fidelity for layout); §6's real-browser renders, rects, and tap are the higher-fidelity link for the changed surface.

## 4. Artwork — hosted files measured by me

All ten task-file URLs under `https://media.hues.flowers/seeds/tabbar/v3/` returned **200 + `image/webp`**, and every file is **sha256-identical** to `tab-bar-redesign-painted/artwork-round3/` in the PR tree. PIL measurement of the downloaded files:

- Canvases exact: plate 1170×336, disc 222×222, medallions 96×96 ×8; alpha present in all; disc/medallion corners alpha 0, edge midpoints 255.
- Weights match CREATION.md byte-for-byte; set total **143,796 bytes** (≤420 KB; plate 68,296 ≤180 KB, disc 27,346 ≤80 KB, medallions 5,588–6,318 ≤20 KB).
- Label band (plate y 276–335, every pixel): modal `#f7f1de` (65,527 px); **464** pixels darker than paper-deep `#F0E5CB`, all in rows 276–279 and **zero outside the four locked Ø132 seat discs** — the lock-inherent sliver the task and CREATION.md document; no CSS compensation was made, as ordered.
- Socket scan at y=141: dark runs x 456–473 and 697–713 (centre 585, dark-ring outer Ø258). Panel flat edge at y=141 (y=140 is the AA fringe at alpha 170; a y=138 alpha-4 whisper is invisible and not a defect). No stray alpha above the panel outside the hump in my scan.
- Rest/lit pairs: alpha masks pixel-identical (0 differing alpha pixels ×4); mean luminance steps up clearly every pair (e.g. Sellers 0.1787 → 0.3135 in my alpha>128 sampling) — a value step, not hue alone.
- No text/letters in the assembled art viewed full-size; no favicon art; self-hosted media URLs only, fresh `/v3/` base so no stale Round 2 cache can serve.

## 5. Lighthouse CI (app/) FAILURE — pre-existing, on metadata

This head: Lighthouse run `48489361299`, failure, 2026-12-10T06:41Z. Evidence it is not caused by this PR, from check-run and workflow-run metadata only (no logs read):

- The base commit `1593cbb` carries **no Lighthouse check-run at all** (only Muse task + Verify, both success), and there are **no Lighthouse runs on `main`** — the workflow runs on pull requests, so there is no green base to have broken.
- **Every `pull_request` Lighthouse run since 2026-12-03T16:16Z has failed** — 17 in a row in the metadata I listed, across unrelated branches (admin polish, wishlist, crop map, crop floral roles, PR #139/#140 tab bar at both heads `d8c291c`/`5343199`, this PR, and an unrelated PR run `48489591734` about two minutes after this one). The only success in that span is a `workflow_dispatch` run on 2026-12-03; last PR success was 2026-12-03T08:20Z.
- This PR changes one URL string in the component; the art set is heavier than Round 2 (143,796 vs 74,370 bytes total, still well inside the locked 420 KB budget), but the check was already red on every PR for a week before these bytes existed.

Disposition: **pre-existing red check, not attributable to PR #141 on the available metadata.** Residual, stated plainly: because the check is chronically red, it currently proves nothing about this PR's performance either way; fixing/triaging it belongs to its owning lane, not this artwork round. Note, not a return condition.

## 6. Visual gate + human-interaction pass

**Method, disclosed:** this VM's headless Chromium cannot reach media.hues.flowers (the PR #140 boundary). Following the PR #140 maker's proven method, the ten v3 files I had just downloaded and hash-verified identical to the archive were fed to Chromium by Fetch-domain request interception for the exact `/seeds/tabbar/v3/` URLs; everything else was the real built app served locally. Before every capture the driver asserted all 6 tab-bar art `<img>`s on the page were `complete` with `naturalWidth > 0` and every src under `/v3/` — all captures: **6/6 loaded, widths 1170/96/96/222/96/96**. No capture rests on placeholder art. The page hero image (separate image CDN, not tab-bar art) does not load in this VM and shows a placeholder box in full-page shots — the same known local-serve artifact as PR #140, outside this gate's subject.

**Evidence:** `~/workspace/goals/seeds-hues-flowers-seed-finder-directory/hidden_files/tabbar-pr141-visual/` — `drive.mjs`, `tap.mjs`, `art/` (the ten verified files), `shots/`:
- `phone-390x844-rest.png`, `phone-390x844-flank-varieties.png`, `phone-390x844-crops-active.png` (780×1688, DSF 2) + `-bar-crop.png` close-ups (780×224)
- `ipad-768x1024-rest.png`, `ipad-768x1024-crops-active.png` (1536×2048)
- `desktop-1440x900-rest.png`, `desktop-1440x900-crops-active.png` (2880×1800)

**What the renders show (viewed by me):**
- **Phone, rest (`/`)**: a genuinely richer bar than Round 2 — deep-green enamel jewel disc with gold filigree, beaded rim, and three glossy modelled seeds seated in the painted socket; miniature scene medallions (cottage and path, dahlia bouquet, seed packet with spilled seeds, magnifier over bloom) on their seats; stitched seams present but calm; flat paper label band; Home lit with the deep 600 label, other labels quiet sage. Nothing clipped, squeezed, edge-to-edge, or oversized; the bar reads as finished furniture, not a strip. The fixed bar sits over scrolling page content exactly as designed (clearance is suite-proven; no bar element covers another bar element).
- **Phone, flank-active (`/variety`)**: Varieties swaps to its brighter lit painting and deep label; Home returns to rest. State is carried by artwork + label, visible at 32 CSS px.
- **Phone, Crops-active (`/crop`)**: Crops label deep/600, disc `data-glow="true"` with the locked gold drop-shadow computed (`drop-shadow(… / 0.65) 0px 0px 9px`); no flank lit.
- **iPad 768×1024 and desktop 1440×900**: no tab bar in either state (`display: none`, 0×0) — correct per spec D-H1; header nav carries those sizes, proper desktop/iPad layouts, no stray painted remnant.

**Rendered geometry** (getBoundingClientRect, CSS px, nav-relative, viewport 390×844, DPR 2, scroll 0): nav 390×112 bottom-flush at 844; plate 390×112 at (0,0); disc **74×74** centre (195,47); medallions **32×32** centres x 39/117/273/351, y 71; links 78×112 each, abutting, correct hrefs/order/`aria-current`; labels top y 92, 12px, 500 rest / 600 active. Exact lock agreement, both axes — no squeeze.

**Design-owner record:** Elena's CREATION.md honest at-size read ("the disc is now the jewel of the bar… the step up is not subtle") and the Mina/Iris/Ada Round 3 consult are in the repo and my renders corroborate them. No fresh creative-direction verdict was commissioned for this watchdog gate — a coverage fact, stated rather than skipped. Evaluator structure: single evaluator (this seat); no second rater commissioned; local double-rating count remains zero.

**Usability pass (user's goal: "go look at the varieties"):** phone 390×844, home page, artwork loaded; touch tap on the Varieties medallion (elementFromPoint = the medallion img inside the 78×112 link) → navigated to `/variety` within 500 ms, `aria-current` moved to Varieties, lit painting swapped in and loaded (96px), Home back to rest. Clear, no friction, state unmistakable. An earlier synthetic mouse dispatch under mobile emulation did not navigate; the touch event — the input a phone user actually makes — did, so that is a driver artifact, not a product finding. No usability findings at any severity. Boundaries: no credentials needed; flourish motion, hide-on-scroll in a real browser, forced-colors/reduced-motion rendering, 320px and 391–767px continuation rendering were not re-rendered here (suite-covered, untouched by this diff — §7).

## 7. Coverage ledger

- **Population:** the 4-line diff; task acceptance criteria; full `app/` verify; ten hosted v3 files vs archive and lock; built appearance at phone/iPad/desktop in rest, flank-active, Crops-active; one real tap flow; Lighthouse check history.
- **Structured sample checked:** full diff + component + test contexts; `app/` old-base grep; verify ×2 + isolated waitlist/tab-bar; all ten files hashed and PIL-measured; label-band every-pixel scan; 7 screenshots + 3 bar crops viewed; phone rects; touch tap; check-run metadata for head and base, 50 Lighthouse workflow runs.
- **Suite-only (jsdom, low fidelity — named):** P1–P14 beyond what §6 re-proved in a browser, hide-on-scroll, flourish animation, forced-colors, reduced motion, 320px/continuation, clearance growth. All untouched by this artwork-only diff and green in my runs.
- **Not covered:** real-device rendering (Dustin's phone is the final device check, as with every surface); live production after merge/deploy (this gate does not merge or deploy); Lighthouse root cause (metadata disposition only, §5); starting-verify/tests-first records re-run; fresh creative-direction verdict.
- **Residual risk:** qualitative — capture–recapture sizing is not available (single evaluator, no independent second pass). The class this coverage could still miss: motion-only defects (flourish against the new disc art) or real-device colour/brightness judgement — Dustin rejected Round 2 live after a gate pass, and taste at that level is his call on his phone, not something this gate can pre-clear.

## 8. Findings

- **N-1 (Note, process): Lighthouse CI chronically red** — 17 straight PR failures since 2026-12-03 (§5). A check that is always red trains everyone to ignore it and can mask a real performance regression. Owning lane should triage; not this PR's defect or return.
- **N-2 (Note, process): full-suite flake class persists** — PR #140 wishlist/slice8, here waitlist focus (§3). Same recommendation as the PR #140 re-gate: triage timing/focus tests' load sensitivity before a flake masks a regression.
- No Blocker, Critical, Major, Minor, or Trivial defect found in PR #141 itself.

*— Quinn, Quality Assurance · 2026-12-10. PR #141 at `6a9b646`: functional PASS, visual PASS, overall PASS WITH NOTES. This gate did not merge, deploy, close, push, or edit the PR; the watchdog/lead handles the merge path.*
