# Crop page — remove the tall portrait hero photo (interim state)

## Why (Dustin, 2026-12-02 ~07:30 PT)

On individual crop pages (`/crop/<slug>`) the first media plate renders as
a tall portrait hero (1120×2240, `data-testid="crop-hero"`) between the
page header and the About section. It pushes the filter chips and the
variety grid far down the page. Dustin's words: "Take the crop photo off
of the crops page so that it gets straight to the varieties because that
thing is just tall."

Direction update (Dustin, 2026-12-02 ~07:31 PT): the end state is NOT a
bare crop page. The tall portrait hero is to be replaced later by a wide,
short landscape garden-bed scene hero — a few of the crop's own varieties
growing in a garden bed — the same direction he set for the bulbs site on
2026-11-25 ("keep a hero but make it a landscape garden painting of the
crop itself as the focus, so the filters and variety tiles sit right
underneath"). That artwork comes through the painting lane (Elena) as a
SEPARATE commission. This task ships the removal as the interim state:
no placeholder hero slot, no empty banner, no scene artwork, and no
waiting for artwork.

## The change (app/ only)

In `app/src/components/crop/CropView.tsx`:

1. Remove the hero render — today line 93:
   `{c.media[0] ? <VarietyHeroImage media={{ url: c.media[0].url, licence: "", credit: "" }} label={c.commonName} testId="crop-hero" /> : null}`
   — and the `VarietyHeroImage` import if it becomes unused in this file.
   The removal applies to the hero slot generally (crops with and without
   media plates alike — no hero markup is emitted either way).
2. Everything else on the page is unchanged: breadcrumbs, H1 + Latin
   line, coverage counts, season/sowing/life-cycle facts, the decorative
   pod motif in the header, the About section, the filter chips + sort,
   the variety grid, the grower guide, the series links, JSON-LD.
3. `VarietyHeroImage` itself stays — variety pages use it
   (`data-testid="variety-hero"`). Its CSS (`.variety-hero`,
   `.variety-hero-img` in `app/src/variety.css`) stays.
4. Head/OG metadata is untouched: a crop page's og:image is the
   generated `/og/crop/<slug>` card, not the hero plate, and stays so.
5. No data, API, or asset changes: the plates stay in the catalog and
   in R2; this is a template change only.

## Tests first (starting red)

- Add or adapt a test that renders/serves a crop page WITH a media
  plate (the existing build-suite fixture crop, sunflower) and asserts
  the served HTML contains NO `data-testid="crop-hero"` and no
  `variety-hero` figure, while the heading, About section, and variety
  links still render. This test FAILS on today's tree (the hero
  renders) and passes after the removal — prove the starting red in
  your accounting.
- The existing test in `app/tests/build/slice5-shops-hubs.test.ts`
  ("renders facts, hero, about, series links, and the grower guide")
  asserts `data-testid="crop-hero"` IS present. Flip that assertion to
  absence and rename the test accordingly. This is the acceptance
  change itself, not a weakening: every other assertion in that test
  (facts, About text, series links, grower guide contents) stays at
  full strength.
- A variety page test must still show `data-testid="variety-hero"`
  present (existing coverage — keep it green) so the shared component
  is proven unharmed.

## Verify

- Full `npm run verify` in app/ green.
- The new/adapted crop-hero-absence test proven starting-red against
  the starting tree in your accounting.
- Builder accounting (verify attempts, repair turns, token/cost
  summary if available) appended to the PR body before the PR is
  opened for review — not the workflow's own v2 gate result.
- US spelling in copy and comments. No new dependencies. No workflow
  files in the build tree.

## Out of scope

- The crops index (`/crop` listing page and its cards), variety pages,
  seller pages, the homepage, admin — untouched.
- The landscape garden-bed scene hero (future painting-lane
  commission) — do not build a slot, placeholder, or artwork for it.
- Any deploy. This PR merges only after the Slice 9 cutover is
  recorded complete; Hue merges, deploys, and verifies live.
