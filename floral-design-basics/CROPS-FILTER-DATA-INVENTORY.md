# Crops-Page Filter — Data Inventory

**Prepared by:** Priya, catalog/data — 2026-12-03
**For:** Hue (lead), then Nadia (UX) → Mina (UI mechanics) → Elena (design)
**Scope:** Discovery only. No site changes, no catalog writes. All production figures below were read from production D1 (`seeds-hues`) with read-only SELECTs on 2026-12-03; the Floret Library capture was parsed locally.

**Dustin's direction (2026-12-03):** the /crops page gets filters for whole-crop attributes — season class (cool-season hardy annual vs warm-season tender annual), life cycle (annual / biennial / perennial — his tentative pick), bloom season, and days to harvest (**ranges, not exact days** — confirmed). Explicitly NOT colors (variety-level) and NOT sellers. Plus: propose any other attribute true of the whole crop.

**Denominator everywhere below: 124 crops, 869 varieties (production, 2026-12-03).**

---

## Verdict summary

| Candidate filter | Data today | Verdict |
| --- | --- | --- |
| Role in the arrangement | Being built by Willa's research (`FLORAL-ROLE-RESEARCH.md`) — a sourced assignment pass over 124 crops, no schema home yet | **Assignment pass first** (already in flight) |
| Season class | `plants.season_class` in production D1: **88/124** (52 cool, 36 warm), 36 NULL | **Buildable now**, with a known gap (see §1) |
| Life cycle | `plants.life_cycle` in production D1: **121/124**, but free text — 24 distinct wordings | **Small normalization pass first**, then buildable |
| Sowing method | `plant_sowing_methods`: **120/124** crops; already a live filter on variety browse | **Buildable now** |
| Days to harvest (ranges) | `varieties.days_to_bloom_min/max`: **0/869 populated**. Raw source exists (Floret capture, §6) | **Data pass first** — this IS the germination/maturity pass already in discovery |
| Bloom season | No structured data anywhere: **0/124** | **Data pass first** — waits on the approved bloom-time data idea (§5) |
| Height class | `varieties.height_cm`: **10/869**; no crop-level height | **Data pass first** (same Floret extraction as days) |
| Sun exposure | No column exists in the v2 schema at all | **Data pass first** (source lines exist in the Floret capture) |
| Hardiness / USDA zone | `plants.hardiness` prose: **115/124**; zones embedded in prose, not structured | **Extraction pass first**; honest-use caveats (§4) |
| Has sellers / variety counts | Derived live from listings; already in the coverage API | **Buildable now** (derived, not a stored fact) |

---

## 1. Season class — buildable now, one structural gap

