# Build brief (DRAFT — becomes muse-tasks/seed-form-placeholder-build.md at dispatch)

> **⚠️ CORRECTION ADDENDUM (2026-12-02, reconciliation coordinator — READ FIRST; full record in backlog-2026-11-21/PROGRAM.md, "seed-form placeholder RECONCILIATION" entry):** This brief's registry/manifest instructions are WRONG and superseded. (1) The original for every seed-form plate is the **identity WEBP** — R2 key `artwork/seed-form/<slug>.webp`, stored path `/artwork/seed-form/<slug>.webp` resolving to itself: the path must NOT be added to `PNG_TWIN_PATHS` and must carry NO key override. Do NOT use `originalKey: artwork/seed-form/<slug>.png` — the PNG objects for the 5 pilot crops do not exist in R2 (the app would 404 them), and the nigella/zinnia local PNGs are unverified 1280×1920 raws, not the 1120×2240 finals. (2) All 124 final webps ARE now in R2 and verified serving (124/124 HTTP 200 through the app's transformation URL form, 2026-12-02) — uploaded via the image-migration/upload.py mechanism (REST PUT + Cache-Control immutable). (3) `image-migration/manifest.json` is a LOCAL file, not in the checkout — skip the manifest regen step; instead hand-add the identity entries to `v2/lib/images-data.ts` and run `app/scripts/sync-image-keys.mjs` (identity entries are omitted from the app encoding by design; what matters is that no seed-form path lands in PNG_TWIN_PATHS or KEY_OVERRIDES). The original claim in "Why" below — PNG originals in R2 "(verified)" — was true only for 119 batch crops and is corrected by the PROGRAM.md record.

## Task
Replace the variety-card placeholder: a variety without its own plate must show its
crop's DRIED SEED-FORM plate (the plant at the seed-pod stage), never the crop's
bloom plate. App (React SPA) only. v2/og is the pristine rollback copy — no v2
behavior change (the v2 images-data regen below is data-only; do not redeploy v2).

## Why
Dustin, on the live Snapdragon page: the crop's bloom photo (one pink snapdragon)
appears on varieties of entirely different colours (dark orange) and visitors read
it as that variety's flower. The seed-form plate is colour-neutral and makes no
bloom promise. Plates: one per crop, painted by Elena, PNG originals already in R2
bucket `seeds-hues-images` at `artwork/seed-form/<crop-slug>.png` (verified).

## Changes
1. **New table** `app/src/lib/seed-form-plates.ts` (precedent: `state-plates.ts`):
   crop slug → stored path `/artwork/seed-form/<slug>.webp`, covering exactly the
   crops listed in the dispatch addendum (all plates final + R2-verified).
2. **Manifest**: add one entry per plate to `image-migration/manifest.json`
   (`path: /artwork/seed-form/<slug>.webp`, `originalKey: artwork/seed-form/<slug>.png`),
   regenerate `v2/lib/images-data.ts` (`npm --prefix v2 run images:data`), sync
   `app/src/lib/images-data.ts` (`node app/scripts/sync-image-keys.mjs`). The
   existing manifest-equivalence test must stay green.
3. **Fallback swap** in `app/src/components/variety/VarietyCardImage.tsx`:
   remove the crop-plate tier (today: variety media whose plantId === crop id,
   alt `"{cropName} — illustration"`). New tier order:
   1. variety's own plate (unchanged, alt `"{varietyName} — illustration"`)
   2. the crop's seed-form plate (NEW)
   3. crop seed-pod device (unchanged, decorative)
   4. generic pod motif (unchanged, decorative)
   The seed-form tier reuses the plate branch's markup/classes — no CSS changes.
4. **Alt text (Ada's ruling, WCAG 2.2 AA — implement exactly)**:
   - Browse contexts (crop page, browse/search, series, homepage packet cards —
     the card is one link whose aria-label names the variety): the seed-form
     image is DECORATIVE — `alt=""` and `aria-hidden="true"`.
   - Shop contexts (seller/shop grids, ShopVarieties): the image is informative —
     alt EXACTLY `{cropName} with seed pods — generic crop illustration, not the variety`
     (cropName = the component's existing plant.commonName).
   Thread the context from VarietyCard / the call sites into VarietyCardImage
   (e.g. a context prop defaulting to browse; shop call sites pass shop). The
   variety name must never appear in the seed-form alt, in either context.

## Tests first (discriminating — red on the starting tree, recorded in the PR body)
- Unpainted variety renders the seed-form path, and never the crop plate path.
- Painted variety still renders its own plate.
- Shop context: alt string matches Ada's template exactly.
- Browse context: seed-form img has alt="" + aria-hidden="true".
- A crop with no seed-form table entry falls through to the pod-device tier.
- Existing image-manifest equivalence test stays green; full app verify green.

## Out of scope (do not build)
- Any hover effect over the placeholder (raised by Dustin, behaviour unspecified).
- Variety page hero/og:image (stays imageless when the variety has no own plate).
- Crop representations: CropCardImage, CropView header plate, crop og:image.
- v2/og fallback behaviour. CSS. Admin surfaces.

## Proof in the PR body
Builder accounting: files changed, tests added with starting-red evidence,
verify output. Deploy + live verification happen after merge (coordinator).
