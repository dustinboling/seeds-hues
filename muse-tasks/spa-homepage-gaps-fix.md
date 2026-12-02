# SPA homepage gaps fix — restore the Season + Sowing Method filter strips, match production's restocked styling, measure the hero column

Repo: dustinboling/seeds-hues. Work ONLY in `app/` (the converted Vike SPA).
Do NOT touch `v2/`, production, the preview Worker config, or any other
route's behavior. This is a pre-cutover parity fix on the homepage (`/`)
only. The Slice 9 cutover is OUT OF SCOPE.

## Why

Dustin compared the production homepage (v2, https://seeds.hues.flowers/)
against the SPA preview on 2026-11-27 and Hue verified three design
deltas against both live pages. He ruled: fix the gaps first, then cut
over. Production is the spec — determine every behavior from the live
production homepage and the v2 source named below; do not invent.

## Item 1 — Restore the homepage Season + Sowing Method filter strips

Production's homepage "Browse by crop" section is an in-place browse
surface (v2 `components/home/HomeBrowse.tsx`, driven by
`components/ui/InPlaceBrowse.tsx` + `lib/browse.ts`, data from
`/api/browse/crops`). The app homepage (app/pages/index/+Page.tsx)
currently renders only the count line and a static capped grid — the
entire filter layer is missing. Restore it in the app's own idiom,
reusing the app's existing browse components
(`src/components/browse/FilterStrip.tsx`, `AppliedRow.tsx`,
`BrowseFilters.tsx`, `InPlaceNav.tsx`) and the patterns the other app
browse surfaces already use:

- Two filter groups, in this order, between the count line and the crop
  grid, inside a nav/fieldset structure matching production's semantics
  (group legends "Season" and "Sowing method"):
  - **Season** (single-select): All · Cool Season Hardy Annuals ·
    Warm Season Tender Annuals — params `?season=cool|warm`
    (v2 `SEASON_PARAMS`: cool = cool_season_hardy_annual,
    warm = warm_season_tender_annual).
  - **Sowing method** (single-select): All · Direct Sow ·
    Start indoors — params `?method=direct|trays`.
- Every chip carries its option count, rendered exactly as the app's
  other filter strips render counts (visible parenthesized count +
  sr-only "N crops"). **Facet-count semantics are settled and binding:
  a group's counts are computed EXCLUDING that group's own active
  filter but INCLUDING the other group's** (production v2 behavior,
  ruled correct 2026-11-26). Live production at brief time reads
  Season All 124 / Cool 52 / Warm 36 and Method All 124 /
  Direct Sow 50 / Start indoors 114 — these are data-derived and will
  drift; never hardcode them outside test fixtures.
- Filtering applies IN PLACE (no document reload), the URL stays
  shareable (`/?season=cool`, combinable with `?method=`), and a fresh
  SSR/pageContext load of a filtered URL renders the same filtered
  state (the F2 lesson from PR #86: client navigation and SSR must
  agree — prove both).
- The count line stays a persistent live region
  (`data-testid="filter-result"`, aria-live polite) and reads as
  production's: `N crops` at rest; `N crops · <active labels>` when
  filtered (v2 `cropBrowseCountLine`).
- An applied row appears when any filter is active, with per-filter
  removers and Clear all (production's InPlaceAppliedRow behavior, app
  idiom via the existing AppliedRow component).
- Grid behavior matches production: at rest, the resting order
  (varieties-with-sellers desc, name asc, slug tiebreak — the existing
  `homeCropOrder`) capped at HOME_CROP_CAP (12) with the
  "Showing X of N crops — see all crops" cap line; **when any filter
  is active the cap lifts** (every match shows), the grid keeps the
  filtered payload's A–Z order, and the cap line disappears.
- Filtered-empty state: production's exact copy "No crops match."
  (v2 `EMPTY_CROP_BROWSE`) with the applied row still visible for
  recovery; keep the existing `data-testid="home-crop-empty"` hook.
