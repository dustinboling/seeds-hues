# Task: Filter pill rows — scroll arrows a mouse user can actually find (shared FilterStrip, app/ only)

## Why (owner-reported, live)

Dustin (the owner), browsing the live site with a mouse on 2026-12-02,
reported that the filter "pill picker" rows have NO arrows on either side
to click: on touch you swipe, but a mouse user gets no visible way to
reach the pills that overflow off the edge — the row just looks cut off.

Read the current code before concluding the arrows exist:

- Every horizontally scrolling pill/filter row in the app runs through
  ONE shared component, `app/src/components/browse/FilterStrip.tsx`
  (consumers: `BrowseFilters`, `SortChips`, `CropDetailFilters`,
  `seller/ShopBrowse`). It is the only `overflow-x: auto` pill row in
  `app/src` (the only other `overflow-x` is an API-docs `<pre>`).
- FilterStrip DOES render chevron buttons — but only after hydration
  measures overflow, positioned absolutely OVER the end chips
  (`left: 0` / `right: 0`, on top of the edge fades), shown only under
  `@media (hover: hover) and (pointer: fine)`, and the at-end button
  renders `disabled` at `opacity: 0.4`. In practice the owner looked for
  arrows and found none. "The buttons exist in the code" is not a fix —
  the defect is that they are not discoverable as scroll controls.

## Outcome (one outcome, gateable)

On a hover-capable fine-pointer device, every FilterStrip row that
overflows shows a clearly visible left AND right arrow button that a
first-time mouse user can find without hovering, hunting, or guessing:

- Both arrows are present whenever the row overflows — including at the
  scroll start, where the left arrow sits visibly dimmed/disabled rather
  than absent or ghosted to invisibility. Same at the far end for the
  right arrow.
- The arrows sit in their OWN space at the row's edges: when arrows
  show, the strip reserves edge room (padding on the scroll list) so an
  arrow never covers, overlaps, or obscures a chip at any scroll
  position. First and last chips are fully visible and clickable.
- Clicking an arrow scrolls the row by ~70% of the visible width
  (existing step), smoothly; the end-states update as the row scrolls
  (existing measure-on-scroll behavior).
- A row that does NOT overflow shows no arrows and reserves no edge
  room — layout identical to today.
- Touch/coarse-pointer rendering is UNCHANGED: no arrows, swipe as
  today, fades as today, and no layout shift at phone widths (390px
  proof at the gate).
- Accessibility (WCAG 2.2 AA floor): the arrows stay real `<button>`s
  with their existing aria-labels ("Scroll <legend> left/right"),
  keyboard-focusable and operable, with a visible focus state at least
  as strong as the chips' own; arrow tab order must not trap or reorder
  keyboard navigation through the pills; the disabled-at-end state must
  not remove the button from the tab order in a way that strands focus
  when it disables while focused (if that edge bites, keep the button
  focusable and make the click a no-op at the end instead — say which
  you chose in the PR body).

Diagnosis requirement: the PR body must state, with evidence from the
code/CSS, WHY the current buttons failed discoverability (which of the
mechanisms above, or another you found) and how the change answers it.
A restyle that cannot name the failure it fixes is not done.

## Expected shape (small)

- `app/src/components/browse/FilterStrip.tsx`: render/structure changes
  only as needed so the strip can reserve edge room when arrows show on
  fine pointers (e.g. a modifier class on `.filter-strip` driven by the
  measured overflow state). Keep the measure/scroll logic and the
  ~70% step.
- `app/src/templates.css`: the filter-strip section ONLY (currently
  ~lines 1127–1216). Arrows always visible under the fine-pointer media
  query (no hover-reveal), edge room via the list's padding when the
  modifier is present, focus-visible styling for the buttons.
- Tests (below). NO per-page forks: all four consumers inherit through
  the shared component. If you find a scrolling pill row that does NOT
  use FilterStrip, name it in the PR body and leave it alone — it is a
  separate slice.

## Acceptance — tests first, starting red

- Add DOM tests (alongside the existing FilterStrip coverage in
  `app/tests/dom/` and the containment unit test
  `app/tests/unit/filter-strip-containment.test.ts`, which must keep
  passing at full strength) proving, against a mocked overflowing row:
  (1) both arrow buttons render when the row overflows; (2) clicking
  right scrolls by ~70% of the visible width and clicking left scrolls
  back; (3) at scroll start the left button is in its disabled/dimmed
  end-state AND still present in the DOM; at the far end the right one
  is; (4) a non-overflowing row renders no buttons. The new assertions
  that pin the NEW behavior (edge room reserved / arrows present at
  scroll start as visible controls) MUST fail on the current tree —
  record the red output in the PR body before fixing.
- NO existing assertion is weakened, removed, or re-scoped. The
  containment test's clipping invariant (chips' sr-only spans stay
  inside the scroller) must survive any padding change — if the padding
  approach breaks it, find another way to reserve the room and say so.
- PR body accounting: the diagnosis (above), starting-red evidence for
  the new tests, and the final verify tallies for BOTH suites (app +
  v2), per the standing gate rule. PR bodies in this repo keep citing
  the v2 tally where the app tally is required — cite both, labeled.

## Out of scope (do not touch)

- `v2/**`, `.github/**`, admin surfaces (`app/src/components/admin/**`,
  `admin.css`) — a parallel polish lane owns admin visuals.
- The homepage components and `app/pages/index/**` — PR #102 owns the
  homepage. NOTE: `app/src/templates.css` is also touched by PR #102,
  but in its homepage sections; keep this diff confined to the
  filter-strip section so the two rebase cleanly.
- Seller `StateFilter` (a wrapping cloud, not a scroll row) and the
  variety page's `SellerFilterSection` chip group (not a FilterStrip
  row) — leave both exactly as they are.
- Chip visuals, counts, legends, filter behavior, URLs, and the no-JS
  link floor: unchanged. The SSR markup stays just the list (arrows are
  a hydrated enhancement, as today).

## Gate

- `npm run verify` in `app/` green on the final tree, AND the workflow's
  `npm run verify` in `v2/` (which chains the app suite) green — both
  tallies in the PR body.
- Rendered proof is the coordinator's gate after the PR lands (desktop
  width + 390px screenshots on a live crop page); your job is the code,
  the tests, and the accounting above.
