# Variety page overhaul — one build: structure, layouts, buy region, zero-seller region

**Outcome (one):** the individual variety page is rebuilt to the overhaul design of record — one DOM placed three genuinely different ways (phone 390 · iPad landscape 1180×820 · desktop 1440), a media region that exists on every page (own plate / crop seed-form plate / pod motif), honest facts, one status line, content-height listing cards, a truthful zero-seller region, and a compact sibling strip. Dustin judged this page on an iPad in landscape: "really not good at all." 1180×820 is the width this build is judged at first.

**Design of record (read both in full before writing code):**
- `variety-page-overhaul/NADIA-AUDIT.md` — the binding UX contract: findings F-01…F-16, proposed structure, and the 15-point gate list the gate will measure against.
- `variety-page-overhaul/ELENA-TREATMENT.md` — the visual treatment at buildable precision: §1 layouts, §1.5 media figure, §2 phone plate, §3 header, §4 buy region, §5 listing cards, §6 facts, §7 zero-seller, §8 About, §9 siblings, §10 targets/reports, §11 the exact CSS/token change list (S1–S10, T1, W, X) and the TSX changes it assumes. Copy strings the treatment fixes are copied **verbatim** (its build note 10 lists them).
- `variety-page-overhaul/COORDINATION.md` — lane boundaries and the serving discovery (why the image registry step below is shaped the way it is).

## In scope

1. **Seed-form image registry (data-only):** add exactly five identity entries to `v2/lib/images-data.ts` `IMAGE_KEYS`, in sorted position, and update the header entry count 1076 → 1081: `"/artwork/seed-form/<slug>.webp": "artwork/seed-form/<slug>.webp"` for slugs `breadseed-poppy`, `nigella`, `snapdragon`, `sunflower`, `zinnia`. Then run `node app/scripts/sync-image-keys.mjs` and commit its output for `app/src/lib/images-data.ts` (identity entries drop out of the app encoding by design — the sync script asserts conservation; if it errors, stop and report, do not hand-tune). The R2 objects already exist and serve (coordinator-uploaded and verified 2026-12-02). Do NOT attempt any R2 upload and do NOT run `npm --prefix v2 run images:data` — the manifest it reads is a local file that is not in this checkout.
2. **New table** `app/src/lib/seed-form-plates.ts`: crop slug → stored path `/artwork/seed-form/<slug>.webp` for exactly the five crops above, following the `state-plates.ts` precedent shape. This is the single source of truth the media figure reads; a crop absent from the table has no seed-form plate.
3. **`VarietyView.tsx` restructure** (Treatment §1.0, §3, §6, §7, §8, §10): fixed source order breadcrumbs → header → core grid (action, media, facts) → About → report line → siblings. **The core grid and the media figure render in every state — no conditional on `v.media[0]` anywhere in the new structure.** Header per §3 (chip `xs` only when a colour exists — no hatched disc ever; H1 = variety name only; answer full measure; series line when a series exists). Facts per §6 (known values only; sowing folded in with the §6.5 designed-absence line; standalone sowing section deleted). Zero-seller branch per §7 (H2 "Not listed yet", the zero-seller sentence exactly once, invitation line, the waitlist block mount unchanged, recovery row with the §10 labels; honesty line and `empty-no-sellers` ThemeArt do not render in this state). About per §8 (real description only, standing alone; the "Directory summary" shadow is deleted). The `.listing-summary` element is deleted (§4). Page report link per §10.1.
4. **Media figure** (Treatment §1.5): own plate via `VarietyHeroImage` (with the §2 `sizes` update); seed-form figure as separate markup (never through `VarietyHeroImage`): `alt` exactly `{cropName} with seed pods — generic crop illustration, not the variety`, caption per §1.5 verbatim in shape; pod-motif figure (existing device, decorative `alt=""` + `aria-hidden`) with the §1.5 motif caption when the crop has no seed-form plate. The caption slot renders in all three states. Plates are never cropped (`object-fit: contain`, no aspect change) at any width.
5. **`variety.css`** per Treatment §11 S1–S10 + T1 + W: the always-rendered core grid with the four breakpoint layouts (§1.1–§1.4), `--variety-card-border` (alias of `--sys-color-border-strong` — **no new hex values anywhere in the diff**), header/media/buy/facts/zero-seller/about/sibling/report rules as specified. The old single ≥768px `380px minmax(0,1fr)` media-layout rule is deleted.
6. **`SellerFilterSection.tsx`** (Treatment §4): the existing count line becomes the single status line — same element, same `id`, same `aria-live="polite"`, copy in the §4 formats verbatim (unfiltered and filtered forms); the Small Farm legend becomes the §4 `<details>` gloss in its existing slot (native disclosure, default closed, legend sentence verbatim). **Nothing about chip behaviour, history, focus, or the filtered-empty handoff changes.**
7. **`ListingRow.tsx` / `PacketList.tsx`** (Treatment §5): content-height anatomy (phone stack §5.1, wide two-zone §5.2, two-up stack at ≥1280 via §5.3 CSS), packets band + notes (§5.4), the no-packets line with its verbatim string, sold-out demotion per §5.5 (ground, name colour, unfilled pill, status word — the pill is never disabled), report label **"Report this listing"**, seller-name hit-area per §10.2.
8. **`Swatch.tsx`**: gains the `xs` (20px) size used by the header.
9. **`templates.css` item X only:** delete the `@media (min-width: 640px)` override that removes breadcrumb links' 44px min-height. Flag this shared-sheet change prominently in the PR body (Treatment build note 9).

