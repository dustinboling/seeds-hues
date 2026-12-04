# Crop page — interactive painted USA state-flower map hero

**Outcome (one lane):** `/crop` gains a painted state-flower map hero — one gouache illustration of the USA in a single inline SVG, each state's shape clipping its own flower from ONE registered raster — with a persistent botanical caption bar, a Northeast inset at ≈1.64×, and an A–Z list supplement. Selecting a state names its flower; the 13 states whose flower is a directory crop lead to that crop's page. Everything below the hero on `/crop` (count line, Common/Latin pills, sticky A–Z bar, letter groups, cards) keeps working exactly as today. No other page changes.

**Design set (the requirements — this brief is self-contained because the design folder is not in git; where this brief and the design set ever disagree, this brief's Addendum-A-amended numbers govern):** UX spec (Nadia) + Addendum A, Mechanics spec (Mina), Visual spec (Elena), mapping table (Elena), painting delivery record (Elena). Key amended numbers: Northeast inset frame **x 748–956, y 96–404** (viewBox units), magnification **≈1.64×** (NOT ~3×); veil **0.15**; pressed shade **0.30**.

**Environment:** the live app is the Vike SPA in `app/` (NOT `v2/`). The workflow installs dependencies in `v2/` only — run `npm ci` in `app/` yourself first, and run the app gate yourself: `npm run verify` in `app/` (lint + typecheck + full vitest) plus `npm run build` in `app/`, both green on the final tree. The workflow's own `v2/` verify must also stay green (you will not touch `v2/` except the one manifest line in §2).

---

## 1. Placement and page structure (exact)

In `app/src/components/crop/CropIndex.tsx`, the rendered order becomes:

1. Breadcrumbs (unchanged)
2. H1 "Crops" (unchanged text — do not rename)
3. **Intro line (new, verbatim):** "Every state flower, painted. Tap a state to meet its flower — where it grows as a seed crop here, the flower takes you to its crop page."
4. **The hero (new):** `<h2>` "State flowers of the United States" → figure (the SVG map) → caption bar → A–Z disclosure (`<details>`, summary "All state flowers, A–Z"), in that DOM order.
5. Count line (existing — displaced below the hero, wording and `aria-live="polite"` behaviour unchanged)
6. Common/Latin pills, Latin note, sticky A–Z bar, letter groups (all unchanged; the hero is NOT inside the sticky containment wrapper, does not stick, does not scrollspy)

There is **no `<ThemeArt>` component rendered on `/crop`** and no second hero. At 390 px wide, figure + caption fit in roughly one viewport height; at 320 px nothing scrolls sideways and the caption never clips. The figure's box is fully reserved before the artwork loads (SVG `width`/`height` + aspect-ratio from the 960×600 viewBox) — hero CLS contribution is 0.

## 2. The artwork asset (already hosted — wire it, never hotlink)

- The final master (2880×1800 PNG, 51/51 flowers species-verified) is **already uploaded** to R2 bucket `seeds-hues-images` at key **`theme/state-flower-map.png`** (coordinator, 2026-12-03; byte-exact SHA-256 `ba5b5014f28f38d6bca78b0834448f0e09a60b5cde347b203f332232bbf72a41` vs the local master; the width-1200 q80 transformation serves 200 + image/webp at **142,050 bytes** — under the 200 KB ceiling).
- Stored path: **`/theme/state-flower-map.webp`**, resolved through `app/src/lib/images.ts` `imageUrl()` only — never a raw URL. Register the PNG-twin mapping: add `"/theme/state-flower-map.webp": "theme/state-flower-map.png"` to `IMAGE_KEYS` in `v2/lib/images-data.ts` (alphabetical position among the `/theme/` entries), then run `node app/scripts/sync-image-keys.mjs` to regenerate `app/src/lib/images-data.ts` (the path must land in `PNG_TWIN_PATHS`). The image-manifest test must pass with the new entry.
- Register the asset in `app/src/components/ThemeArt.tsx`'s `ART` table as a new entry `"state-flower-map": { src: "/theme/state-flower-map.webp", wide: null, width: 1200, height: 750 }` (asset registration; the `<ThemeArt>` component itself is not rendered on `/crop` — §1).
- The hero's SVG `<image>` elements and the caption swatch both use `imageUrl("/theme/state-flower-map.webp", { width: 1200 })` — ONE URL, one network request, one decode shared by all 51+9 image references and the swatch (same URL = same cache entry). No other artwork requests. Served hero media ≤ 200 KB is a hard budget (§9).

## 3. Geometry — build-time generator (Mina M§2)

- New script **`state-shapes/make_map.py`** (Python, follows the `make_states.py` precedent). Source: `state-shapes/us-states.json` (Census GeoJSON, lon/lat). Puerto Rico is dropped; DC is kept. Output: committed **`app/src/lib/state-map-geometry.json`**, imported server-side ONLY (never by any client component — test B-3).
- Projection — **composite Albers Equal-Area Conic**, implemented in the script (no library vendored): CONUS parallels 29.5°N / 45.5°N, central meridian −96°, origin latitude 23°N; Alaska own Albers (parallels 55° / 65°, meridian −154°), scaled ×0.35, translated lower-left; Hawaii own Albers (parallels 8° / 18°, meridian −157°), translated beside Alaska. **Antimeridian trap:** Alaska longitudes run to −188.9° — unwrap (`lon < −180 → lon + 360`) before projecting, or a line streaks across the map (test B-1 pins Alaska's bbox inside its allotted box).
- Canvas viewBox `0 0 960 600`. Fit boxes: CONUS x 12–948, y 10–470; Alaska x 16–272, y 472–592; Hawaii x 288–404, y 472–592. Northeast inset frame x 748–956, y 96–404 (the generator derives the inset window from the nine entries' actual bounding box at ≈1.64× inside that frame).
- Simplification: Douglas–Peucker in projected units, tolerance **1.2**; coordinates rounded to 1 decimal; island filter drops polygons < 0.4% of the state's largest polygon area (keeps Hawaii's islands, Michigan's peninsulas; Hawaii stays ONE feature/control). Per entry emit: `d` (path string), `cx`/`cy` (visual centroid = area centroid of the largest polygon; Michigan = Lower Peninsula), `bbox`, `hitW` (main instance, §6), plus a top-level `inset` object (frame rect, nested viewBox, per-entry inset hit widths, leader-line path) from the SAME run, plus the neighbor table (§5) and per-entry entrance column band `--col` (centroid x in 20 west→east bands). Path-data ceiling: **≤ 24 KB raw** total (prototype measured 19,793 raw / 7,256 gz at tolerance 1.2 — if a run exceeds the ceiling, raise tolerance to 1.5 and re-run; never hand-edit generated paths). The generator prints a byte report + a per-entry rendered-target table at 390 px on every run. The committed JSON is regenerated, never edited.
- State codes/names/slugs come from the existing single source `app/src/lib/states.ts` — the generator and the mapping module both key off it; neither invents a second state list.
- The generator also emits the outline underlay (`state-shapes/map-underlay.svg` + a 2880×1800 PNG render) — the painting was painted over an underlay built with this same construction; the underlay is a build artifact for the record, not shipped to the client.

## 4. The mapping module — `app/src/data/state-flowers.ts` (Mina M§8)

Hand-maintained TypeScript module, server-side import only, typed exactly per M§8.1 (`StateFlowerEntry`: `code`, `flowerCommonName`, `flowerLatin`, `emblemQualifier`, `tier`, `cropSlug`, `cropLatin`, `tier2Justification`; `STATE_FLOWERS` = 51 rows alphabetical by state name). Transcribe the table in §11 of this brief EXACTLY — flower names, Latin names, tiers, slugs, justifications. Derived strings are composed at render time, never stored: caption eyebrow = state name (+ ` · STATE FLORAL EMBLEM` qualifier for Maine only); caption main = `flowerCommonName`; caption action (linked) = `View the {crop commonName} crop →` with the crop's common name looked up from the live crop list by slug; caption action (non-linked) = `Not grown as a seed crop in this directory.` Accessible names per §7.

**Build-time validation** in `app/pages/crop/index/+data.ts` (extend it to also return `mapData`: entries joined with geometry, validated). A violation throws an `Error` naming the code and rule — a build failure, never a shipped bad link:

1. Exactly 51 rows; codes unique; every code exists in `lib/states.ts`; no `PR`.
2. `tier ∈ {1,2}` ⇔ `cropSlug` non-null; `tier = 2` ⇒ `tier2Justification` non-empty; `tier = null` ⇒ `cropSlug` and `cropLatin` both null.
3. Every `cropSlug` exists in the live crop list already loaded by `loadCropIndexData` (no extra request).
4. Tier 1 sanity: `flowerLatin` genus matches `cropLatin` genus.
5. Geometry join: every row's code exists in `state-map-geometry.json` and vice versa.

Both the prerendered Common mode and the SSR `?sort=latin` mode serve the identical hero from the same payload.

## 5. Component — `app/src/components/crop/StateFlowerMap.tsx` + `crop-map.css`

New hero component beside `CropIndex.tsx`; page-scoped CSS in new **`app/src/components/crop/crop-map.css`**, imported by `app/pages/crop/index/+Page.tsx` (house precedent: `variety.css`, `wishlist.css`). Hand-written CSS, no Tailwind, colors only via existing tokens (`--comp-focus-ring` for the ring core; paper/ink tokens from `tokens.css`) — no new raw color values, no new tokens. `CropIndex.tsx` gains no hero logic beyond rendering `<StateFlowerMap>` with the `mapData` prop (and `+Page.tsx` passes it through from `useData`).

### 5.1 Server-rendered floor (complete before any JS — UX §7)

- `<h2>` "State flowers of the United States" (plate-title treatment or visually hidden).
- `<figure>` with ONE inline `<svg>` (`role="group"`, `aria-label="Map of the United States — select a state to see its state flower"`), viewBox `0 0 960 600`, containing all 51 entries painted (per-state groups, §5.2), Alaska/Hawaii in placed positions, the Northeast inset (§6), leader lines as static paths.
- **Controls in alphabetical DOM order by state name** — with the M§5.3 ruling: the nine inset entries' semantic controls live inside the inset's nested SVG (DOM: the 42 main controls alphabetically, then the inset's nine alphabetically). Linked entry = genuine `<a href="/crop/<slug>">` with the §7 accessible name (`aria-label` on the anchor — the single name source; NO `<title>` children anywhere). Non-linked entry = `<g role="button">` with the §7 name, `tabindex="-1"` in the floor. Painted artwork inside each control is `aria-hidden`.
- Caption bar at idle: eyebrow `STATE FLOWERS`, main `Tap or hover a state to meet its flower.`, no action line, no swatch — plain `<div>` structure, fixed height reserved by CSS. The one polite live region for non-linked activation (UX §9) is a separate visually-hidden element, empty in the floor.
- A–Z disclosure: native `<details>`, **closed in server HTML at every width**; all 51 rows server-rendered; linked rows are real `<a href="/crop/<slug>">`, non-linked rows are `<button type="button">`; rows ≥ 44 px tall; row text per §7 (linked rows end with the crop suffix where it differs, e.g. `Texas — Bluebonnet · Lupine crop`).
- If the raster fails to load, outlines/base fills/caption/list/links all still work (line-art floor, UX §11).

### 5.2 Per-state group layers (Mina M§3.3 — repeated 51× + 9 inset instances)

```
<a|g class="sfm-state" data-code="CA" …>
  <path class="sfm-base"/>   paper-tone ground fill
  <g class="sfm-art" clip-path="url(#clip-CA)"><image href="{imageUrl 1200}" x=0 y=0 width=960 height=600/></g>
  <path class="sfm-veil"/>   spotlight dim (paper fill)
  <path class="sfm-shade"/>  lift shadow (near-black, ONE static feGaussianBlur stdDeviation=3 filter in defs, never animated)
  <path class="sfm-line"/>   hand outline
  <path class="sfm-ring"/>   focus indicator — DUAL stroke (Elena §3): outer halo paper 4.2u @0.9 + core var(--comp-focus-ring) 2.5u @1 — two stroke copies or a paint-order pair; traces the state's own boundary, never a bounding box
  <path class="sfm-hit"/>    invisible expanded hit geometry (resolver-only)
</a|g>
```

Each state has a `<clipPath id="clip-XX">` in `<defs>` with its path. Selected art scale: `.sfm-art { transform: scale(1.07); transform-box: view-box; transform-origin: var(--cx) var(--cy) }` (centroid emitted per group as `--cx`/`--cy` custom properties). All treatments key off `data-selected` / `data-focused` attributes on the `<figure>` plus per-group classes — no per-state CSS rules, no inline styles from React beyond custom properties.

### 5.3 Enhancement (one `useEffect` module in the component; platform APIs only — NO new dependency, no library)

Selection state lives in React state (`selectedCode`, `focusCode`, owner) inside `StateFlowerMap` so it survives `CropIndex`'s Common/Latin re-render. One delegated listener set on the `<figure>` (`pointerover/out/pointerdown/click/keydown/focusin/focusout`); every SVG layer is `pointer-events: none` except the paper background — pointer hits resolve through the resolver (§5.4), never `event.target`.

- **Hover** (mouse/pen only): `pointerover` → select immediately, no entry delay. Departure starts a 250 ms settle timer; on expiry selection clears to idle ONLY if owner is `hover` (focus/touch/list selections are never stolen by pointer departure).
- **Touch tap model:** first tap on any state = select only, NEVER navigate; second tap on the same selected LINKED state = navigate; tap on selected NON-linked state = deselect to idle; tap a different state = move selection; tap outside the figure = deselect. Mouse/pen click on an unselected linked state = select + activate in the same gesture (UX §4.3); pen follows mouse. No long-press, swipe, or gesture anywhere.
- **Caption action link** (in the caption's visible layer): real `<a href="/crop/<slug>">`, full-width block, min-height 44 px → navigates immediately.
- **Keyboard — ONE tab stop** (roving tabindex; all controls `tabindex="-1"` except the roving one at `"0"`; roving starts at **Washington**). Arrows move GEOGRAPHICALLY via the generator's neighbor table (shipped as compact `data-nb` attributes parsed once on enhancement — data in HTML, never JS bundle): for each entry/direction, the generator scores candidates whose display centroid lies within a ±60° cone, `score = primary-axis distance + 1.5 × |perpendicular offset|`, minimum wins; display centroids = inset positions for the nine, placed positions for AK/HI; missing key = no neighbor = arrow does nothing (NO wrapping). Hand-override map in the generator (applied after scoring, logged) covering at minimum: WA ↓=OR, OR ↑=WA, CA →=NV, TX ↑=OK, FL ↑=GA, ME ←=NH, AK →=WA, HI →=CA, DC ↑=MD. Home = Alabama, End = Wyoming. Esc = clear selection, caption to idle, focus stays. Enter/Space on linked = activate; on non-linked = reaffirm + fire the polite live region (speaks caption main + action lines, ONLY on non-linked activation — never on hover/focus/linked). Type-ahead: single letter key jumps to the next state (alphabetical, cycling within the letter's set) whose name starts with that letter. Focus = selection; while focus is in the map, hover does NOT move selection. Arrow moves call `.focus({preventScroll:true})` on the new control.
- **Pressed-before-navigation (hard rule):** every linked activation (second tap, mouse click, Enter/Space, caption link) runs synchronously: `preventDefault()` (plain left-click/touch/keyboard only — modifier/middle-click bypass interception entirely, preserving open-in-new-tab), set pressed treatment + `data-departing` on the figure, then navigate on the NEXT animation frame via Vike's `navigate()` from `vike/client/router` (fallback `location.assign` if it throws; `setTimeout 50` fallback if rAF is throttled). The departing treatment HOLDS until page swap — never flashes back to rest.
- **Caption crossfade:** fixed-height grid stack, two layers (A/B) in one cell; on selection change write the FULL new content (eyebrow, main, action, swatch) into the hidden layer, then crossfade both layers' opacity 190 ms ease-out (incoming) / ease-in (outgoing); last-write-wins with NO queue — a mid-fade change rewrites the incoming layer's target content; the caption never blanks, never resizes; `transitionend` + 250 ms safety timeout commits layer roles; the hidden layer is `visibility: hidden` so its caption link is never focusable. Swatch: `<div class="sfm-swatch">` inside each layer, `background-image` = the same imageUrl, `background-size: 555% auto`, `background-position` from the entry's swatch box (centroid ±9% of canvas width, from geometry data as inline style); swatch scales 0.96→1 on the same 190 ms curve, inside the layer (sync is structural). Idle layer renders the swatch slot empty (fixed 64×64 slot always present — nothing shifts).
- **Bloom-in entrance:** CSS-only; art groups start hidden ONLY when the figure carries `data-enter="armed"` (added by enhancement — the server plate is never hidden). Arm guards: never arm if `prefers-reduced-motion: reduce`, if the restore path ran, or if mount is > 1,200 ms after navigation start. One-shot IntersectionObserver (threshold 0.25) adds `data-enter="run"` and disconnects. In run: each art group transitions opacity→1, translateY(3px→0), 420 ms ease-out, `transition-delay: calc(var(--col) * 24ms)` (20 bands; total ≈876 ms, must measure ≤ ~900 ms). Once only per session — never replays on scroll, sort flip, or Back/Forward.
- **Back-return restoration:** on linked activation, write `{code}` to `sessionStorage` key `sfm-restore` before navigating; on mount read + immediately delete it; if present, restore selection (owner `touch`) without entrance and without moving focus. **Designated first budget cut:** if built JS exceeds budget after everything else, remove restoration and SAY SO in the PR body (never cut silently).

### 5.4 Hit resolution — nearest painted shape wins (Mina M§4.4)

Delegated pointer handler resolves from coordinates alone: (1) convert event point to viewBox coords via the SVG's `getScreenCTM().inverse()` + `DOMPoint`; (2) candidates = entries whose hit path stroke band contains the point (`isPointInStroke` on `.sfm-hit`) or whose visible path fill contains it (`isPointInFill`); (3) resolution: (a) any candidate whose VISIBLE painted path contains the point wins — among several, smallest area wins; (b) else minimize `distance(point, centroid) − sqrt(area)/4`; (c) else no selection (ocean tap inside the figure = no-op). A tap must never activate a state the visitor can see they did not touch. Hawaii: any island selects HI.

## 6. The Northeast inset (Mina M§5, as amended by Addendum A + Elena §5.1)

- Nested `<svg>` inside the main SVG: frame rect **x 748, y 96, width 208, height 308**; the nested view's viewBox is the generator-derived window into the SAME coordinate space at **≈1.64×**, so the nine entries (VT, NH, MA, RI, CT, NJ, DE, MD, DC) reuse identical path data, identical clip paths, and the identical full-canvas `<image>` registration — registration is exact by construction. A paper rect as the window's first child occludes enlarged non-inset geography. Frame + `NORTHEAST — ENLARGED` label (SVG `<text>`, typeset — the painting carries no text) in the outer space; leader lines = one path per entry from its main-map centroid to the nearest frame-edge point (generator-computed, one combined path, `aria-hidden`, `pointer-events: none`) — leader lines cross NO painted land.
- **One control per state (M§5.3):** for the nine, the INSET instance is the semantic control (name, roving tabindex, keyboard stop); the main-map instance is a pointer-only duplicate (`aria-hidden="true"`, no tabindex, no name) whose geometry participates in hit resolution and whose treatments follow the same figure `data-selected`/`data-focused` attributes — both drawings always show the same state. In the no-JS floor the inset drawing is the genuine `<a>` for those states.
- **44 px targets:** every entry's effective target ≥ 44×44 CSS px at the 390 px viewport, by hit-stroke expansion where the painted shape is smaller: `hitW = max(2, (44 / instanceScalePxPerUnit) − min(bboxW, bboxH))`, capped at 22 screen px past the shape. For the nine, the INSET instance is the guaranteed ≥44 px target; the main-map speck remains selectable via its capped halo + fill-priority resolution.

## 7. Labels and accessible names (exact — UX §5.1, §9)

- Caption eyebrow: state name alone, uppercase (Maine: `MAINE · STATE FLORAL EMBLEM`). Caption main: the flower name alone (e.g. `California poppy`, `Bluebonnet`, `White pine cone and tassel`). Caption action linked: `View the {Crop common name} crop →`. Non-linked: `Not grown as a seed crop in this directory.`
- A–Z rows: `{State} — {Flower}`; linked rows additionally end ` · {Crop common name} crop` where the crop name differs from the flower name.
- Accessible names — linked: `{State name}, {flower name}, view {Crop common name} crop` (e.g. `California, California poppy, view California Poppy crop`; `Texas, bluebonnet, view Lupine crop`). Non-linked: `{State name}, {flower name}, not a seed crop in the directory`. DC always uses the full "District of Columbia". Shared flowers are labeled per-state, never deduplicated.
- **NO seller counts, crop counts, or numbers of any kind anywhere in the hero** — not visually, not in the list, not in any accessible name (test U-3 digit-scans all composed strings).
- Non-linked states are painted at FULL strength — never grayed, hatched, faded, or lower-contrast; default (not pointer) cursor; no link to `/state/<slug>`, search, or anywhere. Linked states show the pointer cursor. There is NO Puerto Rico entry anywhere (figure, list, accessibility tree). `/crop` gains no filter UI, no applied-filter row, and no URL change from any selection.

## 8. Feedback states — concrete visual values (Elena §3; Mina M§6 motion table)

Tokens only. Paper veil = `--color-paper`; shade = warm near-black `#1A1408`-family via the existing card-shadow token family (if no token exists for it, use the closest existing token — do NOT add a raw value or a new token; note the choice in the PR body). Easings: `--sfm-ease-out: cubic-bezier(0.22, 0.61, 0.21, 1)`, `--sfm-ease-in: cubic-bezier(0.55, 0.06, 0.68, 0.19)` defined once in `crop-map.css`. Transitions animate `transform` and `opacity` ONLY (one named exception: the A–Z row highlight may transition `background-color` 150 ms — paint-only, small element).

| State | Art | Veil (own / others) | Shade | Line | Ring | Transform |
|---|---|---|---|---|---|---|
| Rest | scale 1.00 | 0 / 0 | 0 | ink 55%, 1.6u | hidden | none |
| Hover | scale 1.07 | 0 / **0.15** | 0.14 | ink 80%, 1.9u | hidden | lift −2u |
| Selected | scale 1.07 | 0 / **0.15** | 0.22 | ink 100%, 2.2u | hidden | lift −2u |
| Focused | as Selected | 0 / 0.15 | 0.22 | ink 100%, 2.2u | **dual-stroke shown** | lift −2u |
| Pressed | scale 1.05 | 0 / 0.15 | **0.30** | ink 100%, 2.2u | as before | `translateY(0) scale(0.985)` |
| Departing | as Pressed, held (transitions frozen via `data-departing`) | — | 0.30 | ink 100% | as before | held |

Timings: hover/selected enter 220 ms ease-out; leave/deselect 160 ms; focus ring 120 ms; pressed ≤100 ms to first visible change (90 ms transition); caption crossfade 190 ms; spotlight settle after deselect 180 ms. System tap highlight suppressed (`-webkit-tap-highlight-color: transparent`). Caption bar look (Elena §4): `--color-surface` face, 1 px `--color-line` hairlines above/below, radius ≤4 px, no shadow; swatch slot 64×64 px at left with 1 px `--color-line-strong` border + paper keyline, radius 2 px; eyebrow Source Sans 3 700 11 px uppercase +0.09em `--color-ink-soft` with a 24 px `--color-petal` rule (2 px) shown only when selected; main line 600 20 px/1.25 `--color-ink` (two lines reserved at 320 px — never truncates); action line 15 px/1.5, link in `--color-link` 600 (underline on hover/focus only), non-crop sentence in `--color-muted` regular. Inset frame: ink 2.0u at 80% + 1 px `--color-line-strong` keyline 4u inside; label on a `--color-paper-deep` tab, 700, uppercase, `--color-ink-soft`; leader lines `--color-line-strong` 0.9u ending in a 2.2u filled dot at the state end.

**Reduced motion** (`prefers-reduced-motion: reduce`): one CSS block removes ALL hero transitions and the entrance; states are carried statically — selected: art scale 1.00, no lift, shade static **0.26**, outline full ink 2.2u, neighbors' veil stepped instantly to 0.15; focused: dual-stroke ring at full opacity; pressed: shade steps to **0.34**, no scale; hover: outline 80%/1.9u + veil; caption swaps instantly (two-layer machinery at duration 0). No information channel is lost.

## 9. Budgets — hard, build-failing (Mina M§7)

Measured on built output (build `/crop` with and without the hero; hero increment = diff, cross-checked against the bundler metafile attribution for `StateFlowerMap.tsx` + `crop-map.css`):

- **Hero JS ≤ 6 KB min+gz** (incremental). Geometry and neighbor data live in HTML attributes / the server payload, NEVER in the JS bundle.
- **Hero CSS ≤ 4 KB gz** (`crop-map.css`).
- **Hero media ≤ 200 KB** transferred at phone size (the one 1200w asset; coordinator-measured 142,050 bytes — the budget test still measures the built page).
- Test B-4 FAILS THE BUILD over budget rather than reporting it. First cut if JS is over: Back-return restoration (§5.3), flagged in the PR body. If still over after that cut, STOP and escalate in the PR body — do not trim a required behaviour quietly.

## 10. Tests — write FIRST, record the starting-red evidence (house rule)

Write the acceptance tests first, run them against the starting tree, and record each test's starting-tree RED output in the PR body (the last two PRs were flagged for omitting this — it is a named deliverable here). Adapted existing tests must be stronger or equal, never weakened; enumerate every adapted test in the PR body with its reason. No `.skip`/`.todo` additions. Grep your own diff for every handler/function name you reference before finishing — no referenced-but-unwritten code.

**Unit (`app/tests/unit/`)**
- **U-1 Mapping validation:** each §4 rule fails on a fixture violating it and passes on a valid fixture (bad slug, tier/cropSlug mismatch, missing Tier-2 justification, 50 or 52 rows, PR row present, geometry-join miss both directions).
- **U-2 Neighbor table sanity:** every recorded neighbor's display centroid lies in the named direction's cone; the §5.3 trap pairs hold (WA ↓=OR, OR ↑=WA, CA →=NV, TX ↑=OK, FL ↑=GA, ME ←=NH, AK →=WA, HI →=CA, DC ↑=MD); no self-neighbors; WA has no `l` neighbor (no wrap).
- **U-3 Label composition:** caption strings + accessible names assemble exactly per §7 for a Tier-1 row, a Tier-2 row with differing names (Texas → Lupine), a non-linked row, DC, and Maine (qualifier in the eyebrow only); digit-scan finds no counts in any composed string.
- **U-4 Geometry artifact:** 51 keys, no PR; every `d` parses with ≥1 subpath; centroids inside their bboxes (concave states: inside bbox and within 12 units of the largest polygon's area centroid); total path data ≤ 24 KB raw.

**DOM (`app/tests/dom/`, vitest + Testing Library, following `crop-index.test.tsx` patterns)**
- **D-1 Floor rendering:** server-equivalent render has 51 named controls; linked are `<a href="/crop/<slug>">` with no query string; non-linked are `role="button"`; caption at idle; `<details>` holds all 51 rows with linked rows as anchors; zero digits-as-counts in hero text.
- **D-2 Roving tabindex:** exactly one `tabindex="0"` and it is Washington's; arrow keydowns move focus+selection per the neighbor fixture; Left in Washington is a no-op; Home/End land on Alabama/Wyoming; type-ahead `n` cycles New Hampshire → New Jersey → New Mexico → New York; Esc clears selection and restores the idle caption.
- **D-3 Tap model:** first click on an unselected linked state (touch pointer type) selects without navigation; second click activates (router spy called with the crop URL); first click with mouse pointer type activates directly; click on a selected non-linked state deselects; caption action link present and activates.
- **D-4 Caption sync:** selecting via map and via list row produces identical caption content; non-linked activation sets the polite live region's text exactly once; hover/focus moves never touch the live region.
- **D-5 Reduced-motion & entrance guards:** with `matchMedia` mocked to reduce, no `data-enter` arming; with a restore key present, mount consumes it, restores the selection, and does not arm the entrance.

**Build (`app/tests/build/`)**
- **B-1 Prerendered HTML:** built `/crop` contains the hero figure, 51 controls, the idle caption, the closed `<details>` with 51 rows, and NO `<ThemeArt>`; Alaska's path bbox sits inside its allotted box (antimeridian tripwire).
- **B-2 Layer completeness:** every control group in the built HTML contains base, art, veil, shade, line, ring, and hit paths (a missing ring = a focusless control = build failure).
- **B-3 Bundle boundary:** the `/crop` client JS contains no path-data sentinel (a distinctive substring from the geometry JSON) and no geometry JSON module.
- **B-4 Budgets:** §9 measured on built output; fails the build over budget.
- **B-5 Link audit:** every hero `href` in the built document resolves against the built site's route table — zero hero 404s, zero `/state/` hrefs anywhere in the hero.

(Quinn's gate additionally runs the RB real-browser series — full tap-through of every linked state, keyboard walk, frame-stepped pressed-before-navigation, 44 px target measurement, 390 px + desktop, reduced-motion and failure floors, and the §12-criterion-24 feel judgment. Build so those pass; do not write RB harnesses yourself.)

## 11. The mapping table (transcribe exactly into `app/src/data/state-flowers.ts`)

Linked: **13 states → 9 crops.** Tier 1: CA `california-poppy`, KS `sunflower`, MD `rudbeckia`, OH `carnation`. Tier 2: CO `columbine`, TX `lupine`, IL/NJ/RI/WI `viola`, KY/NE `goldenrod`, HI `red-leaf-hibiscus`. All other rows: tier null, cropSlug null, cropLatin null, tier2Justification null. Maine's `emblemQualifier` = `"STATE FLORAL EMBLEM"`; every other row's is null.

| Code | Flower common name | Flower Latin | Tier | Crop slug | Crop Latin |
|---|---|---|---|---|---|
| AL | Camellia | *Camellia japonica* | — | — | — |
| AK | Forget-me-not | *Myosotis asiatica* | — | — | — |
| AZ | Saguaro cactus blossom | *Carnegiea gigantea* | — | — | — |
| AR | Apple blossom | *Malus* spp. | — | — | — |
| CA | California poppy | *Eschscholzia californica* | 1 | california-poppy | *Eschscholzia californica* |
| CO | White and lavender columbine | *Aquilegia caerulea* | 2 | columbine | *Aquilegia* × *hybrida* / *A. vulgaris* |
| CT | Mountain laurel | *Kalmia latifolia* | — | — | — |
| DE | Peach blossom | *Prunus persica* | — | — | — |
| DC | American Beauty rose | *Rosa* 'American Beauty' | — | — | — |
| FL | Orange blossom | *Citrus sinensis* | — | — | — |
| GA | Cherokee rose | *Rosa laevigata* | — | — | — |
| HI | Yellow hibiscus (maʻo hau hele) | *Hibiscus brackenridgei* | 2 | red-leaf-hibiscus | *Hibiscus acetosella* |
| ID | Syringa | *Philadelphus lewisii* | — | — | — |
| IL | Violet | *Viola* spp. | 2 | viola | *Viola cornuta* |
| IN | Peony | *Paeonia* spp. | — | — | — |
| IA | Wild rose | *Rosa arkansana* | — | — | — |
| KS | Sunflower | *Helianthus annuus* | 1 | sunflower | *Helianthus annuus* |
| KY | Goldenrod | *Solidago gigantea* | 2 | goldenrod | *Solidago canadensis* / *S. speciosa* |
| LA | Magnolia | *Magnolia grandiflora* | — | — | — |
| ME | White pine cone and tassel | *Pinus strobus* | — | — | — |
| MD | Black-eyed Susan | *Rudbeckia hirta* | 1 | rudbeckia | *Rudbeckia hirta* |
| MA | Mayflower | *Epigaea repens* | — | — | — |
| MI | Apple blossom | *Malus* spp. | — | — | — |
| MN | Pink and white lady's slipper | *Cypripedium reginae* | — | — | — |
| MS | Magnolia | *Magnolia grandiflora* | — | — | — |
| MO | Hawthorn | *Crataegus* spp. | — | — | — |
| MT | Bitterroot | *Lewisia rediviva* | — | — | — |
| NE | Goldenrod | *Solidago gigantea* | 2 | goldenrod | *Solidago canadensis* / *S. speciosa* |
| NV | Sagebrush | *Artemisia tridentata* | — | — | — |
| NH | Purple lilac | *Syringa vulgaris* | — | — | — |
| NJ | Violet | *Viola sororia* | 2 | viola | *Viola cornuta* |
| NM | Yucca | *Yucca elata* | — | — | — |
| NY | Rose | *Rosa* spp. | — | — | — |
| NC | American dogwood | *Cornus florida* | — | — | — |
| ND | Wild prairie rose | *Rosa arkansana* | — | — | — |
| OH | Scarlet carnation | *Dianthus caryophyllus* | 1 | carnation | *Dianthus caryophyllus* |
| OK | Oklahoma rose | *Rosa* 'Oklahoma' | — | — | — |
| OR | Oregon grape | *Mahonia aquifolium* | — | — | — |
| PA | Mountain laurel | *Kalmia latifolia* | — | — | — |
| RI | Violet | *Viola sororia* | 2 | viola | *Viola cornuta* |
| SC | Carolina jessamine | *Gelsemium sempervirens* | — | — | — |
| SD | Pasque flower | *Pulsatilla hirsutissima* | — | — | — |
| TN | Iris | *Iris* spp. | — | — | — |
| TX | Bluebonnet | *Lupinus texensis* | 2 | lupine | *Lupinus polyphyllus* |
| UT | Sego lily | *Calochortus nuttallii* | — | — | — |
| VT | Red clover | *Trifolium pratense* | — | — | — |
| VA | American dogwood | *Cornus florida* | — | — | — |
| WA | Coast rhododendron | *Rhododendron macrophyllum* | — | — | — |
| WV | Rhododendron | *Rhododendron maximum* | — | — | — |
| WI | Wood violet | *Viola papilionacea* | 2 | viola | *Viola cornuta* |
| WY | Indian paintbrush | *Castilleja linariifolia* | — | — | — |

Tier-2 justifications (verbatim into `tier2Justification`):
- CO: "Flower and crop are both genus Aquilegia; the crop is grown and sold as columbine seed of that genus."
- HI: "Flower and crop are both genus Hibiscus; the crop is grown and sold as hibiscus seed of that genus."
- IL: "Flower is genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop."
- NJ: "Flower is Viola sororia, genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop."
- RI: "Flower is Viola sororia, genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop."
- WI: "Flower is Viola papilionacea, genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop."
- KY: "Flower is Solidago gigantea; the crop is Solidago grown and sold as goldenrod seed."
- NE: "Flower is Solidago gigantea; the crop is Solidago grown and sold as goldenrod seed."
- TX: "Bluebonnet is Lupinus texensis; the crop is Lupinus grown and sold as lupine seed."

Store Latin names as plain text (no asterisks/markup) in the module.

## 12. Scope fence — do not touch anything else

- **In scope:** `state-shapes/make_map.py` (new) + its underlay outputs; `app/src/lib/state-map-geometry.json` (new, generated); `app/src/data/state-flowers.ts` (new); `app/src/components/crop/StateFlowerMap.tsx` (new); `app/src/components/crop/crop-map.css` (new); `app/src/components/crop/CropIndex.tsx` (render the hero + pass `mapData` only); `app/pages/crop/index/+data.ts` (return `mapData` + validation); `app/pages/crop/index/+Page.tsx` (pass `mapData` through + import `crop-map.css`); `app/src/components/ThemeArt.tsx` (the one ART entry only); `v2/lib/images-data.ts` (the one manifest line only) + regenerated `app/src/lib/images-data.ts` via the sync script; tests under `app/tests/` for §10.
- **Out of scope:** every other page, component, stylesheet, and behaviour — in particular the `/crop` A–Z bar, pills, count line, letter groups and cards beyond the §1 displacement; no copy changes anywhere else; no new dependencies; no new design tokens; no workflow files (`.github/`); no price strings anywhere.
- The painting is composition-registered to the geometry (the 11+3 path-repaired states are path-registered): clips may trim border spill unevenly. That is expected and gated downstream (RB-2) — do NOT warp, re-register, or edit the artwork, and do not tune geometry to the painting beyond the §3 projection.

## 13. Gate + accounting (PR body — all required)

- `npm run verify` in `app/` green on the final tree + `npm run build` in `app/` green; report the **`app/`** verify tally (files + tests) labelled as `app/` — never `v2/`.
- The effective diff vs current main (two-dot: files + ±).
- **The starting-tree RED output for the §10 tests** (named deliverable — its omission was flagged on the last two PRs).
- Budget measurements from B-4 (JS gz, CSS gz, media bytes) as numbers.
- Every adapted existing test enumerated with its reason; if restoration (§5.3) was cut for budget, say so explicitly.
- The workflow pre-templates the Gate record section — leave it for Quinn.
