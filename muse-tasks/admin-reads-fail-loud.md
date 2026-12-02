# Fix — admin reads must fail loud (a failed admin fetch must never render the all-clear)

## Why (diagnosed 2026-12-02 — the silent half of the empty-queue defect)

Every admin page container initializes empty state and replaces it
only on success:

- `app/pages/admin/index/+Page.tsx` — `useState(EMPTY)`, then
  `if (r.ok) setHome(r.data)`; on any failure the page renders
  `totalWaiting === 0` → "Nothing waiting. The directory is up to
  date."
- The identical pattern in `review`, `sellers`, `listings`,
  `varieties`, `accounts`, `statistics` (`+Page.tsx` each): rows
  `[]`, totals `0`, and the designed zero-state copy renders as if
  the read had succeeded with nothing waiting.

On 2026-12-02 this fail-open hid **1,155 pending review items**
behind an all-clear when the underlying reads were 401ing (root
cause: the session cookie's `Path=/admin` scope never reaches
`/api/internal/admin/*` — fixed separately in
`admin-session-cookie-path-fix.md`). Whatever the next cause is, a
failed admin read must be LOUD, never an all-clear.

A second hole in the same seam: `getAdmin()`
(`app/src/components/admin/api.ts`) returns `{ ok: true, data:
undefined }` when a 200 response's body lacks the `{data}` envelope
(unparseable or envelope-less body), poisoning downstream state.

## The change (app/ only — v2 is NOT touched)

1. `getAdmin()`: a response is `ok` only when it is HTTP-ok AND its
   parsed body carries a `data` property (the value may be an
   object, an array, or null per the endpoint's contract — the
   property must be present). Anything else is
   `{ ok: false, code: "bad_response", message: … }` in the site's
   plain voice.
2. Every admin page container (index/home, review, sellers,
   listings, varieties, accounts, statistics): when the section's
   PRIMARY read fails, render an explicit error state in place of
   the list/zero-state content — the failure message from
   `getAdmin()` plus a retry affordance (a reload link/button is
   enough) — using the existing admin vocabulary (StatusBanner /
   Banner components and admin.css classes; new copy in the site's
   plain voice, no design invention beyond the error surface).
   The designed zero states ("Nothing waiting", "You have 0 pending
   reviews", empty lists) may render ONLY after a successful read
   that actually returned zero/empty. Detail-pane reads that fail
   show the error in the pane, not a blank pane.
3. The shell's review badge (fed by each page's `/home` read for
   `totalWaiting`): a failed read must never present a number that
   did not come from a successful read. The badge already renders
   only when the count is > 0, so leaving the count unset on
   failure (badge hidden = unknown) satisfies this — make sure no
   page fabricates a 0-as-known anywhere else either.
4. The app test stub mirrors v2's session cookie
   (`app/tests/stub/admin-server.ts` composes
   `Path=/admin` exactly like v2). Update the stub's session +
   clear cookie composition to `Path=/` so the stub stays a
   faithful mirror of the fixed v2.

## Tests first (starting red — record the red run in the PR body)

- `getAdmin()` unit test: a 200 response with an envelope-less body
  returns `bad_response`, not `{ok:true, data:undefined}` (fails on
  the current tree).
- Page-container coverage, following the suite's existing component
  test patterns: with the primary read failing, the admin home
  renders the error state and does NOT render "Nothing waiting";
  the review page renders the error state and does NOT render its
  zero-pending copy. (If the suite's harness cannot mount a page
  container, extract the load-state handling into the smallest
  testable unit and pin it there — but a rendered-text assertion is
  the acceptance bar; do not settle for a state-machine-only test
  if a mount is possible.)
- A cookie-jar regression test for the original seam: driving the
  app's own routing (serve harness + stub) with an RFC 6265 jar —
  sign in through the app's verify handler, then read
  `/api/internal/admin/home` the way the page container does, and
  assert the session cookie was presented and real (non-zero)
  totals came back. This test fails against the pre-fix stub
  composition and passes with it — it is the guard that keeps this
  defect class from returning.
- Full `npm run verify` in app/ green, and v2's chained verify
  green overall — cite BOTH tallies in the PR body, plus the
  starting-red proof and the C1 builder accounting.

## Out of scope

- The cookie composition itself — that is v2's task
  (`admin-session-cookie-path-fix.md`); here only the stub mirror
  moves, to match it.
- No visual redesign beyond the error surface. No change to what a
  successful read renders. No production data changes.
