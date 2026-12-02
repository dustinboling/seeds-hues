# Fix — the app server collapses the sign-in verify response's two Set-Cookie headers into one (admin sign-in broken)

## Why (diagnosed + reproduced 2026-12-02 — regression from PR #100, admin-only; the public site is unaffected)

PR #100 fixed the empty review queue by moving the admin session cookie to
`Path=/` and having the sign-in verify response ALSO send a legacy clear for
the old `Path=/admin` scope. Admin sign-in on https://seeds.hues.flowers has
been broken ever since that deploy: the code verifies (production D1 shows
codes id 8/9/10 consumed, 0 wrong attempts), the browser is redirected to
`/admin`, and lands back on the sign-in form — never signed in.

The v2 side is CORRECT — proven by direct jar test: v2's internal verify
response carries two distinct `Set-Cookie` headers, and a browser-faithful
jar that applies them keeps the `Path=/` session. The break is in the APP
server's own admin-handler path (the browser posts the code form to
`/admin/sign-in/verify` on the app origin — `BusyForm action="/admin/sign-in/verify"`
— NOT through the `/api/internal/admin/*` relay, which is fine):

1. `app/server/worker-handler.ts` — `serviceFetchFor()` reads the backend
   response's cookie as `r.headers.get("set-cookie")` (line ~233). Per the
   Fetch spec, `Headers.get("set-cookie")` joins multiple Set-Cookie values
   into ONE comma-joined string.
2. The shared contract only carries one string: `ServiceFetch` returns
   `setCookie: string | null` and `HandlerResult` carries `setCookie?: string`
   (`app/src/server/admin-handlers.ts` lines 34/37–38; forwarded by
   `handleSignInVerify` lines 134–135 and `handleSignOut` line 153).
3. The Worker mount emits that single string as the response's one
   `Set-Cookie` header (worker-handler.ts lines ~417/426). A browser parses
   it as ONE cookie: the duplicate attributes resolve last-wins, so the
   session cookie arrives as `Path=/admin; Max-Age=0` — a dead clear. The
   jar ends EMPTY and the `/admin` gate bounces to sign-in.

Reproduced end-to-end on the current tree (coordinator, 2026-12-02): a stub
backend emitting v2's exact two headers → through `handleWorkerRequest`,
`res.headers.getSetCookie()` returns a list of ONE combined string; the jar
ends empty; `GET /admin` → 303 `/admin/sign-in?next=%2Fadmin`. The same drive
directly against the backend keeps the session and passes.

Sign-out has the same latent defect in reverse: v2's sign-out now returns
TWO clears (Path=/ + legacy Path=/admin); collapsed into one header, only
the Path=/admin entry is deleted and the live Path=/ session cookie
survives sign-out. This fix covers both directions.

Untested-seam note: PR #100's gate jar-tested v2's handlers directly, and
the app suite's stub backend still emits the OLD single-cookie verify
response — which is why every existing test stayed green while production
broke. This task closes both holes.

## The change (app/ only — v2 is NOT touched; it is proven correct)

Thread cookie LISTS through the admin-handler path; never a joined string:

- `app/src/server/admin-handlers.ts`: `ServiceFetch` resolves
  `{ status, json, setCookies: string[] }`; `HandlerResult` carries
  `setCookies?: string[]`; `handleSignInVerify` and `handleSignOut`
  forward the array verbatim.
- Every `ServiceFetch` implementation reads `headers.getSetCookie()`
  (never `.get("set-cookie")`):
  - `app/server/worker-handler.ts` `serviceFetchFor()` (~line 233);
  - `app/server/serve.ts` both implementations (~lines 362 and 414);
  - `app/src/server/admin-page.ts` (~line 27 — the fetchMe path; it
    ignores cookies today but must satisfy the shared type).
  Update any test fixtures/fakes that construct `ServiceFetch` results.
- Both response conversions emit each cookie as its OWN `Set-Cookie`
  header: worker-handler.ts (~lines 417/426 — its `respond()`/`edged()`
  already appends `string[]` values; pass the array) and serve.ts
  (~lines 382/386 — Node's writeHead takes an array for Set-Cookie;
  confirm serve's `edged()` passes arrays through and fix it if not).
- Stub alignment — `app/tests/stub/admin-server.ts` must mirror
  production v2's CURRENT response shapes (its cookie values already
  match; the shapes don't): the verify route (line ~1092) sends BOTH
  the session cookie AND the legacy clear
  (`sf_admin_session=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax`
  — add a `clearLegacyAdminSessionCookie` beside line 38 and send both;
  the stub's `send` must support an array Set-Cookie), and the sign-out
  route (line ~1099) sends BOTH clears, as production's internal
  sign-out does since PR #100.
- Do NOT touch `app/src/server/api-relay.ts` (the `/api/internal/admin/*`
  relay already uses `getSetCookie()` correctly) or anything in v2/.

## Tests first (starting red — record the red run in the PR body)

- A NEW cookie-jar test that drives the REAL browser path through
  `handleWorkerRequest` (follow `app/tests/unit/worker.test.ts` patterns;
  the stub backend above supplies the two-header verify response):
  POST `/admin/sign-in/verify` → assert the app response carries TWO
  distinct Set-Cookie headers via `getSetCookie()` (the session cookie
  and the legacy clear, exact strings) → apply them to an RFC 6265 jar
  (path-keyed, duplicate attributes last-wins, Max-Age=0 deletes — the
  jar semantics matter; a `split(";")[0]` shortcut is the exact
  weakness that let this ship) → GET `/admin` with the jar's Cookie
  header → 200, signed in. On the current tree the jar ends empty and
  the gate answers 303 — that red is the starting proof.
- A sign-out jar case in the same test: sign in through the Worker,
  POST `/admin/sign-in/sign-out`, apply the response's headers, assert
  the jar holds NO `sf_admin_session` at either Path (both clears
  arrived distinctly). Also red on the current tree (the Path=/ session
  survives the collapsed clears).
- Existing assertions are never weakened: the sign-in cases in
  `worker.test.ts`, `tests/unit/admin-stub.test.ts` and
  `tests/build/slice7-admin.test.ts` that read `get("set-cookie")` may
  be adapted ONLY to equal-or-stronger checks (e.g. per-entry
  `getSetCookie()` assertions), never loosened to pass.
- `grep -n 'headers.get("set-cookie")' app/src/server app/server` must
  return nothing when you finish — cite the grep in the PR body.
- Full `npm run verify` in app/ green (lint + typecheck + tests). Cite
  the tally, the starting-red proof, and the C1 builder accounting in
  the PR body.

## Out of scope

- v2/ — production v2's emitted headers are proven correct; no v2
  change, no v2 redeploy.
- Session semantics (7-day absolute expiry, deliberately no idle
  timeout — Dustin's 2026-11-23 ruling), cookie name/attributes, route
  shapes, and every public surface.
- No production data changes; no review items touched.
- Workflow files are never part of the build tree.
