# The Basics of Floral Design page (/floral-design-basics) + homepage roles chapter

**STANDING APPROVAL — read first:** Dustin's 2026-12-04 AUTO-APPROVE rule is in
force: running this repo's own code (checkouts, installs, builds, tests, data
imports, migrations, deploys through the project runbook) is auto-approved,
standing, for the whole team. Nothing in this task waits on Dustin. Do not ask
for approval anywhere; build, verify, and open the PR.

## Provenance

Hue (project manager), 2026-12-07. Run 3 of 3 in the crop-filters +
floral-design-basics lane. Run 1 added the role data layer (`rolePrimary` /
`roleSecondary` on the crops API). Run 2 added the /crop filters and created
the shared module `app/src/lib/floral-roles.ts` — this run imports it, never
duplicates it.

Governing documents, all in this repo under `floral-design-basics/`:

- `FLORAL-DESIGN-PAGE-DESIGN.md` — THE design of record. Part 1 (Nadia, UX):
  page structure Sections 0–8. Part 2 (Mina, mechanics): routes, components,
  data contract, anchors, sitemap, the workshops flag. Part 3 (Elena,
  visual): colour script, per-slot art direction, alt-text rules. Build to
  it exactly; this brief only adds the production facts (copy file, art
  keys, the one scope change in §"The spring portrait" below).
- `COPY.md` — Wren's final copy, 127 numbered items (C-1–C-127). Use the
  words verbatim, cited by item number in the design. Counts are live
  `{count}` slots — render from data via the existing `plural()` helper,
  never hard-code a number.
- `FLORAL-ROLE-RESEARCH.md` — Willa's role definitions, proportions, build
  order, recipe, starter sets (the facts behind the copy; context).

## The art — already produced and hosted

Elena's sixteen paintings are DONE, QA-passed, and already in the R2 bucket
`seeds-hues-images`, byte-verified live, under these stored paths (serve via
`imageUrl()` / `imageSrcSet()` from `app/src/lib/images.ts`, exactly as
`ThemeArt` serves theme art — the `.webp` path resolves to itself, the `.png`
twin stays unserved as the master):

- `/guide/floral-design-basics/hero.webp` (1600×1067)
- `/guide/floral-design-basics/contrast.webp` (1600×1000)
- `/guide/floral-design-basics/role-focal.webp`, `role-spike.webp`,
  `role-supporting.webp`, `role-filler.webp`, `role-foliage.webp`,
  `role-airy-trailing.webp` (1120×1400 each)
- `/guide/floral-design-basics/proportions.webp` (1600×1067)
- `/guide/floral-design-basics/build-1.webp` … `build-5.webp` (1120×1400)
- `/guide/floral-design-basics/recipe.webp` (1120×1400)
- `/guide/floral-design-basics/set-summer.webp` (1600×1067)

Per Mina §2.5: build the new `GuideFigure` component (ThemeArt cannot be
used — it hard-codes `alt=""`; teaching images carry form/job alt text from
COPY.md). If a slot's art were missing, the figure renders nothing — no
placeholder box, ever.

## The spring portrait — SCOPE CHANGE, already decided

The design plans seventeen paintings including `set-spring`. **There is no
spring portrait and there will not be one in this build:** ranunculus has no
reference photographs at all, and the house rule is no references, no
painting. The Summer set portrait exists (above). Therefore:

- Section 6 renders the Spring starter set WITHOUT a figure — heading and
  linked crop rows only, exactly the rows carrying the teaching (per the
  design, the starter-set portraits carry no figcaption; the rows are the
  caption). The section must read as complete, not as missing something: no
  empty figure slot, no placeholder, no layout gap where the portrait would
  have sat. The Summer set keeps its portrait.
- Do not invent a substitute image for the Spring set.

## Scope — build exactly this

1. **Route** `app/pages/floral-design-basics/` (mirroring
   `app/pages/about/index/`): `+Page.tsx`, the route's `+data.ts` reusing the
   EXISTING `loadCropIndexData` (no new endpoint, no client refetch), and
   `+config`/head metadata per the About page's pattern — page `<title>` and
   meta description from COPY.md (C-126/C-127).
