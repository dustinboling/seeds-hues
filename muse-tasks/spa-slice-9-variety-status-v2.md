# Slice 9 Phase C fix — mount GET /api/internal/variety-status/[slug] in v2

## Why (measured at the Phase C rehearsal, 2026-12-01 — a cutover STOP)

The converted app's variety route resolves an API-404 slug through
`GET /api/internal/variety-status/<slug>` fetched at the API origin
(the app's `internalBase` = the origin of `SEEDS_API_BASE`). That mount
exists only in the app Worker's own entry — v2 never had it (its sibling,
`/api/internal/seller-status/[slug]`, IS a shipped v2 route, which is
why seller 404/410 works and variety does not). Against every real
deployment the lookup 404s, the fail-closed client throws, and the page
500s. Measured live on the preview Worker (production API origin):

| URL | v2 production | app preview | wanted |
|---|---|---|---|
| /variety/definitely-not-a-variety-xyz | 404 | **500** | 404 |
| /variety/sweet-pea-luminosity-mix (soft-deleted) | 404 | **500** | 404 |
| /variety/flowering-tobacco-marshmallow (soft-deleted) | 404 | **500** | 404 |

Merged slugs (none exist in the catalog today) would 500 instead of
301ing to the survivor, by the same path.

## The change (v2/ only — the app is NOT touched)

Add the variety-status mount to v2, mirroring the shipped seller-status
route (`v2/app/api/internal/seller-status/[slug]/route.ts`) in shape and
headers:

- `GET /api/internal/variety-status/[slug]` — ALWAYS 200 JSON
  `{ "status": ..., "merged_into": ... }` (this is the exact contract
  the app's `parseVarietyStatus` validates and its own app-side mount in
  `app/src/server/variety-status.ts` implements — mirror that logic):
  - no variety row for the slug → `{status:"unknown", merged_into:null}`
  - row with `deleted_at` set → `{status:"deleted", merged_into:null}`
  - row with status `merged` → `{status:"merged", merged_into:<slug of
    the merged_into_id row, or null if it cannot be resolved>}`
  - otherwise → `{status:"active", merged_into:null}`
- Headers like seller-status: `Cache-Control: no-store`,
  `X-Robots-Tag: noindex`, JSON content type. Invalid slug shapes answer
  the unknown body (seller-status's precedent: its "missing").
- Put the lookup where it belongs in v2's layering (the catalog service
  that backs sellerStatus is the natural home — follow its pattern);
  the route stays a thin shell. No changes to any existing route,
  service behavior, or schema. No migrations.

## Tests first (starting red)

Integration tests in v2's suite pinning all four statuses against
fixtures (active / unknown / soft-deleted / merged with a resolvable
target + merged with an unresolvable target), the always-200 rule, and
the no-store/noindex headers. They must fail on the starting tree (the
route does not exist) and pass with the change; state that in your
accounting.

## Verify

Full `npm run verify` in v2/ green (the chained app verify:spa must stay
green untouched). Accounting names the service function used/added and
confirms no existing behavior changed.
