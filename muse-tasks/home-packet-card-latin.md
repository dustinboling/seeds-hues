# Homepage packet crop cards — show the crop's Latin name

## Why (Dustin's ask, 2026-12-02: "All crops need latin names on the cards")

Crop Latin names are now populated in production data (118 of 124 crops;
the 6 without one are deliberately unset). The /crop index card already
renders the Latin name (`crop-card-latin` in `app/pages/crop/index/+Page.tsx`),
and search results show it in the crop row's subtitle. The homepage
"Browse by crop" packet cards are the one crop-card surface that does NOT
render it: `app/src/components/home/HomeBrowse.tsx` renders only
`shortCommonName(c.commonName)` inside `.packet-card-name-zone`. The data
already reaches the component — the items are `ApiCrop[]`, which carries
`latinName` — so this is a render + CSS change only.

## The change (app/ only — two files plus tests)

1. `app/src/components/home/HomeBrowse.tsx`: inside the packet card's name
   zone, render the crop's Latin name under the common name when
   `c.latinName` is non-null, as real text inside the card's link, in an
   element with class `packet-card-latin` wrapping an `<i>` (mirroring the
   /crop index's `crop-card-latin` pattern).
2. `app/src/templates.css`: style the packet card name zone for two lines.
   Current state: `.packet-card-name-zone` is a fixed-height (3.5rem)
   flex row, centred; `.packet-card-name` clamps to 2 lines.

## Invariants (all must hold)

- **Equal card heights.** The packet grid's standing design rule is that
  every card is the same height. The name zone stays fixed-height; a crop
  with no Latin name (6 exist) renders the same zone height as one with —
  no collapsing, no per-card height differences in a row.
- **No overflow at 390px.** The grid is 2-up at phone width (~148px of
  content width per card after padding). Latin names must wrap inside the
  card and never widen it, overlap the art, or push past the zone. The
  longest Latin name in the catalog is "Agastache foeniculum / A. rugosa
  hybrids" (39 chars); also test "Schizanthus × wisetonensis" and
  "Tanacetum ptarmiciflorum". Truncating a Latin name with an ellipsis is
  NOT acceptable — it must read in full (wrapping is fine).
- **Two-line common names still fit.** `.packet-card-name` can take 2
  lines today; with a Latin line added, a 2-line name + Latin must still
  sit inside the zone (grow the fixed zone height uniformly if needed —
  uniform is what keeps the equal-height rule).
- **Established Latin styling.** Italic, muted, smaller than the name —
  match `.crop-card-latin` (0.875rem, `var(--sys-color-text-muted)`).
- **No counts on packet cards** (standing design rule) — the Latin line is
  not a count; do not add variety/seller counts while you are here.
- Resting cap, cap line, filter behaviour, count line, empty state, and
  the in-place navigation discipline are untouched.

## Out of scope (do not touch)

- The crop PAGE (`app/src/components/crop/*`, `app/pages/crop/@slug/*`) —
  a parallel workstream owns it.
- The /crop index (already renders Latin), search (already shows it),
  the API, D1 data, anything in `v2/`.
- Any other component's markup or any other CSS rules.

## Tests first (discriminating)

Add DOM tests to `app/tests/dom/home-browse.test.tsx` BEFORE implementing,
and record them failing against the unmodified component:

- a crop whose `latinName` is set renders that exact text inside its card
  link, in the name zone, after the common name;
- a crop with `latinName: null` renders no `packet-card-latin` element,
  and its name zone carries the same fixed-height structure;
- the 39-char Latin fixture renders in full (complete text content present
  in the card).

Adapt existing fixtures rather than weakening any existing assertion; every
pre-existing test must keep passing unmodified in intent.

## Verify (the workflow gate only covers v2/ — you must self-verify app/)

- `cd app && npm ci` (the workflow installs only v2 deps), then
  `npm run verify` (lint + typecheck + vitest) AND `npm run build` in
  `app/` — all green, and say so in the PR body with the command outputs'
  tails.
- `cd v2 && npm run verify` stays green (you touched nothing there).
- Before finishing, grep your own diff: every class you reference in TSX
  exists in the CSS you wrote, and nothing outside the two named source
  files + the one test file changed.
