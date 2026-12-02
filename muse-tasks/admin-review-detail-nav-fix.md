# Fix — admin detail panes never load on in-app navigation (review pane blocking; same mechanism in listings/sellers/varieties/accounts)

## Why (diagnosed + reproduced 2026-12-02 — app/ only; the backend detail routes are proven correct)

Since the SPA flip, NO review item can be decided in the new admin. Hue's
live signed-in drives on https://seeds.hues.flowers (2026-12-02, 12:54 and
12:56 PT) showed it in two queues: in `/admin/review?queue=duplicates`,
clicking item review-1242 highlights the card and the URL gains
`&item=review-1242`, but the right-hand decision region keeps rendering
"Nothing waiting in Duplicate varieties." — no details, no decision
controls, no error — unchanged after a full 10-second wait. Same in the
listings queue.

The mechanism (proven, not suspected):

1. The admin pages are Vike SPA pages. Row clicks are client-side
   navigations: Vike re-renders the SAME page component with fresh
   `useData` (new `queue`/`item`/`decided` segment) and does NOT remount
   it. That is why the clicked card highlights (`selected` comes from
   `useData` and updates) while nothing else happens.
2. `app/pages/admin/review/+Page.tsx` loads ALL its data in one
   `useEffect` keyed only on `[queue]` (line ~75). When only `item`
   changes, the effect never refires, the detail read
   (`GET /api/internal/admin/review/detail?kind=…&id=…`) is never
   issued, `detail` state stays null, and `ReviewView` renders the
   queue's zero state for a null detail — the fail-open pane.
3. Coordinator reproduction on the current tree (jsdom, the
   `admin-load-errors.test.tsx` harness): mount the review page with
   `item: null`, let the queue rows render, then rerender with
   `item: "review-1242"` and the URL updated (exactly Vike's client-nav
   shape) → NO detail fetch is issued and the zero line persists. The
   same test mounted fresh WITH `?item=review-1242` loads the pane
   correctly — the backend route, the `{data}` envelope and the fetch
   path are all fine; only the navigation case is broken. This is also
   why full-page loads and deep links always worked.
4. Latent sibling bug in the same effect: when the queue DOES change,
   the effect refires but `detail`/`detailError` state is never reset —
   a stale pane from the previous queue can render against the new
   queue (and persists indefinitely when the new URL has no `item`).
5. The decided segment has the same dead end by construction: the
   detail fetch is skipped when `decided=1`, so a selected decided row
   also renders the queue's zero line. v2 rendered a read-only summary
   card for the selected decided row (name, outcome, decider, time) —
   the port dropped it.
6. The identical mount-only pattern (`useEffect(…, [])` + selection
   from `useData` + detail fetch inside the effect) exists in
   `app/pages/admin/listings/+Page.tsx`, `sellers/+Page.tsx`,
   `varieties/+Page.tsx` and `accounts/+Page.tsx` — same-page selection
   clicks there (`?listing=`, `?seller=`, `?variety=`, `?account=`) hit
   the same wall. The statistics page already keys its effect on its
   segment (`[range, signal, show]`) and is the correct pattern to
   match.

