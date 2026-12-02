# Fix — admin home "How the site is doing" band silently vanishes on a failed snapshot read; error cards render hollow

## Why (diagnosed 2026-12-02)

Hue's live signed-in drives on https://seeds.hues.flowers/admin
(2026-12-02) found the admin home inconsistent across loads: on the
post-sign-in landing the "How the site is doing" snapshot band
rendered; on later loads of the same page in the same session the
band was entirely absent — the page went from the section heading
straight to "Most wanted" / "Recent decisions" — while the queue
cards and the total (1,156) rendered correctly every time. A band
that appears and disappears between loads reads as broken data even
when the underlying numbers are fine.

The mechanism (in the code, both halves required):

1. Backend — `v2/lib/api/internal-admin-routes.ts`, the `home`
   handler: `ctx.services.adminStatistics.snapshot().catch(() => null)`
   and `snapshot: snapshot ?? { cards: [] }`. Any failure of the
   statistics snapshot read is swallowed into an EMPTY cards array —
   indistinguishable downstream from "no band".
2. Frontend — `app/src/components/admin/HubView.tsx`,
   `StatsSnapshot`: `if (cards.length === 0) return null;` — an
   empty cards array removes the entire band with no message. And a
   card in its error state (`error: true`, `total: null`,
   `noData: null`) falls through to render only its label and
   caption — a hollow card with no explanation.
3. v2's own component (the port source, `v2/components/admin/
   StatsSnapshot.tsx`) had both cases covered: a null snapshot
   rendered a band-level alert ("These stats didn't load." + Try
   again), and an error card rendered "These stats didn't load."
   with a retry link. The SPA port dropped both. The SPA's own
   Statistics page kept the vocabulary — `StatisticsView.tsx`'s
   `SiteStatCard` renders "This card didn't load." for error cards —
   only the home band lost it. This is the same fail-open class PR
   #98 closed for the section list reads; the snapshot sub-read sits
   inside the /home payload, outside that guard.

What the band's figures ARE (for the records, so the fix is aimed
correctly): the four cards are 7-day ACTIVITY totals — Visitors,
New accounts, Waitlist signups, Clicks to sellers — each carrying
its "Last 7 days" period caption. They are not, and never were,
catalog totals; no code path renders catalog counts (sellers /
listings / crops / varieties) on the admin home. The figures in the
drive report ("17 sellers / 1,157 listings / 14 crops / 7,000
varieties", "Decisions 4 total / 4 approve / 0 reject") match no
code path and no production D1 truth (83 sellers, 1,546 live
listings, 124 crops, 869 varieties; 163 approved + 1 merged +
rejected review items resolved — there is no decisions tally
anywhere in the product; "Recent decisions" is a list of at most 6
plain-language lines). Treat those reported figures as unverified;
the fix below makes the band's rendering honest and consistent,
and the post-deploy live drive re-reads the band as ground truth.

## The change (v2 route + app HubView — no visual redesign)

Function only. A Mina/Elena admin polish audit is running in a
parallel lane: keep markup shape and class names stable; do not
restyle anything.

### Backend — the home snapshot contract: always four cards

- `v2/lib/api/internal-admin-routes.ts` (`home` handler): a failed
  snapshot read must NOT become `{ cards: [] }`. On failure, return
  the snapshot as four ERROR cards in the standard card shape
  (`key`, `label`, `href`, `caption`, `total: null`, `delta: null`,
  `trend: null`, `thinLine: null`, `noData: null`, `error: true`)
  with the same keys/labels/hrefs as the live cards (visitors,
  accounts, waitlist, clicks) and the 7-day period caption. Build
  them via a helper exported from `v2/lib/admin/statistics.ts`
  (e.g. `snapshotErrorCards()`) so labels/captions stay defined in
  one place. The queue cards, decisions, wanted and totalWaiting in
  the same payload are unaffected — they already render correctly
  and must keep doing so even when statistics fail.
- The statistics service's own per-card error degradation
  (`siteCard` / `visitorsCard`) is unchanged.

### Frontend — the band never renders nothing or hollow

`app/src/components/admin/HubView.tsx` (`StatsSnapshot`):

- An error card renders its message — mirror the app Statistics
  page's own wording: "This card didn't load." (keep the label and
  caption rendering as today).
- An empty cards array renders the band-level alert instead of
  null — mirror v2's wording: "These stats didn't load." with a
  "Try again" link to `/admin`, `role="alert"`, using the existing
  admin classes (no new visual design).
- Live cards, no-data cards and captions render exactly as today.

## Tests first (starting red — record the red run in the PR body)

- v2 integration (extend `v2/tests/integration/internal-admin.test.ts`
  or a sibling): the `home` route with the statistics service made
  to throw → the response still carries `snapshot.cards` of length
  4, every card `error: true`, and the queue cards / totalWaiting
  are intact. Red today: the route answers `snapshot: { cards: [] }`.
  The healthy-path home test (existing coverage) stays unweakened.
- App DOM (new file `app/tests/dom/admin-home-snapshot.test.tsx`,
  harness: `admin-load-errors.test.tsx` / `admin-surfaces.test.tsx`):
  - HubView with one error card among live cards → the error card
    shows "This card didn't load." and the live cards render their
    totals. Red today: the error card is hollow.
  - HubView with `snapshot={{ cards: [] }}` → the band-level
    "These stats didn't load." alert renders. Red today: the band
    renders nothing.
  - The admin home page with a /home payload whose snapshot cards
    are all error cards → four error messages render and the queue
    cards still show their counts.

Existing assertions are never weakened. Full `npm run verify` in
v2/ green (it includes the app verify via `verify:spa`). Cite the
tallies, the starting-red proof, and the C1 builder accounting in
the PR body.

## Out of scope

- The statistics page itself (`/admin/statistics`) — its cards
  already render error states correctly.
- The snapshot's data sources, windows, or card set — the 7-day
  activity measure is the designed one; only its failure rendering
  changes. No new catalog-total cards.
- "Recent decisions" content or shape (a list, not a tally) —
  unchanged.
- Visual design, layout, CSS — the parallel polish lane owns it.
- Session/cookie behaviour (PRs #98/#100/#103), queue counts, and
  every public surface. No production data changes.
- Workflow files are never part of the build tree.
