# Tab bar — taller bar, padded medallions, the stitch as an SVG code layer (art-set v8)

## Standing approval — read first

Dustin's standing auto-approval (2026-12-04) covers running this repo's
own code — installs, builds, tests, verify suites, screenshot captures —
for this task. No per-step approval is needed or expected. Do not wait
for one.

## Why this change exists

Dustin's direct instruction (2026-12-19), after two rounds of stitch
work: **"Add more padding around the medallions. Make the tab bar
taller… deliver a final polished version."** The bar grows by a fifth
(112 → 136 CSS px), the medallions drop into the new room so the
stitch rows clear them completely, and the stitch — Dustin's settled
choice: **"Okay perfect an SVG that sounds like the way to go"** —
becomes a code layer in the TabBar component, drawn from the spec
measured off the main site's own tab bar and calibrated at pixel level
against its thread (the corrected spec; the earlier flat full-opacity
values failed visual scrutiny — see acceptance (b)).

Implement FRESH on current main. Main's TabBar has no SVG layer and
ART_BASE v6. This PR **supersedes PR #169 and PR #168** (the
old-geometry SVG attempts from run 50551766231) **and art-set v7**;
those PRs stay open until this one merges and are then closed as
superseded. Do NOT base your work on their branches.

## The art (final — do NOT repaint or re-upload)

Art-set **v8** at `https://media.hues.flowers/seeds/tabbar/v8/`,
verified live (HTTP 200, served size = source size; plate md5-verified
byte-identical after download):

| File | Bytes | Note |
|---|---|---|
| tab-plate.webp | 19,606 | NEW — taller STITCH-FREE plate, 1170×408 (panel, seat wells, label zone only; no collar/dome, no seat bumps) |
| crops-disc.webp | 84,624 | byte-identical to the v7 set |
| tab-home.webp / tab-home-lit.webp | 33,686 / 31,764 | byte-identical |
| tab-varieties.webp / tab-varieties-lit.webp | 29,906 / 28,838 | byte-identical |
| tab-sellers.webp / tab-sellers-lit.webp | 26,118 / 24,928 | byte-identical |
| tab-search.webp / tab-search-lit.webp | 30,046 / 29,384 | byte-identical |

The plate was build-verified stitch-free: 0 thread-coloured pixels in
the top stitch zone (y 144–158 @3x) and the bottom stitch zone
(y 388–406 @3x) — see acceptance (d).

## The new geometry (the spec — CSS px in the 390-wide plate box; @3x in brackets)

Plate **390 × 136** [1170×408]. All growth is below the panel top; the
disc and panel top do not move.

| element | value |
|---|---|
| panel top | 47 [143] (unchanged) |
| disc | Ø74, top 10, centre (195, 47) [centre (585,141), r 111] (unchanged) |
| stitch line A | y 47.83 [145.5] — panel top +2.5 @3x, the main site's offset |
| stitch line B | y 49.83 [151.5] — panel top +8.5 @3x, the main site's offset |
| halo arcs | r 121 / 126.5 @3x around the disc centre (≈8.9 @3x clean cream gap between the disc rim r=111 and ring 1 — the main site's band structure) |
| seat centres | x 39/117/195/273/351, **y 82** [@3x x 117/351/585/819/1053, y 246] |
| medallion img | Ø44 [132], **top 60 [180]**, bottom 104 [312] |
| label top | **110 [330]** (line box 110 → 127.4) |
| bottom stitch row | y 132.5 [397.5] — canvas bottom −10.5 @3x, the main site's offset |

Clearances this geometry buys (the point of the redesign):
stitch line B → medallion top **+10.2 CSS** of open panel (the rows run
uninterrupted above the medallions — previously the medallion tops
crossed the band and the rows passed behind them); medallion bottom →
label top **6 CSS** (previously 0); label line-box bottom → bottom
stitch row **5.1 CSS** (previously ≈0).

## The stitch spec (corrected values — do not substitute the older ones)

Measured from the main site's served plate
(`https://media.hues.flowers/hues/shell/tab-plate.webp`) and calibrated
against its thread's *rendered* appearance (the painted thread
integrates to ≈1/5 of full-strength ink — a wash with a darker core,
not a solid bar; the v8 attempt's flat full-opacity stroke read
coarse and dark and failed scrutiny):