- **Where it lives:** `plants.season_class` (production D1, migration 0005, live since 2026-11-17) + `season_source_id` provenance. Controlled vocab of exactly two values: `cool_season_hardy_annual`, `warm_season_tender_annual`. NULL = not classified, never defaulted. Working file: `season-classification.json` (sourced per crop from The Gardener's Workshop collections + Floret sowing text, basis recorded per crop).
- **Coverage: 88/124** — 52 cool, 36 warm, **36 NULL**.
- **The gap is structural, not just unfinished work.** The 36 unclassified crops are overwhelmingly perennials and biennials — Delphinium, Echinacea, Foxglove, Lavender, Columbine, Hollyhock, Milkweed, Ranunculus, Sweet Rocket, Wallflower… The two-value vocab is an *annual* classification (it comes from TGW's annual seed collections); a perennial is honestly neither a "cool-season hardy annual" nor a "warm-season tender annual." The original 93-crop pass left 12 unclassified for the same reason; the catalog's growth to 124 added mostly perennials.
- **What that means for the filter:** a season filter shipped as-is will silently exclude every perennial whenever either value is selected. That's honest behavior for an "unknown" — but the UX must not let 36 crops (29% of the catalog) read as an accident. Options for Nadia: pair the season group with the life-cycle group so perennial shoppers have their own door, and/or extend the vocab later with a sourced perennial treatment (e.g. "Perennial — plant once") — extending the vocab is a data decision for Dustin, not something to improvise in the build.
- **Missing:** nothing for the 88. For the 36: a ruling on whether perennials get a third season treatment or stay unclassified-by-design.

## 2. Life cycle — data present, vocabulary dirty

- **Where it lives:** `plants.life_cycle` (production D1, migration 0009 — the grower-guide pass), displayed today as a crop-page header fact. Free text.
- **Coverage: 121/124.** Missing entirely: Ornamental Grass, Soapwort, Trachelium.
- **The problem is validity, not completeness.** 24 distinct wordings for what is really a small concept set: "Annual" (41), "Perennial" (21), "Hardy annual" (17), "Biennial" (4), "Short-lived perennial" (3), "Half-hardy annual" (2), plus ~19 hybrid wordings of the form "Tender perennial, grown as an annual" (11 + variants ≈ 21), "Biennial or short-lived perennial, usually grown as an annual," etc. A filter cannot ship on 24 values, several of which are the same fact in different words (incl. one capitalization variant, "Tender Perennial").
- **The fix is a normalization pass, not a collection pass** — every value needed is already in the text. Proposed controlled vocab (primary cycle, one per crop): `annual`, `biennial`, `perennial`, with the honest nuance preserved as a secondary flag where the text states it: "grown as an annual" (applies to most tender perennials and several biennials) and "short-lived" for short-lived perennials. Estimated mapping from today's text: annual-family ≈ 60 crops, perennial-family ≈ 48 (incl. tender and short-lived), biennial-led ≈ 13 (several dual-labelled with perennial — the normalization must pick the *primary* cycle per crop and record the alternate in the flag/notes, one canonical value per field per the data playbook).
- **Overlap warning:** life cycle and season class share information ("Hardy annual" appears in both). They are not redundant — season class also carries tenderness + sowing season for annuals — but Nadia should present them so the pair doesn't read as two doors to the same room.
- **Missing:** 3 crops' values (sourced fill-in), plus the normalization itself. Small, bounded, one-pass work.

## 3. Sowing method — buildable now

- **Where it lives:** `plant_sowing_methods` (production D1, migration 0006), multi-value per crop (`direct_sow`, `transplant`), sourced from Floret sowing text; working file `method-classification.json`.
- **Coverage: 120/124 crops** (at the original pass: 60 transplant-only, 27 both, 4 direct-only; 4 crops currently without any method rows).
- Already a proven filter: it has been live on variety browse since 2026-11-17 (`/variety?method=direct`), with the same param names Nadia can reuse on /crops.
- **Missing:** method rows for 4 crops. Not a blocker — unclassified crops simply don't match a method selection, same honest-unknown pattern as season.

## 4. Hardiness / tenderness — prose only, zones unextracted

- **Where it lives:** `plants.hardiness` (production D1, migration 0009), a free-text header fact: **115/124** (missing: Anise Hyssop, Cleome, Milkweed, Ornamental Grass, Paper Daisy, Ranunculus, Salvia, Soapwort, Trachelium).
- Tenderness — the thing Dustin's season-class pair encodes for annuals — is fully carried by `season_class` for the 88 classified crops; `hardiness` prose is where perennial zone ranges live ("Perennial in Zones 3-9," "Winter hardy to Zone 7," …).
- **Not filterable as-is:** the zone numbers are embedded in prose with inconsistent phrasing. A USDA-zone filter (already proposed as a Phase 4 fact in `VARIETY-FACTS-SCHEMA.md` §35: `usda_zone_min/max`, sourced, no blanket guessing) needs an extraction pass over this prose + seller/breeder sources for the gaps.
- **Honesty caveat (from the same schema doc):** for annuals, zones drive timing, not survival — a "grows in my zone" filter means something different for annuals than perennials, and the copy has to say so. Recommend Nadia treat zone as a *later* group, not part of the first /crops filter build.

## 5. Bloom season — no data; waits on the approved bloom-time pass

- **Exists today: nothing structured, 0/124.** There is no bloom-window or bloom-month field on crops or varieties anywhere in the v2 schema. `VARIETY-FACTS-SCHEMA.md` (#10, written 2026-11-16) already reached this conclusion: *"Calendar bloom season — neither source states it reliably… deriving it is region-dependent guesswork,"* and slotted `bloom_season` as a later, curated field.
- **Reconciliation with the standing approved idea:** Dustin approved bloom windows per variety powering a bloom-time filter, riding with the germination/maturity data pass (in discovery since 2026-11-28). That pass is the only honest source: windows collected per variety, as published, from sellers/breeders. A crop-level bloom-season filter is then a *rollup* — a crop matches a season if its varieties' published windows fall in it — and it can only be as complete as the variety data underneath.
- **What cannot be done honestly now:** deriving bloom season from season class + days-to-bloom ("cool-season crops bloom in spring") is inference, not a sourced fact, and the house rule is explicit: unknowns stay unknown, no "typical for the crop" fill-ins. A proxy filter would mislabel real crops (fall-sown hardy annuals bloom late spring; the same crop sown in spring blooms in summer).
- **Verdict: bloom season is a phase-2 group.** It joins the /crops filter set when the bloom-time data pass lands its first real coverage; Nadia's draft designs its slot and its empty-state behavior (§"later groups" in the UX draft) but the build must not ship the group with proxy data.

## 6. Days to harvest — the data is the maturity pass; ranges are buildable from it

Dustin's words: "days to harvest or whatever that filter would be" — for cut flowers that figure is **days to maturity / days to first bloom**. Confirmed shape: **ranges (bands), not exact days.**

### What exists today

- **In the database: nothing.** `varieties.days_to_bloom_min/max` columns exist (v2 schema, from the canonical spec) and are populated on **0 of 869 varieties**. No crop-level maturity field exists.
- **In the grower guides:** prose `days_to_bloom` text inside `plants.grower_guide` for **14/124 crops** ("About 80 to 90 days from sowing to bloom") — written, sourced, but prose; not a filter substrate.
- **In the Floret Library capture (the real raw material):** `floret-library-descriptions.json` — 565 variety records across **92 crops**, and **every record carries a structured "Days to maturity" range** in its Details block. Parsed 2026-12-03 for this inventory. This is names-and-plain-facts source material (Floret may be used for facts, never wording).

### The distribution (so the bands come from the data, not round numbers)

Variety-level midpoints of the published ranges (565 records):

| Days | Varieties | | Days | Varieties |
| --- | --- | --- | --- | --- |
| 50–59 | 12 | | 100–109 | 41 |
| 60–69 | 47 | | 110–119 | 71 |
| 70–79 | 33 | | 120–129 | 9 |
| 80–89 | 224 | | 130–139 | 16 |
| 90–99 | 103 | | 170+ / 340s | 9 (outliers — see below) |

Median variety: **85 days**. The mass of the catalog sits between 60 and 120 days, with the single biggest cluster at 80–89.

Crop-level spans (min of variety minimums → max of variety maximums, 92 crops): most crops are tight — only 3 spans exceed 40 days (Marigold 50–100, Ornamental Squash 50–120, Foxglove 110–360). But spans *straddle* any band boundary you draw: against trial bands of <70 / 70–89 / 90–109 / 110+, only **41 of 92 crops sit wholly inside one band**; 51 overlap two or more. **Consequence: the filter's match rule must be span-overlap** ("this crop's typical range touches the band you picked"), not span-containment — and the option counts must be computed with the same rule, so band counts will sum to more than the crop count. That is correct behavior for ranges; the UX draft states it plainly in the group label ("typical time to bloom").

**Proposed bands (fitted to the distribution above, to be confirmed by Nadia):**

| Band | Label shape | Crops matching (of 92 with data) |
| --- | --- | --- |
| Under 70 days | Fast — under 70 days | 26 |
| 70–89 days | 70–89 days | 37 |
| 90–109 days | 90–109 days | 51 |
| 110+ days | 110 days or more | 41 |

(Counts overlap by design — span-overlap matching. Final band edges should be re-derived from the populated production figures once the pass lands, not frozen from the Floret sample.)

### Why it still has to wait for the data pass

1. **The pass's rules govern this data.** The germination/maturity pass (in discovery) has two rules locked by Dustin: figures are *sourced per variety — blank where no seller or breeder publishes one*; and figures are taken *as published, with the basis labelled (from sowing / from transplant)*. The disagreement rule (breeder wins vs merge to span vs first authoritative source) is **still Dustin's open call** — a crop span built from conflicting variety figures can't be finalized until he rules.
2. **The basis problem is real in the raw material.** Floret does not state its basis. Its figures behave like from-sowing for most annuals, but the outliers expose the seam: 8 records at 340–360 days are Foxglove — a biennial whose "maturity" is evidently counted across winter to second-year bloom. Mixing bases inside one crop span would make the span a lie of precision. The pass must record basis per figure (or "basis not stated" as its own honest label) before any rollup.
3. **Perennials and biennials need a ruling inside the pass,** not in the filter build: is a second-year-bloom figure a "days to harvest" at all for filter purposes, or do those crops simply carry no days value (and thus never match a days band — the honest-unknown pattern again)?

**Verdict:** a crop-level days filter *can* be honestly built — as bands over each crop's typical span — but only **from** the maturity pass's populated, basis-labelled variety figures. It cannot be built today from the database (0 rows), and shortcutting it by bulk-importing the Floret capture without the pass's sourcing/basis discipline would break the two rules Dustin already locked. The one piece of prep that is safe now: the extraction machinery can parse the capture's Details lines mechanically when the pass runs — the numbers are structured and complete for 565 varieties.

## 7. Height and sun — real attributes, no data yet

- **Height:** variety-level `height_cm` single value, **10/869 populated**; no crop-level height, no min/max pair in production (the pair exists only in the canonical spec). The Floret capture carries a Height range on the same 565 records, so height class (the facts schema proposes derived classes: short <45 cm, medium 45–90, tall >90) becomes available from the *same extraction* as days-to-maturity. Crop-level height = span of its varieties' ranges, same rollup pattern as days. **Data pass first** — but it rides the same pass, no separate project.
- **Sun exposure:** no column anywhere in v2 (`sun_exposure` exists only as a proposal in `VARIETY-FACTS-SCHEMA.md` #16). The Floret capture's "Site" line is the source. Crop-level sun is usually uniform per crop, so this is one of the cleaner future rollups. **Data pass first.**

## 8. Other whole-crop attributes already captured (for Nadia's candidate list)

- **Latin name** — 118/124 crops (6 flagged, Dustin's call pending: Candytuft, Clarkia, Cress, Euphorbia, Ornamental Grass, Statice). Already surfaced via the Common/Latin toggle; not a filter.
- **Grower guide presence** — 14/124 crops have a full guide. A "Has a growing guide" toggle would be a filter over 14 crops — too thin to propose as a group; noted and rejected.
- **Variety count / has sellers** — derived live from listings (coverage API already returns per-crop counts). "Has seed for sale" is a legitimate whole-crop state and buildable now as a derived toggle; it is catalog state, not a plant fact, and should be labelled as such.
- **Category** — every crop sits in the single category "Flowers." No signal; not a filter.
- **Difficulty** (`easy / moderate / finicky`) and **USDA zones** were proposed as crop-level facts in the 2026-11-16 schema additions (#34, #35) with a hard rule: sourced or Dustin-reviewed, never inferred. Neither has been populated. Both are legitimate *future* candidates; neither is buildable now.
- **Role in the arrangement** — per Willa's landed research: six roles (Focal, Spike, Supporting, Filler, Foliage, Airy & trailing), crop-level, primary + optional secondary. No schema home yet (`role_use` was proposed in the same 2026-11-16 additions with a five-value vocab; Willa's six-role set supersedes it and should be the vocab adopted when the field is built). Coverage will be 124/124 by assignment, with dual-role crops matched under both roles and counted under primary only.

## 9. What a data pass has to do, in order

1. **Life-cycle normalization** (small, editorial): map the 24 free-text values to the controlled vocab + flags; fill the 3 missing crops from sources. Unlocks the life-cycle filter.
2. **Season-class ruling for perennials** (Dustin's call): third treatment vs unclassified-by-design. Unlocks an honest season group for the full catalog.
3. **Germination/maturity pass** (already in discovery; needs Dustin's disagreement ruling): populate variety days-to-bloom (basis-labelled) + germination figures per the locked rules. Unlocks the days-to-harvest bands (crop rollup), and the height/sun extractions that ride the same Floret Details lines.
4. **Bloom-time pass** (approved idea, rides #3): populate per-variety bloom windows as published. Unlocks the bloom-season filter (crop rollup).

Items 1–2 are days of work, not a project. Items 3–4 are the standing data project and gate the two filters Dustin most wants after season — days and bloom season — so their priority inside that project should be set accordingly.
