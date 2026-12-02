# Slice 9 Phase C — F-1: route the Worker entry's double-fault fallback through the shielded responder

One small defect, carried from the PR #83 preview gate as a Minor and assigned to Slice 9 Phase C by `spa-conversion-2026-11-23/SLICE-9-CUTOVER-CHECKLIST.md` (post-prep additions, F-1).

## The defect

At the end of `app/server/worker-handler.ts`, the catastrophic catch (the double-fault fallback — the handler for when request handling itself throws) builds a bare `Response` outside the module's single responder (`respond()` / `edged()`). A response served from that path therefore lacks the edge header set every other response carries (the security/base headers from `headersFor`, the forced no-store on error statuses, and — in preview mode — the shield's `X-Robots-Tag`). In production mode the same path shapes the catastrophic-500 response.

## The fix

Route the double-fault fallback through the same responder machinery as every other response, so a catastrophic 500 carries: the route-class edge headers for its path, `Cache-Control: no-store` (error-status rule), the app's own 500 body (unchanged wording/shape), and the preview shield header when `SEEDS_PREVIEW` is set. If the responder itself is what failed, the fallback must still answer *something* — keep a last-resort bare response only for the case where the responder throws, and make that layering explicit in code comments.

Mirror the same fix in the Node harness (`app/server/serve.ts`) if it carries the identical bare-fallback pattern; if it does not, say so in the PR accounting rather than changing it.

## Tests (discriminating, written first)

Add a unit test in the worker test suite that forces the double-fault path (a deps/renderer failure inside the catch's own handling, per the existing `app/tests/unit/worker.test.ts` harness patterns) and asserts the response carries the edge headers + no-store (and the shield header in preview mode). It must fail on the current tree and pass with the fix. Do not weaken any existing test or assertion.

## Invariants / out of scope

- No behavior change to any non-fallback path: statuses, bodies, headers of every normal and handled-error response stay byte-identical (the existing worker/headers suites are the proof).
- No changes under `v2/`. No workflow files. US spelling.
- `npm run verify` in `app/` green with the new test counted.

## Accounting (C1)

Append to the PR body: the fallback layering you implemented, the starting-red evidence, test counts, and the serve.ts disposition (fixed or not-applicable, with the reason).
