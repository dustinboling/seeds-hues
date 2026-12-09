# Quinn gate — Seed Directory tab bar REDO, painted artwork construction (Item TAB)

**Seat:** Quinn, Quality Assurance (independent; no part of this build is my work). **Date:** 2026-12-08.
**Gate target:** PR #140 — `muse/48222917916` at head `d8c291c269c15843466bcd960470f63b0bd1b4e9`, "Tab bar REDO — painted artwork construction (Item TAB, supersedes PR #139's material)". Workflow run 48222917916 (completed, success).
**Brief:** `muse-tasks/tab-bar-painted-build.md` (on main). **Governing design set:** `tab-bar-redesign-painted/MINA-SPEC-painted-tabbar.md` (governs), `tab-bar-redesign-painted/tabbar.lock.json` (every value LOCKED), `tab-bar-redesign-painted/ELENA-ART-REQUIREMENTS.md`, `tab-bar-redesign-painted/artwork/CREATION.md`.
**Method:** isolated worktree of the PR branch (`~/workspace/seeds-hues-pr140-gate-wt`, main tree untouched); full three-dot diff read line by line (17 files, +1827/−745, all in `app/`); my own `npm run verify` in `app/` on the PR tree; tab-bar test subset re-run separately; artwork files fetched from `media.hues.flowers` and measured with PIL; locally built PR app (`npm run build`, exit 0) served locally and driven in headless Chromium via CDP at 390×844, deviceScaleFactor 2, with DOM rect measurements in CSS pixels.

**Axes, kept separate (house W2):** Severity = defect impact on the governing scale. Evidence = directly observed / measured / inferred / maker-claimed, labeled per item. Coverage = ledger in §7. Verdict = §1. A coverage gap is never priced as a defect, and a defect is never laundered into a coverage note.

---

## 1. Verdict: **HOLD** (do not merge)

- **Functional verdict: HOLD** — one Major finding (F-1). The code construction itself is faithful to the spec (§3, §4) and the task's named verify is green on the PR tree on my second full run (§2); the hold is on the task's own acceptance accounting, which is absent from the PR as shipped.
- **Visual verdict: UNCHECKED** — the painted appearance of the built product could not be rendered in this environment (§6). Under the standing visual-gate rule (2026-12-08), a user-facing surface whose visual pass could not run is not declarable finished, and functional verification alone does not pass it. UNCHECKED is a coverage state, not a defect finding against the maker.

**Return conditions** (the maker fixes, this seat re-gates):
1. PR body completed with the builder accounting the task requires: starting verify output, tests added/changed, and the final **`app/`** verify output (F-1). The admin-class CSP widening may be justified in the same body edit (F-4, Minor).
2. Visual pass on the built product with the artwork actually loading — rendered screenshots at phone (390×844), iPad (768×1024), and desktop, covering rest, a flank-active route, and the Crops-active route — attached as gate evidence on the re-gate (F-3, coverage).

---

## 2. Verify — my own runs (the PR body's claim treated as a claim)

The task names the verify: "`npm run verify` must be green in `app/` (lint + typecheck + vitest). The workflow's v2 gate stays green because v2 is untouched."

The PR body's only verify evidence is the workflow gate tally — **131 files / 2170 tests from `v2/`**. The bench workflow (`muse-code.yml`) gates on `v2/` only, by its own header; it never runs the `app/` verify. The workflow's v2 claim is therefore not evidence about this PR's surface at all: the PR touches no `v2/` file (§3).

My runs on the PR tree (`d8c291c`), worktree `~/workspace/seeds-hues-pr140-gate-wt`:

| Component | Result |
| --- | --- |
| app lint (`eslint .`) | pass (verify chain reached the test step) |
| app typecheck (`tsc --noEmit` + `tsconfig.sw.json`) | pass (same) |
| app vitest, full run 1 | **130/131 files, 2169/2170 tests, 1 failed** — exit 1. Failure: `tests/dom/wishlist-save-picker.test.tsx` › "ADA trap: Tab cycles inside the panel…" — `expected 'Save to a list' to be 'Save Lonely Bloom'` (focus/heading timing assertion) |
| app vitest, tab-bar subset (10 files: all tabbar-*.test, headers, css-coverage, tokens-css) | **10 files / 222 tests, all passed** — exit 0 |
| wishlist-save-picker isolated re-runs | PR tree: 1 run failed a *different* test in the same file (focus-return assertion), then **3/3 passed (12/12)**. Base (main) tree: **3/3 passed (12/12)** isolated |
| app production build (`npm run build`) | pass, exit 0 (10 HTML documents pre-rendered; PWA proof passed) |
| app vitest, full run 2 (same tree, unmodified) | **131/131 files, 2170/2170 tests, all passed — exit 0** |

Disposition of run 1's failure (F-2, now a note, §8): the failing file tests the wishlist save picker — no code path in this PR's diff touches it (the diff is TabBar, its hook constants, tokens, shell.css tab-bar section, headers CSP, and tab-bar tests). Two different focus-timing assertions in the same file failed on two different runs, isolated runs pass on both trees, and a second full run of the identical tree is fully green: the signature of a flaky test under full-suite parallel load (131 workers), not of a regression this PR introduces. The task's verify bar is therefore **met on the evidence** (run 2), and the flake is logged for its owning lane under F-2 rather than held against this PR.

## 3. Scope audit (diff vs task)

- **All 17 files are in `app/`; `v2/` is untouched.** ✓ Task: build surface is `app/` only.
- **`app/src/design-system/tabbar.lock.json` is byte-identical** to `tab-bar-redesign-painted/tabbar.lock.json` (diff exit 0). ✓ Task item 4.
- **TabBar.tsx** rebuilt to spec §4: plate layer (`tab-plate.webp` img) + tabs layer; flank medallions swap to `-lit` paintings when active; Crops is the disc img with `data-glow` when active and the §6.3 press flourish (component-side `reducedMotion` gate, rAF re-arm on re-press); art imgs `alt=""` / `aria-hidden="true"`, labels real text; active matching is PR #139's unchanged (Home `/`; Varieties `/variety…`; Crops `/crop…` or `/series…`; Sellers `/seller…` or `/state…`; Search `/search…`) from Vike page context. Deleted with the old construction: `.tabbar-content`, `.tabbar-slot`, `.tabbar-stem`, the disc's span wrapper, the SVG icon imports. ✓ Task item 1. No artwork copied into `app/public`; no favicon used; component references the ten `media.hues.flowers/seeds/tabbar/` URLs exactly. ✓
- **shell.css** tab-bar section rewritten to spec §5: every dimension reads a `--comp-tabbar-*` token; nav has no background and no border (measured §5); plate layer top-anchored, full-height, with the always-rendered §8.4 continuation panel (`::after` from panel-top, panel token, panel-line border); labels in-flow via the link's `padding-top`; press `scale` on the standalone property; `seeds-flourish` keyframes on standalone `rotate`/`scale`; forced-colors rules per §8.5; `display: none` at ≥768px retained. Clearance formulas re-derived to the 112px fallback (`--tabbar-h, 112px`) in both `scroll-padding-bottom` and footer padding. ✓ Task item 2.
- **useHideTabBar.ts**: behaviours untouched; only the two geometry constants re-derive — `BAR_A_H` 64 → 112, `PLATE_RISE_PX` 20 → 0 — plus comment examples updated to the re-derived zone arithmetic. Hide travel token `calc(100% + 40px)` unchanged. ✓ Task item 3.
- **Tokens**: the lock's values enter at the source mirror `tokens/tokens.comp.json`; the generated `tokens.css` carries every §9 property with the lock's values (plate 390×112, panel-top 47, disc 74/top 10, medallion 32/top 55, label-top 92, column 78, shifts 0, press 0.92/150ms/ease, flourish 780ms/ease/swell 1.08, label face/size/leading/tracking/weights, label colours bound to `sys.color.text-muted` / `sys.color.text-strong`, disc glow, panel/panel-line, disc/medallion max-width `none`). Retired PR #139 bar tokens (`-background`, `-border`, `-text`, `-active-text`) have no remaining bar use; `-dot` is retained only for the admin tab dot, as before. The token freshness test passes (§2 subset). ✓ Task item 4.
- **Desktop header untouched** — no header markup or CSS in the diff beyond the shared CSP file (F-4). ✓ Task item 5.
- **One out-of-list change:** `app/src/server/headers.ts` (see F-4).