2. **Sections 0–8** per Part 1/Part 2 §3, with the design's anchors
   (`six-jobs`, `role-focal` … `role-airy-trailing`, `how-much`,
   `build-order`, `first-bouquet`, `pick-one-of-each`, `browse-by-role`),
   headings focusable (`tabIndex={-1}`, the CropIndex pattern), build steps
   as a real `<ol>`, recipe and starter-set rows dual-linked (crop page +
   role filter at `/crop?role=<slug>` via `roleFilterHref()`), role exit
   links reading "Browse the {count} {label} crops →" with live primary
   counts from `countPrimaryRoles()`. Section 8 (workshops) renders ONLY
   when the site flag is on (below) — with the flag off the page ends at
   Section 7, complete.
3. **Components** in `app/src/components/floral/` per Part 2 §2.4:
   `GuideFigure`, `RoleSpot`, `ProportionBand`, `BuildStep`, `RecipeTable`,
   `StarterSet`, `BrowseByRole` (names may follow the codebase's local
   conventions where they differ, but the responsibilities stay as spec'd).
4. **Workshops flag:** add `WORKSHOPS_PAGE_LIVE = false` and
   `WORKSHOPS_PATH = null` to `app/src/site.ts` (or the site's existing
   constants home if it has moved — follow the current code) and gate
   Section 8 on them exactly as Part 2 §3 Section 8 specifies. No workshops
   page, route, or link target is built in this run.
5. **Homepage condensed chapter** (Part 2 §8) in the Start Here walkthrough,
   immediately after Step 1, visually subordinate to the step cards: the
   short paragraph, six mini cards (role name + one-line definition +
   example-crop link; same six examples as the page — dahlia, snapdragon,
   zinnia, feverfew, bupleurum, nigella), each card's role link to
   `/crop?role=<slug>`, and the closing line linking to the page. Step 1's
   own link stays `/crop`. Copy: COPY.md items C-103–C-109.
6. **Sitemap:** add `/floral-design-basics` to HUB_PATHS (Part 2 §2.6);
   filtered URLs are never sitemap-listed.

## Acceptance — discriminating tests FIRST

Write the tests before the implementation; record their failing output on
the starting tree in the PR body (starting-red evidence — required).
At minimum:

- Page data/contract tests: the page renders all eight sections (0–7 with
  the flag off) from the crops data; every role exit link's `{count}` equals
  the primary count computed from the same data; every crop named in the
  recipe and starter sets resolves to a real crop slug and a real role.
- Spring-set test: the Spring set renders its heading and all six linked
  rows and NO figure; the Summer set renders its figure with its COPY.md
  alt text.
- Workshops gate test: with `WORKSHOPS_PAGE_LIVE` false the workshops
  section is absent; the gate is a single flag read (test by the flag's
  contract, not by editing production constants in the test).
- Homepage chapter tests: six mini cards render with the six example crops;
  the closing link points to /floral-design-basics; Step 1 still links to
  /crop.
- GuideFigure test: renders nothing (no placeholder) when its art path is
  absent; renders the COPY.md alt text when present.
- The full existing verify chain (`npm run verify` in `v2/`, chaining the
  SPA verify) stays green.

## Out of scope — do not build

- No workshops page or listing (separate commission). No /crop filter
  changes (run 2 — if the filter surface needs a touch for the links in
  this run, flag it in the PR body instead of editing it).
- No new art, no substitute spring image, no image edits.
- No role data or API changes. No changes to the design/copy documents.
- No workflow files (`.github/**`) in the build tree.

## Invariants / traps

- Every count on the page derives from the loaded crop data at render —
  the catalog grows weekly; a hard-coded count is a defect.
- Trailing amaranth's crop link is `/crop/amaranth` (there is no
  trailing-amaranth crop slug); the recipe's dahlia tip sits inside the
  dahlia row (Part 2 §3 Section 5).
- The page must work at a direct cold load (server-rendered), in the
  installed PWA, and with the Common/Latin toggle state a visitor may
  already carry — follow the existing pages' patterns for each.
- US spelling throughout; copy comes from COPY.md verbatim — flag a missing
  string in the PR body rather than inventing site copy.

## PR body requirements

Builder accounting appended before the PR is readied: tests written and
their starting-red output, files changed, verify result. Note that this PR
completes the lane: on its merge the coordinator deploys the app (runs 2+3
together) and live-verifies /crop filters and this page.
