# QUINN-GATE — Crop floral-design roles, data layer (muse-tasks/floral-roles-data.md)

**PR:** #138 (branch muse/47989005859, head 91cfc7e) — keeper.
**Parallel PR #137** (branch crop-floral-roles-data): diff byte-identical to #138
(same 25 files, +841/−3, verified by direct diff comparison). Closed unmerged
with a pointer comment to #138; its fuller builder accounting (incl.
starting-red evidence) is carried into #138's gate record section.

**Verdict: PASS WITH NOTES** — Quinn, 2026-12-07.

## Evidence

- **Verify (directly observed):** fresh scratch worktree
  (seeds-hues-gate-pr138-wt) on the PR head; `npm ci` in v2/ and app/;
  `npm run verify` in v2/ (chains the SPA verify) — exit 0: v2 112 files /
  1668 tests passed; app 125 files / 2053 passed, 1 skipped. Matches the
  builder accounting exactly.
- **Role data (directly observed, full population — no sampling):** Willa's
  §4 table in floral-design-basics/FLORAL-ROLE-RESEARCH.md parsed
  programmatically and compared row-by-row against role-classification.json
  and v2/seed-data/catalog.json: primaries 124/124 match; secondaries 124/124
  match under the governing rule (an "Also serves" cell starting with "—"
  means no secondary even when its note names a role; otherwise the
  first-named role — the five apparent anomalies Feverfew, Goldenrod, Orach,
  Statice, Tomato are all leading-dash cells and are correctly null).
  Counts: Focal 6 · Spike 17 · Supporting 34 · Filler 31 · Foliage 13 ·
  Airy & trailing 23 = 124; 78 secondaries; no secondary equals its primary;
  all values in the six-slug vocabulary; catalog.json role keys match the
  load file on every plant; every plant carries
  roleSource src-willa-floral-role-research; the source row exists.
- **Migration 0021:** additive only; CHECK constraints mirror the schema
  predicates; role_source_id REFERENCES sources(id); 0019 untouched (still
  reserved for the stock-check build).
- **Code inspection:** FLORAL_ROLES vocabulary single-sourced in
  v2/lib/db/schema.ts and reused by validators, importer assertions, and the
  app parser; serializer emits both fields from the new columns; absent keys
  parse to null (never a defaulted role).

## Notes (non-blocking)

- N-1: App-side ApiCrop.rolePrimary ships nullable-tolerant — a deliberate
  deviation from Mina's non-null contract, forced by the SPA prerender
  against pre-publish production and consistent with the task's "absent =
  not classified" invariant. Run 2 may narrow the type once production
  serves roles.
- N-2: Data/API-only PR — no user-facing flow changes, so no browser
  usability pass applies at this gate; live API readback is part of the
  ship verification below.

## Coverage ledger

Population: the full PR diff (25 files), the full role dataset (124 crops ×
primary + secondary), the full verify chain. Excluded: UI behavior (none in
scope). Evaluator structure: single evaluator (Quinn). Residual risk: a
systematic misreading of the §4 table shared by the load file and this check
would survive — mitigated by Priya's independent verification
(ROLE-MAPPING-VERIFICATION.md, PASS, all 124 rows) reaching the same values
by a separate parse.

## Ship record

- PR #138 merged 2026-12-07 (merge commit 732948d).
- Migration 0021 applied to production D1 by direct execute (the
  d1_migrations table tops at 0015 with 0016–0018 applied unrecorded by
  direct execute in prior lanes, so `migrations apply` is not safe here);
  role_primary / role_secondary / role_source_id verified present.
- PRODUCTION DATA PATH — FINDING: the full catalog import
  (scripts/import-catalog.ts --remote) is a seed-path tool and must NOT be
  run against production: repo catalog.json is the frozen seed snapshot
  (778 varieties / 25 sellers / 17 listings) while production carries 945
  varieties / 83 sellers / 1,967 listings grown through the ingest API. The
  import was attempted once; its atomic wipe-and-replace batch failed on a
  foreign-key constraint and production was untouched (verified by counts
  before proceeding). The role data was instead applied by targeted SQL
  generated from role-classification.json: one INSERT for the
  src-willa-floral-role-research source row + 124 UPDATEs keyed by slug.
  Post-apply verification in production D1: distribution exactly
  6/17/34/31/13/23, 78 secondaries, 124/124 sourced, 0 rows with a null
  primary or secondary = primary; spot checks (ageratum, amaranth, celosia,
  sweet-pea, zinnia) match the §4 table.
- Publish: scripts/publish-catalog.ts --remote — catalog version 10,
  snapshot built from live production counts (945 varieties, 83 sellers,
  1,620 published listings).
- Deploys + live API verification: see the completion addendum in
  backlog-2026-11-21/PROGRAM.md (same-day entry).
- Deploys: v2 (seeds-hues) version 2360a1f8-e04e-4dfd-9750-2f384b7ee382,
  og-only routes variant of wrangler.jsonc (variant deleted after deploy);
  app (seeds-hues-app) version 9009bf50-e8e7-4a40-990d-8f82b8f7833a from
  merged main (build:worker; committed production config).
- Live verification (directly observed): GET /api/v1/crops on both
  seeds.hues.flowers and og.seeds.hues.flowers — all 124 crops carry
  rolePrimary/roleSecondary; distribution exactly Focal 6 · Spike 17 ·
  Supporting 34 · Filler 31 · Foliage 13 · Airy & trailing 23; 78
  secondaries; zero out-of-vocabulary values; no secondary equals its
  primary; amaranth reads supporting / airy-trailing; /crop returns 200.
