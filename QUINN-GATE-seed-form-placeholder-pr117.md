# QUINN GATE — seed-form placeholder build (PR #117)

**Verdict: HOLD** (2026-12-02, gate/coordinator run on PR head `4bb040b`, branch `muse/47026656625`, bench run 47026656625)
**Task:** `muse-tasks/seed-form-placeholder-build.md` (with its 2026-12-02 CORRECTION ADDENDUM, which governs the registry/manifest instructions)

## The holding defect — the plate registry points at PNG originals, not the verified WEBP finals

The brief's CORRECTION ADDENDUM is binding: every seed-form plate's original is the **identity WEBP** (`artwork/seed-form/<slug>.webp` resolving to itself); a seed-form path must NOT land in `PNG_TWIN_PATHS` and must carry NO key override; the PNG objects for the 5 pilot crops do not exist in R2. PR #117 was built to the brief's superseded original step 2 instead:

- `v2/lib/images-data.ts`: all 124 seed-form entries map `"/artwork/seed-form/<slug>.webp"` → `"artwork/seed-form/<slug>.png"`.
- `app/src/lib/images-data.ts`: all 124 seed-form paths were added to `PNG_TWIN_PATHS` (header count 870 → 994). `app/src/lib/images.ts` `originalKey()` therefore resolves every seed-form render — card thumbnails included, via `imageUrl()`/`imageSrcSet()` — to the `.png` key.
- The new tests PIN the wrong behaviour: `seed-form-placeholder.test.tsx` asserts `originalKey(path)` equals `artwork/seed-form/<slug>.png` for all 124 crops and that rendered card HTML contains `artwork/seed-form/snapdragon.png`; `variety-components.test.tsx` likewise; the v2 `images.test.ts` comment claims the PNGs are "R2-verified" — they are not.

**Live proof (gate-run, 2026-12-02):**
- `https://images.seeds.hues.flowers/cdn-cgi/image/width=800,quality=80,format=auto,fit=scale-down/artwork/seed-form/snapdragon.png` → **404** (raw key also 404). Snapdragon is the crop that motivated this build — merged as-is, its placeholder would be a broken image.
- Same form for `zinnia.png` → **404**.
- The identity WEBP forms for both → **200** (and the reconciliation census verified 124/124 WEBP serving, hash-matched to the paintings on disk).

For the other 119 crops the PNG keys exist but are NOT the verified finals (the verified finals are the WEBPs; nigella/zinnia local PNGs are known-unverified 1280×1920 raws). No crop may point at a PNG.

## What is RIGHT in this PR (keep in the repair — do not rebuild)

- `app/src/lib/seed-form-plates.ts`: exactly 124 entries, every value `/artwork/seed-form/<slug>.webp`; clean miss behaviour (unknown/null/prototype keys → null).
- `VarietyCardImage.tsx` tier swap is exactly the brief: variety plate → seed-form plate → pod device → generic motif; the crop bloom-plate tier is gone; `cropMedia` no longer consumed by any component.
- Alt text implements Ada's ruling verbatim: browse = `alt=""` + `aria-hidden="true"`; shop = `{cropName} with seed pods — generic crop illustration, not the variety`; variety name never appears; `context="shop"` threaded from the shop card only.
- Scope is clean: 8 files, app/ + v2 data-only; variety-page hero, crop representations, CSS, admin untouched — all per the brief's out-of-scope list.

## Verify tallies (gate-run at PR head `4bb040b`, scratch worktree)

- **app/**: `npm run verify` exit 0 — **86 files / 1,588 tests** (includes `seed-form-placeholder.test.tsx`, 11 tests, green — green because the tests pin the defective PNG resolution).
- **v2/**: the gate's full `npm run verify` was killed at ~66 min by a runtime restart before its summary printed; the partial log shows 394 passing marks and **zero test failures**, and `tests/unit/images.test.ts` re-run standalone at head passes 16/16. The bench's in-job v2 verify was green before the PR was created (86/1,588 per the PR body) and PR-branch CI is green: Verify run 47031164267 SUCCESS, Lighthouse run 47031164182 SUCCESS. The v2 full-suite tally is therefore corroborated but not independently reproduced end-to-end by this gate — recorded honestly; it does not affect the verdict, which rests on the registry defect proven above.
- Discrimination: on the merge-base tree the seed-form tier does not exist (main's `VarietyCardImage` renders the crop plate; main's images-data has no seed-form entries — all 124 are additions in this PR), so the new tier/alt tests are red there by construction; the registry assertion is red there too (unlisted paths resolve to identity WEBP on main, not `.png`). The tests discriminate the tier behaviour — they simply encode the wrong registry spec.

## Re-gate criteria (the repair must show all of these)

1. `v2/lib/images-data.ts`: the 124 seed-form entries are IDENTITY — `"/artwork/seed-form/<slug>.webp": "artwork/seed-form/<slug>.webp"`.
2. `app/src/lib/images-data.ts` after `app/scripts/sync-image-keys.mjs`: no seed-form path in `PNG_TWIN_PATHS` (header count back to 870) and none in `KEY_OVERRIDES`.
3. Tests flipped to the corrected spec: `originalKey()` of every seed-form path returns the identity `.webp` key; rendered card HTML for an unpainted snapdragon variety contains `artwork/seed-form/snapdragon.webp` and never `.png`; the false "R2-verified at .png" comment in v2's images test corrected. Tier/alt assertions otherwise unchanged.
4. Both verifies green with BOTH tallies in the PR body.
5. Post-merge live proof (coordinator): an unpainted snapdragon variety's card image URL resolves to the seed-form WEBP (200), a painted variety still shows its own plate, crop pages unchanged. Per the brief, v2 is NOT redeployed (its images-data change is data-only; og is the pristine rollback copy).

**Disposition:** HOLD auto-returned per standing SOP (no Dustin sign-off). Repair dispatched as a fresh bench run against the amended task file on main (HOLD FIX ADDENDUM appended 2026-12-02); the new PR supersedes #117, which stays open until the repair lands, then closes unmerged.
