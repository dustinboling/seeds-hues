# QUINN GATE — seed-form placeholder repair (PR #124)

**Verdict: PASS WITH NOTES** (2026-12-02, gate run on PR head `8c71631`, branch `muse/47044994408`, bench run 47044994408 + coordinator merge resolution `16076f1`/`8c71631`)
**Task:** repair of PR #117, which this gate HELD (record: `QUINN-GATE-seed-form-placeholder-pr117.md`). The five re-gate criteria from that HOLD govern this gate, verbatim.

## Criterion 1 — v2 registry is identity WEBP: PASS

`v2/lib/images-data.ts`, checked programmatically at head: exactly 124 seed-form
entries, every one identity — `"/artwork/seed-form/<slug>.webp":
"artwork/seed-form/<slug>.webp"` — 0 non-identity entries, 0 seed-form `.png`
references anywhere in the file, 1,200 total entries. The slug set is identical
to the slug set of `app/src/lib/seed-form-plates.ts` (124 unique entries).

## Criterion 2 — synced app encoding carries no seed-form twin or override: PASS

`app/src/lib/images-data.ts` contains zero `seed-form` strings. `PNG_TWIN_PATHS`
counts 870 (back from #117's defective 994); `KEY_OVERRIDES` holds the same 11
pre-existing entries, none seed-form; header accounting 870 twins + 11 overrides
+ 319 identities omitted = v2's 1,200. Re-running
`app/scripts/sync-image-keys.mjs` in the gate scratch reproduced the committed
file byte-identically (script output: "1200 v2 entries → 870 twins + 11
overrides + 319 identities omitted") — the file is the script's output, not a
hand edit.

## Criterion 3 — tests flipped to the corrected spec: PASS

- `app/tests/unit/seed-form-placeholder.test.tsx`: `originalKey()` of every one
  of the 124 table paths asserted to return the identity
  `artwork/seed-form/<slug>.webp` key; rendered card HTML for an unpainted
  snapdragon variety contains `artwork/seed-form/snapdragon.webp`, never `.png`,
  never `artwork/crops/snapdragon`; sweet-pea cases likewise. Shape assertions
  adapted to main's `{ path }` object shape
  (`seedFormPlateFor("snapdragon")` → `{ path: "/artwork/seed-form/snapdragon.webp" }`).
- `app/tests/unit/variety-components.test.tsx`: tier test rewritten to variety
  plate → seed-form plate → pod devices; tier-2 asserts the identity WEBP,
  no `.png`, no crop plate, `alt=""` + `aria-hidden="true"` in browse context.
- v2 `tests/unit/images.test.ts`: the false "R2-verified at .png" claim is
  gone; the corrected comment reads "identity-WEBP originals at
  artwork/seed-form/<crop-slug>.webp, R2-verified 124/124" with the combined
  provenance (5 pilots 2026-12-02, full set 2026-12-03); count is 1200.
- Tier/alt assertions otherwise unchanged: Ada's shop alt verbatim, variety
  name never in the seed-form alt, browse decorative treatment intact.
- **Discrimination, empirical:** with #117's app `images-data.ts` (head
  `4bb040b`, all 124 seed-form paths in `PNG_TWIN_PATHS`) swapped into the PR
  tree, 6 tests fail — the identity-resolution test, the snapdragon case, the
  browse and shop card-threading tests, and manifest equivalence. The flipped
  assertions would have caught the held defect. (File restored byte-clean
  after the swap check.)

## Criterion 4 — both verifies green, both tallies in the PR body: PASS on gate runs; body accounting outstanding (note)

Gate runs at head `8c71631`, scratch worktree, independently reproduced:

- **app/**: full `npm run verify` exit 0 — lint + typecheck + **99 files /
  1,753 tests**. Discriminating suites alone: seed-form-placeholder (11) +
  variety-components (17) + variety-overhaul (27) + image-manifest (4) =
  **59/59**.
- **v2/**: `tests/unit/images.test.ts` **16/16**. The full v2 verify was not
  re-run end-to-end by this gate (at the #117 gate it ran ~66 minutes before a
  runtime restart killed it); recorded honestly — the v2 change in this PR is
  data-only plus its test comment/count, and the changed suite is green.

**Note (coordinator, before merge):** at gate time the PR body still carried
only the bench workflow's single pre-merge verify tally (96 files / 1,702
tests) and its pre-merge file list, which still names `Sheet.tsx`. Criterion
4's "BOTH tallies in the PR body" is satisfied only when the coordinator
appends both post-resolution tallies (app 99/1,753 from this gate run; the
coordinator's full v2 tally) alongside this record. The verdict rests on the
gate's own runs, per the gate assignment for this case.

Environment note: the gate's first full app verify was invalidated mid-run
when the first scratch worktree was deleted externally (vitest workers failed
with `uv_cwd ENOENT`; lint and typecheck had passed and the seed-form and
manifest suites were green before the deletion). The worktree was recreated
under a new name and the full verify re-run to the clean exit 0 reported
above. No product failure is inferred from the killed run.

## Criterion 5 — post-merge live proof: NOT THIS GATE'S STEP

Coordinator's step after merge, unchanged from the #117 record: an unpainted
snapdragon variety's card image URL resolves to the seed-form WEBP (200), a
painted variety still shows its own plate, crop pages unchanged. Not
attempted here; this verdict does not pre-certify it. Per the brief, v2 is
NOT redeployed (data-only change; og is the pristine rollback copy).

## Merge-resolution audit (coordinator decisions, scrutinized as assigned)

- **API shape collision (`seed-form-plates.ts`):** main's `{ path }` object
  shape kept and expanded to all 124 entries; the 5 pilot paths byte-identical
  to main's; `VarietyCardImage` adapted to `seedFormPlateFor(plantSlug)?.path`;
  `VarietyMediaFigure` untouched (absent from the diff). Correct resolution —
  the on-main consumer's contract won, the repair's consumer adapted.
- **Overhaul suite updates:** cosmos/eucalyptus now resolve to plates; counts
  1081 → 1200 in both the registry test and the v2/app manifest assertions;
  absent-slug null behaviour retained (`not-a-crop`, `null`). The
  motif-fallback rewrite (commit `8c71631`) preserves the suite's
  discriminating intent for every reachable behaviour: Cosmos positively
  asserts the seed-form figure (and not the motif), and the motif tier is
  still asserted — generic device, "Crop plate — in seed" caption,
  `alt=""`/`aria-hidden="true"` — via a slug absent from the table.
  **Coverage note (non-blocking):** the per-crop pod device (e.g.
  `motif-cosmos`) is no longer exercised in any suite. Under the full
  registry that tier is unreachable for catalogued crops — all 14 pod-art
  crops are in the 124-table, ahead of the pod tier in both consumers — so
  no reachable behaviour lost its proof. If the table ever shrinks, per-crop
  pod coverage must be restored with it.
- **Sheet.tsx:** the stray out-of-scope change is reverted — diff vs
  merged-in main for `app/src/components/ui/Sheet.tsx` is 0 lines. The Sheet
  keeps its own lane.
- **Scope:** diff vs merged-in main (`36c93c4`) is exactly 9 files, the
  seed-form lane only: `VarietyCard.tsx`, `VarietyCardImage.tsx`,
  `app/src/lib/images-data.ts`, `app/src/lib/seed-form-plates.ts`,
  `seed-form-placeholder.test.tsx`, `variety-components.test.tsx`,
  `variety-overhaul.test.tsx`, `v2/lib/images-data.ts`,
  `v2/tests/unit/images.test.ts`. No CSS, no admin, no variety-page structure
  change. `VarietyMediaFigure` behaviour for non-pilot crops follows from the
  completed table — that is the directed full-registry outcome, not a scope
  violation. `VarietyCard.tsx` (drop `cropMedia`, thread `context="shop"`) is
  the card-tier change this build was commissioned to make.

## Coverage ledger

- **Population:** the #117 HOLD's five re-gate criteria; the four
  merge-resolution decisions (a–d); the full PR diff vs merged-in main.
- **Checked:** both registries programmatically (counts, identity, slug-set
  equality); the sync script re-run for byte-equivalence; all three flipped /
  rewritten test files read in full diff; discrimination run against #117's
  registry; Sheet revert; full app verify; v2 images suite; PR body as of
  gate time (via `gh pr view 124`).
- **Not checked:** full v2 verify end-to-end (see criterion 4); live R2 /
  CDN behaviour (criterion 5, coordinator, post-merge); a browser
  human-interaction pass — not applicable as a gate step for this PR, which
  changes image-key resolution and card fallback rendering and touches no
  form, flow, or control a person operates; rendered-outcome proof is
  criterion 5's live check.
- **Evaluator structure:** single evaluator (Quinn), confirmation re-gate of
  this seat's own HOLD.
- **Residual risk:** a defect class this coverage could still miss is a
  full-v2-suite regression outside `images.test.ts` — mitigated by the
  data-only nature of the v2 change and the coordinator's full v2 tally
  required under criterion 4's note.

**Disposition:** PASS WITH NOTES. The two notes — (1) append both
post-resolution verify tallies to the PR body before merge, (2) restore
per-crop pod-device coverage if the seed-form table ever shrinks — are
accounting/future-coverage items, not defects in the repair. No Dustin
sign-off at any point, per standing SOP.