## Out of scope — do not touch

- `WaitlistBlock.tsx` internals, `forms.css`, and any Sheet primitive — the waitlist pop-up lane's build (brief `muse-tasks/waitlist-join-popup.md`) owns them and is in flight; this build consumes the block exactly as it exists on the base tree, mount unchanged. If that lane's PR has merged before this run starts, consume the block as it then exists, still without modifying it.
- Filter chip internals and the in-place discipline (the filter lane's surface; this build must prove it unregressed, not modify it).
- `VarietyCardImage.tsx` and the card image tiers (placeholder lane); `VarietyCard.tsx` anatomy outside the `.variety-siblings` CSS scope.
- `v2/` behaviour — item 1 is a data table only; no v2 deploy follows from this PR. Admin surfaces. Prices anywhere (none may appear). New dependencies. `tokens.css` and the token pipeline (no new colours exist in this design).
- The seed-form batch beyond the five pilot crops, and any crop-page/seller-page/search surface.

## Deliberate contract change (do not "fix" back)

The slice-3 findability delta — facts rows always render, printing "Unknown" — is **re-ruled by this overhaul** (Nadia F-06): unknown-value rows do not render. Variety identity stays fully in text via H1 + answer + header Latin (the contract's intent). The gate judges facts by Nadia's point 7, not by the old delta.

## Tests — discriminating, first, recorded

Write tests FIRST, record their failing output on the starting tree in the PR body, then implement. Required coverage:

1. **Unpainted parity:** an unpainted variety fixture renders the seed-form figure with alt exactly `Snapdragon with seed pods — generic crop illustration, not the variety` and the §1.5 caption; a painted fixture renders its own plate; both render the same core-grid structure. (Fails today: unpainted renders no figure at all.)
2. **Facts honesty:** a fixture with unknown pollination/height/days-to-bloom renders no "Unknown" text, no "None" series row, no raw hex string (assert the fixture's hex is absent from visible text), and no "Not yet rated".
3. **About:** template-only fixture → no About section; real-description fixture → the description exactly once and no "Directory summary".
4. **Status line:** filtered render → the status line carries the §4 filtered format with the filtered counts; unfiltered → the §4 unfiltered format; `.listing-summary` absent in both.
5. **Zero-seller region:** heading "Not listed yet"; honesty line absent; the zero-seller sentence appears exactly once in the region; `empty-no-sellers` art absent; the waitlist block's anchor (`#waitlist-block`) still mounted.
6. **Registry:** the five seed-form paths resolve through `lib/images` (`originalKey` identity, `imageUrl` builds the transformation URL) and `tests/unit/image-manifest.test.ts` equivalence stays green.
7. **Header:** no-colour fixture → no swatch element renders; H1 contains the variety name with no "{Crop} seeds" second line.
8. Existing tests adapted to the new structure must be **stronger or equal, never weakened**; every adaptation is called out in the PR body (the slice-3 variety build tests will need adaptation — that is expected, and silent weakening fails the gate).

## Gate + accounting

- `npm run verify` in `app/` green on the final tree (lint + typecheck + full vitest) **and** `npm run build` green; the workflow's own gate tally goes in the PR body (C1 builder accounting, as usual), including the starting-red evidence for the tests above.
- Quinn's gate (after this run) re-runs verify locally, reviews the diff against this brief + the treatment, and takes rendered proof (headless Chromium, locally served build fed by the live API) at **390×844, 1180×820 and 1440×900** across painted+listings, unpainted+listings, painted+zero-seller and `?small_farm=true`, with DOM measurements against Nadia's 15-point gate list. Known split, recorded in COORDINATION.md: gate points 4 and 3-zero-seller complete only when the pop-up lane's build lands (the Join button and the compact resting block are theirs); this build's gate proves the region contract around the block and every other point.
- Baseline invariants the gate re-verifies: `WaitlistBlock.tsx` byte-identical to base; `tokens.css` untouched; no new hex colour values in the diff; no price string anywhere; filter-behaviour tests substantively unmodified.
