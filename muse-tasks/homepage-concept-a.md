# Homepage rebuild: Concept A — "The Cutting Garden" (finished professional version)

You are working in the `seeds-hues` repo (Seed Directory, seeds.hues.flowers).
The homepage lives in the `app/` package (the Vike/React SPA). This task is
`app/` only — do not touch `v2/`.

Standing approval: running this repo's own code — `npm ci`, builds, tests,
`npm run verify` — is standing-approved (Dustin's 2026-12-04 AUTO-APPROVE
rule). No approval prompts are needed or available; work autonomously, build,
verify, and open the PR.

## Why

On 2026-12-17 Dustin reviewed two homepage redesign concepts and picked
**Concept A, "The Cutting Garden"**, and directed the **finished professional
version**: his standing standard (2026-12-17) is award-level polish — audit
every detail, one unified art direction, jury-level finish. A merely
functional port of the concept is not the deliverable; the page must look
finished at phone, iPad, and desktop sizes, with the visual verdict earned
from rendered screenshots (see Acceptance).

The concept (from the `seed-directory-homepage-concepts` artifact, designed
iPad-landscape-first) in one paragraph: a full-width garden painting is the
hero, with the headline, a short lede, the search box, and catalog stat chips
sitting inside the painting over a bottom-weighted gradient; below it, a
"Start with the bouquet" section teaches the six bouquet roles as tappable
cards that filter the crop grid in place; two side-by-side season panels
(cool-season / warm-season) carry live crop counts; a "Browse the crops" grid
shows crop cards (painted crop art, name, Latin name, variety count, season,
role); and a bottom row pairs the "Recently restocked & newly listed" feed
with the dark-green "We don't sell seed." panel, closing with the
waiting-list line. This task rebuilds the production homepage to that design,
bound everywhere to real data and existing routes.

## The hero artwork is already done — reference it, never re-make it

The final hero painting is painted, uploaded, and verified live (HTTP 200,
`image/webp`, 1,353,334 bytes, byte-identical to the approved concept art):

`https://media.hues.flowers/seeds/homepage/hero-cutting-garden-panorama.webp`

- 2736 × 912 px (3:1 panorama): a gouache cutting garden at golden hour —
  zinnias and dahlias in front, snapdragon spikes, sweet peas on a trellis,
  hazelnut trees and hills behind. Same painted hand as the sellers
  state-flower map and the tab-bar family. No text in the painting.
- Wire it as a **direct media.hues.flowers URL**. Do NOT route it through
  `lib/images` / `imageUrl()` — that pipeline rewrites to
  images.seeds.hues.flowers (bucket `seeds-hues-images`), where this object
  does not exist. (Same rule the sellers-map build followed.)
- Do not generate, edit, re-encode, or re-upload any artwork in this task.

## Exact scope — files you may change

1. `app/pages/index/+Page.tsx` — the rebuild (structure below).
2. `app/pages/index/+data.ts` and the home data path behind it —
   `app/src/server/browse-route.ts` (`resolveHomeBrowse`) and
   `app/src/data/load.ts` (`HomeData`, line ~117; `loadHomeData`) — extended
   to also carry the crop list (see Data).
3. `app/pages/index/+Head.tsx` / `head.ts` — ONLY if you add a hero preload;
   the title, description, and canonical values do not change.
4. `app/src/templates.css` — the `home-*` styles: restyle/replace to the new
   design. Follow the file's existing conventions (design tokens, the
   Safari-13 fallback patterns already in the built CSS).
5. New component(s) under `app/src/components/` if the role-filter
   interaction is cleaner as its own component — follow the established
   floor-then-enhancement pattern (`SearchForm`, `CropIndex`): complete,
   correct server-rendered HTML first; client behaviour only as a hydration
   upgrade.
6. Tests: `app/tests/build/home-browse.test.ts`,
   `app/tests/build/home-filter-routing.test.ts`,
   `app/tests/build/slice2-surface.test.ts` (homepage assertions),
   `app/tests/unit/home-filter-routing.test.ts`, `app/tests/home-fixtures.ts`
   (check exact locations; grep `app/tests/` for every assertion about the
   homepage's current sections/copy and update each to the new structure —
   update, never delete coverage; see Tests).

Nothing else. In particular:

- **No TabBar or design-system tabbar files** (`app/src/components/TabBar.tsx`,
  `app/src/design-system/**`, `app/src/shell.css` tabbar rules) — a separate
  bench run owns the tab bar and is in flight.
