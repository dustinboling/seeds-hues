# Role-Mapping Verification — `/tmp/role-classification.json`

**Verifier:** Priya, catalog/data specialist (independent two-key check)
**Date:** 2026-12-07 (America/Los_Angeles)
**File under review:** `/tmp/role-classification.json` — 124 crops, `rolePrimary` + `roleSecondary` (nullable)
**Source of truth:** Willa's mapping table in `~/workspace/goals/seeds-hues-flowers-seed-finder-directory/hidden_files/FLORAL-ROLE-RESEARCH.md` §4 (124 rows: Crop | Primary role | Also serves)
**Production crop list:** `GET https://seeds.hues.flowers/api/v1/crops` — read-only GETs only, paginated via `meta.nextCursor`
**JSON edited by verifier:** No. No production writes were made.

## Overall verdict: PASS — all five checks pass

Everything passes, plainly. All 124 table rows are present in the JSON under the correct production slug, every primary matches, every secondary matches under the stated rule, the JSON primary counts match the table's actual counts, and there are no missing, extra, invalid, or self-duplicating values. The one discrepancy in play is **inside the research document itself** (its coverage-check line vs. its own table) — see Check 4. The JSON, and the JSON's `_about` note, are on the table's side of that discrepancy.

Method, in brief: the §4 table was parsed programmatically row-by-row (124 rows extracted, no sampling); role text was normalised to the six slugs by first-named role in the cell; the production list was fetched in full; and the three sets (table, JSON, production) were compared slug-by-slug and value-by-value. All 124 crops were checked on every check, not a sample.

---

## Check 1 — Completeness / presence under the correct production slug: **PASS**

- Production fetch: 6 pages — 24 + 24 + 24 + 24 + 24 + 4 = **124 crops**; every page's `meta.total` = 124; final page `meta.nextCursor` = null.
- Table rows parsed: **124**. JSON `crops` entries: **124**.
- Set comparison:
  - JSON slugs − production slugs: **none**
  - Production slugs − JSON slugs: **none**
  - Table-mapped slugs − production slugs: **none**
  - Production slugs − table-mapped slugs: **none**
  - Duplicate slugs in production: none. Duplicate mapped slugs from the table: none.
- JSON `name` vs. production `commonName`: **exact match on all 124** (including the mixed apostrophe styles production itself uses — curly in "Annual Baby's Breath" / "Bee's Friend" / "Poor Man's Orchid" / "Queen Anne's Lace", straight in "Perennial Baby's Breath" — the JSON reproduces production exactly in each case).

### Name → slug resolutions specifically checked

| Table name | Production slug | JSON present | Result |
|---|---|---|---|
| Annual Baby's Breath | `annual-babys-breath` | Yes | PASS |
| Bee's Friend | `bees-friend` | Yes | PASS |
| Perennial Baby's Breath | `perennial-babys-breath` | Yes | PASS |
| Poor Man's Orchid | `poor-mans-orchid` | Yes | PASS |
| Queen Anne's Lace | `queen-annes-lace` | Yes | PASS |
| False Indigo (Baptisia) | `false-indigo` | Yes — JSON/production name "False Indigo" | PASS |
| Lace Flower (Orlaya type) | `lace-flower` | Yes — distinct from `orlaya` (Orlaya, Airy & trailing / Filler), which is also present separately | PASS |
| Pea (garden/flowering pea stems) | `pea` | Yes — distinct from `sweet-pea`, also present separately | PASS |
| Celosia — primary cell "Spike (plume)" | `celosia` | Yes — primary `spike`, secondary `focal` (see Check 2/3) | PASS |

Other parenthetical table names resolved the same way and verified present under the production slug, with no collisions: Cleome (Spider Flower) → `cleome`, Corn Cockle (Agrostemma) → `corn-cockle`, Craspedia (Drumstick) → `craspedia`, Echinacea (Coneflower) → `echinacea`, Eryngium (Sea Holly) → `eryngium`, False Sunflower (Heliopsis) → `false-sunflower`, Honesty (Silver Dollar) → `honesty`, Honeywort (Cerinthe) → `honeywort`, Masterwort (Astrantia) → `masterwort`, Pincushion Flower (Scabiosa) → `pincushion-flower`, Spike Speedwell (Veronica) → `spike-speedwell`, Tickseed (Coreopsis) → `tickseed`.

Mismatches: **none.**

## Check 2 — `rolePrimary` matches the table's primary role, all 124: **PASS**

Every crop's JSON `rolePrimary` was compared against the first (and, except for Celosia, only) role named in the table's "Primary role" cell, normalised as Focal → `focal`, Spike → `spike`, Supporting → `supporting`, Filler → `filler`, Foliage → `foliage`, Airy & trailing → `airy-trailing`.

- Compared: 124 / 124
- Mismatches: **none** — no row-by-row mismatch list exists for this check.

Special case confirmed:

- **Celosia:** table primary cell reads "Spike (plume)". JSON: `rolePrimary: "spike"`, `roleSecondary: "focal"`. Correct — the parenthetical "(plume)" is a form note on the spike primary, and the focal value comes from the "Also serves" cell, "Focal (crested types are form flowers)".

## Check 3 — `roleSecondary` matches the table's "Also serves" first-named role: **PASS**

Rule applied exactly as briefed: if the "Also serves" cell, trimmed, **starts with "—"**, the secondary is null — even when the parenthetical note after the dash names a role. Otherwise the secondary is the **first-named** role in the cell.

- Compared: 124 / 124
- Mismatches: **none.**
- Null secondaries: table (leading-"—" cells) **46**; JSON (`roleSecondary: null`) **46** — the same 46 crops.
- Non-null secondaries: **78** in both.