- Crop data already carries what filtering needs: `ApiCrop.season_class`
  and `ApiCrop.sowing_methods` are in the home payload — filtering and
  counts must derive from the same crop set the grid renders, so SSR,
  client state, and counts can never disagree.
- **Overflow guard (paid-for trap, PR #85):** the chips' sr-only count
  spans must stay anchored inside their scroller
  (`.filter-strip-list { position: relative; }` stands). The finished
  homepage must pass the overflow sweep: `scrollWidth == clientWidth`
  at 390px and desktop widths, at rest and with every filter
  combination applied.

## Item 2 — "Recently restocked and newly listed" styling parity

Production renders each entry as: variety name as a `font-medium` link
with NO underline, seller name as a link inside the muted context span,
an availability badge at the right. The preview styles the variety link
underlined (`.recent-variety-link` in app/src/templates.css carries
only font-weight; the underline arrives from elsewhere in the cascade).
Find where the underline actually comes from and make the rendered
result match production exactly: variety link font-weight 500, no
underline in any state production doesn't underline; seller link and
context muted as production. Do not change the section's content,
order, links, or badges.

## Item 3 — Hero column measurement (measure first; fix only if real)

Dustin's screenshots suggested the preview hero renders slightly
paler/smaller with the kicker wrapping at a different point — possibly
a content column a few px narrower than production. MEASURE, do not
eyeball: record the rendered content-column width (getBoundingClientRect
of the hero text column and the page's main content wrapper) on the
locally served build vs the values derivable from production's layout
at the same viewport widths (390px and a desktop width). If a real
width difference exists, fix its cause so the app matches production's
column. If the widths match, change nothing and record the measurements
as the proof. Either way the measurements land in the PR body.

## Acceptance tests — written FIRST, proven red on the starting tree

Add discriminating tests before implementing; record each failing on
the starting tree (test name + failure) in the PR body:

1. Homepage renders both filter strips with the three Season options
   and three Sowing method options in production's order, each with a
   count, from a stubbed crop set whose expected counts are computed
   by hand in the fixture.
2. Facet semantics: with season=cool active, the Method counts reflect
   the cool-filtered set while the Season counts still reflect the
   unfiltered-by-season set (exclude-own-group), and vice versa.
3. Selecting a chip filters the grid in place: the rendered crop names
   and the count line update to the filtered total and labels; the cap
   line is gone; Clear all restores the resting capped grid.
4. SSR/pageContext agreement: a request for `/?season=cool&method=trays`
   renders the same filtered grid + counts as the client-side
   navigation to the same URL (guards the F2 class).
5. Restocked entries: the variety link's computed style has no
   underline and font-weight 500 (DOM/computed-style assertion, not a
   class-name snapshot).
6. Overflow: homepage document scrollWidth == clientWidth at 390px
   with both strips rendered and a filter applied (follow the existing
   overflow-sweep test pattern from the visual-fix round if one exists
   in the suite; otherwise add it in that pattern).

## Invariants

- Prices are never shown anywhere (standing rule) — this change adds
  no price data to any surface.
- No other route's behavior, markup, or data changes. The diff stays
  inside the homepage page/data/components and the CSS it needs;
  shared browse components may be reused but not behaviorally changed
  for other surfaces (if a shared change is unavoidable, its existing
  tests must pass unmodified and the PR body must name it).
- The overflow guard `.filter-strip-list { position: relative; }`
  remains intact.
- Existing verify stays green in full: run `npm run verify` in `app/`
  yourself (npm ci in app/ first — the workflow installs only v2 deps)
  and report the file/test tallies in the PR body, alongside the
  workflow's own v2 gate result. Builder accounting (verify attempts,
  repair turns, token/cost summary if available) appended to the PR
  body before the PR is opened for review.
- US spelling in copy and comments. No new dependencies.

## Out of scope

- The Slice 9 cutover, the og.seeds.hues.flowers move, any deploy.
- Any other page, the tab bar, admin, OG rendering, sitemap/lastmod.
- Redesigning the strips: production parity is the whole job.