- **No sellers page or chip components** (`app/pages/seller/**`,
  `BrowseFilters`/chip components) — a separate bench run owns those and is
  in flight. If the homepage imports a shared component, use it as-is.
- **No `/floral-design-basics` page** and **no `/crop` filter build** — both
  are separate queued tasks. Do NOT implement `?role=` on `/crop`, and do
  NOT link to any URL parameter that does not work on main today.
- **No `v2/` changes** — no new API endpoints, no new D1 queries. Every fact
  on the page comes from data the app already loads (see Data).
- Leave the `ThemeArt` ART map and other pages' art entries untouched. The
  old `name="hero"` theme art is referenced only by the current homepage;
  after the rebuild it is simply unreferenced — do not delete the entry.

## The build — section by section

Keep the page's existing obligations: the JSON-LD pair
(`websiteJsonLd`, `siteOrganizationJsonLd`), the head/meta from `head.ts`,
the prerender + data-change-invalidation config in `+config.ts` (unchanged),
and the **legacy-filter notice** (`?season=` / `?method=` arrivals render the
notice strip and its `/variety?…` link exactly as today —
`home-filter-routing` tests pin this behaviour; it must survive the rebuild
verbatim in behaviour, restyled to fit the design).

### 1. Hero band (replaces `.home-hero`)

- Full-width band; the panorama painting fills it (`object-fit: cover`),
  presented as a background-style image with `alt=""` — every word of copy
  is real DOM text over it, never baked into the image.
- A bottom-weighted dark gradient overlay (the concept: transparent at top
  to ~68% deep green-black at the bottom) so the copy is legible over the
  busiest part of the painting. Text over the painting must meet WCAG AA
  contrast against the painting-plus-overlay — the gate will check the
  rendered result, not the CSS values.
- Content, bottom-anchored, in order:
  - H1 — the current headline, unchanged: "Discover cut flowers, and where
    to get their seed".
  - Lede — one short paragraph adapted from the concept's, keeping the
    directory's facts: a directory for discovering cut flower varieties,
    especially for people starting out; every variety page shows who has
    it, the packet sizes they list, stock as last seen, and a direct link
    to the seller's shop.
  - The search box: the existing `SearchForm` component, unchanged in
    behaviour (plain GET to `/search`, combobox upgrade after hydration),
    restyled as the concept's white pill inside the hero.
  - Stat chips row — from `counts`, never hard-coded: `{varieties}
    varieties` · `{plants} crops` · `{sellers} US sellers` · `Stock as last
    seen`. (Sanity values from the live homepage, 2026-12-10: 990
    varieties, 124 crops, 83 sellers, 1,667 listings — the page must render
    whatever the data returns, including the listings count and the
    last-updated date, which stay on the page in the coverage line below
    the hero; keep a `data-testid="coverage-line"` element carrying the
    full line as today: varieties across crops · with a seller · sellers ·
    listings · updated date.)
- LCP discipline: the painting is the LCP candidate. `loading="eager"`,
  `fetchPriority="high"`, explicit `width={2736}` / `height={912}`
  attributes, and a reserved box so nothing shifts when it loads (the
  house lesson: measure rendered rects — a `max-width: 100%` squeeze once
  shipped a distorted fitted image; the hero img must render at its
  designed box at every viewport). Add a `<link rel="preload" as="image">`
  for the hero URL in the page Head if the codebase has a pattern for it;
  if not, the img attributes suffice — say which you did in the summary.

### 2. "Start with the bouquet" — the role section

- Heading: "Start with the bouquet". A one-line intro in the current page's
  teaching voice (the focal/filler basics the old step-1 card taught).
