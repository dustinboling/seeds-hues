# Tab bar v4: double stitch over Crops + larger flank medallions

You are working in the `seeds-hues` repo (Seed Directory, seeds.hues.flowers).
The tab bar lives entirely in the `app/` package (the Vike/React SPA). Do not
touch `v2/` in this task.

Standing approval: running this repo's own code — `npm ci`, builds, tests,
`npm run verify` — is standing-approved. No approval prompts are needed or
available; work autonomously.

## Why

Two directions from Dustin (the site owner):

1. **2026-12-15, reaffirmed 2026-12-17:** replace the green arch over the
   center Crops button with a double stitch running across the top of the
   tab bar and up and over the center button.
2. **2026-12-17:** make the other four tab buttons (Home, Varieties,
   Sellers, Search — the flank medallions) larger.

## The artwork is already done — your job is code only

A new plate painting (v4) has been produced and uploaded. It is pixel-exact
against the v3 plate except: the dark-green ring/arch around the Crops disc
is gone, replaced by two dashed stitch lines (the plate's own stitch tan,
RGB 191,159,98) that run horizontally across the top of the panel and arc up
and over the disc; and the four painted medallion seats are enlarged to
Ø54 CSS px, centered on each flank column at y=70 CSS px, sized for the new
44px medallions. Plate canvas is unchanged: 1170×336 px (@3x of the
390×112 CSS plate box). The other nine artwork files are byte-identical
copies of v3.

All ten v4 files are live (verified HTTP 200) under the new base:

`https://media.hues.flowers/seeds/tabbar/v4/`

- `tab-plate.webp` (new painting)
- `crops-disc.webp`, `tab-home.webp`, `tab-home-lit.webp`,
  `tab-varieties.webp`, `tab-varieties-lit.webp`, `tab-sellers.webp`,
  `tab-sellers-lit.webp`, `tab-search.webp`, `tab-search-lit.webp`
  (unchanged from v3)

Do not generate, edit, or re-upload any artwork in this task.

## Exact changes

### 1. `app/src/components/TabBar.tsx`

- `ART_BASE`: `https://media.hues.flowers/seeds/tabbar/v3` →
  `https://media.hues.flowers/seeds/tabbar/v4`.
- The flank medallion `<img className="tabbar-medallion">`: `width={32}`
  `height={32}` → `width={44}` `height={44}`.
- Nothing else in this file changes: the disc `<img>` stays 74×74, the
  plate `<img>` stays 390×112, routes/match functions, the lit-variant swap,
  the Crops flourish handler, and aria attributes are all untouched.

### 2. `app/src/design-system/tokens.css`

- `--comp-tabbar-medallion-size: 32px` → `44px`
- `--comp-tabbar-medallion-top: 55px` → `47px`

(The `.tabbar-medallion` rule in `app/src/shell.css` reads these tokens;
no CSS rule changes are needed. If you find the values hard-coded anywhere
else, fix the hard-coding to read the token instead of adding a second
literal.)

### 3. `app/src/design-system/tokens/tokens.comp.json`

- `comp.tabbar.medallion.size` literal `"32px"` → `"44px"`
- `comp.tabbar.medallion.top` literal `"55px"` → `"47px"`, and update its
  "live" note: centre y is now 69 (was 71).

### 4. `app/src/design-system/tabbar.lock.json`

These two locked values are being changed deliberately, on Dustin's direct
instruction — this task IS the unlocking decision. Update:

- `tabbar.lock.medallion-size`: `$value` `"32px"` → `"44px"`; update its
  `$description` to record the change (44×44 flank boxes, Dustin's
  2026-12-17 direction, seats repainted at Ø54 in the v4 plate).
- `tabbar.lock.medallion-top`: `$value` `"55px"` → `"47px"`; update its
  `$description`: medallion centre y is now 69 CSS px (47 + 22); the
  medallion bottom edge lands at y=91, 1px above the locked label-top
  (92px), so the label band is not touched.

Every other lock value stays exactly as it is: disc-size 74px, disc-top
10px, plate-width 390px, plate-height 112px, column-width 78px,
label-top 92px, panel-top 47px, all shifts 0, press and flourish tokens
unchanged. Do not edit any other token in the lock file.

