# Crop filters on /crop — Role, Season, Sowing method (multi-select)

**STANDING APPROVAL — read first:** Dustin's 2026-12-04 AUTO-APPROVE rule is in
force: running this repo's own code (checkouts, installs, builds, tests, data
imports, migrations, deploys through the project runbook) is auto-approved,
standing, for the whole team. Nothing in this task waits on Dustin. Do not ask
for approval anywhere; build, verify, and open the PR.

## Provenance

Hue (project manager), 2026-12-07. Run 2 of 3 in the crop-filters +
floral-design-basics lane. Run 1 (merged before this dispatch) added the role
data layer: migration 0021 (`plants.role_primary` / `role_secondary` /
`role_source_id`), catalog role data for all 124 crops, and `rolePrimary` /
`roleSecondary` on the crops API payload (`ApiCrop` in `app/src/data/types.ts`).
Run 3 (next) builds the /floral-design-basics page and imports the shared
module this run creates.

Governing documents, all in this repo under `floral-design-basics/`:

- `CROPS-FILTER-UX-DRAFT.md` — Nadia's filter spec: group order, multi-select
  semantics, applied-tags pattern, empty state, A–Z behaviour. THE spec for
  behaviour; where this brief and the draft differ, this brief wins (it
  carries Hue's multi-select ruling and the final group set).
- `FLORAL-DESIGN-PAGE-DESIGN.md` Part 2 §7 — Mina's mechanics for this build.
- `COPY.md` items C-110–C-122 — Wren's final UI strings (group labels, the
  Season note, teaching link, role definitions, empty state, count lines).
  Use them verbatim.
- `FLORAL-ROLE-RESEARCH.md` — the six roles and assignments (context).

## Scope — build exactly this

Crop-level filters on the crops browsing surface (`/crop`,
`app/src/components/crop/CropIndex.tsx`), client-side over the full crop
index the page already loads:

1. **Shared module `app/src/lib/floral-roles.ts`** (new): the six role slugs
   in filter order (`focal`, `spike`, `supporting`, `filler`, `foliage`,
   `airy-trailing`) with their display labels, `roleFilterHref(slug)`
   returning `/crop?role=<slug>`, and `countPrimaryRoles(crops)` returning
   primary-only counts. Run 3's page imports this module — keep it free of
   filter-UI concerns.
2. **Three filter groups, in this order: Role → Season → Sowing method.**
   - Role values: the six slugs; a crop matches a selected role when the role
     equals its `rolePrimary` OR its `roleSecondary`.
   - Season values: reuse variety browse's vocabulary and URL values
     (`cool` / `warm`, mapping to `cool_season_hardy_annual` /
     `warm_season_tender_annual`). A crop with `season_class` NULL (36 crops,
     mostly perennials/biennials) matches NO season value: it drops out only
     while a Season value is selected. The group carries Wren's one-line
     note (COPY C-114) that perennial crops aren't classed by season.
   - Sowing method values: reuse variety browse's (`direct` / `trays`,
     mapping to `direct_sow` / `transplant`); a crop matches when ANY of its
     `sowing_methods` is selected.
   - **Multi-select everywhere (Hue's ruling):** OR within a group, AND
     across groups. Selections are comma-joined in a single URL param per
     group, following the codebase's existing multi-value encoding
     (`app/src/lib/browse.ts`).
3. **URL params:** `role`, `season`, `method` — `season` and `method` reuse
   variety browse's param names and value spellings exactly. Filter state
   lives in the URL; first paint at a filtered URL is server-rendered
   correct (the no-JS floor: filter pills render as links carrying the
   param, per Nadia's draft).
4. **Applied-filters pattern**, reusing variety browse's: one tag per
   selected value ("Role: Focal" form — COPY.md), each tag removable
   (removing returns focus to the tag's group), "Clear all filters" after
   the last tag, and a slim sticky strip under the A–Z bar repeating the
   tags while filters are active and the main tag row is scrolled past.
   In-place updates only — no page reload, scroll and focus preserved.
5. **Result count line:** unchanged when unfiltered ("124 crops"); when any
   filter is active, "{n} of {total} crops" with both numbers from the
   loaded data (COPY templates C-121/C-122).
6. **A–Z bar re-keys to the surviving crops:** letters with no surviving
   crop grey out; letter sections with no crops vanish. The Common/Latin
   name toggle keeps working inside the filtered list.
7. **Teaching links (Nadia: required with this build):** beside the filter
   area, "New to this? Learn the six jobs →" linking to
   `/floral-design-basics` (COPY C-115; the page itself lands in run 3 of
   this lane — the link is correct as written, do not gate it). When exactly
   one role is selected, the filtered view shows that role's one-line
   definition (COPY C-116–C-121 area — the six definitions, reused verbatim
   from the page copy) with a link to the role's anchor on the basics page
   (`/floral-design-basics#role-<slug>`).
8. **Empty state:** when a combination matches nothing: "No crops match all
   of those together." + a "Clear all filters" action; the applied-tags row
   stays visible so the visitor can remove one value at a time.

## Acceptance — discriminating tests FIRST

Write the tests before the implementation; record their failing output on
the starting tree in the PR body (starting-red evidence — required).
At minimum:

- Filter predicate unit tests: role matches on primary and on secondary;
  OR within Role (two roles selected → union); AND across groups (role +
  season narrows); season selection excludes `season_class` NULL crops;
  method matches on any of a crop's methods; empty selection = no filtering.
- URL round-trip tests: parse and serialize for all three params,
  comma-joined multi-values, unknown values ignored safely.
- Component tests: applied tags render one per value with correct labels;
  removing a tag updates the list and the count line; the count line shows
  "{n} of {total} crops" only while filtered; the A–Z bar greys a letter
  whose crops are all filtered out; the empty state renders for an
  impossible combination with tags still visible.
- The full existing verify chain (`npm run verify` in `v2/`, chaining the
  SPA verify) stays green.

## Out of scope — do not build

- NO life-cycle filter (open question with Dustin), NO days-to-bloom and NO
  bloom-season filter (no such data exists; do not fake from a proxy), and
  no disabled/"coming soon" placeholders for them.
- No /floral-design-basics page and no homepage changes (run 3).
- No server-side filtering params on the API.
- No changes to role data, migrations, or the design/copy documents.
- No workflow files (`.github/**`) in the build tree.

## Invariants / traps

- Unfiltered /crop must render exactly as it does today (same order, same
  count line, same A–Z behaviour) — the filters are additive chrome.
- Filter state must survive the Common/Latin toggle and A–Z jumps.
- Counts and totals always derive from the loaded crop data — never
  hard-code 124 or any per-role count.
- US spelling in all copy and comments. Copy strings come from COPY.md
  verbatim — if a needed string is missing, flag it in the PR body rather
  than inventing site copy.

## PR body requirements

Builder accounting appended before the PR is readied: tests written and
their starting-red output, files changed, verify result. Note the deploy
sequencing: this PR merges on its own gate; the production app deploy is
held by the coordinator until run 3 merges, so the teaching link never
points at a missing page in production.
