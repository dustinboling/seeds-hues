# Quinn Gate — PR #125: Header script logo — draw the "hues" script in gold-ink, the main site's way (SPA)

**VERDICT: PASS WITH NOTES**

- Repo: dustinboling/seeds-hues · PR #125 · head `8cbd8bc` · merge-base `14fbfa8` (the brief commit on main; also the PR head's direct parent)
- Brief: `muse-tasks/logo-gold-script-fix.md` (read in full; self-contained)
- Gate worktrees: `~/workspace/.quinn-scratch/pr125-head` (PR head) and `~/workspace/.quinn-scratch/pr125-base` (merge-base + the PR's new test file, for starting red). No PR code edited by the gate. Scratch trees removed after the gate.
- Evaluator structure: single evaluator (Quinn). Four axes kept separate throughout: severity / evidence / coverage / verdict.
- Standing rule: no sign-off; Quinn's verdict alone gates. Merge + deploy are the coordinator's after this record.

## 1. Diff census against the brief's Scope — exactly the prescribed changes, nothing beyond

Branch diff vs merge-base: **3 files, +167/−4, all under `app/`** —

| File | Change | Against brief §Scope |
|---|---|---|
| `app/src/components/HuesLogo.tsx` | `<img>` replaced by inline `<svg viewBox="-2.10 -2.00 121.00 39.10" width={121} height={39} aria-hidden="true" focusable="false">` with ONE `<path fill="currentColor">`; doc comment updated to the inline construction + provenance, as briefed | §1 exactly |
| `app/src/shell.css` | +2 lines only: `color: var(--sys-color-accent-ink);` in `.site-logo` (line 222) and in `.site-footer-logo` (line 522). No hex literals added anywhere in the diff | §2 exactly |
| `app/tests/unit/brand-logo.test.tsx` | New, +143 — LG-1/LG-2/LG-3 as specified | Acceptance exactly |

Untouched, as required: all of `v2/`; the asset `app/public/brand/hues-logo.svg` (**sha256 `1e472572…edface` identical at merge-base and at head**); all tokens and the contrast table (`tokens.css` not in the diff; `--sys-color-accent-ink: #7d621c` stands at line 8 as PR #120 left it); `app/pages/+Head.tsx` (zero diff — fonts only, see §4); PWA icons/manifest; OG cards; admin surfaces; every existing test file (the test diff is purely additive — **no existing assertion edited, weakened, or deleted**).

Component contract preserved: `className` prop unchanged; consumers unchanged (`SiteHeader.tsx` `<HuesLogo className="site-logo" />` inside the link with `aria-label="Seed Directory — home"`; `SiteFooter.tsx` `<HuesLogo className="site-footer-logo" />` inside the link with `aria-label="Hues Floral Park (opens in a new tab)"`) — the svg is decorative and the links carry the names, as briefed.

## 2. Provenance check — mechanical, byte-identity (the asset-match proof)

Compared programmatically by the gate (Node, exact string equality on the `d` attribute extracted from both files at the PR head):

- Inline path `d`: **2,665 chars** · master asset path `d`: **2,665 chars** · **`d` BYTE-IDENTICAL: true**
- viewBox: inline `"-2.10 -2.00 121.00 39.10"` == master `"-2.10 -2.00 121.00 39.10"` — equal
- Exactly one `<path>` in the component; its `fill` is `currentColor`

Elena's like-for-like standard is met by byte-identity, not by eyeball: same master artwork, only the color mechanism changed. Nothing was redrawn.

## 3. Starting red — independently run by the gate (LG-1/LG-2/LG-3)

The PR's new test file copied onto the merge-base tree (`14fbfa8` sources, nothing else changed), `npx vitest run tests/unit/brand-logo.test.tsx`:

- **Result on base: 10 failed / 1 passed (11).** Every brief group is red on base for the reason the brief names:
  - **LG-1 — all 6 red:** base renders `<img>`, no path, no viewBox, no `aria-hidden`, and the static markup carries an `as="image"` preload (see §4).
  - **LG-2 — both discriminating tests red:** neither `.site-logo` nor `.site-footer-logo` declares a color on base.
  - **LG-3 — both red:** base `src/components/HuesLogo.tsx` references `brand/hues-logo.svg`; the app-wide reference set on base is the sync script + this test + `HuesLogo.tsx`.
- The one base pass is LG-2's hex-literal guard, which passes **vacuously** on base (the blocks declare no color at all). It is a guard against a wrong fix, not a discriminator; the group's discriminating assertions are red. Recorded so the tally is not misread.
- **At the PR head: 11 passed (11).** The tests discriminate exactly the shipped change.

## 4. Preload question — settled empirically, both trees built and served

The brief requires the served `<link rel="preload" as="image" href="/brand/hues-logo.svg"/>` gone once the `<img>` is gone; the PR diff touches no head file. The gate built and served **both** trees locally (`npm run build` exit 0 on each; `dist-server/serve.mjs`, the repo's own serve pattern) and read the served home HTML:

- **Base (merge-base build):** served home HTML carries `<link rel="preload" as="image" href="/brand/hues-logo.svg"/>`, and header + footer logos are `<img src="/brand/hues-logo.svg" width="121" height="39">`. `+Head.tsx` emits font preloads only (identical file at base and head), so the image preload was **derived automatically from the rendered `<img>`** (React 19 resource hoisting — independently confirmed at the unit level: LG-1's preload assertion is red against the base component's static markup and green against the head's).
- **Head (PR build):** served home HTML contains **no logo preload** (the only preload is the Fraunces font), **zero references to `brand/hues-logo.svg`**, no `<img>` logo, and the two inline svgs in header and footer.

**The requirement is met by the mechanism:** remove the `<img>` and the derived preload ceases to be emitted. No head-file change was needed, and none was made.

## 5. Rendered check — real Chromium against the locally served PR build

Fidelity label: **locally served production build** (`vike build` output served by the repo's `dist-server/serve.mjs`), driven in headless Chromium (Playwright chromium-1255 binary) via CDP — real browser engine, real CSS cascade, real layout; not live production (deploy + Hue's live side-by-side follow, per the brief's division of proof). Measurements are `getBoundingClientRect()` in CSS pixels, devicePixelRatio 1, scroll position 0.

- **Header logo (all viewports):** element is the inline `<svg class="site-logo">`; computed `color` = **rgb(125, 98, 28) = #7d621c**; the path's computed `fill` = **rgb(125, 98, 28)** — the script draws in gold-ink-seeds through `currentColor`, as ruled. Header bar ground measured srgb ≈ #f7f1de at 92% opacity (the briefed 92% paper-1 mix).
- **Wordmark beside it:** `.site-wordmark` computed color = **rgb(125, 98, 28)** — script and wordmark are one gold by construction, verified in the render, not just in the token file.
- **Footer logo:** inline `<svg class="site-footer-logo">`; computed color and path fill both **rgb(125, 98, 28)**; footer ground measured **rgb(241, 232, 207) = #f1e8cf** (bg-deep paper-2, the ground in Ada's PR #120 contrast table for this pairing). No new pairing introduced; the contrast table is untouched and was not re-litigated.
- **Lockup geometry — no layout shift:** header logo heights are **exactly** the CSS ladder at every viewport, identical to the base `<img>` measured the same way on the base build: 32px @390, 40px @834, 44px @1280. Widths: head 99.28 / 124.09 / 136.50 vs base 99.02 / 123.78 / 136.16 (footer 74.45 vs 74.27 at height 24) — a ≤0.34 CSS px delta (~0.25%) arising because the `<img>` sized from the asset viewBox ratio (121/39.10) while the inline svg sizes from its prescribed width/height attribute ratio (121/39). See Note N3.
- **DOM state in the live render:** `logoImgs: 0`, `logoSvgs: 2`, document preloads = the font only.

## 6. Regression neighborhood + full app/ verify — reproduced by the gate at the PR head

- **Header-identity suite:** `tests/unit/header-identity.test.ts` passes **16/16** at the head, the file itself unmodified by the diff (logo ladder 32/40/44, bar dress, wordmark, divider, nav — in substance unmodified, as briefed). Together with the new brand suite: 27/27 standalone.
- **Full `npm run verify` in `app/`** (lint → typecheck → vitest), run by the gate on `8cbd8bc` after `npm ci`:
  - Run 1: 99 files — **1 failed / 1,751 passed (1,752)**: `tests/dom/waitlist-popup.test.tsx` WP-4 (focus/activeElement assertion in the waitlist sheet — no code path shared with this change). Re-run standalone, that file passes **17/17 at the head and 17/17 on the merge-base tree**.
  - Run 2 (full suite repeated): **exit 0 — 99 test files passed (99), 1,752 tests passed (1,752).**
  - The app/ tally therefore stands on the gate's own run: **99 files / 1,752 tests, green**, with `npm run build` exit 0 (PWA proof passed). This is the app/ accounting the brief requires; the workflow's PR-body tally labeled its 99/1,752 as the v2/ gate — the gate does not rely on the body's label either way (Note N1).
- **PR-branch CI:** Verify — **pass**; Lighthouse CI (app/) — **pass** (observed via `gh pr checks 125`).

## 7. Findings

No defects found in the change. Three notes, none blocking:

- **N1 (process, Minor): the workflow-generated PR body carries none of the brief's required accounting** — no starting-red evidence, no surface-census table, no mechanism confirmation, no preload emitter named, and its only tally is labeled v2/. The gate produced all of it independently (§§2–6), so the merge proceeds on gate-run evidence. Same pattern as PR #116's N1: the bench template, not this change, owns the fix.
- **N2 (test-suite health, Minor): one timing-sensitive failure under full-suite load.** `waitlist-popup.test.tsx` WP-4 failed once in gate run 1 and passed standalone on both trees and in the full-suite re-run. It is unrelated to this PR (waitlist sheet focus vs a static brand component), but the suite's focus-timing sensitivity under parallel load is a recurring class on this repo; recorded here so the pattern stays visible.
- **N3 (measurement, Trivial): sub-pixel width delta in the logo box.** Inline svg renders ≤0.34 CSS px wider than the `<img>` did at each ladder rung (attribute ratio 121/39 vs asset viewBox ratio 121/39.10); heights — the dimension the header bar and ladder key off — are identical, and the drawn ink is the same viewBox content. This is inherent to the exact construction the brief prescribed (width/height attributes as the `<img>` carried), not a deviation from it. No action.

## Coverage ledger

- **Population:** the 3-file PR diff; the brief's Scope (3 items), Acceptance (LG-1/2/3 + header-identity preservation), Out-of-scope list, and Gate section (5 items); the served home page (header + footer logo surfaces — the only two surfaces the census names as carrying the script); the full app/ suite.
- **Structured sample checked:** full diff line-by-line; provenance compared programmatically (byte equality, not inspection); starting red executed on the merge-base tree and green at head; full app/ verify reproduced at head (twice; §6); app build executed at head and at base; served home HTML read on both builds (preload census, img/svg census); rendered computed color, fill, grounds, and geometry measured in Chromium at 390 / 834 / 1280px on the head build, with the base build measured the same way as the geometry/preload control; CI checks observed.
- **Adversarial addition:** the base tree was built and served as a control — the preload and `<img>` were confirmed present there by the same instruments that show them absent at head, so the head result cannot be an artifact of the harness.
- **Exclusions:** live production (seeds.hues.flowers) not checked — deploy follows the merge, and Hue's post-deploy side-by-side against hues.flowers is the brief's own closing leg, still owed after deploy; v2/ suite not re-run (diff touches no v2 file; PR CI Verify covers the repo gate and passed); other pages' headers/footers not separately rendered (the shell is one shared component pair, and the unit suites pin it; the home page is the census's named surface); no second rater — this is a static brand element with mechanical acceptance criteria, not hero interactive work.
- **Residual risk:** the class this coverage could still miss is a rendering divergence visible only on the live deployed site (CDN/worker serving differences vs the local serve) or on Dustin's own devices — precisely what the post-deploy live drive exists to catch; a failure there reopens this gate.

## Verdict line

**PASS WITH NOTES.** Starting red, diff census, byte-identical provenance, preload removal, rendered gold (#7d621c) on both grounds beside the wordmark, and the full app/ verify (99 files / 1,752 tests) are all gate-verified on head `8cbd8bc`. Notes N1–N3 are non-blocking. Merge and deploy proceed at the coordinator's hand; Hue's post-deploy live side-by-side remains the closing leg.
