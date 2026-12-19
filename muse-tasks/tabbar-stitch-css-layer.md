# Tab bar — the stitch becomes an SVG code layer (art-set v7, stitch-free plate)

## Standing approval — read first

Dustin's standing auto-approval (2026-12-04) covers running this repo's
own code — installs, builds, tests, verify suites, screenshot captures —
for this task. No per-step approval is needed or expected. Do not wait
for one.

## Why this change exists

Dustin's final decision (2026-12-19), after rejecting two painted
stitch attempts on quality grounds ("Look at the quality of the stitch
lines on the main website compared to the hideous seed directory
version. Can I have some uniform branding please??"): **"Okay perfect
an SVG that sounds like the way to go."** The stitch leaves the
artwork and becomes a code layer in the TabBar component, drawn from a
spec measured off the main site's own tab bar. The plate therefore
ships STITCH-FREE, and this PR supersedes the v6 art set (PR #167).

## The art (final — do NOT repaint or re-upload)

Art-set **v7** at `https://media.hues.flowers/seeds/tabbar/v7/`,
verified live (HTTP 200, served size = source size):

| File | Bytes | Note |
|---|---|---|
| tab-plate.webp | 17,654 | NEW — stitch-free plate (panel, seat wells, label zone only; no collar/dome, no seat bumps) |
| crops-disc.webp | 84,624 | byte-identical to the v6 set |
| tab-home.webp / tab-home-lit.webp | 33,686 / 31,764 | byte-identical |
| tab-varieties.webp / tab-varieties-lit.webp | 29,906 / 28,838 | byte-identical |
| tab-sellers.webp / tab-sellers-lit.webp | 26,118 / 24,928 | byte-identical |
| tab-search.webp / tab-search-lit.webp | 30,046 / 29,384 | byte-identical |

The plate was build-verified stitch-free: 0 thread-coloured pixels
along the stitch path zones (see acceptance (e)).

## The measured spec (from the main site's served plate artwork)

Measured at native resolution from
`https://media.hues.flowers/hues/shell/tab-plate.webp` (the main site's
own tab bar plate, 1170×336 — the identical chassis: 390×112 CSS, disc
r=111 @3x centred (585,141)). All values in @3x plate px:

- **Structure:** a DOUBLE dashed row at the bar's top edge (two
  parallel lines, twin-needle style), a DOUBLE dashed halo arc over
  the disc, and a SINGLE dashed row below the labels.
- **Top pair:** line centres y=144.5 / 150.5 against the main panel
  top y=142 → offsets +2.5 / +8.5 from the edge, spacing 6.
- **Halo:** arcs at rim +3.5 / +9 from the disc's visible rim (main:
  r=121.5 / 127 around its r=118 socket rim). Seeds disc rim is r=111,
  so the seeds arcs are **r=114.5 / r=120** from centre (585,141).
- **Seeds straights:** panel top is y=143, so the pair runs at
  **y=145.5 / y=151.5**.
- **Bottom row:** single line at **y=325.5** (10.5 above the canvas
  bottom, below the labels — same canvas, same value as the main site).
- **Dash rhythm:** dash **10 on / 3 off** (period 13) everywhere,
  arc-length-parameterised on the arcs; the twin lines' dashes are
  aligned — first dash at x=11, span to x=1159; the bottom row's first
  dash is at x=26.
- **Colour / weight:** dash core **rgb(184,147,79)** at full opacity
  (the artwork's dashes are shaded thread — light top edge
  rgb(204,170,106), deep edge rgb(165,129,63); the flat SVG stroke
  uses the measured core tone). Effective weight ≈2.6.

## The exact change

Two parts, both in `app/src/components/TabBar.tsx` plus its test pins:

### 1. ART_BASE bump

`https://media.hues.flowers/seeds/tabbar/v6` →
`https://media.hues.flowers/seeds/tabbar/v7` in TabBar.tsx, and the
matching pin in `app/tests/dom/tabbar-gate-helpers.tsx` (and
`app/tests/dom/tabbar.test.tsx` if it pins the base itself).

### 2. The SVG stitch layer

Add an inline SVG inside the plate layer of the TabBar component,
positioned exactly over the plate artwork, `pointer-events: none`,
`aria-hidden="true"`, decorative. Requirements:

- **Coordinate system:** `viewBox="0 0 1170 336"` (the plate's own
  units) and `preserveAspectRatio="none"`, sized to fill the plate box
  (100% × 100%). **Do NOT use `vector-effect="non-scaling-stroke"`** —
  the stroke MUST scale with the bar, so stitch, plate, and buttons
  share one geometry at every width (see acceptance (c)).
- **Custom properties** declared for the stitch (on the svg element or
  the nav), named as the future library tokens, and actually consumed
  by the strokes:
  - `--tabbar-stitch-color: rgb(184, 147, 79);`
  - `--tabbar-stitch-weight: 2.6;`
  - `--tabbar-stitch-dash: 10;`
  - `--tabbar-stitch-gap: 3;`
  Strokes take `stroke: var(--tabbar-stitch-color)`,
  `stroke-width: var(--tabbar-stitch-weight)`, and
  `stroke-dasharray: var(--tabbar-stitch-dash) var(--tabbar-stitch-gap)`
  (via CSS or style props — all inside TabBar.tsx; no new stylesheet
  files, no edits to shared CSS).
