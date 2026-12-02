# Slice 9 Phase B — Backend internal mounts in v2 (unsubscribe/describe + internal admin service) + og route

You are building the two backend mounts the SPA cutover (Slice 9) hard-requires, in the **v2 tree only**, plus one wrangler route addition. The converted app in `app/` is already built and gated; it consumes these endpoints at the API origin and today they 404 on production. Read first: `spa-conversion-2026-11-23/SLICE-9-CUTOVER-CHECKLIST.md` Phase B, and the v2 house rule in `v2/AGENTS.md` (this Next version differs from training data — read the relevant guides in `v2/node_modules/next/dist/docs/` before writing route code).

## The contract (do not invent shapes)

The app-side consumers and their pinned contract already exist. Your implementation must match them byte-for-shape:

- Consumers: `app/src/server/admin-handlers.ts`, `app/src/server/admin-page.ts`, `app/pages/admin/*/+data.ts`, `app/pages/unsubscribe/+data.ts`.
- Reference implementation of the service contract: `app/tests/stub/admin-server.ts` (the Slice 7 stub that played this backend; success shapes are v2's `{data, meta}` envelope; errors are problem+json `{type, title, status, detail, code}`; the session cookie is `sf_admin_session`, Path=/admin, absolute 7-day expiry, NO idle timeout; role gates exactly as the stub's `gate`/`gateAdmin` — 401 signed_out, 403 no_role / forbidden, enforced pre-effect on every call).
- v2 already owns every piece of logic: `v2/lib/admin-auth.ts` (same cookie name + session model), `v2/lib/services/accounts.ts` (`describeUnsubscribe`, sign-in code issue/verify), `v2/lib/admin/*` (review queues + review/seller/variety/listing/account services, statistics), `v2/lib/repositories/*`. This is a wiring job: expose those services at the new paths with cookie-session auth. Do NOT change the behavior of any existing v2 route, page, or service; additive only.

## Deliverable 1 — `GET /api/internal/unsubscribe/describe?token=`

New route in v2 (follow the precedent of `v2/app/api/internal/seller-status/[slug]/route.ts`). Behavior, from `app/pages/unsubscribe/+data.ts` and `describeUnsubscribe`:

- Valid token (`u{id}.v{id}` or `u{id}.all` + HMAC, verified by the existing service): 200 with `{data: {kind: "variety" | "all", variety: {name, slug} | null}, meta: {generated_at}}`. An entry-less variety scope correctly answers `variety: null` (production `waitlist_entries` is empty today).
- Invalid / malformed / bad-signature token: the app treats ANY non-200 or unparseable answer as the invalid-link state; answer 404 problem+json (code `invalid_token`) — never a 500, never a scope.
- No state changes (a read only; link scanners must not unsubscribe anyone).

## Deliverable 2 — `/api/internal/admin/*` service

New route(s) in v2 under `app/api/internal/admin/` implementing the full surface the app calls, delegating to the existing v2 admin/account services, with the stub's session + role enforcement on every endpoint:

- `GET /api/internal/admin/me` — session resolution incl. the A3 expired-session email behavior the stub pins.
- `POST /api/internal/admin/sign-in/request` `{email}`; `POST /api/internal/admin/sign-in/verify` `{email, code}` (sets the session cookie exactly as v2's own admin sign-in does); `POST /api/internal/admin/sign-out` (clears it).
- `GET /api/internal/admin/home`
- `GET /api/internal/admin/review/queue`, `GET /api/internal/admin/review/detail`, `GET /api/internal/admin/review/decided`, `POST /api/internal/admin/review/decide`
- `GET /api/internal/admin/sellers`, `GET /api/internal/admin/sellers/{id}`, `GET /api/internal/admin/seller-options`, `POST /api/internal/admin/sellers/actions`
- `GET /api/internal/admin/varieties`, `GET /api/internal/admin/varieties/{id}`, `POST /api/internal/admin/varieties/actions`
- `GET /api/internal/admin/listings`, `GET /api/internal/admin/listings/{id}`, `POST /api/internal/admin/listings/actions`
- `GET /api/internal/admin/accounts`, `GET /api/internal/admin/accounts/{id}`, `POST /api/internal/admin/accounts/actions`
- `GET /api/internal/admin/crops`
- `GET /api/internal/admin/statistics/overview`, `GET /api/internal/admin/statistics/popularity`

Derive each endpoint's request/response fields from the app consumers and the stub — they agree; where a query parameter is used (pagination, filters, ids), the +data files name it. Duplicate holds stay decidable ONLY through the decide path (the key-API refusal the stub documents must hold: no new key-auth path may decide a hold).

## Deliverable 3 — og route in `v2/wrangler.jsonc`

Add a second custom-domain route `{ "pattern": "og.seeds.hues.flowers", "custom_domain": true }` alongside the existing `seeds.hues.flowers` route. Nothing else in the file changes (bindings, cron, vars, secrets posture all identical).

## Tests (discriminating, written first)

Add v2 tests that fail on the current tree and pass with your build, covering at minimum: describe with a valid variety token, a valid all token, and an invalid token (404, no scope); `/me` signed-out (401 signed_out), with a real session (200 signed_in), and with an expired session (the A3 answer); a reviewer-role refusal on an admin-only action (403 pre-effect — assert no effect row changed); one decide round-trip on a review fixture; one section action (sellers or varieties) round-trip. Use the repo's existing v2 test harness/fixtures pattern. Do not weaken any existing test or assertion.

## Invariants / out of scope

- No changes under `app/`; no changes to existing v2 routes/pages/services' behavior; no schema changes or migrations; no price anywhere in any response beyond what existing services already return to admin surfaces (public surfaces unchanged).
- US spelling. No workflow files (`.github/workflows/*`) in the diff.
- The full v2 verify (`npm run verify` in `v2/`, the repo's chained gate) must be green, with your new tests counted.
- Grep your own diff for every handler/service name you reference and confirm each exists and is imported correctly before finishing; no referenced-but-unwritten functions.

## Accounting (C1)

Append to the PR body before finishing: what was built per deliverable, the endpoint census, test counts (new + total) with the starting-red evidence for the new tests, and anything you deliberately left out with the reason.
