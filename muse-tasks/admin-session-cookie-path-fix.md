# Fix — admin session cookie Path=/admin starves the SPA's admin reads (empty review queue)

## Why (diagnosed 2026-12-02 — post-flip defect, admin-only; the public site is unaffected)

The converted admin shows an empty review queue ("Nothing waiting",
"You have 0 pending reviews", every count 0) while production D1 holds
**1,155 pending review items**. The backend logic is correct; the reads
never arrive authenticated. The full causal chain, verified from source
plus live probes:

1. `v2/lib/admin-auth.ts` — `adminSessionCookie()` composes
   `sf_admin_session=<token>; Path=/admin; Max-Age=…; HttpOnly; Secure; SameSite=Lax`.
   The internal sign-in verify route
   (`v2/app/api/internal/admin/sign-in/verify/route.ts`) returns that
   cookie verbatim, and the app passes it through to the browser
   unchanged. In v2's own layout this was harmless — every admin
   surface lived under `/admin/*`.
2. The converted app reads admin data **client-side** from
   `/api/internal/admin/*` (`getAdmin()` in
   `app/src/components/admin/api.ts`, called by every admin page
   container for home, review/queue, sellers, listings, varieties,
   accounts, statistics). Under RFC 6265 §5.1.4 path-match, a
   `Path=/admin` cookie is sent ONLY to `/admin` and `/admin/*`
   request paths — never to `/api/internal/admin/*`. The browser
   withholds the session cookie from every one of those fetches.
3. The app Worker's relay forwards whatever cookie arrives (none) to
   the API origin; v2's gate answers **401 signed_out** — verified
   live 2026-12-02 against both origins (og + the app origin return
   the identical 401 problem body when no cookie is presented, which
   is exactly what the signed-in browser's fetches receive).
4. Sign-in and the admin shell still work, which is why this hid:
   page loads are `/admin/*` (cookie attached), the SSR `+data`
   forwards the page request's cookie server-side, and the
   decide/action POSTs are also `/admin/*`. Only the client-side
   GET reads starve.

## The change (v2/ only — the app is NOT touched)

- `adminSessionCookie()`: `Path=/admin` → `Path=/`. Cookie name,
  Max-Age, HttpOnly, Secure, SameSite=Lax all unchanged.
- The clear cookie (`ADMIN_COOKIE_CLEAR`, exported as
  `clearAdminSessionCookie`): `Path=/admin` → `Path=/` (a clear only
  deletes the cookie whose Path matches).
- Legacy cleanup, so a browser that signed in before this fix ends
  with exactly one session cookie: the sign-in verify responses
  (BOTH `v2/app/api/internal/admin/sign-in/verify/route.ts` and
  v2's own `v2/app/admin/sign-in/verify/route.ts`) additionally send
  a clear for the legacy scope (`sf_admin_session=; Path=/admin;
  Max-Age=0; …`), and the sign-out paths (the internal routes
  table's sign-out row in `v2/lib/api/internal-admin-routes.ts` and
  `v2/app/admin/sign-in/sign-out/route.ts`) clear BOTH scopes.
  (Two same-name cookies at different Paths are both sent to
  `/admin/*`, longest Path first, and `readCookie` takes the first —
  the stale one would shadow the fresh one there without this.)
- Nothing else: no schema, no service behavior, no route shapes, no
  public-surface change. v2's own `/admin` UI on the og origin keeps
  working (its paths sit under both scopes).

## Tests first (starting red — record the red run in the PR body)

- A test pinning the composed session cookie: carries `Path=/` and
  does NOT carry `Path=/admin` (fails on the current tree).
- A cookie-jar test using an RFC 6265-faithful jar (follow the
  suite's existing integration patterns — `v2/tests/integration/
  admin-auth.test.ts` is the neighbourhood): take the sign-in
  verify response's Set-Cookie into the jar at a test origin, then
  assert the jar presents `sf_admin_session` for BOTH
  `/api/internal/admin/home` and `/admin` (the `/api/...` assertion
  fails on the current tree).
- Tests that verify + sign-out responses carry the legacy
  `Path=/admin` clear alongside the new-scope cookie/clear.
- Full `npm run verify` in v2/ green (it chains the app suite via
  `verify:spa` — cite BOTH tallies in the PR body, plus the
  starting-red proof and the C1 builder accounting).

## Out of scope

- The app-side fail-open (empty state on a failed read) — a separate
  task (`admin-reads-fail-loud.md`) covers it; do not touch app/.
- No changes to any review item or any production data.
