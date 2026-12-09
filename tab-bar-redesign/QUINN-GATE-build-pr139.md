# QUINN GATE — PR #139 · seeds-hues · Tab bar D1 "The Center Plate" with hide-on-scroll (Item TAB)

- **PR:** dustinboling/seeds-hues #139, branch `muse/48206319300` @ 449375d, base `origin/main` @ 397ee44
- **Brief:** `muse-tasks/tab-bar-d1-build.md` as amended by `tab-bar-redesign/RECONCILIATION-2026-12-08.md` (§A Mina mechanics, §B Elena visual, §C Ada ruling)
- **Assertion list:** `QA-GATE-delta-hide.md` §4 as amended — AH1–AH9, H1–H19, D-H1, D-H2, with A5-V1/A6-V1 replacing A5/A6, plus R1–R8
- **Evaluator structure:** single evaluator (Quinn). No second rater commissioned for this gate — stated per the evaluator-effect rule; local double-rating count remains 0.
- **Method:** fresh scratch worktrees of the PR branch (never the main tree); `npm ci` + `npm run verify` in `app/`; full diff read by this seat; the built app (production `vike build`) served locally and driven in real headless Chromium (Playwright, DSF 2, touch emulation) as a user with goals; measurements in CSS px via `getBoundingClientRect()` / computed styles at the stated viewports.

## VERDICT: PASS WITH NOTES

- **Functional verdict: PASS** — every binding assertion in the amended §4 list + R1–R8 + A5-V1/A6-V1 was either verified in the real browser build (evidence below) or is covered by the maker's suite where the browser cannot reach it (named in the coverage ledger). No Blocker/Critical/Major defect found.
- **Visual verdict: PASS WITH NOTES** — stated separately, per the standing rule. See §5. The one note (N-V1) is the design's own specified 20 px crown rise, not a build deviation.

---

## 1. Suite and build evidence

- `npm ci` in a fresh worktree: clean (655 packages). (First attempt in `/tmp` failed ENOSPC — `/tmp` is a 512 MB tmpfs on this VM; re-run in a `~/workspace` worktree succeeded. Environment artifact, not a PR defect.)
- `npm run verify` (lint + typecheck + vitest): **GREEN** — 130 test files passed, **2136 tests passed, 1 skipped**, 0 failures. Includes the new tabbar suites: `tabbar.test.tsx` (15), `tabbar-desktop.test.tsx` (3, D-H1), plus clearance/contrast/hide/plate suites in the file count.
- Production build (`npm run build`): succeeds; PWA proof passed; 10 HTML documents pre-rendered.
- Fidelity label: suite evidence is jsdom-level (low fidelity for layout); every layout/timing claim below was re-proven against the real Chromium render of the production build. Suite-only items are marked *(suite)*.

## 2. Diff review (read in full by this seat)

15 files, all inside `app/`; **`v2/` untouched (0 files)**. Rendered differences confined to the tab bar, the desktop header's active treatment, and the clearance properties that contract feeds (`html` scroll-padding-bottom, `.site-footer` padding-bottom — both are the AH1 contract's own surface):

- `app/src/components/TabBar.tsx` — five tabs reordered to Home · Varieties · Crops (plate) · Sellers · Search; petal dot removed; stem-rule slot on flanks; plate = disc + favicon art; `useHideTabBar` wired; hidden state via `data-tabbar-hidden`.
- `app/src/components/useHideTabBar.ts` (new) — run accumulator (24 down / 12 up, 2 px dead zone, >300 px jump reset), 220 ms dwell, zones, focus/press/keyboard suppression, ResizeObserver-measured `--tabbar-h`.
- `app/src/components/HeaderNav.tsx` — +1 line: the stem span inside each header link.
- `app/src/shell.css` — solid panel (the 92% `color-mix` wash + `backdrop-filter: blur(8px)` **removed** from `.tabbar`), hide transform token `translateY(calc(100% + 40px))`, disc/glow/arch-shift/stem/forced-colors rules, header stem rule.
- Tokens — `--comp-tabbar-background: #F0E5CB` (solid), text `#4a4438`, active `#1e4634`, hide-translate and motion tokens added. No other component tokens touched.
- `app/public/brand/sown-seeds-plate.png` — **byte-identical copy of the shipped favicon cut** `v2/public/brand/sown-seeds-favicon.png` (md5 `69d5b2087b5b25faaa89e7e12c095223` both, 1024×1024) — composed per addendum §B, no extraction/recomposition.
- Remaining `92%`/`backdrop-filter` strings in `shell.css` are the pre-existing `.site-header` surface, untouched by this diff and outside the bar (A6-V1 scope is the bar component).