### 5. Tests — update every live-value expectation

Grep `app/tests/`, `app/src/`, and the design-system docs for the old
values and the old art base, and update every place that states a live
value (as opposed to a historical note — leave dated historical records
alone, and say in your summary which ones you judged historical):

- `tabbar/v3` → `tabbar/v4` (test pins of the art base URL).
- Medallion expectations `"32"` / `32×32` / `32px` / medallion-top `55px`
  → 44 / 47px. Known locations include
  `app/tests/dom/tabbar-plate.test.tsx` (the medallion width/height
  attribute assertion and the "renders locked boxes" test) — but do not
  stop there; check `tabbar-painted.test.tsx`, `tabbar.test.tsx`,
  `tabbar-contrast.test.tsx`, `tabbar-clearance.test.tsx`,
  `tabbar-hide.test.tsx`, `tabbar-desktop.test.tsx`,
  `tabbar-gate-helpers.tsx`, `shell.test.tsx`, and
  `app/tests/build/safari13-compat.test.ts` for any medallion, art-URL, or
  geometry references.
- Re-derive the clearance arithmetic honestly for the new geometry and
  update the comments/numbers to match:
  - At 390px wide: flank medallion spans its column centre ±22px
    (Varieties: x 95–139); the disc spans x 158–232; edge-to-edge
    clearance is 19px.
  - Medallion bottom = 47 + 44 = 91 < label-top 92: labels do not move.
  - At the 320px reflow (64px columns): a 44px medallion still fits its
    column; check the disc clearance arithmetic the tests record
    (disc 123–197 at 320; Varieties medallion 74–118) → 5px clearance.
    It is positive but tight — record it exactly; never weaken or delete
    an assertion to make a test pass. If a test asserts a minimum
    clearance the new geometry genuinely violates, stop and say so in
    your summary rather than relaxing the test.
- The plate test reads real image bytes/dimensions: the v4 plate is still
  1170×336, so dimension assertions stand; any assertion pinning the
  v3 URL or v3-specific pixels must move to v4.

### 6. Docs that state live values

`app/src/design-system/SWAP.md`, `app/src/design-system/CONTRAST.md`, and
`app/README.md` mention the tab bar. Update only statements of current
live values (art base version, medallion size/top) if present; leave
historical narrative intact.

## Explicitly out of scope

- No changes to the disc, plate box, labels, hide-on-scroll behaviour,
  flourish/glow, or any other component.
- No changes in `v2/`.
- No artwork work (see above — it is done and live).
- No deploys: merging deploys this repo automatically; your deliverable is
  the PR.

## Verify (required)

1. Before changing anything, run `npm run verify` in `app/` on the
   untouched tree and record the baseline (test files / tests passed).
2. After your changes: `npm run verify` in `app/` must pass in full, and
   the repo gate `npm run verify` in `v2/` (which chains the SPA verify)
   must also pass.
3. State the starting state and the final verify counts (test files and
   tests, baseline vs final) in your final summary — the workflow adds
   its own accounting to the PR body, and your summary is the builder
   accounting that accompanies it.

## Acceptance — rendered measurement, not eyeballing

The gate will re-measure, but your change must satisfy, in a real browser
render of the built app:

- At 390×844: each flank medallion's rendered rect is 44×44 with its top
  at 47px within the plate box and its centre on its column centre
  (x = 39, 117, 273, 351); the Crops disc rect is 74×74 at top 10px,
  centre x=195; the plate is 390×112. (House lesson, learned the hard
  way: measure the rendered element's rect — a screenshot alone once let
  a 25%-squeezed disc ship. `max-width: none` on the art images is what
  prevents the squeeze; it is locked and must remain.)
- No medallion rect overlaps the label band (labels start at y=92).
- Screenshots at 390×844, 768×1024, and a desktop width will be taken at
  the visual gate: the double stitch must read over the Crops disc, the
  green arch must be gone, and the four medallions must sit centred in
  their painted seats.
- Safari 13.1.2 compatibility must not regress: this change alters token
  values and one URL only — introduce no new CSS properties, no
  `color-mix`, no `inset` shorthand, no flex `gap`, nothing from the
  banned-pattern list the existing compat test scans for.