- colour **rgb(184,147,79)**, **opacity 0.85**, stroke width **2.3**,
  dasharray **10 3** (period 13, arc-length-parameterised on the arcs;
  twin lines' dashes aligned, first dash x=11; bottom row first dash
  x=26 — the phase falls out of the path starts below).

## The exact change

### 1. ART_BASE bump — `app/src/components/TabBar.tsx`

`https://media.hues.flowers/seeds/tabbar/v6` →
`https://media.hues.flowers/seeds/tabbar/v8`, and the matching pin in
`app/tests/dom/tabbar-gate-helpers.tsx`.

### 2. Plate img attrs — TabBar.tsx

`width={390}` unchanged; `height={112}` → `height={136}`.

### 3. Geometry tokens — `app/src/design-system/tokens.css`

ONLY these three values change:

- `--comp-tabbar-plate-height: 112px` → **`136px`**
- `--comp-tabbar-medallion-top: 47px` → **`60px`**
- `--comp-tabbar-label-top: 92px` → **`110px`**

### 4. The lock — `app/src/design-system/tabbar.lock.json`

ONLY these entries change:

- `tabbar/lock/plate-height` $value → `136px`
- `tabbar/lock/medallion-top` $value → `60px`
- `tabbar/lock/label-top` $value → `110px`, and its $description's fit
  math updated to the new band: the 12px caption at line-height 1.45
  (17.4px) fits: 110 + 17.4 = 127.4 ≤ 136; the WCAG 1.4.12 override
  (1.5 × 12px = 18px) also fits: 110 + 18 = 128 ≤ 136.

### 5. Shell reservation fallback — `app/src/shell.css`

ONLY the two `--tabbar-h` fallback values change:
`calc(var(--tabbar-h, 112px) + 28px + env(safe-area-inset-bottom))` →
`calc(var(--tabbar-h, 136px) + 28px + env(safe-area-inset-bottom))`
(scroll-padding-bottom and the footer padding-bottom). `--tabbar-h`
itself is measured from the live nav at runtime by useHideTabBar and
follows the new height on its own — **do not touch useHideTabBar.ts**;
the hide travel `translateY(calc(100% + 40px))` is relative to the box
and needs no change.

### 6. The SVG stitch layer — TabBar.tsx

Add an inline SVG inside `.tabbar-plate`, after the plate `<img>`, so
it stacks ABOVE the plate art and BELOW the `.tabbar-tabs` layer
(layer order: plate → stitch → buttons — the order the corrected
proofs validated; in that order the rows run continuously across the
panel and disappear only behind the button images themselves).
`pointer-events: none`, `aria-hidden="true"`, decorative.

- **Coordinate system:** `viewBox="0 0 1170 408"` (the plate's own
  units) and `preserveAspectRatio="none"`, sized to fill the plate box
  (100% × 100%). **Do NOT use `vector-effect="non-scaling-stroke"`** —
  the stroke MUST scale with the bar, so stitch, plate, and buttons
  share one geometry at every width (see acceptance (c)).
- **Custom properties** declared for the stitch (on the svg element or
  the nav), named as the future library tokens, and actually consumed
  by the strokes:
  - `--tabbar-stitch-color: rgb(184, 147, 79);`
  - `--tabbar-stitch-opacity: 0.85;`
  - `--tabbar-stitch-weight: 2.3;`
  - `--tabbar-stitch-dash: 10;`
  - `--tabbar-stitch-gap: 3;`
  Strokes take `stroke: var(--tabbar-stitch-color)`,
  `stroke-opacity: var(--tabbar-stitch-opacity)`,
  `stroke-width: var(--tabbar-stitch-weight)`, and
  `stroke-dasharray: var(--tabbar-stitch-dash) var(--tabbar-stitch-gap)`
  (via CSS or style props — all inside TabBar.tsx; no new stylesheet
  files, no edits to shared CSS beyond items 3–5).