- **Paths** (exact path data; validated by rendering this markup in
  Chromium over the stitch-free bar — arcs pass over the disc, halo
  hugs the rim at the measured offsets):
  - `M 11 145.5 L 470.6 145.5 A 114.5 114.5 0 1 1 699.4 145.5 L 1159 145.5`
  - `M 11 151.5 L 465.5 151.5 A 120 120 0 1 1 704.5 151.5 L 1159 151.5`
  - `M 26 325.5 L 1159 325.5`
  All with `fill="none"`. Dash phase comes from the path starts
  (x=11 / x=11 / x=26), matching the artwork's alignment.
- **Safari 13 safety:** SVG `stroke-dasharray` only; plain rgb()/rgba()
  colour values; NO `color-mix()` anywhere in the stitch layer; no
  post-Safari-13 JS/CSS features.
- The layer must move with the bar as one rigid unit (it lives inside
  the nav, like the plate) and must not intercept taps, affect layout,
  focus order, or the accessibility tree.

Allowed files — the complete list:
`app/src/components/TabBar.tsx`,
`app/tests/dom/tabbar-gate-helpers.tsx`,
`app/tests/dom/tabbar.test.tsx`.
Before opening the PR, run `git diff --stat` against main and confirm
the diff contains only these files.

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
       twin dashed row at the top, double dashed halo over the disc,
       single dashed row below the labels, same gold, same rhythm;
    2. NO collar, dome, or "eyebrow" over the Crops disc;
    3. NO bumps above the bar's top edge.

(c) **Geometry + WIDTH CONSISTENCY (Dustin's question, 2026-12-19:
    "Is that going to be consistent among different widths of
    different phones?" — prove it, do not assume it).**
    Rendered-rect measurements of the disc and seat medallions against
    the lock geometry (canvas 1170×336 @3x, disc centre (585,141) @3x,
    disc radius 111 @3x, seats Ø54 CSS at y=70 CSS), PLUS the stitch
    geometry: the SVG arcs' rendered radius/offset converted back to
    plate units must equal r=114.5 / r=120 (rim +3.5 / +9).
    Then render the bar at THREE phone widths — **360, 390, and 430
    CSS px** — and verify at EACH width: (i) the stitch arc stays
    centred on the disc with the measured halo offset in plate
    coordinates; (ii) the dash rhythm keeps its proportions (dash/gap
    ratio 10:3 unchanged — the whole stitch scales, nothing is
    re-drawn per width); (iii) no clipping or drift of the stitch
    relative to the seats. Record all three widths' results in the PR
    body.

(d) **Safari 13 scan.** The built CSS/JS banned-pattern scan stays
    clean: no `color-mix()`, no `inset` shorthand, no flexbox `gap`,
    no `aspect-ratio`, no `@container`, no `@property`, and no
    post-Safari-13 JS syntax/APIs (logical assignment, `replaceAll`,
    `.at()`, `Object.hasOwn`, `structuredClone`, `Promise.any`,
    lookbehind) introduced anywhere in the built output.

(e) **Proof the stitch is code, not art.** In the PR body, show both:
    (i) the served v7 plate file contains no stitch — sample the plate
    along the stitch bands (top pair y≈143–154, bottom row y≈318–332)
    and report the thread-coloured pixel count (expected 0, as
    build-verified); (ii) the rendered DOM contains the SVG stitch
    paths (the three paths above) inside the tab bar.

(f) **SCOPE — RETURN CONDITION.** The PR diff against main contains
    ONLY the three allowed files named above. **Any other file in the
    diff fails this task and the PR will be returned.** Named
    explicitly:
    - `app/src/components/wishlist/ListsIndexPage.tsx` must NOT appear
      (PR #166's out-of-scope change is the cautionary example);
    - **nothing under `packages/`** — the lifted @hues packages are
      never edited in a consuming repo; codifying these stitch values
      as canonical library tokens is a separate follow-on, out of
      scope here;
    - no layout, geometry, lock-file, image-pipeline, or
      service-worker changes. If the change seems to need anything
      more, stop and say so in the PR body instead of expanding scope.

(g) **PR-BODY ACCOUNTING — RETURN CONDITION.** The PR body must carry
    ALL of (a)–(e) as filled-in accounting, plus the (f) scope
    confirmation, written into the body itself: both verify tallies
    each on its own line; the visual verdict (separate from
    functional) with the three phone confirmations and the three-width
    results from (c); the measured geometry values next to the lock
    values, including the stitch arc radii/offsets; the Safari 13 scan
    result; the (e) code-not-art proof; and a line stating this PR
    supersedes the v6 art set shipped in PR #167. **A body that is the
    bare workflow template, or that cites only the v2/ tally, fails
    this task and the PR will be returned.** This omission has happened
    four times (PRs #161, #163, #165, #166); do not make it five. If
    the workflow opens the PR with the generated template body, replace
    the body with the full accounting (e.g. `gh pr edit`) before
    finishing — the accounting lives in the PR body, not only in the
    run log.

## Out of scope

- No repainting or re-uploading art; the v7 set is final.
- No canonical-token work in `packages/` (separate follow-on).
- Do not merge this PR and do not deploy by hand. The gate + merge +
  auto-deploy flow owns everything after the PR opens.