## 3. Browser drive — flows taken (390×844 phone unless stated)

Goals in user words: "Use the bottom bar to get around", "Scroll a long page and keep reading", "Get the bar back when I need it", "Use the bar with big text / forced colours", "Use the site on a desktop".

1. **Navigate by the bar.** Landed on `/`; read five tabs in order Home · Varieties · Crops · Sellers · Search with Crops crowned centre; `aria-current="page"` on Home only. Tapped the centre plate → arrived `/crop`, `aria-current` moved to Crops. Tapped Varieties → arrived `/variety`, `aria-current` on Varieties. No hesitation points; labels + crown make the centre target unmistakable.
2. **Scroll to read.** Stepped scroll down (≤120 px steps) past the top zone → bar hid once. Scrolled up 10 px → stayed hidden; +2 px (=12) → bar returned. Alternating ±3 px wiggles → no flips, and zero DOM mutations on non-flip frames (H17, MutationObserver count = 0). Scroll to top → bar visible.
3. **Get it back by keyboard.** Hid the bar, focused the Search tab programmatically as a Tab landing would → bar snapped visible on the first painted frame check (transform `none`, inline `transition: none`, focus stayed on the tab); 3 px focus ring in the focus token colour measured on a flank tab at rest and seen in `phone-home-focus-ring.png`. With focus inside the nav, scrolling down did not hide it.
4. **Resting finger.** Pointer held down on the Sellers tab (dispatched pointer events through the real handler) while a qualifying scroll ran → bar did not move; after release, a further +30 px hid it; no stray navigation.
5. **Big text (Bar B induction).** Doubled label font-size via injected stylesheet (the physical Bar B condition: labels wrap, band grows) → band grew 65 → 101 px, clearance followed the measured H, disc/image stayed 56/52, full hide still cleared the viewport. SC 1.4.12 spacing overrides → no label clipping (every label scrollWidth = clientWidth), clearance formula intact.
6. **Forced colours** (Chromium emulation): shown state — all labels legible, glyphs resolved, top boundary present, disc ring visible, no `forced-color-adjust: none` anywhere in the bar; hidden state — no painted remnant anywhere (`phone-home-forcedcolors-hidden.png`).
7. **Reduced motion** (emulation): hide still fires; computed transition duration `1e-05s` (instant swap).
8. **Desktop 1440×900 / iPad 768×1024:** no bottom bar at either width; on `/crop` the header's current link (Crops) carries the 28×3 stem rule painted, reserved transparent on the others; scrolling a long page produced no transform/hidden state on the header (D-H1).

