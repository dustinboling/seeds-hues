# URGENT REPAIR — Site renders completely unstyled on first open, styled after reload

**Priority: top. This is the live public face of seeds.hues.flowers.**

## Symptom (Dustin's report, 2026-12-18, with a phone screenshot from 09:15)

> "Every time I open the website it looks like this until I reload the page."

The screenshot shows the homepage as raw unstyled HTML: default blue/purple
link colors, the nav as a bullet list, "Skip to main content" visible, the
hero painting loading as a bare `<img>`. No CSS applies at all on the first
open; a manual reload renders the styled site. Believe the report — it is
reproducible from the evidence below, and three production deploys landed
the evening of 2026-12-17 (PRs #158, #159, #160), each one re-triggering it.

## Evidence (gathered and verified 2026-12-18 against production and a local build)

### E1 — Every served page carries TWO different builds' stylesheet sets

Production HTML (fetched with a cache-buster query, so this is origin-side,
not an edge-cache artifact) contains the same logical stylesheets twice,
with **different content hashes per set**:

- `/` — 8 stylesheet links (4 logical files × 2)
- `/crop` — 8 stylesheet links
- `/variety` — 10 stylesheet links (5 logical × 2)
- `/seller` — 301-redirects to `/seller`, whose page carries the same 8
- `/seller/<slug>` (e.g. `/seller/3-porch-farm`) — 10 stylesheet links

Homepage `<head>`, lines 4–11, verbatim (both sets sit adjacent, before the
charset meta):

```
<link rel="stylesheet" href="/assets/static/src_design-system_tokens-35acba1e.DqSQ7QY1.css">
<link rel="stylesheet" href="/assets/static/src_design-system_fonts-df8a8783.BXocCIam.css">
<link rel="stylesheet" href="/assets/static/src_shell-c7509e49.1_DYLZS3.css">
<link rel="stylesheet" href="/assets/static/src_templates-fe4ae8fe.CUy7INQa.css">
<link rel="stylesheet" href="/assets/static/src_design-system_tokens-35acba1e.C7ETxr_C.css">
<link rel="stylesheet" href="/assets/static/src_design-system_fonts-df8a8783.D-jm-JCR.css">
<link rel="stylesheet" href="/assets/static/src_shell-c7509e49.DqfJO6P4.css">
<link rel="stylesheet" href="/assets/static/src_templates-fe4ae8fe.C-3-SpJa.css">
```

Call the first set **set A** (`DqSQ7QY1 / BXocCIam / 1_DYLZS3 / CUy7INQa`)
and the second **set B** (`C7ETxr_C / D-jm-JCR / DqfJO6P4 / C-3-SpJa`).

### E2 — Both variants are real, complete, and genuinely different builds' output

All eight URLs return HTTP 200, `text/css`, with full rule bodies — no
empty/stub files. But the variants differ in content and processing:

- tokens: set A = 5,235 bytes (whitespace preserved, e.g.
  `--sys-color-bg: #f7f1de;`, uppercase hex); set B = 5,075 bytes (minified,
  no spaces, lowercase hex).
- templates: set A = 49,809 bytes; set B = 50,139 bytes; even rule order
  differs (`.tap{min-height…;min-width…}` vs `.tap{min-width…;min-height…}`).

Same sources, two different CSS pipelines → two content hashes. The cascade
on every page is currently decided by link order (set B wins ties), not by
intent.

### E3 — The production build reproduces this exactly, deterministically

On current main (`a769550`), in `app/`:

```
npm ci && npm run build:worker
```

produces `dist-worker/client/index.html` with the **identical eight links
and identical hashes** as production, and:

- `dist-worker/client/assets/static/` holds **16 CSS files** (8 logical × 2);
- `dist-worker/worker/assets/static/` holds **only set B** (8 files);
- `dist-worker/server/` holds no CSS;
- every prerendered page in the build (`index.html`, `crop/index.html`,
  `about/index.html`, …) carries 8 stylesheet links.

So two Vite environments in `app/vite.worker.config.ts` (client + worker)
each process the same source CSS through different pipelines, both variants
land in the deployable client output, and Vike links **both** into every
page's head — prerendered pages and runtime-rendered pages alike (the live
`/variety` and `/seller/<slug>` pages are runtime renders and show the same
duplication). No app code authors any stylesheet link (grep `pages/` and
`src/` for `rel="stylesheet"`: zero hits) — Vike injects all of them.

Production path, for reference: `.github/workflows/deploy-production.yml`
builds the app with `npm run build:worker` and deploys
`app/wrangler.production.jsonc` (assets directory `dist-worker/client`,
Worker entry `dist-worker/worker/index.js`, `run_worker_first: true`).

### E4 — The service worker strands returning visitors on a dead shell after every asset-rotating deploy