Cases that exercise the rule, each verified individually:

| Crop (slug) | Table "Also serves" cell | Expected secondary | JSON `roleSecondary` | Result |
|---|---|---|---|---|
| Orach (`orach`) | "— (grown for colored leaf; Floret files orach foliage under Filler)" | null — leading "—" governs; the Filler mention in the note does **not** create a secondary | `null` | PASS |
| California Poppy (`california-poppy`) | "— (honest note: 1–2 day vase life; brief glory)" | null | `null` | PASS |
| Carnation (`carnation`) | "— (the classic mass flower of the AIFD lists)" | null | `null` | PASS |
| Chinese Lantern (`chinese-lantern`) | "— (grown for the pods; an accent, used sparingly)" | null | `null` | PASS |
| Celosia (`celosia`) | "Focal (crested types are form flowers)" | `focal` | `focal` | PASS |
| Iceland Poppy (`iceland-poppy`) | "Focal — honest note: 3–5 days, glorious and brief" | `focal` (cell does not start with "—") | `focal` | PASS |
| Euphorbia (`euphorbia`) | "Foliage ('Snow on the Mountain' types are grown for leaf) — sear the milky stems" | `foliage` | `foliage` | PASS |

### Amaranth — the one judgment call, confirmed and noted explicitly

- Table: Primary "Supporting"; "Also serves" cell reads **"Airy & trailing (trailing types); Filler (Floret files it as filler)"** — two roles named, in that order.
- **"Airy & trailing" is the first-named role in the cell.** JSON carries `roleSecondary: "airy-trailing"`. **Correct under the first-named rule — PASS.**
- Exception noted, as briefed: Amaranth is the only row whose "Also serves" cell names two distinct secondary roles. The second-named role, Filler, is **not** carried in the JSON (the field holds one value); it survives only in the research record and in the JSON's `_about` note. That is a deliberate, disclosed consequence of the one-secondary schema, not a transcription error.

## Check 4 — Primary-role counts, and the known discrepancy: **PASS for the JSON; the research document's coverage-check line is WRONG**

Counts computed programmatically, the same way from both sources — count the normalised primary role of every row/entry, all 124, no sampling:

| Role | JSON count | Table actual count (programmatic read of §4) | Research doc's own coverage-check line |
|---|---:|---:|---:|
| Focal | **6** | **6** | 7 |
| Spike | **17** | **17** | 19 |
| Supporting | **34** | **34** | 38 |
| Filler | **31** | **31** | 30 |
| Foliage | **13** | **13** | 13 |
| Airy & trailing | **23** | **23** | 17 |
| **Total** | **124** | **124** | 124 |

**Which is right, plainly:** the programmatic read is right, and the JSON matches it exactly. The confirmed primary counts are **Focal 6 · Spike 17 · Supporting 34 · Filler 31 · Foliage 13 · Airy & trailing 23 (= 124)**.

The research document's coverage-check line — "Focal 7 · Spike 19 · Supporting 38 · Filler 30 · Foliage 13 · Airy & trailing 17" — is **refuted**: it disagrees with that document's own §4 table on five of the six roles (only Foliage, 13, agrees), even though both lines sum to 124, which is presumably how the error survived. Method: every one of the 124 table rows was parsed and its primary cell normalised to a slug (including "Spike (plume)" → spike for Celosia); the tally above is that full enumeration, reproduced identically from the JSON. The JSON's `_about` note already records the table's counts and flags the coverage line as not matching — that note is accurate.

This is a defect in the research document's summary line, **not** in the file under review. No JSON regeneration is needed for it. If the coordinator wants the record clean, the fix is a one-line correction to the coverage-check line in `FLORAL-ROLE-RESEARCH.md` — outside this read-only verification, and not made here.

## Check 5 — No missing / extra crops, vocabulary validity, secondary ≠ primary: **PASS**

- Missing crops (in table or production, absent from JSON): **none.**
- Extra crops (in JSON, absent from table/production): **none.**
- Controlled vocabulary: the six slugs `focal`, `spike`, `supporting`, `filler`, `foliage`, `airy-trailing`. Every `rolePrimary` (124/124) and every non-null `roleSecondary` (78/78) is in that set. Invalid values: **none.**
- `roleSecondary` equal to `rolePrimary` on the same crop: **none** (0 of 78 non-null secondaries).
- Every crop has exactly one primary (no null/empty primaries): **124/124.**

Mismatches: **none.**

---

## Data-quality summary (dimensions that matter for this field)

- **Accuracy:** every primary and secondary value compared against the authoritative source (Willa's §4 table) — 124/124 primaries and 124/124 secondaries agree.
- **Completeness:** 124 of 124 expected records present; the 46 null secondaries are deliberate (leading-"—" cells), not omissions, and reconcile exactly between table and JSON.
- **Uniqueness:** one record per production slug in all three sets; no duplicates.
- **Consistency / validity:** JSON slug set is identical to the live production slug set; JSON names are identical to production `commonName`s; all role values conform to the six-term controlled vocabulary; no secondary duplicates its primary. The single inconsistency found anywhere is internal to the research document (Check 4) and does not touch the JSON.

## Recommendation

`/tmp/role-classification.json` is fit to load as production data as-is. No mismatches to regenerate for. Separately, and optionally, correct the coverage-check line in `FLORAL-ROLE-RESEARCH.md` §4 to Focal 6 · Spike 17 · Supporting 34 · Filler 31 · Foliage 13 · Airy & trailing 23 so a future reader does not re-import the wrong counts.
