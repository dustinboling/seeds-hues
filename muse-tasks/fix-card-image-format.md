# URGENT REPAIR — Variety card images render broken on iPhone (10-bit AVIF served by format=auto)

**Priority: top.** Dustin reported this from his iPhone on 2026-12-18 (23:39 PST) with a screenshot. The Seed Directory's card artwork — the painted plates that are the site's whole visual product — fails to render on a current iPhone. Fix at the pipeline level, not per-page.

**Standing auto-approval (Dustin, 2026-12-04):** running our own repos' code — installs, builds, tests, verify suites, local servers, headless-browser checks — is pre-approved. Do not stop to ask for a go-ahead to execute the repo's own code.

## Symptom

Dustin's screenshot of `https://seeds.hues.flowers/variety?sort=name` (Name A–Z sort) on iPhone Safari shows the first two variety cards — **"AA (Giant-Flowered)" (Dahlia)** and **"Aalsmeer King Size Mix" (Pansy)** — with empty beige image boxes and Safari's blue "?" failed-image glyph. The card text renders fine; only the images fail. Only the first two cards are visible in the shot; treat **all** card images as suspect.

On the same page, two tab bar medallions also failed — `tab-home.webp` and `tab-varieties-lit.webp` showed the broken-image glyph — while `crops-disc.webp`, `tab-sellers.webp`, and `tab-search.webp` rendered. Minutes earlier, on the homepage, `tab-home-lit.webp` and `tab-varieties.webp` rendered fine. The medallion failure is intermittent and page-load-dependent (see Diagnosis, part 2).

## Evidence (verified live 2026-12-18 ~23:41 PST — reproduce before you build)

Card `<img>` srcs on `/variety` are built by the image pipeline as:

```
https://images.seeds.hues.flowers/cdn-cgi/image/width=480,quality=80,format=auto,fit=scale-down/artwork/<file>.png
```

(plus a `width=768` srcset candidate of the same shape). The two cards in the screenshot resolve to `artwork/dahlia-seed-aa-giant-flowered.png` and `artwork/pansy-aalsmeer-king-size-mix.png`.

1. **The origin files are fine.** Raw `https://images.seeds.hues.flowers/artwork/dahlia-seed-aa-giant-flowered.png` returns 200, `image/png`, 3,994,625 bytes, valid PNG. This is not missing or corrupt artwork.
2. **Format negotiation on the exact card URL** (`width=480,quality=80,format=auto,fit=scale-down`):
   - With an iPhone-class `Accept: image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8` → **200 `image/avif`, 89,485 bytes**.
   - With an Accept advertising WebP but not AVIF → 200 `image/webp`, 102,970 bytes.
   - With no Accept header → 200 `image/jpeg`, 99,204 bytes (progressive, 8-bit, 480×960).
   So `format=auto` hands AVIF to exactly the clients that advertise it — iPhones included — and AVIF buys nothing here: 89 KB AVIF vs 99 KB JPEG for the same image.
3. **The served AVIF is 10-bit.** Parsing the `pixi` box of the AVIF actually served for both screenshot cards gives 3 channels × **10-bit** (`bit_depths=[10, 10, 10]`) — for the dahlia card (89,485 B response) and the pansy card (62,919 B response) alike. 10-bit AVIF is not decodable by many iPhone/Safari combinations even though Safari advertises AVIF in its Accept header: the browser asks for AVIF, receives a 10-bit file it cannot decode, and paints the failed-image glyph.
4. **Medallion files are healthy.** Every file under the live tab bar art base (`https://media.hues.flowers/seeds/tabbar/v4/`) — `tab-home.webp`, `tab-home-lit.webp`, `tab-varieties.webp`, `tab-varieties-lit.webp`, `crops-disc.webp`, `tab-sellers.webp`, `tab-search.webp` — returns 200 `image/webp` and decodes cleanly (96×96 WebP RGBA, verified with PIL during diagnosis). The old v3 paths also still return 200. The medallions are **not** served through the cdn-cgi pipeline; TabBar builds their URLs directly from `ART_BASE`. Dead files are ruled out.

