# Quinn gate — Crop page: remove the tall portrait hero photo (PR #97, run 46915846568)

Gate run by Hue acting as Quinn, 2026-12-02.
Brief: `muse-tasks/spa-crop-page-remove-hero-photo.md` (main `43642b2`).
PR head: `20e204d` on `muse/46915846568`. 4 files, +31/−14.

## VERDICT: PASS — merge. No defects. Two notes (below).

Why: Dustin, 2026-12-02 ~07:30 PT — the crop page's tall portrait plate
(1120×2240) pushes the filters and varieties far down the page; take it
off so the page gets straight to the varieties. This is the interim
state: the intended successor is a wide, short landscape garden-bed
scene hero per crop, commissioned separately through the painting lane.
No placeholder slot was built, per the direction update.

### What was checked (four axes kept separate)

- **Diff scope (evidence: directly observed).** `CropView.tsx` removes
  exactly the hero render (`c.media[0]` → `VarietyHeroImage`,
  `data-testid="crop-hero"`) plus the now-unused import and the header
  comment's "hero where present" wording. `VarietyHeroImage.tsx` is
  comment-only (the stale "crop page reuses it" doc line removed; the
  component's behavior is untouched — variety pages keep it). The
  slice5 test is renamed and its hero assertion flipped to absence,
  with two positive assertions added (crop heading, variety links);
  every other assertion in it is byte-identical. `slice2-surface.test.ts`
  changes test setup only — Note 1.
- **Acceptance tests (evidence: directly observed).** The flipped
  slice5 test asserts no `data-testid="crop-hero"` and no
  `variety-hero` markup in crop SSR HTML while facts, About text,
  series links, and grower-guide contents still render. Full
  `npm run verify` in app/ reproduced locally by the gate on the exact
  PR tree (clean `npm ci` in a scratch worktree): exit 0, **78 files /
  1,513 tests** — identical tally to the workflow gate's own output.
- **Starting red (evidence: directly observed).** The PR's tests
  against the base tree's `CropView.tsx` (`43642b2`, hero restored):
  the "renders facts, about, series links, and the grower guide with
  no hero" test FAILS (exit 1; 1 failed / 51 skipped under the name
  filter). On the PR tree it passes.
- **Real render (evidence: directly observed, measured).** Both trees
  built and served locally (serve harness, live production API) and
  driven in headless Chromium; measurements in CSS pixels from
  `getBoundingClientRect()`, devicePixelRatio 1, scroll position 0:
  - 390px, /crop/breadseed-poppy — BASE: hero figure 358×716 at top
    461, first variety card at y=1509. PR: no `crop-hero`, no
    `figure.variety-hero`, header→next-section gap 16px (normal
    spacing, no layout hole), first variety card at y=769.
    scrollWidth == clientWidth == 390 on both trees.
  - 390px, /crop/snapdragon — BASE: hero 358×716, first variety
    y=1535. PR: no hero, gap 16px, first variety y=795. 390 == 390.
  - 1280px, both crops — BASE: hero figure 760 tall, first variety
    y=1427 / 1516. PR: no hero, gap 16px, first variety y=643 / 732.
    scrollWidth == clientWidth == 1280.
  - Title, H1, and coverage line identical across trees (breadseed
    poppy "8 varieties cataloged · 4 with sellers"; snapdragon
    "109 varieties cataloged · 101 with sellers"). The PR tree's
    snapdragon page at 390px was also inspected as a screenshot:
    masthead → breadcrumbs → H1 → Latin → facts → filter strips →
    "109 varieties, alphabetical. Page 1 of 5." — the briefed end
    state, nothing missing where the hero was.
- **Lighthouse (evidence: directly observed).** Lighthouse CI
  dispatched on the PR branch (run 46927694064): SUCCESS.

### Notes (not defects)

1. **slice2-surface.test.ts live-sitemap read.** The bench run
   straddled the Slice 9 flip: at the switch, production's
   sitemap.xml became the segmented index, so the test's live read
   now assembles the six detail segments instead of one file.
   Setup-only; every consuming assertion is unchanged, and the
   segments carry every snapshot detail class (hub pages are not
   snapshot data). Judged an adaptation to the changed live reality,
   not a weakening — the live-equality coverage is preserved.
2. **Process.** (a) The PR body carries only the workflow-generated
   accounting; the brief asked for builder accounting appended
   pre-merge. The gate independently reproduced the verify tally,
   the starting red, and the render evidence, so no verdict weight
   rests on the missing accounting. (b) The platform created no
   pull_request Verify/Lighthouse runs for this PR (the publish
   path's token does not trigger them, and a close/reopen did not
   either). Verify evidence = the workflow's in-run gate on the
   exact tree + this gate's local reproduction; Lighthouse was
   dispatched manually on the branch and passed.

### Coverage ledger

Population: all 124 crop detail pages + the shared hero component's
other consumer (variety pages). Structured sample: SSR assertions on
the fixture crop (sunflower); live-data render drives on
breadseed-poppy (small crop, 8 varieties) and snapdragon (largest,
109) at 390px and 1280px; variety-hero survival proven by the full
suite staying green. Exclusions: the crops index and its cards
(`CropCardImage` is not in the change set), seller pages, homepage,
admin, OG (a crop's og:image is the generated `/og/crop/<slug>` card;
no head files touched), and the future landscape scene hero (separate
commission, not built). Residual risk: a crop whose layout somehow
depended on the hero's presence in a way the two driven crops do not
exercise — mitigated by the change being a pure deletion of one
conditional render with no CSS or layout edits.

### Merge sequencing

Per the brief, the merge was held until the Slice 9 flip was recorded
complete on main: satisfied by `ad9b486` (switch 2026-12-02 07:31 PST,
app version d7097370, day-0 crawl 1,190/1,190 exact, no rollback).