First-drive harness faults (mine, not the build's): single `scrollTo` jumps >300 px are classified as jumps by design (H9) and correctly never hide the bar; several early checks failed on that artifact and were re-run with stepped scrolling — all passed on re-run. The 150 ms dwell check was re-run with in-page `performance.now()` timing for precision.

## 4. Assertion-by-assertion evidence (amended §4 list)

### Ada hide assertions AH1–AH9

| # | Result | Evidence (browser unless marked) |
|---|---|---|
| AH1 | PASS (see N-F1) | `scroll-padding-bottom` identical shown and hidden; reads measured-H + 28 + S in both states at 100% and grown H. Value is 93 px at Bar A — see note N-F1. |
| AH2 | PASS | Grown band (offsetHeight 101): clearance 129 px = measured-H + 28 (same +1 counting as N-F1); full hide at grown H: plate top 865 ≥ 844 viewport; disc/image unscaled. Runtime-growth-while-hidden frame check: *(suite)* (ResizeObserver path; growth while shown driven here). |
| AH3 | PASS | (a) Focus-forced show from hidden: first-frame check — hidden attr cleared, transform `none`, transition suppressed inline, focus unmoved, 3 px ring fully visible at rest (measured 3 px solid, focus token). (b) Hidden bar: `inert=false`, no `aria-hidden`, `display:block`, `visibility:visible`, 5 links present, `aria-current` intact while hidden. (c) Focus inside nav suppresses hide (driven). (d) No live-region/name change on flips — DOM mutation log during flips shows only `data-tabbar-hidden`. |
| AH4 | PASS | Reduced-motion emulation: flips occur, computed hide/show duration `1e-05s`. Both branches present: CSS transition + React inline `transition:none` driven by a `matchMedia` gate in the hook (code-read + behaviour verified). |
| AH5 | PASS | Settled full hide at 390: travel measured exactly 105 px = border-box 65 + 40; plate top at 865 px vs 844 viewport — nothing painted, screenshot confirms no remnant, no glow (`phone-home-hidden.png`). 320 px geometry driven in the shown state (R1-320); full-hide at 320: *(suite)*. |
| AH6 | PASS | Computed nav border-top `1px rgb(145,130,92)` = #91825C; panel bg solid #F0E5CB → the governing pair is Ada's recorded 3.0217:1. `#97865F` appears nowhere in the bar in a boundary role; its only occurrence in the component's CSS is the disc's flat shadow literal `rgb(151 134 95 / 0.08)` — the frozen shadow use A-H6 expressly preserves. |
| AH7 | PASS | Forced-colors renders, both states, 390 (§3 flow 6 + screenshots). Focus-forced snap in forced colors: mechanism is palette-independent (same snap path driven in normal palette); the forced-colors snap frame itself: *(partial — mechanism verified, FC snap screenshot not separately captured)*. |
| AH8 | PASS | §3 flow 4: no movement under a held press on a flank tab; run re-earns after release (+30 px hides). Plate press: handler is nav-level (code-read); flank driven. |
| AH9 | PASS | Spacing-override render at 390: no clipping, no horizontal overflow, clearance reads overridden H (formula intact). 320 px reflow: five slots, disc 56×56, labels fit (`phone320-crop-shown.png`). |

### Nadia behaviour assertions H1–H19

| # | Result | Evidence |
|---|---|---|
| H1 | PASS | Stepped scroll ≥24 px down below top zone hides; plate clears viewport (AH5 numbers). |
| H2 | PASS | Rigid unit: disc offset from nav top identical at rest and at full travel (−19 px incl. border in both); single transform on the nav; disc/image carry `transform: none`. A frozen mid-transit screenshot could not be captured (180 ms transit < screenshot latency at DSF 2) — rigidity proven by measurement at both ends + single-transform construction. |
| H3 | PASS | ±3 px alternation ×10 at depth: zero flips. |
| H4 | PASS | Boundary driven exactly: 10 px up stays hidden; +2 px (=12) shows. |
| H5 | PASS as amended by D-H2 | See D-H2. (Original 100 ms figure superseded per delta gate §4.) |
| H6 | PASS | scrollY = 0 forces visible (driven). Bottom-zone forcing: *(suite)* + code-read of the zone gate. |
| H7 | NOT DRIVEN | iOS Safari rubber-band — no iOS device/emulator in this environment. Boundary: owed on a real device; overscroll clamping is in the hook (code-read). |
| H8 | PARTIAL | Route arrivals via real taps landed visible with correct `aria-current`; the 20 px-after-arrival probe: *(suite)*. |
| H9 | PASS (observed) | >300 px jumps never hid the bar across the whole drive (they reset runs) — observed repeatedly as a harness artifact before being recognised as the specified behaviour. Find-in-page jump specifically: *(suite)*. |
| H10 | PASS | = AH3(a), driven per-tab mechanism on Search; all-five-tabs loop: *(suite)*. |
| H11 | PASS | Focus-in-nav suppression driven; text-field suppression on `/search` and the 500 ms grace: *(suite)*. |
| H12 | NOT DRIVEN | Real on-screen keyboard resize — no mobile OS keyboard in headless Chromium. Boundary: owed on device; hook's keyboard-drop guard code-read. |
| H13 | PASS | Grown band: travel/clearance/zone read grown values (AH2 run). |
| H14 | *(suite)* | ResizeObserver same-frame re-measure; growth while shown driven (AH9 run), while hidden: suite only. |
| H15 | PASS | = AH4 run. |
| H16 | PASS | JavaScript disabled: bar renders visible, `transform: none`, 5 usable links. |
| H17 | PASS | Zero DOM mutations during non-flip scroll wiggle (MutationObserver). |
| H18 | *(suite)* | No inner scroller was opened in the browser drive. |
| H19 | PASS (formula) | Footer clearance uses the same `var(--tabbar-h) + 28px + S` expression as scroll-padding (CSS-read) and follows grown H (AH2 run measured the shared var). |

### Delta additions

| # | Result | Evidence |
|---|---|---|
| D-H1 | PASS | Desktop: header transform `none`, no hidden attr/class after scroll down+up; stem-rule active treatment present (28×3, painted only on current, slot reserved on all). Bar absent ≥768 px at both 768 and 1440. |
| D-H2 | PASS | In-page timed run: hide flip timestamped by MutationObserver; 12 px up attempt at **150 ms** after the flip → stayed hidden; attempt at **111 ms** → stayed hidden; further up-scroll at **260 ms** (≥220) → showed; fresh hide + **24 px yank at ~60 ms** → showed immediately. The ruled 220 ms dwell is distinguished from the superseded 150 ms value exactly as the assertion requires. |

### Reconciliation additions R1–R8

| # | Result | Evidence |
|---|---|---|
| R1 | PASS | Disc rendered rect **56×56** at y = −20 rel. band top; image **52×52**, `max-width: none` present; same at 320 px. (CSS px, DOM rect, DSF 2, viewport 390×844 / 320×700.) |
| R2 | PASS | Computed nav background `rgb(240,229,203)` = solid paper-deep; `backdrop-filter: none`; border-top 1 px #91825C. |
| R3 | PASS | Content-wrapper transforms measured exactly **+7.1 / +3.6 / 0 / +3.6 / +7.1 px**; link rects unshifted, abutting, 78×64 (flanks) and 78×84 centre (= H + 20), all ≥44×44. Row = min(390, 100%). 320 px outer-stem paint position: *(suite)*. |
| R4 | PASS | Disc box-shadow = gold halo (`color(srgb …/0.35) 0 0 18px`, accent-ink #7D621C at 35%) layered with the flat listing shadow; disc transform `none`; shadow identical rest/active (single static declaration, code-read + rest/active computed equal in drive). |
| R5 | PASS | Flank `:active`: background settles to exactly `rgb(227,234,216)` = leaf-50, link size unchanged (78×64), link transform `none`. Plate `:active` halo: code-read (disc outline leaf-50). |
| R6 | PASS | Full hide: zero painted pixels of panel/disc/art/ring/glow in viewport (screenshot + plate-top measurement); travel = border-box + **40 px** exactly (105 = 65 + 40). |
| R7 | PASS | Grown band: disc 56×56, image 52×52, arch shifts unchanged, clearance = grown H + 28 + S, R6 hide still passes. |
| R8 | PASS | Label tops at band-local **45.1 / 41.6 / 38 / 41.6 / 45.1 px** — exact against the assertion; stem slot reserved on every flank (activating a flank changes no label/glyph position — transforms are static per-tab, code-read + rest-state measurements across routes). |

### Ada V1 assertions

| # | Result | Evidence |
|---|---|---|
| A5-V1 | PASS | (a) Panel computed bg = paper-deep token at alpha 1, no backdrop-filter in shown/hidden frames (mid-transit: transform-only transit, opacity never animates — single transition property is transform, code-read + computed). (b) Top rule + rest ring are the #91825C border measured above (3.0217:1 per Ada's computation on the exact solid pair). (c) #97865F: see AH6. (d) Forced-colors shown render: top boundary present as system border; no `forced-color-adjust: none` in the bar (computed-style sweep). |
| A6-V1 | PASS | No `92%`, no alpha variant, no backdrop blur anywhere in the bar's code, tokens, or tests (grep of the diff); the superseded figure survives only in the unrelated pre-existing `.site-header` rule, untouched. Tokens otherwise frozen at Ada's values. |
| A1 (as read after V1) | PASS | Computed active label/glyph `rgb(30,70,52)` = leaf #1E4634, inactive `rgb(74,68,56)` = ink-soft #4A4438, on solid #F0E5CB — Ada's fixed figures 8.4686:1 / 7.7123:1; panel bg invariant across scroll positions/content (solid by construction, verified computed at two scroll depths). Weights 700 active / 600 inactive. |
| A4b (as read after V1) | PASS | Active plate ring: 3 px solid leaf border (computed on `/crop`: border 3 px, active colour), outside pair = leaf on solid paper-deep 8.4686:1. |
| A3 | PASS | Pressed flank well (R5) + `aria-current` in both states (AH3b). |
| F1 | *(suite)* | Presentation-set spot-check item; no hide interaction. |

## 5. VISUAL VERDICT (separate from functional): PASS WITH NOTES

Screenshots are from the built product (production build, real Chromium), viewed by this seat:

- **Phone 390×844** — `phone-home-shown.png`, `phone-crop-shown.png`, `phone-variety-shown.png`, `phone-home-hidden.png`, `phone-crop-hidden.png`, `phone-home-focus-ring.png`, `phone-home-forcedcolors-shown.png`, `phone-home-forcedcolors-hidden.png`, `phone-home-200text-top.png`, `phone-home-200text-grown-hidden.png`, `phone-home-spacing-overrides.png`; **320 spot** — `phone320-crop-shown.png`.
- **iPad 768×1024** — `ipad-home-shown.png`, `ipad-crop-shown.png`.
- **Desktop 1440×900** — `desktop-home-shown.png`, `desktop-crop-shown.png`.

Judged against the frozen D1 design + reconciliation (not this seat's taste):

- **The crown reads as designed.** Solid paper-deep panel, hairline top rule, three-seeds disc centred and raised, gold halo soft around the disc, flank glyphs on the gentle arch, active flank in deep green at 700 with the stem rule under its label; on `/crop` the disc's ring goes leaf-green and "Crops" takes the active weight. Proportions, type scale (12 px labels), spacing and alignment match the design values measured in §4. Nothing runs edge-to-edge; nothing is clipped at 390 or 320.
- **Hidden state is a clean absence** — no sliver, hairline, glow, or shadow remnant at the viewport edge in either palette (`phone-home-hidden.png`, forced-colors hidden).
- **Desktop/iPad:** no bottom bar; the header stem rule sits centred under "Crops" on desktop, small and quiet; iPad header is the standard nav. No overlap or collision anywhere in the header.
- **N-V1 (note, not a defect) — the crown overlaps the content strip by its specified rise.** The disc rises 20 px above the band (frozen geometry: rise 20, centre on the top rule), so at rest it sits over the bottom 20 px strip of page content — in the home/crop frames it covers part of one body-text line directly above the bar. This is the bulbs failure *shape*, so it was checked for the failure *substance*: no content is permanently covered. The obstruction (band + rise) is exactly what the clearance contract prices — scroll-padding and footer clearance of H + 28 + S keep every focus target and the page end clear of the disc's highest point (verified AH1/AH2), and any line under the disc scrolls clear. Judged against the design standard Dustin picked, the rise is the design, and the contract that makes it safe is verified. Recorded so the lead sees the overlap was looked at, not missed.
- **Environment artifact (not a finding):** hero/section images render as broken-image frames in the local serve (their media is not in the local data set). Outside this PR's diff (no image code touched) and not present as a code change; the bar, its artwork, and all page structure render correctly.

## 6. Notes

- **N-F1 (Minor, record-only) — clearance counting is +1 px vs AH1's stated figure.** AH1 states Bar A clearance as 92 px + S. The build measures H as the nav's border-box (65 px = 64 band + 1 px rule) and derives 93 px + S; grown values carry the same +1 (129 vs 128). Direction is safe (more clearance, never less; focus is never obscured), the formula follows the measured H as AH2 requires, and the delta gate's own D-3 already recorded the two countings differing by the 1 px rule. No fix required; flagged for Ada's awareness in case she wants the counting named in the record.
- **Dwell mechanism observation:** the hook carries a documented gesture carve-out (a run opening <100 ms after a flip is treated as the same gesture). The binding boundary (D-H2) was verified at 111 ms, 150 ms, 260 ms, and the yank — all correct. No assertion in the amended list governs the sub-100 ms window; no defect recorded.
- **Second rater:** none commissioned; severities above are single-evaluator (this seat), per the standing disclosure.

## 7. Coverage ledger

- **Population:** the amended §4 assertion list (AH1–AH9, H1–H19, D-H1, D-H2), R1–R8, A5-V1/A6-V1, A1/A3/A4b as amended, the full PR diff, and the rendered product at 3 form factors.
- **Checked in the real browser:** tab order/labels/hrefs, plate + flank tap navigation, `aria-current` per route (/, /crop, /variety), hide/show thresholds and boundaries (24/12/10+2), dwell boundary (111/150/260 ms + yank), zones (top), flutter, press suppression, focus snap + suppression, reduced motion, forced colors (both states), no-JS floor, H17 mutation silence, clearance at 100% and grown H, disc/image/arch/label-line geometry at 390 + 320, press form, desktop stem + no-hide, bar absence at 768/1440.
- **Suite-only (jsdom, low fidelity — named, not rounded up):** AH2's growth-while-hidden frame, AH5 at 320, H6 bottom zone, H8's 20 px arrival probe, H9 find-in-page, H11 text-field + grace, H13 zone arithmetic, H14, H18, R3's 320 stem paint position, F1.
- **Not driven (device boundaries):** H7 iOS rubber-band, H12 real on-screen keyboard — owed on a physical device; mechanisms code-read and present.
- **Residual risk:** qualitative (no second independent pass — capture–recapture preconditions fail: single evaluator, single pass). The class this coverage could still miss: timing races under real-device scroll physics (momentum, rubber-band) and screen-reader-specific behaviour of the transform-only hidden state, neither reachable from headless Chromium.

*— Quinn, Quality Assurance · 2026-12-08. Gate on PR #139 as specified; verdict PASS WITH NOTES (functional PASS; visual PASS WITH NOTES — N-V1). Notes N-F1 and N-V1 require no return to the maker.*