## Diagnosis

**Part 1 — cards (confirmed at the byte level):** `format=auto` in the Cloudflare transformation pipeline negotiates AVIF for AVIF-advertising clients, and the AVIF it produces from these PNG originals is 10-bit. iPhone Safari advertises AVIF but cannot decode the 10-bit profile it receives, so every transformed card/artwork image fails on affected iPhones. State this mechanism in the PR body, with the pixi evidence, and flag anything your own reproduction contradicts.

**Part 2 — medallions (open — you must close it):** the medallion failures are intermittent across pages and loads, the files are valid, and the same device renders other WebP medallions on the same page. Investigate the `/variety` page's image loading as a whole: dozens of undecodable AVIF responses may be collateral damage (connection contention, decode failures churning the load pipeline), or there may be a second mechanism (preload, request contention, lazy-load behaviour). Your PR body must state a conclusion — including "not reproducible once the AVIF storm is removed, and covered by acceptance check (b)" if that is what the evidence shows. Do not leave it unexamined.

## Fix direction

Stop letting `format=auto` decide. Pin a universally decodable format for the images this pipeline serves:

- The pinned format must decode on **modern iPhone Safari** AND respect the project's **Safari 13.1.2 compatibility baseline**: Safari 13 cannot decode WebP in `<img>` at all, and cannot decode AVIF. **JPEG decodes on both.** The measured JPEG responses (70–99 KB class) are the same size class as the AVIF they replace, so pinning JPEG costs nothing in bytes on this artwork.
- Default to pinning JPEG in the transformation URL (e.g. `format=jpeg`) unless you implement — and prove — something better. A WebP-with-JPEG-fallback design is acceptable **only** if the fallback genuinely engages on both browser classes in rendered output (e.g. a real `<picture>` type-negotiation), not merely because the URL looks right.
- Whatever you choose, the burden of proof is **rendered output**: acceptance check (a) states the served content-type/profile, and checks (b)/(c) prove images actually paint over the real network path.
- Keep every other transformation parameter and behaviour identical (width, quality=80 default, `fit=scale-down`, SVG bypass, path validation, srcset shape). This is a format fix, not a pipeline redesign.

## Exact scope

The pipeline has one choke point in the app and a twin in v2. Fix at the pipeline level so every surface inherits it:

- **`app/src/lib/images.ts`** — `imageUrl()` (line ~80) builds every transformed URL with `format=auto`; `imageSrcSet()` routes through it. This is the primary fix site. All app callers inherit: `VarietyCardImage`, `CropCardImage`, `VarietyHeroImage`, `VarietyMediaFigure`, `crop/CropView`, `seller/StatePlate`, `state/StateView`, `ThemeArt`, `PodDivider`, `HomeMotifDivider`, `wishlist/WishlistRail`, `seo/meta.ts` (og:image). Verify with a grep audit that **no caller hand-builds a cdn-cgi URL** around the pipeline; if one does, bring it through the pipeline or fix it identically and say so in the PR body.
- **`v2/lib/images.ts`** — the twin module (line ~74) emits the identical `format=auto` URL. Determine whether v2 still serves any production surface; if it does, fix it identically. If it does not, say so explicitly in the PR body with the evidence (routes/domains checked). Do not silently leave a live `format=auto` emitter, and do not silently skip v2 either.
- **`app/src/components/ThemeArt.tsx`** — its `<picture>` deliberately omits `type` on `<source>` because "format=auto picks AVIF/WebP per browser" (comment, line ~29). Reconcile this component and its comment with the pinned format.
- **`app/src/seo/meta.ts`** — og:image `type` is omitted on the stated rationale that the format is negotiated. Reconcile with the pinned format (a fixed, correct `type` is now possible; do it if it is correct for every URL this emits, else document why not).
- **`v2/scripts/acceptance.ts`** — acceptance tooling that itself builds `format=auto` URLs (line ~122) and asserts served markup. Align it with the new format if it would otherwise assert the old behaviour.
- **Tests that pin the old URL shape** — update the assertions to the new pinned format; never delete or weaken an assertion to make the suite pass. Known files (grep `format=auto` under tests to find them all): `app/tests/unit/image-manifest.test.ts`, `app/tests/unit/variety-overhaul.test.tsx`, `app/tests/build/slice3-variety.test.ts`, `v2/tests/unit/images.test.ts`, `v2/tests/unit/image-components.test.ts`, `v2/tests/unit/guardrails.test.ts`, `v2/tests/unit/motif-divider.test.ts`, `v2/tests/unit/pod-ornaments.test.ts`, `v2/tests/unit/seller-states.test.ts`, `v2/tests/unit/state-plates.test.ts`.

