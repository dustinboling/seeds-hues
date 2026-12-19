# Tab bar art swap v5: realistic leather stitch plate + unified medallion set

You are working in the `seeds-hues` repo (Seed Directory, seeds.hues.flowers).
The tab bar lives entirely in the `app/` package (the Vike/React SPA). Do not
touch `v2/` code in this task (its verify runs only as the repo gate chain).

Standing approval (Dustin, 2026-12-04): running this repo's own code —
`npm ci`, builds, tests, `npm run verify` — and our documented tooling is
standing-approved. No approval prompts are needed or available; work
autonomously.

## Why — the live bar is showing the exact look Dustin rejected

On 2026-12-18 at 23:37 PST Dustin screenshotted the LIVE tab bar (the current
v4 art) and wrote: "This is not looking good." In the screenshot, the v4
double stitch renders as **two dashed gold arcs floating in the air above the
Crops disc, detached from the bar** — decoration hovering over the button,
not thread sewn into material. The stitch arcs sit in the dark green field
above the bar's panel, visually disconnected from everything.

This is the same defect he rejected on 2026-12-17, when he directed
(verbatim substance):

- The stitch must look like a **realistic stitch, like it's sewn into
  leather**.
- The center button must look **built into the bar**, with the stitch going
  **over the top like it's stitching some material around the button**.
- **One seamless stitch** all the way from the left of the screen, across the
  top of the bar, up and over the button, and over to the right side.
- The other buttons sit **below the stitch, built into the material** of the
  bar.

## The replacement artwork is already done — your job is code only

A replacement set built to that spec was painted and proofed on 2026-12-17:

- **Plate (v6):** the bar's panel now carries a procedural leather finish
  (fine grain, warm cream family kept). A deeper-tan leather **collar**
  wraps the center disc — an annulus patch of the bar's own material with an
  edge roll, contact shadow where the disc seats into it, and a shadow cast
  onto the panel — so the disc sits *in* the material instead of floating
  over a socket. The double stitch is **one continuous path per row**
  (straight run across the panel, arc over the collar, straight run on),
  each segment rendered as a shaded thread cylinder with a groove shadow
  and a needle hole at each dive point — thread lying in the material, not
  dashes printed on it. The four medallion wells are deepened so the side
  buttons read as set into the material, below the stitch lines.
- **Medallions + Crops disc (v5):** all five pieces repainted as one unified
  series under a single style pass and one identical lighting treatment for
  the lit states, exported at full resolution (medallions 264×264, disc
  444×444 — the v4 flank medallions shipped as 96×96 sources upscaled into
  their 44px slots; these do not upscale).

All ten files have been uploaded and verified live (HTTP 200, `image/webp`,
served byte sizes matching the source files exactly) under the new base:

`https://media.hues.flowers/seeds/tabbar/v5/`

| File | Bytes | Dimensions | Notes |
|---|---|---|---|
| `tab-plate.webp` | 28,756 | 1170×336 | NEW v6 leather plate (collar + sewn stitch) |
| `crops-disc.webp` | 84,624 | 444×444 | v5 unified disc |
| `tab-home.webp` | 33,686 | 264×264 | v5 medallion |
| `tab-home-lit.webp` | 31,764 | 264×264 | v5 lit state |
| `tab-varieties.webp` | 29,906 | 264×264 | v5 medallion |
| `tab-varieties-lit.webp` | 28,838 | 264×264 | v5 lit state |
| `tab-sellers.webp` | 26,118 | 264×264 | v5 medallion |
| `tab-sellers-lit.webp` | 24,928 | 264×264 | v5 lit state |
| `tab-search.webp` | 30,046 | 264×264 | v5 medallion |
| `tab-search-lit.webp` | 29,384 | 264×264 | v5 lit state |

The filename inventory is identical to the live v4 set — same names, same
roles. Do not generate, edit, or re-upload any artwork in this task.

## Geometry is LOCKED — this is an art-only swap

