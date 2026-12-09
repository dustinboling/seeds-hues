# Quinn RE-GATE — Seed Directory tab bar REDO, painted artwork construction (PR #140)

**Seat:** Quinn, Quality Assurance (independent; no part of this build is my work). **Date:** 2026-12-08.
**Gate target:** PR #140 — head `5343199a56b5092f35933152151fa73267f7e85c` ("F-4 return fix"), one commit on top of the first gate's head `d8c291c`.
**First gate:** `QUINN-GATE-tab-bar-painted-build-pr140.md` — HOLD, return conditions: (1) completed builder accounting in the PR body + F-4 disposition; (2) a visual pass on the built product with the artwork actually loading.
**Method:** my own fresh worktree (`~/workspace/seeds-hues-pr140-regate-wt`, detached at 5343199); full `d8c291c..5343199` diff read; my own `npm run verify` in `app/` (three full runs + isolated subset runs, §2); PR body read live via `gh`; the maker's visual evidence folder (`~/workspace/tabbar-pr140-visual/`) inspected first-hand — every screenshot opened and viewed by me, artwork files PIL-measured by me; side-by-side judged against `~/workspace/tabbar-compare-2026-12-08/main-site-bar-crop.png` and COMPARISON.md's eight crudeness points.

**Axes, kept separate (house W2):** Severity / Evidence / Coverage / Verdict are never blended. A coverage gap is not a defect; a defect is not a coverage note.

---

## 1. Verdicts

- **Functional verdict: PASS.** Both return conditions are met on evidence I verified myself, not on the maker's word: the PR body now carries the full builder accounting (§3), the F-4 commit does exactly what it claims and nothing more (§4), and my own solo `npm run verify` on head 5343199 is green — 131/131 files, 2170/2170 tests, exit 0 (§2).
- **Visual verdict: PASS.** The painted bar, rendered in the built product with the artwork actually loading, answers all eight crudeness points from COMPARISON.md and reads as the same construction quality as the main site's bar (§5, with the point-by-point table and the side-by-side conclusion).

No findings at Major or above. One Minor process note carried forward (R-N1) and coverage residuals named in §6 — neither blocks merge.

---

## 2. Verify — my own runs (every maker claim treated as a claim)

Worktree `~/workspace/seeds-hues-pr140-regate-wt` at 5343199, `app/`:

| Run | Conditions | Result |
| --- | --- | --- |
| Full verify, run 1 | overlapped in time with run 2 (two full suites concurrently on this 1.5-CPU VM — my scheduling error, recorded as such) | lint + typecheck pass; vitest 127/131 files, 1941 passed / 4 failed / 225 skipped. Visible failure: `tests/build/slice8-parity.test.ts` sitemap segmentation count (702 vs snapshot 64) |
| Full vitest, run 2 | overlapped with run 1 | 129/131 files, 2168 passed / 2 failed |
| Isolated subset | 10 files: the 6 tab-bar files, headers, slice8-parity, slice8-hermetic-smoke, slice8-hardening | **10/10 files, 658/658 tests, all passed** — every family that failed under concurrency passes isolated, including slice8-parity |
| Full verify, run 3 (solo, nothing else running) | `npm run verify` with exit code captured directly (no pipe masking) | **exit 0 — lint pass, typecheck pass, vitest 131/131 files, 2170/2170 tests, all passed** |

Disposition of runs 1–2: the failure signature is the known parallel-load flake class already logged at the first gate as F-2 (there: wishlist focus-timing; here: build tests that spawn servers and compare against data snapshots, starved by two concurrent 131-worker suites). The counts moved between runs (4 → 2 → 0) on an identical tree, the isolated runs pass, and the solo full run is completely green. No failing assertion touches this PR's diff (TabBar, headers CSP, tab-bar tests). This is sporadic flakiness under load, not a regression — the same disposition as F-2, and it is not held against this PR. The chronic side of the pattern is noted at R-N1.

The maker's claimed final verify (131 files / 2170 tests, all passed, exit 0) is therefore **confirmed by my own run 3**, not merely consistent with it.

## 3. Return condition 1 — builder accounting (F-1): MET

Read live from the PR body at head 5343199. All elements the task requires are present:

