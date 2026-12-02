# Task: API-key (Bearer) auth through the apex — the app relay drops the Authorization header (app/src/server only)

## Why (proven live + at unit level, not theory)

Post-flip regression, proven 2026-12-02 ~13:52 PT with the production keys
(values never printed):

- Admin key (api_keys id 4, NOT revoked in D1, last_used 2026-12-01):
  `GET /api/v1/admin/review?limit=1` → **200** at `og.seeds.hues.flowers`
  (v2 direct), **401** at `seeds.hues.flowers` (the app).
- Ingest key: the daily variety scout's `POST /api/v1/ingest/jobs/lease`
  through the apex → **401 "missing, unknown or revoked API key"**. The
  scout added 0 varieties today (9 vetted GeoSeed Toulon snapdragon
  candidates recorded BLOCKED-API; 2 Monaco duplicate-hold submissions
  failed). D1 confirms neither key is revoked and both worked 2026-12-01.

Mechanism, read from the code:

- v2's key-authenticated API reads its credential in exactly one place:
  `v2/lib/api/write-route.ts` (`writeRouter`, serving BOTH the
  `/api/v1/ingest` and `/api/v1/admin` trees) takes the token from
  `Authorization: Bearer <token>` and nothing else.
- The app relays `/api/v1/*` to the API origin through `relayHttp` →
  `forwardHeaders` (`app/src/server/api-relay.ts`). The forward allowlist
  carries `x-admin-key` — a header only the app's TEST STUB reads
  (`app/tests/stub/admin-server.ts`) — but NOT `authorization`. The real
  credential is stripped at the relay, so v2 sees an unauthenticated
  request and answers 401. Both relay sites (`app/server/worker-handler.ts`,
  `app/server/serve.ts`) pass the raw request headers into the same
  `relayHttp`, so `forwardHeaders` is the single drop point.
- Unit-level red proof (coordinator, on main `69da959`):
  `forwardHeaders(new Headers({ authorization: "Bearer X", "content-type": "application/json" }))`
  returns an object with NO `authorization` property.
- Same relay header-loss family as PR #103 (Set-Cookie collapsed on the
  response path) — this is the request-direction sibling. Public API and
  session-cookie admin through the apex both work; only Bearer-key
  traffic fails.

## Outcome (one outcome, gateable)

API-key clients authenticate through the apex exactly as they do on og,
for BOTH scopes (ingest + admin), with nothing weakened:

- A valid key through the apex gets the same answer as on og.
- A wrong or revoked key still gets 401 on both hosts (v2's verify is
  unchanged and remains the only judge).
- Session-cookie admin behavior (PRs #98/#100/#103) does not regress.
- Public routes stay public; unscoped v2 routes ignore the header as
  they do on og today.

Expected shape (small): forward the `Authorization` header through the
relay — an allowlist addition in `forwardHeaders`, with its comment
updated to name v2's Bearer read in `write-route.ts` as the reason.
Keep forwarding `x-admin-key` (the test stub's contract). If you find a
second place in the app server that filters headers for backend-owned
paths, fix it the same way and say so in the PR body; grep your diff and
the app server tree for header allowlists before finishing.

## Acceptance — tests first, starting red

- Add a unit assertion in `app/tests/unit/api-relay.test.ts`:
  `forwardHeaders` forwards `authorization` verbatim. It MUST fail on
  the current tree — record the red output in the PR body before fixing.
- Add a relay-level test: a request carried through `relayHttp` (stubbed
  fetch or the existing test stub server) arrives at the backend WITH
  its `Authorization` header intact, on an `/api/v1/*` path. The helper
  assertion alone is not enough — prove the whole relay path.
- NO existing assertion is weakened, removed, or re-scoped. The existing
  forwardHeaders test (cookie/session context, hop-by-hop + origin
  dropped) must keep passing at full strength — cookie forwarding is the
  PR #98/#100/#103 session path.
- PR body accounting: starting-red evidence for both new tests, the
  final verify tallies for both suites (v2 + app), and the
  header-allowlist grep confirmation from the Outcome section.

## Out of scope (do not touch)

- `v2/**` (the backend is correct; og proves it), `.github/**`.
- Admin page / UI files (`app/src/server/admin-page.ts`,
  `app/src/server/admin-handlers.ts`, admin components): a parallel
  polish lane owns admin visuals. This fix is function-only; the
  expected diff is `app/src/server/api-relay.ts` + tests.
- `postBackendJson` (the public floor form posts — reports and farm
  submissions — carry no key auth by design).
- The scout's blocked submissions themselves: the scout's next run
  retries them once the lane is fixed. Do not submit anything.

## Gate

- `npm run verify` in `app/` green on the final tree, AND the workflow's
  `npm run verify` in `v2/` (which chains the app suite) green — both
  tallies in the PR body, per the standing gate rule.