NOT the cause (ruled out): the detail route itself (v2
`review/detail` handler returns the full detail + rank; fresh-load
proof above), the PR #98 `{data}` envelope guard (the read never
fires, so the guard is never reached), the session relay (PRs
#98/#100/#103 — queue list reads ride the same relay and render).

## The change (app/ only — no v2 change, no visual redesign)

Function only. A Mina/Elena admin polish audit is running in a
parallel lane: keep markup shape and class names stable; do not
restyle anything.

### Review page — `app/pages/admin/review/+Page.tsx`

- Key the data effect on the FULL segment from `useData` —
  `[queue, item, decided]` — so any selection or segment change
  refires the reads, exactly as the statistics page keys on its
  segment. Read `show`/`page` from the current URL inside the effect
  (the URL is current whenever the segment changes).
- On every effect run, reset the detail state (`detail`, `detailError`)
  before fetching, so no stale pane survives a navigation; reset the
  segment's list state the same way when the segment itself changes.
- The detail read fires whenever `item` parses to a ref and the
  segment is the waiting segment (as today) — including when ONLY
  `item` changed.

### Review pane states — `app/src/components/admin/ReviewView.tsx`

The pane must say what is actually true (PR #98 doctrine: a zero
state only after a successful read that returned zero):

- detail present → the item panes (unchanged).
- `detailError` → the existing ErrorCard (already wired; it becomes
  reachable once the read actually fires).
- waiting segment, an item IS selected, detail not yet loaded, no
  error → a loading state (plain "Loading…" line in the pane) —
  NEVER the queue zero line.
- waiting segment, NO item selected, queue non-empty → "Pick an item
  from the queue to review it."
- waiting segment, NO item selected, queue empty (total === 0 after a
  successful read) → the queue's designed zero line (unchanged).
- decided segment: a selected decided row renders the read-only
  summary card from the row data (v2's shape: item name as the title,
  its outcome line, then "decider · time" — `DecidedRow` already
  carries `name`, `outcome`, `decider`, `at`; format `at` with the
  existing admin date helpers). No decided row selected →
  "Select a decided item to read it."; `decidedTotal === 0` →
  "No decisions in this queue yet." (v2's wording). No decision
  controls ever render in the decided segment.

### Same-mechanism sweep — listings / sellers / varieties / accounts

In each of `app/pages/admin/listings/+Page.tsx`,
`sellers/+Page.tsx`, `varieties/+Page.tsx`, `accounts/+Page.tsx`:
key the data effect on that page's `useData` segment (its selection
and any tab/filter segment the +data carries) and reset the detail
state on segment change, mirroring the review fix. If you find a page
whose selection does NOT actually arrive via client-side navigation,
say so in the PR body with the evidence instead of changing it.

## Tests first (starting red — record the red run in the PR body)

New file `app/tests/dom/admin-review-nav.test.tsx` (harness:
`admin-load-errors.test.tsx` — mocked `useData`, fetch routed by
path). The rerender-without-remount shape IS the reproduction; every
test below starts red on the current tree unless noted:

- Client-nav selection: mount the review page with `item: null`,
  rows loaded; rerender with `item: "review-1242"` + URL updated →
  the detail read fires, the DuplicatePane renders (item title +
  decision controls), and "Nothing waiting in Duplicate varieties."
  is absent. (Coordinator-proven red: no detail call is issued.)
- Selection pending: with an item selected and the detail read still
  unresolved, the pane shows the loading state, not the zero line.
- Failed detail read after client nav (detail route 500s) → the
  pane renders the ErrorCard with the failure message; the queue
  list stays rendered; the zero line is absent.
- No selection, queue non-empty → "Pick an item from the queue to
  review it."; queue empty → the designed zero line (this one may
  start green for the empty case — keep it as the pin).
- Stale pane: mount duplicates with an item loaded, then rerender
  to listings with NO item → the duplicates item's pane is gone.
- Decided segment: mount `decided=1` with a decided row, rerender
  with that row selected → its summary card renders (name + outcome);
  decided with zero rows → "No decisions in this queue yet."
- Sweep pages: one client-nav selection test per swept page
  (listings, sellers, varieties, accounts) in the same file or a
  sibling — rerender with a new selection and assert the detail
  read fires for the new selection and the pane shows it.

Existing assertions are never weakened. Full `npm run verify` in
app/ green (the workflow's v2 verify includes it via `verify:spa`).
Cite the tally, the starting-red proof, and the C1 builder
accounting in the PR body.

## Out of scope

- v2/ — the backend detail/queue/decided routes are proven correct.
- Restoring v2's auto-select-first-item behaviour: the SPA's
  pick-an-item model stays; whether to auto-select is a UX call
  owned by the parallel polish lane (noted for them in the records).
- The decide POST flow and its redirects (unchanged — decisions
  already navigate via `window.location` full loads).
- Visual design, layout, CSS — the polish lane owns it.
- Session/cookie behaviour (PRs #98/#100/#103), queue counts, and
  every public surface. No production data changes; no review items
  touched by the build itself.
- Workflow files are never part of the build tree.
