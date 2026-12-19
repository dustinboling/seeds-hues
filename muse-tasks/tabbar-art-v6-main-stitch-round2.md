# Tab bar art swap — ROUND 2: pure art-set v6 swap, superseding PR #166

## Standing approval — read first

Dustin's standing auto-approval (2026-12-04) covers running this repo's
own code — installs, builds, tests, verify suites, screenshot captures —
for this task. No per-step approval is needed or expected. Do not wait
for one.

## Why this round exists

Round 1 (run 50521156915, PR #166, branch `muse/50521156915`) got the
art swap itself right, but the PR was returned for two defects:

1. **Scope violation.** Alongside the correct swap, the diff changed
   `app/src/components/wishlist/ListsIndexPage.tsx`
   (`useEffect` → `useIsomorphicLayoutEffect` for the C-b/C-d focus
   landings). That change may have merit, but it does not belong in an
   art swap. It is OUT of this PR entirely.
2. **PR-body accounting missing.** The body was the bare workflow
   template citing only the v2/ verify tally, with the gate section
   blank. This is the **fourth** occurrence of this omission (PRs #161,
   #163, #165, #166). It is a return condition below — see (f).

This round produces a NEW pull request that **supersedes PR #166**.
PR #166 stays open until this PR merges. Do not push to #166's branch,
do not edit #166, do not close it.

The art itself is unchanged from round 1 and is final: art-set **v6**
at `https://media.hues.flowers/seeds/tabbar/v6/` (plate build v7 — the
main site's stitch, no collar/dome/"eyebrow" over the Crops disc, no
seat bumps above the bar's top edge). Full art provenance, byte table,
and stitch provenance are in `muse-tasks/tabbar-art-v6-main-stitch.md`;
the key facts are repeated in the acceptance checks below. Do NOT
repaint or re-upload any art.

## The exact change

Base the work on PR #166's branch, `muse/50521156915`, and take ONLY
these three files from it (take them by path — do NOT cherry-pick or
merge the branch wholesale, that would carry the out-of-scope file):

- `app/src/components/TabBar.tsx` — the ART_BASE line only:
  `https://media.hues.flowers/seeds/tabbar/v5` → `.../seeds/tabbar/v6`.
  The file's diff against main must be exactly that one line.
- `app/tests/dom/tabbar-gate-helpers.tsx` — pinned to the v6 base.
- `app/tests/dom/tabbar.test.tsx` — pinned to the v6 base.

`app/src/components/wishlist/ListsIndexPage.tsx` stays at **main's
version, byte-identical**. Do not carry the round-1 change, do not
reintroduce it in any form, and do not "improve" anything else while
you are in here.

Before opening the PR, run `git diff --stat` against main and confirm
the diff contains exactly the three files above — nothing more.

## Acceptance checks (ALL required)

(a) **Verify green in BOTH suites, tallies stated separately.**
    `npm run verify` in `app/` exits 0 AND `npm run verify` in `v2/`
    exits 0. Report each suite's tally (test files / tests) as its own
    line. The app/ tally is the one this app/ change is judged on.

(b) **Visual SOP — visual verdict stated separately from the
    functional verdict.** Rendered screenshots of the built app at
    390×844, 768×1024, and desktop, tab bar visible in each. The phone
    screenshot must show, and the PR body must explicitly confirm, all
    three:
    1. NO collar, dome, or "eyebrow" over the Crops disc — the disc's
       own gold rim is the only circle on it;
    2. NO bumps above the bar's top edge — nothing protrudes above the
       top edge except the centre disc itself;
    3. the stitch matches the main site's spec — 1.5px dashed
       rgba(146,113,40,0.45), inset ~7px CSS from the bar's top edge,
       dash rhythm 9px on / 3px off @3x — running continuously across
       the bar and around the disc's contour: one fine, quiet, single
       dashed line, NOT shaded/raised thread, NOT floating arcs.

(c) **Geometry.** Rendered-rect measurements of the disc and the seat
    medallions from the rendered page, checked against the locked
    geometry in `app/src/design-system/tabbar.lock.json`: canvas
    1170×336 @3x, disc centre (585,141) @3x, disc radius 111 @3x,
    seats Ø54 CSS at y=70 CSS. Report the measured values, not
    "looks right". Do not change any geometry value in the lock file.

(d) **Safari 13 scan.** The built CSS/JS banned-pattern scan stays
    clean: no `color-mix()`, no `inset` shorthand, no flexbox `gap`,
    no `aspect-ratio`, no `@container`, no `@property`, and no
    post-Safari-13 JS syntax/APIs (logical assignment, `replaceAll`,
    `.at()`, `Object.hasOwn`, `structuredClone`, `Promise.any`,
    lookbehind) introduced anywhere in the built output.

(e) **SCOPE — RETURN CONDITION.** The PR diff against main contains
    ONLY the three files named above: the TabBar.tsx ART_BASE line and
    its two test files. **Any other file in the diff fails this task
    and the PR will be returned** — named explicitly:
    `app/src/components/wishlist/ListsIndexPage.tsx` must NOT appear.
    No layout, component, geometry, token, lock-file, wishlist, image
    pipeline, or service-worker changes. If the swap seems to need
    anything more, stop and say so in the PR body instead of expanding
    scope.

(f) **PR-BODY ACCOUNTING — RETURN CONDITION.** The PR body must carry
    ALL of (a)–(d) as filled-in accounting, plus the (e) scope
    confirmation, written into the body itself:
    - both verify tallies from (a), each on its own line;
    - the (b) visual verdict (separate from functional) with the three
      phone-screenshot confirmations stated one by one;
    - the (c) measured geometry values next to the lock values;
    - the (d) Safari 13 scan result;
    - a line stating this PR supersedes #166.
    **A body that is the bare workflow template, or that cites only
    the v2/ tally, fails this task and the PR will be returned.** This
    omission has now happened four times (PRs #161, #163, #165,
    #166); do not make it five. If the workflow opens the PR with the
    generated template body, replace the body with the full accounting
    (e.g. `gh pr edit`) before finishing — the accounting lives in the
    PR body, not only in the run log.

## Out of scope

- No repainting or re-uploading art; the v6 set is final.
- No changes to any file beyond the three named above — in particular
  nothing in `app/src/components/wishlist/`.
- Do not merge this PR, do not close or edit PR #166, do not deploy by
  hand. The gate + merge + auto-deploy flow owns everything after the
  PR opens.