Nothing about layout changes. The new plate was built deterministically
against the locked v4 geometry, and the code already matches it:

- Plate canvas 1170×336 px (@3x of the 390×112 CSS plate box)
- Disc centre (585, 141) @3x, radius 111 @3x; disc `<img>` stays 74×74 CSS
- Painted medallion seats Ø54 CSS px at y=70 CSS; flank medallions stay
  44×44 CSS (`--comp-tabbar-medallion-size: 44px`, top 47px)
- All routes, match functions, lit-variant swap, Crops flourish handler,
  aria attributes, hide-on-scroll behaviour: untouched

The medallion/disc source files are higher resolution than v4's at identical
display sizes — that is intentional (no more upscaling). The existing
`max-width: none` artwork rules stay as they are.

## Exact changes

### 1. `app/src/components/TabBar.tsx`

- Line 9: `const ART_BASE = "https://media.hues.flowers/seeds/tabbar/v4";`
  → `"https://media.hues.flowers/seeds/tabbar/v5"`.
- Update the comment above it if it names the version, so it stays accurate.
- **Nothing else in this file changes.**

### 2. `app/src/design-system/tabbar.lock.json`

Coordinator check on main (2026-12-18): this file records geometry and
design-token values only — it carries **no** art-file inventory and **no**
content hashes. Confirm that finding on the tree you work on. If you find
any entry that records the art version, file inventory, or file hashes,
update it to describe the v5 set. Do **not** change any geometry value,
token value, or description of locked measurements — the geometry did not
change.

### 3. Nothing else

No other file changes: no CSS, no tokens, no other components, no pages, no
tests edited to fit. If an existing test pins the literal `v4` URL, update
that pin to `v5` and say so in the PR body — that is the only acceptable
test change.

## Acceptance checks — all required, report each in the PR body

Before changing anything, run `npm run verify` in `app/` on the starting
tree and record the result (builder accounting: starting state, final
state, test file/test counts for both).

(a) **Verify green.** After your change: `npm run verify` in `app/` passes
    in full, and the repo gate `npm run verify` in `v2/` (which chains the
    SPA verify) passes. State both final counts.
(b) **Visual SOP, with the stitch verdict stated separately.** Rendered
    screenshots of the built app at phone 390×844, iPad 768×1024, and
    desktop, tab bar visible. The phone screenshot must specifically show:
    the stitch reading as **thread sewn into the bar's material**, running
    **continuously** across the top of the bar and **up and over the center
    button's collar** with no break, the center disc seated in its collar,
    the four medallions seated in their wells below the stitch — and **no
    dashed arcs floating above the disc** (the defect in Dustin's
    2026-12-18 screenshot). State the functional verdict and the visual
    verdict separately in the PR body.
(c) **Rendered-rect measurement.** Against the rendered DOM (not the
    screenshot alone): measure the plate img, the Crops disc img, and each
    flank medallion img's rendered rect and confirm each matches the locked
    geometry (plate 390×112 CSS at the bar's box; disc 74×74; medallions
    44×44; disc centred on the plate's centre; medallion seats at the
    locked positions). Report the measured numbers.
(d) **Safari 13 banned-pattern scan.** The built CSS/JS scan for the
    standing banned patterns (`color-mix()` in shipped CSS fallbacks,
    `inset` shorthand, flex `gap`, `aspect-ratio`, `@container`,
    `@property`, and post-Safari-13 JS syntax/APIs) stays clean. (This
    change touches no CSS/JS logic, so this is a confirm-no-regression
    check — run it and report it.)
(e) **Scope.** The diff contains only the changes named above. No other
    pages, components, routes, or behaviour change; production HTML for a
    non-tab-bar page differs only in the tab bar's art URLs.

## Out of scope

- No artwork work of any kind (the set is final and already uploaded).
- No sellers-map, homepage, or crop-filter work — separate tasks.
- Do not merge or deploy by hand; the gate + watchdog + auto-deploy
  pipeline handles it.
