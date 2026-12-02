# Repair — SPA homepage gaps fix: filtered homepage requests must bypass the static prerender

Repo: dustinboling/seeds-hues. Work ONLY in `app/`. This repair
continues PR #88 (branch `muse/46792190956`, head `f76a7c1`) — the
dispatch starts from that branch; the finished repair opens a new PR
that supersedes #88. The gate record is
`QUINN-GATE-spa-homepage-gaps-fix.md` on main — read it first.

## The defect (Quinn F1, Critical)

The homepage is prerendered: the build emits static `index.html` and
`index.pageContext.json` carrying RESTING-state data. Both serving
entries try static assets before the renderer and asset matching
ignores the query string, so on the deployment path:

- `GET /?season=cool` serves the resting prerendered HTML.
- `GET /index.pageContext.json?season=cool` serves the static resting
  pageContext (byte-identical size, all-null filter state).
- In a real browser, tapping a homepage filter chip changes the URL
  but the page keeps rendering the unfiltered grid. The whole filter
  layer from PR #88 is inert end-to-end.

## The fix

In BOTH serving entries — `app/server/worker-handler.ts` and
`app/server/serve.ts` — requests that carry homepage filter intent
must reach the renderer instead of the static asset:

- A request for the homepage (`/` or `/index.html`) whose query
  string carries a `season` or `method` parameter (any value —
  parsing stays forgiving downstream).
- Any `.pageContext.json` request whose URL carries a query string
  (the data varies by the full query — the same principle both
  entries already apply in their edge-cache bypass via
  `isPageContextJsonPath`; extend it to the asset step).

Everything else keeps today's behavior exactly: the unparameterized
homepage and unparameterized pageContext.json still serve the
prerendered asset (Bea's prerender contract — complete primary
content, fast first paint — stands), and no other route's asset or
render behavior changes.

## Acceptance tests — written FIRST, proven red on the starting tree

Handler-level tests for BOTH entries (follow each entry's existing
test patterns):

1. `GET /?season=cool` reaches the renderer (the response is the
   renderer's, not the asset's) in the worker handler and in serve.
2. `GET /index.pageContext.json?season=cool` reaches the renderer in
   both entries.
3. `GET /` and `GET /index.pageContext.json` (no query) still serve
   the static asset in both entries — the prerender is not bypassed
   wholesale.
4. A non-homepage asset (e.g. a font or image path) with an unrelated
   query string still serves the asset.

Record each new test failing on the starting tree (name + failure) in
the PR body.

## Invariants

- PR #88's work stands untouched in behavior: facet semantics, count
  line, applied row, cap behavior, restocked CSS, all of it. This
  repair changes only the asset-vs-renderer routing for the requests
  named above.
- Full app verify green (`npm run verify` in `app/` — npm ci there
  first); report file/test tallies in the PR body. Builder accounting
  appended to the PR body before review, including the starting-red
  records above and a one-paragraph summary of the routing change.
- No new dependencies. US spelling.
- Out of scope: everything else — no other route, no cutover, no
  changes to the filter layer itself.
