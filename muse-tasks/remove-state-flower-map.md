# Remove the interactive state-flower map hero from /crop

**STATUS: DISPATCHED 2026-12-09 at Dustin's direct order** ("Get rid of the interactive
map. It's bad."). This run REMOVES the state-flower map hero (shipped as PR #133) from
the crops index page. Removal only — **no replacement hero, no new copy, no redesign**.
Standing auto-approval (Dustin, 2026-12-04): running this repo's own code (installs,
builds, tests, deploys through the runbook) is pre-approved; never stall for an
execution approval.

Build surface is the live SPA in `app/` only. `v2/` is the rollback copy — **do not
touch v2**.

## What goes

Delete outright (each is exclusively the map's — verify by grep before deleting, and
if any file turns out to have a second live consumer, stop and say so in the PR body
instead of deleting it):

- `app/src/components/crop/StateFlowerMap.tsx` — the map component (tap-a-state
  interaction, inset magnifier, caption bar, A–Z state disclosure).
- `app/src/components/crop/crop-map.css` — the map's stylesheet.
- `app/src/data/state-flowers.ts` — the map's data module (`STATE_FLOWERS`,
  `buildStateFlowerMapData`, `StateFlowerMapData`). Its only consumers are the map,
  `CropIndex`, and the crop index `+data.ts`.
- `app/src/lib/state-map-geometry.json` — the generated state geometry. Its only
  consumers are the crop index `+data.ts` and its own unit test.
- The map-only tests: `app/tests/build/crop-map-hero.test.ts`,
  `app/tests/dom/state-flower-map.test.tsx`,
  `app/tests/unit/state-flower-mapping.test.ts`,
  `app/tests/unit/state-map-geometry.test.ts`,
  `app/tests/unit/state-map-neighbors.test.ts`.

Edit:

- `app/pages/crop/index/+Page.tsx` — drop the `crop-map.css` import and the
  `mapData` destructure/prop.
- `app/pages/crop/index/+data.ts` — drop the `mapData` construction and every import
  that exists only for it (`buildStateFlowerMapData`, `STATE_FLOWERS`,
  `StateMapGeometry`, the geometry JSON, and `imageUrl` if it has no other use in
  this file). The returned payload becomes `{ crops, total, sort }`. Update the
  header comment that describes the hero payload.
- `app/src/components/crop/CropIndex.tsx` — drop the `StateFlowerMap` import, the
  `StateFlowerMapData` type import, the `mapData` prop, and the hero render. Delete
  the intro paragraph (`.crop-index-intro` — "Every state flower, painted. Tap a
  state to meet its flower…"): it exists only to introduce the map, and with the map
  gone it is false copy. Do NOT write replacement copy — the page simply runs
  breadcrumbs → h1 "Crops" → count line → sort selector → Latin note → A–Z bar →
  letter groups, exactly as those pieces behave today. Update the header comments
  that describe the hero.
- `app/src/components/ThemeArt.tsx` — remove the `"state-flower-map"` entry from the
  `ART` registry (nothing renders it — the map never used `ThemeArt`). Every other
  entry stays untouched.
- Any CSS rules elsewhere in `app/src` that exist exclusively for the hero or the
  deleted intro paragraph (grep `state-flower`, `sfm`, `crop-index-intro`,
  `crop-map` across `app/src` CSS) — remove only rules that are exclusively the
  map's; shared rules stay.

## What must NOT change

- The crops A–Z index and everything else on /crop: count line, Common/Latin sort
  pills and `?sort=latin` mode, Latin note, A–Z bar, letter groups, scrollspy,
  crop cards, JSON-LD, breadcrumbs, the single h1. Behavior byte-for-byte as today,
  minus the hero and its intro paragraph.
- `app/src/lib/images-data.ts` — it is SYNCED from v2 by
  `scripts/sync-image-keys.mjs` and shared; do not hand-edit it (the
  `/theme/state-flower-map.webp` manifest entry stays — it is not the app bundle's
  business, and editing it breaks the sync-equivalence test).
- The R2-hosted map artwork itself — not part of the app bundle; leave it hosted.
- Any API endpoint, D1 data, or data-layer module beyond the /crop page payload
  described above.

## Tests first

Before implementing, add the acceptance tests that pin this removal, run them
against the unmodified starting tree, and record the failing output for the PR body:

1. The prerendered /crop HTML (follow the existing `app/tests/build/` hermetic
   parity-stub patterns) contains NO map hero: no StateFlowerMap markup, no
   `state-flower-map` asset reference, no "Tap a state" / "Every state flower"
   copy — in both Common mode and `?sort=latin`.
2. The same HTML still contains the A–Z bar, the letter groups, the count line,
   and the Common/Latin sort pills.
3. `CropIndex` renders with no `mapData` prop.

Then implement. Adapt existing tests only where the removed behavior requires it;
never weaken an assertion about behavior that stays. Before finishing, grep the
whole `app/` tree for `StateFlowerMap`, `state-flowers`, `state-map-geometry`,
`crop-map`, `state-flower`, `sfm-` — zero live references may remain (test files
for the removed map are deleted, not adapted).

## Gate + PR body accounting (a blank gate section is an automatic HOLD — PR #140 F-1)

`npm run verify` in `app/` must pass in full on the finished tree. The PR body MUST
carry: (a) the starting-tree verify output summary, (b) the starting-red evidence
for the new acceptance tests, (c) per-file tests added/changed/deleted accounting,
(d) the final verify output summary on the finished tree, and (e) the grep result
showing zero remaining live map references.