## 4. Test audit (tests as code)

- The spec §10 list is present at strength: carried-over AH/H/D-H assertions re-derived (clearance 140 + 2S form, top-zone numbers) and new P1–P14 artwork assertions distributed across `tabbar-plate.test.tsx` (P1, P2, P4, P6, P8, P11, P12), `tabbar-contrast.test.tsx` (P3, P5, P7, P9, P10, P11), and the new `tabbar-painted.test.tsx` (P7 component half, P9, P13, P14). Assertion counts rose in every adapted file (plate 86→101 `expect(`, contrast 90→104, hide 96→101, clearance 50→51, tabbar 10→22) plus 62 in the new painted file — strengthened, not weakened, on the counts and on my read of the rewritten assertions. The jsdom halves are honestly labeled in the test files themselves ("Quinn's gate re-measures real rects… in a browser") — low-fidelity evidence, priced as such in §5/§6.
- **Tests-first record: absent.** The task requires writing the discriminating tests before implementing and recording them failing against the PR #139 bar. No such record exists in the PR body or the single commit (`d8c291c`, no body). Part of F-1.

## 5. Human-interaction / browser pass (partial, declared)

**Flow taken:** "Open the Seed Directory home page on a phone and use the bottom tab bar" — locally built PR app served locally, headless Chromium, viewport 390×844 CSS px, deviceScaleFactor 2 (screenshot 780×1688 device px), route `/`. The session measured the rendered bar in the DOM (CSS-pixel rects, `getBoundingClientRect()`):