- **Paths** (exact path data; validated by rendering this markup in
  Chromium over the v9 plate — arcs pass over the disc with the cream
  gap, twin rows clear the medallions, bottom row clears the labels):
  - `M 11 145.5 L 464.1 145.5 A 121 121 0 1 1 705.9 145.5 L 1159 145.5`
  - `M 11 151.5 L 458.9 151.5 A 126.5 126.5 0 1 1 711.1 151.5 L 1159 151.5`
  - `M 26 397.5 L 1159 397.5`
  All with `fill="none"`.
- **Safari 13 safety:** SVG `stroke-dasharray` only; plain rgb()/rgba()
  values; NO `color-mix()` anywhere in the stitch layer; no
  post-Safari-13 JS/CSS features.
- The layer moves with the bar as one rigid unit (it lives inside the
  nav, like the plate) and must not intercept taps, affect layout,
  focus order, or the accessibility tree.

### 7. Test pins — `app/tests/dom/`

- `tabbar-gate-helpers.tsx`: `ART_BASE` → v8; `PAINT.plateHeight` →
  136; `PAINT.medallionTop` → 60; `LABEL_TOP` → 110; `BAR_A_H` → 136;
  `CLEARANCE_FORMULA` fallback → 136px.
- `tabbar.test.tsx` (~line 89) asserts
  `expect(nav.querySelector("svg"), "no inline SVG icons in the bar").toBeNull()`.
  The stitch layer IS an inline SVG — **rework this assertion, do not
  delete it and do not dodge it**: its intent is "no SVG *icons* in
  the bar". Scope it so the decorative stitch layer (aria-hidden, the
  three stitch paths) is the only permitted svg, and any other svg
  still fails. A PR that simply removes the assertion fails this task.
- The other tabbar gate tests (`tabbar-plate`, `tabbar-painted`,
  `tabbar-clearance`, `tabbar-hide`, `tabbar-desktop`,
  `tabbar-contrast`) change ONLY where they pin the values above
  (plate height 136, medallion top 60, label top 110, ART_BASE v8,
  plate 1170×408).

Allowed files — the complete list:
`app/src/components/TabBar.tsx`,
`app/src/design-system/tokens.css` (only the three values in item 3),
`app/src/design-system/tabbar.lock.json` (only item 4),
`app/src/shell.css` (only the two fallbacks in item 5),
`app/tests/dom/tabbar-gate-helpers.tsx`,
`app/tests/dom/tabbar.test.tsx`,
`app/tests/dom/tabbar-plate.test.tsx`,
`app/tests/dom/tabbar-painted.test.tsx`,
`app/tests/dom/tabbar-clearance.test.tsx`,
`app/tests/dom/tabbar-hide.test.tsx`,
`app/tests/dom/tabbar-desktop.test.tsx`,
`app/tests/dom/tabbar-contrast.test.tsx`.
Before opening the PR, run `git diff --stat` against main and confirm
the diff contains only these files, and within tokens.css / shell.css /
tabbar.lock.json only the named values.

## Acceptance checks (ALL required)

(a) **Verify green in BOTH suites, tallies stated separately.**
    `npm run verify` in `app/` exits 0 AND `npm run verify` in `v2/`
    exits 0. Report each suite's tally (test files / tests) as its own
    line in the PR body.

(b) **Visual SOP — visual verdict stated separately from the
    functional verdict.** Rendered screenshots of the built app at
    390×844, 768×1024, and desktop, tab bar visible in each. The phone
    screenshot is judged SIDE-BY-SIDE against the main site's tab bar
    at the same scale, and the PR body must explicitly confirm:
    1. the stitch reads as the same branding as the main site's bar —
       twin dashed row at the top, double dashed halo over the disc
       with a visible cream gap at the rim, single dashed row below
       the labels, same gold, same rhythm, same washed weight (NOT
       the coarse full-opacity read that failed scrutiny);
    2. the twin rows run UNINTERRUPTED above the medallions — open
       panel between line B and every medallion top, no row passing
       behind a medallion;
    3. NO collar, dome, or "eyebrow" over the Crops disc;
    4. NO bumps above the bar's top edge;
    5. labels clear the medallions above them and the bottom stitch
       row below them;
    6. page content is not covered by the taller bar — scroll and
       footer clearance follow the 136px height in both bar states.

