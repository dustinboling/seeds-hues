# QUINN GATE — homepage walkthrough (PR #102)

**Verdict: PASS WITH NOTES** (re-gate completed 2026-12-03, on PR head `bc06465`, branch `muse/46935537224`, bench run 46935537224 + gate-lane F1 fix `bc06465`)
**Task:** `muse-tasks/homepage-walkthrough.md` — crops off the homepage; welcome + feature walkthrough; seller invitation band; discovery positioning.

## First gate (2026-12-03, watchdog-dispatched) — PARTIAL REVIEW, not a pass

The first gate inspected the full diff (14 files, +618/−761, all `app/`) against the task file and its design package and found **no blocking, critical, or major defects**. Two Minor findings:

- **F1 (Minor, latent):** the two feature-card counts did not use `plural()` — Card A rendered the raw seller count with a hard-coded "sellers" and Card B the raw no-seller count with a hard-coded "varieties", producing "1 sellers" / "1 varieties" if either count were ever 1.
- **F3 (Minor, process):** the PR body lacked the app/ verify + build tails the task requires (it cited only the workflow's v2/ gate).

The verdict was withheld — correctly — because two required evidences were missing: the gate session's local `npm run verify` in `app/` did not complete (sandbox /tmp 512M tmpfs ENOSPC, then an execution-risk stop), and the non-waivable browser usability pass did not run (no browser tool in that session). Unchecked is not a pass. Re-gate criteria set: (1) browser pass on the built PR tree; (2) app/ verify + build run and recorded, tails in the PR body; (3) F1 fixed or lead-accepted in writing.

The re-gate ran under Dustin's explicit approval (2026-12-03, Seed Directory chat: "Approve processing the PR #102 branch"), all worktrees and logs under `~/workspace` (never /tmp).

## Re-gate criterion 3 — F1 FIXED (checked first; the verify below runs at the new head)

Gate-lane fix commit `bc06465` on the PR branch (repo precedent: #120's `21ac30e`, #124's resolution commits):

- `app/pages/index/+Page.tsx`: Card A now renders `{plural(counts.sellers, "seller")}`; Card B renders `{plural(noSellerCount, "variety", "varieties")}` — the same `plural()` every other count on the page already used. No other copy changed; the deck's sentences are otherwise byte-identical.
- Discriminating test added to `app/tests/dom/home-browse.test.tsx`: fixture counts sellers=1 and noSellerCount=1 (varieties=2, coverage with-sellers=1) assert "Each of the 1 seller in the directory", the absence of "1 sellers", "1 variety in the catalog", and the absence of "1 varieties".
- **Discrimination executed:** at the starting head `09928fb` the new test fails with the received text "Each of the 1 seller**s** in the directory" (17/18 in the file pass); at `bc06465` the file passes 18/18.

## Re-gate criterion 2 — app/ verify + build at head `bc06465`: PASS

- `npm run verify` in `app/` — **exit 0**: eslint clean (no output), `tsc --noEmit` + SW tsconfig clean, vitest **78 files / 1,523 tests, all passed** (1,522 at the starting head + the 1 new F1 test). Full log: `~/workspace/gate-logs-pr102/verify.log`.
- `npm run build` in `app/` — **exit 0**: vike build prerendered 10 HTML documents; service worker built (16 files precached); postbuild PWA proof passed (manifest description == SITE_DESCRIPTION check included). Log: `~/workspace/gate-logs-pr102/build.log`.
- Both tails appended to the PR body, closing F3.
- Prerender spot-check (`dist/client/index.html`): walkthrough grid present, "We don't sell seed." in exact bytes, no `packet-grid`, hero H1 and invitation H2 present.

## Re-gate criterion 1 — browser pass on the built PR tree: PASS

Method (the #119/#126 precedent): the PR tree built locally, served by the app's own Node preview server (`dist-server/serve.mjs`) against the **live API**, driven in headless Chromium (Playwright). Evidence is rendered behavior; screenshots in `~/workspace/gate-tools-pr102/shots/`.

- **Resting homepage at desktop 1280, 390px, and 320px** — identical structure at all three: HTTP 200; title "seeds.hues.flowers — Discover Cut Flower Seed, and Where to Buy It"; H1 "Discover cut flowers, and where to get their seed"; H2 outline exactly [New to cut flowers? Start here · Recently restocked and newly listed · Sell flower seed? Join the directory]; **no crop grid and no "Browse by crop" heading**; 3 steps with real-text numerals 1/2/3, correct H3s, exactly one link each (/crop, /variety, /about/data — Step 3's only link is "About the data"); feature cards unnumbered (Card A live text "Each of the 83 sellers…", Card B "261 varieties in the catalog have no seller yet" — 869 − 608, derived live, not hard-coded); invitation band's single CTA → /add-your-farm; "We don't sell seed." present; coverage line live ("869 varieties cataloged across 124 crops · 608 with a seller · 83 sellers · 1546 listings · updated Dec 1, 2026"); no notice strip; **no horizontal overflow at any width**.
- **Filtered arrivals (390px):** `/?season=cool` → 200 with the strip naming **Cool season** in `<strong>`, primary href exactly `/variety?season=cool`; `/?method=trays` → **Start indoors**, `/variety?method=trays`; `/?season=warm&method=direct` → **Warm season and Direct sow**, href carrying both parameters; `/?season=banana` → 200, no strip, no error, normal homepage. HTTP-level cross-check: the resting prerender contains no strip, the `?season=cool` SSR response does and its bytes differ from the prerender (the PR #90 bypass behavior is intact), the banana response carries no strip.
- **Search regression:** typing "snapdragon" in the hero search and submitting navigates to `/search?q=snapdragon` (H1 "Search", 50 variety result links rendered).
- **200% zoom** (640 CSS px at deviceScaleFactor 2): H1 and all 3 steps render, no horizontal overflow.
- **Forced colors** (`forcedColors: active`, 390px): H1 renders in system CanvasText, step numerals visible, the invitation link renders in the system link color — content and affordances survive forced-colors remapping.
- **Environment boundary (note, not a defect):** artwork images (hero, motif divider, pod bundles) are served from the production image CDN (`images.seeds.hues.flowers`), which this VM's browser cannot reach; in the local drive their frames render empty at their reserved dimensions. The image machinery is unchanged by this PR and the same URLs serve correctly in production. Layout, copy, and structure — everything this PR changes — were fully observable.

## CI addendum (2026-12-03, pre-merge)

- PR-branch **Verify** at head `bc06465`: SUCCESS (run 47148561036).
- PR-branch **Lighthouse CI** at `bc06465`: the first run (47148560499) FAILED on a single assertion — homepage Total Blocking Time median **203ms** (runs 202/203/214) against the 200ms budget; every other assertion on all five routes passed. The gate lane investigated before merging: the F1 commit changes two rendered strings and adds a test, so it cannot move TBT; a local same-conditions comparison (parity stub, this VM) measured the PR tree shipping **less** homepage JS than current main (138,825 vs 151,902 script transfer bytes) with better LCP, and its TBT ranges overlapped main's entirely (local absolute values are ~5× CI's on this throttled shared VM and are not themselves evidence). A fresh `workflow_dispatch` re-run of Lighthouse CI at the same head (47152254594) returned **SUCCESS** on all assertions. Disposition: boundary variance on a metric sitting at the budget line — recorded here so the flip is not mistaken for a silent pass; if homepage TBT fails again on a future branch, treat it as a real budget problem, not noise.

## Notes

1. F1 and F3 were both found by the first gate and are both closed by this re-gate with evidence, not waived.
2. The first gate's diff inspection stands: no blocking/critical/major defects; framing audit (none of the five banned framings), capability honesty (no bloom-time language), one-link-per-step/card, and the no-JS prerender contract are all additionally confirmed by the browser pass above.
3. Hue's post-deploy visual drive on the live site remains the closing leg, as usual — this record claims the local-build browser pass only.