**Out of scope — do not touch:** tab bar artwork files, the `ART_BASE` value in `app/src/components/TabBar.tsx`, and `app/src/design-system/tabbar.lock.json` (a separate task dispatched tonight owns the tab bar art swap). If the medallion investigation concludes a *code-side* loading fix is needed in TabBar or page code, keep it minimal, do not alter art paths or the lock file, and flag the overlap explicitly in the PR body. Also out of scope: re-encoding or replacing the R2 original PNGs, CSS/layout changes, and any page redesign.

## Acceptance checks (all required; report each with its actual result in the PR body)

(a) **Decodability proof on the exact screenshot URLs.** Request both card URLs from Dustin's screenshot (dahlia + pansy, `width=480` as served on `/variety`, and the `width=768` srcset variant of at least one) with an iPhone-class Accept header (`image/avif` advertised). Each response must be a format+profile iPhone Safari can decode. State the returned `Content-Type` for each — and, if the format has a bit-depth/profile dimension, the measured value (e.g. JPEG precision 8). A response of `image/avif` at 10-bit is an automatic fail; any AVIF response must come with decode proof on a real iPhone-class decoder, not an assertion.

(b) **Rendered load of /variety over the REAL network path.** In a fresh browser context at phone width (390×844), load the built app so that images come over the actual network from `images.seeds.hues.flowers` / `media.hues.flowers` — **no Fetch interception, no local-file feeding, no request mocking** (that workaround is documented to mask exactly this class of failure). After load and scroll-through, **every** card `<img>` on the page and **every** tab bar medallion/disc `<img>` must report `naturalWidth > 0`. Report the counts (N card images checked, N medallions checked, failures: 0). The gate record will state how images were loaded; make your PR body state it too.

(c) **Spot checks, same method:** first images on `/` (homepage), `/crop`, one variety detail page, and one seller page — each reporting `naturalWidth > 0` over the real network path.

(d) **Verify green:** `npm run verify` in `app/` and the `v2/` chain, as the workflow gate runs them, on the final tree.

(e) **Visual SOP:** rendered screenshots at 390×844, 768×1024, and desktop with the visual verdict stated separately from the functional verdict — card and hero images visibly rendered in them (an unstyled-or-broken-image page is a visual FAIL regardless of test results).

(f) **Safari 13 compatibility:** the built CSS/JS banned-pattern scan stays clean, and the fix introduces no syntax/API beyond the Safari 13.1.2 baseline (this pipeline already guards e.g. `Object.hasOwn` — keep that discipline).

(g) **Regression coverage:** at least one test that fails on the starting tree and passes on yours, asserting the pipeline's emitted format (e.g. `imageUrl`/`imageSrcSet` output carries the pinned format and never `format=auto`). Include the red-on-starting-tree output in the PR body. Also include a repo grep result showing zero remaining `format=auto` emitters in shipped code paths (test/tooling references updated or justified).

## PR body accounting (required — a prior gate flagged missing accounting as a finding)

Your PR body must include: the mechanism statement with the pixi/negotiation evidence; the format you pinned and why (with the size comparison); the medallion investigation conclusion; per-check results for (a)–(g) with actual numbers; the red-on-starting-tree regression output; the starting-tree and final-tree verify tallies; and the v2 production-surface determination. If any check could not be run, name it and say why — never leave a check silently absent.

Do NOT merge the PR and do NOT deploy by hand. The gate + watchdog + auto-deploy pipeline handles merge and production; your deliverable is the PR with the accounting above.
