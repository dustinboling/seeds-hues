# QUINN GATE — PR #142 Remove the interactive state-flower map hero from /crop

- PR: https://github.com/dustinboling/seeds-hues/pull/142
- Head: `b46743bc98b85e778ddc96b8ef415f176c8b8d96` (branch `muse/48482509300`)
- Merge-base / starting tree: `3b4aa283f63bc1cf4b203a505c3a880f4090c21c` (brief commit; `main` has since advanced one commit to `1593cbb`, tab-bar artwork/brief files only — no `app/` file, no overlap)
- Brief: `muse-tasks/remove-state-flower-map.md`
- Gate date: 2026-12-09 (PT). Single evaluator (Quinn). No second rater commissioned.
- Trees: fresh worktrees `~/workspace/seeds-hues-pr142-gate-wt` (head) and `~/workspace/seeds-hues-pr142-base-wt` (merge-base); main tree untouched.

## Verdicts

- **Overall: PASS WITH NOTES**
- **Functional: PASS** (code, tests, interaction pass all clean; notes F-1/F-2 below do not block)
- **Visual: PASS** (7 rendered captures viewed; see visual section and its image caveat)

## Findings

- **F-1 (Minor, process) — Builder accounting absent as filed; completed by Quinn, not waived.** The workflow PR body carried only the final tally and file list, and its boilerplate mislabeled the gate as `v2/`. Items (a) starting-tree verify, (b) starting-red, (c) per-file test accounting, (e) grep were missing, against the brief's explicit MUST (PR #140 F-1 precedent). Per the watchdog follow-up, completing the accounting was treated as required gate work: every item was independently reproduced by Quinn from actual runs (below, provenance labeled) and filed into the PR body before this verdict. Nothing was invented or omitted, so no HOLD on this item; the process defect stands on the record — the bench again did not file its own accounting.
- **F-2 (Minor, pre-existing, out of scope) — Lighthouse CI failure is not caused by this removal.** Run 48489591734 failed only on `/variety`: `resource-summary.script.size` 158,907 > 153,600 and LCP 6,026 ms > 6,000 (all values 6,034/6,155/6,026). `/crop` passed every assertion. Control: the Lighthouse run on ancestor `5343199` (PR #140 head, run 48245585472) already failed `/variety` script size at 158,947 — this PR's 158,907 is 40 bytes *smaller* — and also failed `/crop` LCP at 6,225 ms, which now passes. The four prior Lighthouse runs are likewise failures. Disposition: pre-existing `/variety` budget failure plus marginal LCP noise; the removal improves, not worsens, both pages. It remains a real chronic budget debt for the lead to schedule, not a blocker for a deletion.
- **F-3 (Trivial, coverage note) — One non-map assertion went with a brief-authorized deletion.** Deleted `crop-map-hero.test.ts` included "renders no ThemeArt anywhere on /crop"; the new acceptance tests pin no hero markup/asset/intro copy but not the `theme-art` class. The brief listed the file for outright deletion and specified the new acceptance scope, and diff review proves no replacement hero exists, so this is a note, not a weakening HOLD.

## Accounting (all items independently reproduced by Quinn during this gate)

### (a) Starting-tree verify
Base tree `3b4aa28`, fresh worktree, `npm ci` then `npm run verify` in `app/`: **exit 0 — lint pass, typecheck pass, 131 test files passed (131), 2,169 tests passed | 1 skipped (2,170)**.

### (b) Starting-red evidence
The PR's two new test files copied unmodified into the merge-base tree and run there: **exit 1 — 2 files failed, 4/4 tests failed**, for the right reasons:
- `crop-no-map-hero.test.ts` (3 tests: prerendered artifact, served Common, served `?sort=latin`): `AssertionError: no hero section: expected '<!DOCTYPE html>…' not to contain 'sfm-hero'`
- `crop-index-no-hero.test.tsx` (1 test): `AssertionError: expected <p class="crop-index-intro"></p> to be null`

### (c) Per-file tests added / changed / deleted
| File | Change | Tests |
|---|---|---|
| `app/tests/build/crop-no-map-hero.test.ts` | added | 0 → 3 |
| `app/tests/dom/crop-index-no-hero.test.tsx` | added | 0 → 1 |
| `app/tests/build/crop-map-hero.test.ts` | deleted (map hero B-1…B-5) | 10 → 0 |
| `app/tests/dom/state-flower-map.test.tsx` | deleted (map interaction) | 26 → 0 |
| `app/tests/unit/state-flower-mapping.test.ts` | deleted (map data) | 20 → 0 |
| `app/tests/unit/state-map-geometry.test.ts` | deleted (geometry) | 5 → 0 |
| `app/tests/unit/state-map-neighbors.test.ts` | deleted (geometry neighbors) | 5 → 0 |
| Surviving test files | **none changed** | — |

Reconciles exactly: 131 → 128 files (−5 +2); 2,170 → 2,108 tests (−66 +4). Every deleted test name/import was read: all map-only (see F-3 for the single ThemeArt assertion). No surviving assertion weakened.

### (d) Final verify (PR head)
Head `b46743b`, fresh worktree, `npm ci` (655 packages) then solo `npm run verify` in `app/`: **exit 0 — lint pass, typecheck pass, 128 test files passed (128), 2,107 tests passed | 1 skipped (2,108)**. This is identical to the tally in the workflow PR body, so that tally is the **`app/`** verify; the boilerplate line claiming the gate ran in `v2/` is wrong boilerplate, corrected here. CI `Verify` also passed (17m56s); Muse Wonder review passed.

### (e) Zero-live-references grep
`grep -rnE 'StateFlowerMap|state-flowers|state-map-geometry|crop-map|state-flower|sfm-' app/` (excluding node_modules/dist) on the PR tree: **zero live references**. Remaining hits, all non-live: the synced manifest entry `"/theme/state-flower-map.webp"` in `app/src/lib/images-data.ts` (brief: must stay), negative assertions/comments in the two new acceptance tests, and a historical count comment in `tests/unit/variety-overhaul.test.tsx`. `crop-index-intro` likewise survives only as negative assertions; its CSS lived in the deleted `crop-map.css`.

## Diff review

15 files, +229/−4,139, exactly the brief's surface:
- Deleted: `StateFlowerMap.tsx`, `crop-map.css`, `state-flowers.ts`, `state-map-geometry.json`, and the 5 map-only test files above. Base-tree consumer grep confirmed no second live consumer.
- Edited only: `+Page.tsx` (css import + `mapData` prop gone), `+data.ts` (map payload and its exclusive imports gone; returns `{ crops, total, sort }`; header comment updated), `CropIndex.tsx` (imports, prop, intro paragraph, hero render gone; header comment rewritten to the true structure), `ThemeArt.tsx` (only the `"state-flower-map"` ART entry removed).
- Every added non-test line was read: three mechanical lines plus the CropIndex header comment. **No new copy, no replacement hero.**
- `v2/` untouched; `app/src/lib/images-data.ts` untouched; no API/data-layer change beyond the /crop payload.
- CropIndex remainder byte-identical apart from hero/intro: h1, count line, Common/Latin pills + `?sort=latin`, Latin note, A–Z bar, letter groups, scrollspy, popstate, JSON-LD, breadcrumbs, empty state.

## Human-interaction / usability pass (built product, real browser)

Built the PR app hermetically (parity stub, 4 crops) and served `dist-server/serve.mjs`; headless Chromium, phone 390×844, touch. Goal: "browse crops, switch to Latin, jump to a letter."
1. Land `/crop` — count "4 crops in the directory, alphabetical by common name.", Common pill current, cards Cosmos/Sunflower/Sweet Pea/Testbloom. No map, no intro.
2. Tap Latin pill — in place, URL `/crop?sort=latin`, count flips, Latin note appears ("1 crop has no Latin name recorded — it is filed by its common name."), cards re-sort (Cosmos, Helianthus annuus, Lathyrus odoratus, Testbloomia fictitious).
3. Back — Common restored in place, note gone.
4. Tap T key — jumps to `#crop-letter-t`, scrollspy marks T current, sticky bar correct in capture.
5. Invalid `?sort=bogus` — falls back to Common, 200, no error.
No page errors. Usability findings: none. JSON-LD on both modes: BreadcrumbList (2) + ItemList (4), parse-clean. Single h1 "Crops"; 26 A–Z keys; no horizontal overflow (scrollWidth = innerWidth at all sizes).

## Visual verdict — PASS (separate from functional)

Captures in `hidden_files/pr142-visual/` (report.json alongside): phone 390×844, iPad 768×1024, desktop 1440×900, each Common and `?sort=latin`, plus phone scrolled-to-T. All 7 viewed personally.
- No map, no intro, **no orphaned gap where the hero was**: breadcrumbs → h1 (y=141, h=36 CSS px, DPR 1) → count line 8px below h1 bottom (y=185, the stylesheet's 0.5rem) → sort row → Latin note (Latin only) → A–Z bar (53px) → first letter group 24px below the bar. Spacing is the standard's spacing at every size; type scale, alignment, and proportions clean; nothing clipped or overlapped; phone tab bar (painted plate/disc/medallions) renders correctly over content as designed.
- Image caveat, proven environmental/fixture, not passed blindly: Chromium in this sandbox cannot tunnel to the image hosts (`ERR_TUNNEL_CONNECTION_FAILED`). Control by curl: tab-bar artwork on media.hues.flowers returns 200 — downloaded and fed by request interception, and it renders in the captures. The 3 parity-fixture crop illustrations (`crop/cosmos.webp` etc.) return **404** on images.seeds.hues.flowers — fixture paths that were never hosted, identical on the base tree and untouched by this diff; their reserved card boxes hold layout honestly in the captures. Production crop imagery was therefore not judged here; it is unchanged code and data.
- No creative-direction verdict was sought: removal-only, no design surface changed; judged against the existing page standard. Coverage fact, stated.

## Coverage ledger

- Population: the 15-file diff, /crop in both modes at three sizes, full app suite on both trees, CI checks.
- Structured sample: every changed file read line by line; both trees full verify; starting-red; grep; 6 viewport/mode renders + interaction flow incl. invalid sort.
- Adversarial addition: invalid `?sort=bogus`; Back/popstate; Lighthouse ancestor control.
- Exclusions: production data/imagery (hermetic stub; unchanged data layer), live deploy (not authorized), admin/other routes (suite-covered only), second rater.
- Evaluator: single (Quinn); double-rating log remains at zero local events.
- Residual risk (qualitative; no second independent pass, so no capture–recapture sizing): a production-only data shape the parity stub lacks could still surprise /crop, though the payload only lost a field and CropIndex's remaining code is byte-identical.

## Disposition

PASS WITH NOTES — ready for Hue to merge/deploy through the normal channel. F-1 closed by the accounting filed in the PR body; F-2 is chronic pre-existing `/variety` budget debt for scheduling; F-3 optional test hardening. Quinn did not merge, deploy, or push code.