- nav rect 390×112 at viewport bottom; computed `background-color: rgba(0,0,0,0)`, `border-top-width: 0px` — P3's no-CSS-drawn-panel check, measured.
- plate img rect 390×112; disc rect 74×74 at plate-relative (158, 10), centre **(195, 47)**; medallion rects 32×32 at plate-relative top 55, centres x **39 / 117 / 273 / 351**, centre y **71** — P2 and P6 pass at 390 within 0.0px (tolerance ±0.5px). Computed `max-width: none` on disc and all medallions — the squeeze defence (§5.4) is in the cascade, not only in tokens.
- On `/`: Home medallion src is `tab-home-lit.webp`, the other three flanks carry rest files, Home link carries `aria-current="page"` and no other link does — P4/P14's home case, measured in the rendered DOM.
- Labels: 12px; Home weight 600, colour `rgb(35,54,43)` (#23362b, active token); the other four weight 500, colour `rgb(78,93,71)` (#4e5d47, inactive token); every label top at plate-relative 92px, line box 17.39px (1.45 × 12) — P11 pass. `scroll-padding-bottom` computed **140px** = 112 + 28 at S=0 — AH1's Bar A clearance, measured.
- Link rects 78×112 ×5, abutting, in order — P12 pass (WCAG 2.2 SC 2.5.8 floor 24×24 and the 44px house floor both exceeded).

**Stop point (named, not skipped):** every artwork `<img>` reported `naturalWidth 0` in this browser — the VM's headless Chromium cannot reach `media.hues.flowers` (egress requires a proxy this Chrome build refuses: `ERR_NO_SUPPORTED_PROXIES`; a host-resolver remap to a local HTTPS mirror produced no loads). The painted pixels therefore never rendered in my session. Tap-through navigation, the `/crop` glow state in-browser, 320px and ≥768px rendered states, forced-colors and reduced-motion emulation, and all screenshots of the painted bar are **unchecked** here (see §6); they are covered only by the jsdom suite (§4) and the artwork-file evidence (§6). No usability finding is raised from this partial pass; none is cleared by it either.

## 6. Visual gate

- **Visual verdict: UNCHECKED** (see §5 stop point). No rendered screenshot of the painted bar in the built product exists in this gate's evidence: the PR carries none, and my own captures show the bar's geometry with broken-image placeholders because the art cannot load in this VM's browser. Under the 2026-12-08 rule this surface cannot be called finished on the functional evidence, however complete that evidence is.
- **Artwork-file evidence (partial, artwork level only — directly measured):** all ten files at `https://media.hues.flowers/seeds/tabbar/` return HTTP 200; PIL-measured canvases are exactly the locked exports — plate 1170×336, disc 222×222, all eight medallions 96×96 (P1's file half passes); every media file is **byte-identical** (md5) to the corresponding file in `tab-bar-redesign-painted/artwork/` on main, so the published set is Elena's gated set, not a substitute. Elena's `CREATION.md` measured geometry (panel top y=140/141, socket centre x=585, seat centres within AA of lock) and her assembled proofs (`proofs/proof-rest.png`, `proof-phone-mock.png`, viewed by me) show the assembled bar reading as designed — disc seated in its socket, medallions on their seats, labels on the 92px line, no overlap of content by the disc (the PR #139 N-V1 overlap is designed out: nothing rises above the nav's box). This is the artwork's evidence, from the art seat's own proofs; it is not a rendering of PR #140's built product and is not rounded up into one.
- **Design-owner verdict:** Mina's spec (§12) explicitly leaves the built product — P1–P14 against the live render, including rendered screenshots at phone/iPad/desktop — to this gate. No separate creative-direction visual verdict on the built PR exists. Absence recorded as a coverage fact.

## 7. Coverage ledger

- **Population:** the task's 5 change items + hard rules; spec §10 (AH1–AH9, H1–H6, H8–H11, H13–H19, D-H1, D-H2 as re-derived; P1–P14); the full 17-file diff; the rendered product at phone size.
- **Structured sample checked:** full diff read; lock byte-comparison; token values vs lock (all §9 properties); my own full `app/` verify (run 1) + tab-bar subset + isolated flake investigation on PR and base trees; production build; CDP DOM measurement pass at 390×844 DSF 2 on `/` (P2, P3, P4-home, P6, P11, P12, AH1-Bar A); artwork files measured at file level (P1 file half); Elena's proofs and CREATION.md read.
- **Suite-only (jsdom, low fidelity — named, not rounded up):** AH2/AH5 growth and hide mechanics, H-series scroll behaviours, P4's non-home routes, P5 glow discipline, P7 press/flourish sampling, P8 rigid-unit hide, P9 wide continuation, P10 forced colors, P13 spacing overrides, P14 prerender for `/crop`, `/variety/…`, `/series/…`, `/state/…`, D-H1 desktop absence, D-H2 dwell.
- **Not covered:** painted appearance of the built product at any size (§6); rendered states at 320px, 391–767px, 768px+; in-browser `/crop` glow and flourish; H7 iOS rubber-band and H12 real on-screen keyboard (device-owed, as at the PR #139 gate); a second rater (none commissioned; severities are single-evaluator, this seat).
- **Residual risk:** qualitative — capture–recapture sizing is not available (single evaluator, single pass; the independence precondition fails). The class this coverage could still miss: defects that only appear when the painted pixels actually render against the code's geometry (art/code misregistration invisible to rect measurement of the img boxes, painted-seat drift inside the plate file beyond CREATION.md's sampled rows), and real-device scroll physics.

## 8. Findings

### F-1 — Major — Builder accounting fails the task's hard requirements; the PR's only verify evidence is for the wrong tree
- **Evidence:** directly observed. PR body, "Gate" section: blank ("_Quinn's gate verdict + record file are appended here before merge_"). Build accounting cites only: "Gate: `npm run verify` in `v2/` passed in the workflow" with the v2 tally (131 files / 2170 tests). The task requires: "`npm run verify` must be green in `app/`", and "Builder accounting in the PR body: starting verify output, tests added/changed, final verify output — as with every bench run on this repo." None of the three accounting elements for `app/` exists; the tests-first failing record (§4) is also absent. The workflow's v2 gate is green-by-construction here — the PR touches no v2 file — so the shipped evidence certifies a tree the PR did not change and says nothing about the tree it did.
- **Standard violated:** the task file's Tests-first and Hard-rules sections (the acceptance criteria for this build); Crosby — conformance to requirements is the quality bar, and the accounting is one of the requirements.
- **Severity reasoning:** Major, not Blocker — the underlying code passes my own tab-bar checks (§3–§5); what is missing is the build's own evidence chain, and the lead cannot merge on a gate section that is blank plus a tally for another tree.

### F-2 — Note (flake, dispositioned; not held against this PR) — `wishlist-save-picker` focus-timing flake observed during the gate's verify runs
- **Evidence:** directly observed, §2: full run 1 exited 1 on a focus/heading assertion in `tests/dom/wishlist-save-picker.test.tsx`; one isolated re-run failed a different assertion in the same file; three further isolated runs passed on the PR tree, three on base, and full run 2 on the identical PR tree passed 2170/2170.
- **Disposition:** flaky test under parallel load, pre-existing, unrelated to this diff. Per ISTQB flakiness discipline it is a defect class of its own — it is logged here for the wishlist lane to triage with an owner (a retry/quarantine is a triage state, not a fix), and it does not block this PR, whose named verify is green on run 2's evidence.

### F-3 — Coverage (not a defect) — Visual pass on the built product could not run
- Stated in §5/§6 with its boundary and owner: the re-gate's visual pass, in an environment whose browser can load `media.hues.flowers`, with screenshots at 390×844, 768×1024, and desktop attached. Until then the visual verdict stays UNCHECKED and the surface is not declarable finished (2026-12-08 visual-gate rule).

### F-4 — Minor — Admin CSP widened to the media host without a stated reason
- **Evidence:** directly observed in the diff: `headers.ts` adds `https://media.hues.flowers` to `img-src` in both `PUBLIC_CSP` and `ADMIN_CSP`. The public widening is a necessary enabling change (without it the browser would block the painted art the task mandates) and its test was updated to match. The task's change list does not mention headers at all, and no admin surface renders the tab bar, so the admin-class widening is an unexplained broadening of a security policy.
- **Standard violated:** scope discipline (the task's What-changes list) and OWASP review practice — a CSP allowlist addition states its reason or does not ship. **Severity:** Minor — the host is first-party and image-only; the fix is one sentence of justification or one line removed.

### Notes (no return required)
- N-1: The workflow file's stale header ("The live app is the Next.js app in `v2/`; the root `app/` is a legacy static site") is why the bench gate keeps certifying the wrong tree for `app/` tasks. Process observation for the lead, third occurrence pattern (accounting shaped by the harness, not the task) — recommend the workflow gate learn to run the verify the task file names.
- N-2: `comp.tabbar.dot` remains in the token mirror for the admin tab dot while §9 lists `-dot` among retired bar tokens; the bar itself makes no use of it (verified in shell.css), so this is the recorded PR #139 convention, not drift.

*— Quinn, Quality Assurance · 2026-12-08. Gate on PR #140 as specified; verdict HOLD (functional HOLD on F-1; visual UNCHECKED, F-3). PR #140 was not merged by this gate.*