`app/src/sw/sw.ts` is a Workbox skeleton: `skipWaiting` on install,
`clientsClaim()`, `cleanupOutdatedCaches()`, and
`precacheAndRoute(self.__WB_MANIFEST)`. `app/scripts/build-sw.mjs` injects a
precache manifest globbing `**/*.html` + `manifest.webmanifest` + `icons/*`
from the client output. Consequences, all verified in the built
`dist-worker/client/sw.js` (17,400 bytes, byte-size identical to live; the
precache revision for `index.html` is the MD5 of the double-set HTML in E3):

- Navigations to precached routes (`/`, `/crop`, `/about`, …) are answered
  **cache-first from the precache** by the still-active old service worker.
- Hashed JS/CSS is **not** precached and **not** runtime-cached ("Hashed
  JS/CSS and fonts load on use" — `build-sw.mjs`). It is fetched from the
  network against whatever HTML the SW served.
- Cloudflare Workers Assets serves only the current deployment's manifest:
  after a deploy whose build changed any CSS/JS content, the previous
  build's hashed files stop resolving.
- Registration (`app/src/pwa.ts`) is a plain `register()` on window load —
  no update handoff, no `controllerchange` handling.

**The stranding sequence** (this is Dustin's symptom, step for step): a
deploy rotates asset hashes → Dustin opens the site → his still-active
build-N service worker serves build N's precached HTML cache-first → every
stylesheet/script URL in it is a build-N hash that no longer exists → the
page renders completely unstyled (remote `<img>` media still loads, exactly
as in his screenshot) → the new SW installs in the background
(`sw.js` is served `max-age=0, must-revalidate`) but nothing reloads the
page → Dustin reloads manually → build N+1's shell renders styled. Three
deploys on 2026-12-17 (PRs #158/#159/#160, each changing CSS) stranded him
three times.

HTML itself is served `Cache-Control: public, max-age=0, must-revalidate`
with ETag — do not change HTML cache policy; it is not the problem.

## Root cause (two coupled defects — fix both)

- **Defect 1 (build):** the production worker build emits two
  differently-processed copies of every stylesheet and links both into
  every page. Doubled CSS payload site-wide, cascade by accident, and a
  doubled 404 surface on every deploy.
- **Defect 2 (service worker):** precache-first navigation + hashed assets
  that vanish at deploy + no update handoff = every asset-rotating deploy
  strands returning visitors on an unstyled shell until they reload by
  hand. **This is the direct cause of the reported symptom.**

Hypothesis 3 from the investigation (an async/CSS-loading-order pattern
letting first paint happen unstyled on a cold load): **no evidence** — all
stylesheet links are plain render-blocking `<link rel="stylesheet">` in
`<head>`; there is no preload/onload swap pattern. Confirm this in your PR
body and close it out.

## What to do

### Fix 1 — one stylesheet set per page, from the build layer

1. Pin down which environments emit set A and set B and why both are
   collected into the page assets and the client output (start from
   `app/vite.worker.config.ts` environments, the `@cloudflare/vite-plugin`
   behavior, and Vike's asset collection; the `find dist-worker -name
   '*.css'` census in E3 is your map). State the mechanism in the PR body.
2. Fix it at the build/config layer so server-side environments no longer
   emit their own variants of the client stylesheets into the deployable
   output or the page asset collection. The surviving set must be the
   **client environment's** set (built for the browser: `target:
   "safari13.1"`, `cssMinify: "esbuild"` per the vite configs) — state in
   the PR body which set survived and the evidence it is the client's.
3. No papering over: do not post-process HTML to strip links, do not
   hand-edit built output, do not change any CSS **source content**
   (`app/src/shell.css`, `app/src/templates.css`, design-system sources —
   their content is not the defect; this repair changes no styling).
4. Also check `npm run build` (the `dist/` build): report in the PR body
   whether it duplicates too. The production path (`build:worker`) MUST be
   fixed; fix the other too if it shares the mechanism and the fix is the
   same change.

### Fix 2 — a deploy can never strand a cached shell

1. In `app/src/sw/sw.ts`, make **navigations network-first**: when the
   network answers, the served HTML is always the current deployment's;
   the precache/offline copy may answer **only** on network failure.
   (Workbox `registerRoute` with a `NavigationRoute`/NetworkFirst strategy,
   or an equivalent hand-rolled fetch handler — your call, justify it.)
   Keep `skipWaiting`, `clientsClaim`, and `cleanupOutdatedCaches`.
2. The precache may keep the offline page, manifest, and icons. If HTML
   pages remain in the precache at all, they serve only as the offline
   fallback — never as the first answer while the network is reachable.
3. A one-time `controllerchange` reload in `app/src/pwa.ts` is acceptable
   **only as a complement**, never as the primary fix: the first paint
   after a deploy must be correct with no reload at all.
4. Keep the PWA proof honest: update `app/scripts/assert-pwa.mjs` and
   `app/tests/build/pwa-build.test.ts` to assert the new strategy. Never
   weaken an existing assertion to make it pass — change assertions only
   where the strategy legitimately changed, and say so in the PR body.

## Acceptance checks (all required; report each in the PR body)

**(a) One set, current build, every route.** After `npm run build:worker`,
serve the built app locally (`npm run build:server` + `npm run serve`, or
`wrangler dev` against the production config — state which) and fetch `/`,
`/crop`, `/variety`, `/seller`, and one `/seller/<slug>` page: each
document contains exactly one `<link rel="stylesheet">` per logical
stylesheet, every href resolves to a file emitted by this build, and
`dist-worker/client/assets/static/` contains exactly one file per logical
stylesheet.

**(b) Regression test, red on the starting tree.** Add a build test under
`app/tests/build/` (follow the `pwa-build.test.ts` /
`safari13-compat.test.ts` pattern) asserting, over the built output: for
every prerendered HTML file in `dist-worker/client`, no two stylesheet
hrefs share a logical name (the filename with its content hash stripped),
and the client assets directory holds exactly one file per logical
stylesheet name. Run it against the starting tree first and paste its
failure output in the PR body; it must pass on your finished tree.

**(c) Cold-load proof.** Fresh browser context (no service worker, empty
cache) against the locally served built app: the **first** navigation
renders styled — screenshot at 390×844 attached to the PR, plus a
computed-style spot check (e.g. body `font-family` and a token-driven
color) matching the design system. No reload performed.

**(d) Deploy-stranding simulation.** Serve build N (the starting tree's
build), open the site in a fresh browser context so its service worker
installs and activates, and confirm the page renders styled. Then rebuild
with a visible CSS change (build N+1), serve N+1 in place of N at the same
origin, and navigate/open the site again: the **first** load must render
styled — no manual reload, no cache clearing. Automate it with the
browser tooling already available to the repo if you can; otherwise ship
it as a script under `app/scripts/` plus a build test asserting the SW
strategy properties (navigations network-first), run the full simulation
yourself, and put the before/after screenshots and steps in the PR body.

**(e) Verify green, both suites.** `npm run verify` passes in `app/` AND
in `v2/` (the workflow gate runs v2's verify, which chains `verify:spa`
into app/ — both must also pass standalone). Record the starting-tree
verify result in the PR body before you change anything (builder
accounting, per repo convention).

**(f) Visual SOP.** Screenshots of the homepage from the built product at
390×844, 768×1024, and desktop widths, with the **visual verdict stated
separately from the functional verdict** in the PR body.

**(g) Safari 13 stays clean.** `app/tests/build/safari13-compat.test.ts`
stays green, including its scan of the emitted `sw.js`; introduce none of
the banned patterns (`color-mix()`, `inset` shorthand, flex `gap`
reliance, `aspect-ratio`, `@container`, `@property`, logical assignment,
`replaceAll`, `.at()`, `Object.hasOwn`, `structuredClone`, `Promise.any`,
regex lookbehind) in any file you touch or emit.

## Scope

**In scope:** `app/vite.worker.config.ts`, `app/vite.config.ts` (only if
the dist build shares the mechanism), `app/pages/+config.ts` (Vike
settings), `app/src/sw/sw.ts`, `app/scripts/build-sw.mjs`,
`app/src/pwa.ts`, `app/scripts/assert-pwa.mjs`, `app/tests/build/*`, a new
simulation script under `app/scripts/` if (d) needs one.

**Out of scope:** page content and components; all CSS source content and
styling; `v2/` code (verify only); the sellers / tab-bar / homepage content
work; HTML cache headers; and the static-prerender bypass routing —
`shouldBypassStaticAsset` in `app/src/server/edge-cache.ts` and its call
sites in `app/server/serve.ts` and `app/server/worker-handler.ts` are
correct on main; do not touch them. The directory-redirect and
slash-canonicalization behavior in `worker-handler.ts` stays untouched.

**PR #89 coordination — read before you start.** PR #89 ("Repair — SPA
homepage gaps fix: filtered homepage requests bypass the static
prerender", branch `repair/spa-homepage-prerender-bypass`, open since
2026-12-02) is a **stale duplicate**: its core change already landed on
main (commit `2e3ffcb`; the predicate and both serving-entry call sites
are on main today). Do not rebase, re-implement, merge, or otherwise
touch it, and do not let this repair's diff collide with its files. If
you conclude a change to `serve.ts`/`worker-handler.ts` is unavoidable,
stop and say so in the PR body instead of making it — the coordinator
will sequence it.

## Standing approvals

Running our own repos' code — `npm ci`, builds, tests, local serves,
browser checks — is standing-approved (Dustin, 2026-12-04). No approval is
needed for any command this brief requires. US spelling in all prose and
comments.