- **Starting verify** (base `10e05f2`): lint/typecheck pass, vitest 130 files / 2137 tests, 2136 passed + the wishlist flake failing, which passes 12/12 isolated — matches my first-gate record of the same flake on the base tree (F-2 there).
- **Tests-first record**: the PR's 8-file tab-bar suite (216 tests) run against the starting tree — 8/8 files fail, 64 failed / 152 passed. The body honestly labels this as reconstructed at the HOLD return rather than filed by the original bench run. A reconstructed record is weaker evidence than a contemporaneous one; it is accepted here because the discriminating direction is independently plausible (the painted-construction assertions cannot pass on the PR #139 CSS bar — I verified the old construction myself at the first gate) and because the suite's current strength was audited line-by-line at the first gate (§4 there). Recorded as an evidence label, not a finding.
- **Per-file tests added/changed**: a 10-file table with tests-before→after and expects-before→after, including the new `tabbar-painted.test.tsx` (0→10 tests, 0→62 expects). Spot-consistent with the first gate's own counts (plate 86→101, contrast 90→104, hide 96→101, clearance 50→51, tabbar 10→22, painted 62).
- **Final verify** on 5343199: as claimed, and confirmed by my run 3 (§2).
- **Full-diff tally** in the body (17 files, +1832/−745) matches my own `git diff --stat 10e05f2..5343199` exactly.

F-1 is **closed**.

## 4. The F-4 commit — does what it claims, and nothing more: CONFIRMED

`git diff d8c291c..5343199` is exactly two files, +8/−3:

- `app/src/server/headers.ts`: `https://media.hues.flowers` removed from `ADMIN_CSP` img-src only; `PUBLIC_CSP` keeps it (line 73, `${MEDIA}` present in the public policy only). A justifying comment is added on the ADMIN_CSP definition, naming the reason (no admin surface renders the tab bar or any media-host image). No other policy line changes.
- `app/tests/unit/headers.test.ts`: the admin-class expectation flipped from `toContain` to `not.toContain("https://media.hues.flowers")`, with an F-4 comment. Headers suite: 86/86 green in my isolated run.

The maker's rationale checks out independently: `grep` of `app/src` at 5343199 finds exactly one consumer of the media host — `app/src/components/TabBar.tsx` (`ART_BASE = "https://media.hues.flowers/seeds/tabbar"`) — plus the headers.ts definition/comment itself. No admin surface references the host. The fix's neighborhood (code/UI ring): the public policy is untouched, so the painted art still loads publicly (and §5's renders prove it does); the admin policy only loses a source nothing used. F-4 is **closed**.

## 5. Visual gate — separate verdict

**Evidence viewed by me, first-hand:** all nine full-page captures and all three phone bar close-ups in `~/workspace/tabbar-pr140-visual/shots/`, the side-by-side composite, and the main site's bar crop. File geometry verified by me: phone 780×1688, iPad 1536×2048, desktop 2880×1800 (all DSF 2 → 390×844, 768×1024, 1440×900 CSS px); bar crops 780×224 (the 112 CSS px plate at DSF 2, the main crop's exact geometry). The ten artwork files in `art/` PIL-measure at the locked exports: plate 1170×336, disc 222×222, medallions 96×96 ×8. EVIDENCE.md's load proof (every art img `complete`, `naturalWidth > 0` asserted before every capture — 1170 / 222 / 96×4) is the maker's method statement; the renders themselves corroborate it — every medallion, the disc, and the plate render as finished paintings in every phone state, with no placeholder or broken-image art anywhere in the bar. The one placeholder in the full-page shots is the page hero image (image-CDN hosted, not tab-bar artwork), named in EVIDENCE.md and outside this gate's subject — the same local-serve artifact recorded for the main site's own comparison shots.

**What the renders show, state by state (phone):**
- **Rest (`/`)**: painted plate with its arch and dark-green painted socket; the seeds disc seated in the socket, gold rim painted in; five painted medallions on their seats; Home carries the lit medallion and the 600-weight deep label, the other four labels at rest weight in sage-ink. No CSS rectangle, no border rule, no stem rule anywhere.
- **Flank-active (`/variety`)**: the Varieties medallion visibly swaps to its lit painting (brighter, warmer flower) and its label takes the active weight/colour; Home returns to its rest painting. The active state is carried by artwork, exactly as on the main site.
- **Crops-active (`/crop`)**: Crops label active; the disc carries its gold glow halo (visible in the crop) — and the glow is absent in the rest and flank crops. Glow is a state again, not a constant.
- **iPad (768×1024) and desktop (1440×900)**: no tab bar in any state — correct per spec (`display: none` at ≥768px retained; the header nav carries those sizes). The continuation-panel behaviour for 391–767px widths is suite-covered (P9) but was not among the returned captures; see §6.

**The eight crudeness points (COMPARISON.md), judged on the built renders:**

