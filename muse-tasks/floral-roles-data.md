# Crop floral-design roles — data layer (role columns, catalog data, API fields)

**STANDING APPROVAL — read first:** Dustin's 2026-12-04 AUTO-APPROVE rule is in
force: running this repo's own code (checkouts, installs, builds, tests, data
imports, migrations, deploys through the project runbook) is auto-approved,
standing, for the whole team. Nothing in this task waits on Dustin. Do not ask
for approval anywhere; build, verify, and open the PR.

## Provenance

Hue (project manager), 2026-12-07. This is run 1 of 3 in the crop-filters +
floral-design-basics lane (designed 2026-12-03, recommissioned by Dustin
2026-12-07). Run 2 builds the /crop filters on these fields; run 3 builds the
/floral-design-basics page. This run is DATA ONLY — no UI changes.

Governing documents, all in this repo under `floral-design-basics/`:

- `FLORAL-ROLE-RESEARCH.md` — Willa's six floral-design roles and the §4
  mapping table (the per-crop assignments; the table governs).
- `ROLE-MAPPING-VERIFICATION.md` — Priya's independent verification of the
  load file (PASS, all 124 rows).
- `FLORAL-DESIGN-PAGE-DESIGN.md` Part 2 §2.1/§2.2 — Mina's data contract:
  `ApiCrop` gains `rolePrimary: RoleSlug` and `roleSecondary: RoleSlug | null`;
  role slugs in filter order: `focal`, `spike`, `supporting`, `filler`,
  `foliage`, `airy-trailing`.

The load file is `role-classification.json` at the repo root (mirroring
`season-classification.json` / `method-classification.json`): 124 crops keyed
by slug, each with `rolePrimary`, `roleSecondary` (nullable), `basis`.
Verified primary counts: **Focal 6 · Spike 17 · Supporting 34 · Filler 31 ·
Foliage 13 · Airy & trailing 23 = 124**; 78 crops carry a secondary.

⚠️ KNOWN DISCREPANCY, already resolved — do not "fix" it: the research
document's own coverage-check line (7/19/38/30/13/17) does NOT match its §4
table. The table governs; the verified counts above are the table's. Priya's
verification document shows the working.

## Scope — build exactly this

Follow the established season/sowing classification pattern end to end
(migration 0005/0006, `v2/scripts/add-classification-data.py`,
`v2/scripts/add-method-data.py`):

1. **Migration `v2/migrations/0021_crop_floral_roles.sql`** (0019 stays
   reserved for the stock-check build — do not use it): add to `plants`:
   `role_primary` TEXT NULL with a CHECK constraint limiting it to the six
   role slugs, `role_secondary` TEXT NULL with the same CHECK, and
   `role_source_id` INTEGER REFERENCES `sources`(`id`) — mirroring
   `season_class` / `season_source_id` (migration 0005). Additive only.
2. **Source row**: add `src-willa-floral-role-research` to the `sources`
   array in `v2/seed-data/catalog.json` (name/label following the existing
   source rows' shape: Willa's floral-role research, 2026-12-03).
3. **Importer script `v2/scripts/add-role-data.py`**, mirroring
   `add-method-data.py`: reads repo-root `role-classification.json`, writes
   `rolePrimary` / `roleSecondary` / `roleSource` keys into each plant in
   `v2/seed-data/catalog.json` (placed consistently with the season/method
   keys); dry-run by default, `--write` to apply; fails loudly on an unknown
   slug, an unknown role value, a secondary equal to its primary, or the
   missing source row; idempotent. Then RUN it with `--write` and commit the
   resulting catalog.json.
4. **Catalog pipeline**: extend the Zod plant schema
   (`v2/lib/catalog/input.ts`) with `rolePrimary` / `roleSecondary`
   (enum of the six slugs, nullable/optional, mirroring `seasonClass`), and
   the importer (`v2/lib/catalog/importer.ts` and wherever `season_class` is
   persisted) so the values land in the new `plants` columns on catalog
   import, with `role_source_id` resolved from the source key like
   `season_source_id` is.
5. **API**: `ApiCrop` (`app/src/data/types.ts`) gains
   `rolePrimary: ApiRoleSlug` and `roleSecondary: ApiRoleSlug | null`
   (define `ApiRoleSlug` as the six-slug union). The crops serializer emits
   both fields for every crop from the new columns. Every other consumer of
   the crop payload keeps working unchanged.

## Acceptance — discriminating tests FIRST

Write the tests before the implementation; record their failing output on the
starting tree in the PR body (starting-red evidence — required, per lane
discipline). At minimum:

- A data test asserting `role-classification.json` covers exactly the plant
  slug set of `v2/seed-data/catalog.json` (124), every value is in the
  six-slug vocabulary, no secondary equals its primary, and the primary
  counts equal 6/17/34/31/13/23.
- A schema/importer test: a plant carrying role fields round-trips through
  validation + import into the new columns; an out-of-vocabulary role value
  is rejected.
- An API test: the crops endpoint returns `rolePrimary` (non-null) and
  `roleSecondary` (value or null) for seeded crops — include one crop with a
  secondary and one without.
- The full existing verify chain (`npm run verify` in `v2/`, which chains
  the SPA verify) stays green.

## Out of scope — do not build

- Any UI: no /crop filters, no basics page, no homepage changes (runs 2–3).
- No server-side `?role=` query filtering on the crops endpoint (the /crop
  surface filters client-side over the full crop index).
- No life-cycle, days-to-bloom, or bloom-season data or fields.
- No changes to `role-classification.json` or the design documents.
- No workflow files (`.github/**`) in the build tree.

## Invariants / traps

- Migrations are NOT run by deploy; this PR only ADDS the migration file and
  the catalog data. Production application happens after merge through the
  project runbook (coordinator step) — do not attempt any production D1
  access from the build.
- The import must stay convergent/idempotent like the existing importer:
  re-importing the same catalog.json yields the same database state.
- A crop with no role data (hypothetical future crop) must not break the
  serializer or the importer — absent keys mean "not classified", never a
  defaulted role.
- US spelling in all copy and comments.

## PR body requirements

Builder accounting appended before the PR is readied: tests written and
their starting-red output, files changed, verify result. State plainly that
the migration and catalog data are inert until the post-merge runbook steps
(production migration + publish) run.