(c) **Geometry + WIDTH CONSISTENCY (Dustin's question, 2026-12-19:
    "Is that going to be consistent among different widths of
    different phones?" — prove it, do not assume it).**
    Rendered-rect measurements against the NEW spec: plate box
    390×136 CSS; disc centre (195, 47) CSS, radius 37; medallions Ø44
    at top 60 (centre y 82); labels' top edge at 110; the SVG arcs'
    rendered radius/offset converted back to plate units must equal
    r=121 / 126.5 (disc rim +≈10 / +15.5, i.e. the ≈8.9 @3x cream gap
    to ring 1); the bottom row at plate y=397.5.
    Then render the bar at THREE phone widths — **360, 390, and 430
    CSS px** — and verify at EACH width: (i) the stitch arc stays
    centred on the disc with the measured halo offset in plate
    coordinates; (ii) the dash rhythm keeps its proportions (dash/gap
    ratio 10:3 unchanged — the whole stitch scales, nothing is
    re-drawn per width); (iii) no clipping or drift of the stitch
    relative to the seats. Record all three widths' results in the PR
    body.

(d) **Proof the stitch is code, not art.** In the PR body, show both:
    (i) the served v8 plate file contains no stitch — sample the plate
    along the stitch zones (top y 144–158 @3x, bottom y 388–406 @3x)
    with a warm-gold thread mask and report the pixel count (expected
    0, as build-verified); (ii) the rendered DOM contains the SVG
    stitch paths (the three paths above) inside the tab bar, stacked
    above the plate art and below the tab buttons.

(e) **Safari 13 scan.** The built CSS/JS banned-pattern scan stays
    clean: no `color-mix()`, no `inset` shorthand, no flexbox `gap`,
    no `aspect-ratio`, no `@container`, no `@property`, and no
    post-Safari-13 JS syntax/APIs (logical assignment, `replaceAll`,
    `.at()`, `Object.hasOwn`, `structuredClone`, `Promise.any`,
    lookbehind) introduced anywhere in the built output.

(f) **SCOPE — RETURN CONDITION.** The PR diff against main contains
    ONLY the allowed files named above, with tokens.css / shell.css /
    tabbar.lock.json limited to the named values. **Any other file —
    or any other value in those files — in the diff fails this task
    and the PR will be returned.** Named explicitly:
    - `app/src/components/wishlist/ListsIndexPage.tsx` must NOT appear
      (PR #166's out-of-scope change is the cautionary example);
    - `app/src/components/useHideTabBar.ts` must NOT appear (the
      reservation is measured at runtime; item 5 is the whole change);
    - **nothing under `packages/`** — the lifted @hues packages are
      never edited in a consuming repo; codifying these stitch values
      as canonical library tokens is a separate follow-on, out of
      scope here;
    - no image-pipeline, service-worker, or routing changes. If the
      change seems to need anything more, stop and say so in the PR
      body instead of expanding scope.

(g) **PR-BODY ACCOUNTING — RETURN CONDITION.** The PR body must carry
    ALL of (a)–(e) as filled-in accounting, plus the (f) scope
    confirmation, written into the body itself: both verify tallies
    each on its own line; the visual verdict (separate from
    functional) with the six phone confirmations and the three-width
    results from (c); the measured geometry values next to the spec
    values, including the stitch arc radii/offsets; the (d)
    code-not-art proof; the Safari 13 scan result; and a line stating
    this PR supersedes PR #169, PR #168, and art-set v7. **A body that
    is the bare workflow template, or that cites only the v2/ tally,
    fails this task and the PR will be returned.** This omission has
    happened four times (PRs #161, #163, #165, #166); do not make it
    five. If the workflow opens the PR with the generated template
    body, replace the body with the full accounting (e.g. `gh pr
    edit`) before finishing — the accounting lives in the PR body, not
    only in the run log.

## Out of scope

- No repainting or re-uploading art; the v8 set is final.
- No behaviour changes: hide-on-scroll, the Crops gold glow, the press
  flourish, and the lit-medallion swaps work exactly as before — only
  geometry tokens, the art base, and the stitch layer change.
- No canonical-token work in `packages/` (separate follow-on).
- Do not merge this PR and do not deploy by hand. The gate + merge +
  auto-deploy flow owns everything after the PR opens.