- Six role cards — the REAL taxonomy from the floral-roles data layer
  (PR #138; `ApiCrop.rolePrimary` / `roleSecondary`), in filter order:
  **Focal · Spike · Supporting · Filler · Foliage · Airy & trailing**
  (slugs `focal`, `spike`, `supporting`, `filler`, `foliage`,
  `airy-trailing`). The concept mock merged Supporting into Filler and
  shortened "Airy & trailing" to "Airy" — production uses the real six,
  real names.
- Each card: the role name, its one-line definition **verbatim from
  `floral-design-basics/COPY.md`** (the role definitions at C-116–C-121,
  same words as C-18/C-25/C-32/C-39/C-46/C-53 — if one is too long for a
  card, flag it in your summary; do not rewrite it), and its **primary-role
  crop count computed live** from the crop data. Expected values against
  today's verified classification (124 crops): Focal 6 · Spike 17 ·
  Supporting 34 · Filler 31 · Foliage 13 · Airy & trailing 23. Render what
  the data computes — if the API returns null roles (an API predating the
  role publish), render the cards without counts and leave the grid at its
  resting state; never fabricate a count or default a role.
- Behaviour — the concept's, bound to what exists: the cards are filter
  controls for the on-page crop grid (§4). Server-rendered floor: cards
  render as links to `/crop` (a real destination today). After hydration
  they become in-place toggle buttons: selecting a role filters the grid
  to crops whose `rolePrimary` **or** `roleSecondary` equals the role
  (the house matching rule from the crop-filters spec), "All roles"
  restores the resting grid, and the selected card shows the active state.
  Filtering is client-side over the already-loaded crop list — no fetch,
  no navigation, no URL change. Keyboard-operable, `aria-pressed` (or
  equivalent) state, visible focus.

### 3. Season panels

- Two side-by-side panels (stacked on phone): **Cool-season** and
  **Warm-season**, adapted from the concept's copy (cool: started early and
  hardy — sweet pea, snapdragon, larkspur; warm: tender kinds that start
  after frost — zinnia, celosia, sunflower).
- Each panel's count is computed live from the crop list's `season_class`
  (`cool_season_hardy_annual` / `warm_season_tender_annual`). Crops with a
  null `season_class` belong to neither panel and are never counted or
  implied. Chip format follows the house rule: the count in parentheses
  after the name, with a space — `Cool-season (38)` style, using the live
  number.
- Each panel links to the variety browse filtered by season — a route that
  works today: `/variety?season=cool` and `/variety?season=warm`.

### 4. "Browse the crops" grid

- Heading "Browse the crops" + a link to `/crop` labelled with the live
  total ("Browse all {plants} crops →" — count from data).
- Cards reuse the /crop index's own card pattern: `CropCardImage` with
  `crop.media`, the whole card linking to `/crop/{slug}`, common name,
  Latin name, and meta chips: `{varietyCount} varieties` · season label
  (only when classified) · primary role label (only when classified).
- Resting state: the **6 crops with the highest `varietyCount`**
  (ties broken by common name A–Z) — deterministic from data, no curated
  list. Under a role filter (§2): the top 6 matching crops by the same
  ordering. If a role matches fewer than 6, show exactly those; if it
  matches none (possible only with stale role data), show the section's
  empty line rather than an empty hole.
- The full crop list arrives with the page data (§Data) — the grid never
  fetches.

### 5. Bottom row — recent feed + the note panel

- Left: "Recently restocked and newly listed" — the existing `recent`
  feed, same data, same row content (variety link, seller link, event
  label, friendly date, `AvailabilityBadge`), including the empty state.
- Right: the dark-green panel. Heading is the exact string below; body
  copy in the concept's words, counts from data: every Shop button goes
  straight to the seller's own shop, where you buy it from them; each of
  the {sellers} sellers has a shop page of their own in the directory.
  Panel link: "Browse the sellers →" to `/seller`.
- Closing line under the row: the waiting-list fact with the live
  `noSellerCount`: "{n} varieties have no seller yet — each of those pages
  carries a waiting list, with email and optional text alerts." Link
  "Browse varieties" to `/variety` if the design needs a target.

### What goes away

The 3-step walkthrough cards and the two feature cards are replaced by
§§2–5 (their facts are redistributed: basics teaching → §2, seller pages →
§5, waiting list → §5 closing line). The `HomeMotifDivider` / `PodDivider`
brand dividers may be retained between sections where they serve the new
layout — the stitched, handmade brand detail is part of the design
language; keep it coherent, don't strand a divider against a section that
no longer exists.

## Standing copy rules (hard)