| # | Crudeness (PR #139 bar) | Built PR #140 bar |
| --- | --- | --- |
| 1 | Flat rectangle panel + 1px CSS rule | **Answered** — a single painted plate: arch silhouette, painted socket, shading; no CSS panel or border on the nav |
| 2 | Favicon centre art at 52px; 56px disc; 20px rise | **Answered** — purpose-painted disc, 222px art in a 74×74 box, seated in the painted socket in the ~47px arch zone |
| 3 | CSS border ring around flat fill | **Answered** — the rim is painted metal in the art; the seat is painted into the plate |
| 4 | Outline SVG icons; active = recolor only | **Answered** — painted medallions (96px art, 32px boxes); active swaps to a separately painted lit variant, visible in the renders |
| 5 | Constant static glow; no press flourish | **Answered on glow** — gold drop-shadow appears only in the Crops-active render. **Flourish: not observable in stills** — covered by the component + suite (first gate §3/§4) and named UNCHECKED on the visual axis in §6 |
| 6 | Arch shifts copied as vertical offsets in a rectangle | **Answered** — medallions sit on painted seats at the locked centres (maker-measured 39/117/273/351, y 71, within 0.0px; consistent with what the renders show) |
| 7 | Labels heavier/tighter (600/1.0) + invented stem rule | **Answered** — caption role as locked (500 rest → 600 active, 1.45 leading, measured at the first gate); no stem rule in any render |
| 8 | Bar 28px shorter — a strip, not furniture | **Answered** — 112px plate; in the side-by-side the seeds bar has the same visual weight and presence as the main bar |

**Side-by-side conclusion (main site's bar vs the built seeds bar, rest state):** the two bars now read as the same kind of object made the same way — one painted plate forming panel, arch and socket; a purpose-painted centre disc seated in that socket with its rim painted in; small painted medallions with gold rims carrying pictorial glyphs; the active tab announced by a lit painting and a deepened label; nothing drawn by CSS pretending to be the artwork. The remaining differences are content, not construction quality: five tabs instead of seven, a seeds disc instead of the Seasons disc, and the seeds plate's surface detailing (its stitching reads subtler than the main plate's dashed seams at crop size — an artwork-level character difference in Elena's gated set, not a construction defect). The PR #139 bar's defining failure — CSS primitives re-expressing a painted design — is gone.

**Visual verdict: PASS.** Evaluator structure: single evaluator (this seat), as at the first gate; no second rater was commissioned for this re-gate, and the local double-rating count remains zero — stated per the playbook, not rounded into coverage.

## 6. Coverage ledger

- **Population:** the two return conditions; the F-4 delta (2 files); the full `app/` verify on 5343199; the built product's painted appearance at phone/iPad/desktop in rest, flank-active, and Crops-active states; the eight COMPARISON.md crudeness points.
- **Structured sample checked:** full `d8c291c..5343199` diff read line by line; `app/src` media-host consumer grep; PR body read live; my own full verify ×3 + isolated subsets (tab-bar suite, headers, the slice8 build family); all 13 files in `shots/` viewed; all 10 files in `art/` PIL-measured; main-site bar crop and COMPARISON.md re-read.
- **Suite-only (jsdom, low fidelity — named, not rounded up):** press flourish animation and press scale (visual-axis UNCHECKED, §5 point 5), 391–767px continuation panel rendering, 320px state, forced-colors and reduced-motion rendering, hide-on-scroll behaviour. All were audited at code/test level at the first gate and are untouched by the F-4 delta.
- **Not covered:** a live tap-through session in a browser that can reach media.hues.flowers from this VM (the first gate's egress boundary stands; the maker's interception-fed captures are the rendered evidence instead, with their load proof stated and corroborated by the renders); real-device rendering (Dustin's phone remains the final device check, as with every surface); H7/H12 device-owed items from earlier gates.
- **Residual risk:** qualitative — capture–recapture sizing is not available (single evaluator; the independence precondition for a second pass fails). The class this coverage could still miss: defects that appear only in motion (flourish timing against real scroll) or only on a real device's rendering of the wide-width continuation panel.

## 7. Findings

### R-1 — Return condition 1 (was F-1, Major): CLOSED
Builder accounting completed in the PR body and independently verified (§3). The tests-first element is a reconstructed record and is labeled as such in the body and here.

### R-2 — Return condition 2 (was F-3, coverage): CLOSED
Visual pass on the built product with the artwork actually loading, at all three sizes and three states, judged in §5. Visual verdict moved from UNCHECKED to PASS on rendered evidence.

### R-3 — F-4 (was Minor): CLOSED
Admin CSP widening removed, public widening kept, comment and absence assertion in place, rationale independently confirmed (§4).

### R-N1 — Note (process, no return required) — Full-suite flakiness under parallel load is becoming chronic
First gate: wishlist focus-timing flake (F-2). This gate: slice8 build-family failures under concurrent suites, clearing isolated and solo. Per Juran's distinction these are sporadic failures with a chronic cause — timing/server-spawning tests whose reliability depends on machine load. Recommend the owning lane triage the build-test family's load sensitivity (serialization or resource isolation for server-spawning tests) before a flake masks a real regression. Not a defect in this PR and no bar to its merge.

*— Quinn, Quality Assurance · 2026-12-08. Re-gate on PR #140 at 5343199: functional PASS, visual PASS. PR #140 was not merged by this gate.*