- The line **"We don't sell seed."** appears exactly, with the straight
  apostrophe, as the §5 panel heading. Preserve the current rendering
  technique (the raw-apostrophe span in today's `+Page.tsx`) or an
  equivalent that emits the exact bytes — React's entity escaping must not
  change it, and tests pin the exact string.
- **Prices are never shown anywhere on the page.** No price fields exist
  in the home data; do not add any.
- **Packet sizes** are named in the lede (they live on variety pages); no
  fabricated packet data on this page.
- All counts, dates, names, and stock states come from the data hooks —
  **nothing hard-coded**: no "990", no "124", no role counts, no season
  counts, no sample varieties, no sample sellers anywhere in markup or
  fixtures presented as content. (Test fixtures are tests, not content —
  but update them to the new structure honestly.)

## Data

- Extend the home data path so `+data.ts` also returns the crop list:
  `loadCropIndexData(api, cache)` — the same cached read the `/crop` page
  uses (the shared DataCache "crops" entry, snapshot-backed since PR
  #150). `resolveHomeBrowse` gains the crops alongside `counts`,
  `coverage`, `recent`; `HomeData` in `app/src/data/load.ts` grows the
  field. The homepage stays prerendered with data-change invalidation.
- **Performance contract:** this page must not add any per-request
  full-catalog scan, any new API endpoint, or any new D1 query. Its data
  cost is exactly: the existing home read + the existing cached crop-index
  read, both already paid by other pages and purged by the same
  revalidation path. State this accounting in your summary (which cache
  entries the page reads, and confirmation that no v2 code changed).

## Tests

- Baseline first: run `npm run verify` in `app/` on the untouched tree and
  record the counts (see Verify).
- Update every homepage assertion to the new structure: hero (painting URL,
  H1, search form present and still a GET to `/search`), stat chips and
  coverage line rendering the fixture counts, role cards (six real roles,
  live primary counts from fixtures, definitions present), season panels
  (live counts; null-season crops excluded), crop grid (resting top-6
  ordering; card links `/crop/{slug}`), recent feed, the exact
  "We don't sell seed." string, the legacy-filter notice behaviour
  (unchanged), and the no-prices rule (no price-shaped content in the
  rendered page).
- Add DOM tests for the role-filter interaction: selecting a role filters
  the grid by primary-or-secondary match, "All roles" restores, active
  state is exposed to assistive tech. New tests must genuinely fail on the
  starting tree (they assert behaviour that does not exist yet) — if a new
  test passes before your change, it is not testing the change; fix the
  test.
- Never weaken or delete an assertion to make a test pass. If an existing
  assertion pins behaviour this brief explicitly replaces (the walkthrough
  sections), update it to the replacement behaviour and say so in the
  summary; if one pins behaviour this brief does not mention, stop and
  flag it in the summary rather than relaxing it.

## Verify (required)

1. Baseline `npm run verify` in `app/` before changes; record test
   files/tests.
2. Final: `npm run verify` in `app/` passes in full, AND `npm run verify`
   in `v2/` (which chains `verify:spa` into `app/`) passes.
3. Report baseline vs final counts in your summary — the workflow adds its
   own accounting to the PR body; your summary is the builder accounting
   that accompanies it.

## Acceptance — rendered, measured, and looked at

The gate re-checks all of this from the built product; build to it:

- **Screenshots at 390×844, 768×1024, and a desktop width** of the built
  homepage, top and scrolled: the painting reads as one garden (no
  squeeze — the hero img's rendered rect matches its designed box at each
  size), copy is legible over the gradient everywhere, role cards read as
  one family with the site's other cards, season panels sit side-by-side
  at iPad/desktop and stack cleanly on phone, nothing clipped, nothing
  overlapping, no horizontal scroll. The visual verdict is stated
  separately from the functional verdict in the gate; sloppy spacing,
  misaligned chips, or a cramped hero fail it exactly like a bug.
- **Interaction:** search submits to `/search` with and without JS; role
  filtering works after hydration and the floor is complete without it;
  every link on the page resolves to a route that exists on main today.
- **Safari 13.1.2 compatibility must not regress:** the built CSS/JS is
  scanned for the banned patterns — no `color-mix()`, no `inset`
  shorthand, no flexbox `gap`, no `aspect-ratio`, no `@container`, no
  `@property`, and no banned JS (logical assignment, `replaceAll`, `.at()`,
  `Object.hasOwn`, `structuredClone`, `Promise.any`, lookbehind). Follow
  the fallback conventions the Safari sweep (PR #156) established in this
  codebase; the existing compat test must stay green.
- **Data truth:** with the test fixtures, every number on the page equals
  the fixture's computed value; with live data, the page shows the live
  catalog's numbers (today: 990 varieties · 124 crops · 83 sellers ·
  1,667 listings; role primaries 6/17/34/31/13/23).

## Explicitly out of scope

- Tab bar (in flight, another run), sellers page + filter chips (in
  flight, another run), `/crop` filters, `/floral-design-basics`,
  CSN/stock-check, any `v2/` or API work, any artwork work, any deploy
  (merging deploys this repo automatically — your deliverable is the PR).

## Result to return

A PR against `main` with: the rebuilt homepage per §§1–5; the extended
home data path; updated + new tests; baseline-vs-final verify accounting;
the performance accounting (cache entries read, no v2 changes); which
preload choice you made for the hero; and any place you had to deviate
from this brief, named plainly with the reason.
