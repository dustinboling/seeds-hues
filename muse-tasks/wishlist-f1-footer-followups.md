# Wishlist F-1 follow-up + footer wordmark color — two small app follow-ups

**Outcome (one lane, two items, both in `app/`):**
1. **Wishlist F-1 (Minor, Quinn gate on PR #130, record `QUINN-GATE-wishlist-app-build.md` §6 F-1):** deleting your LAST wishlist lands on the lists index showing the designed no-lists state — the same state a fresh zero-lists visit shows — with the deletion still announced.
2. **Footer wordmark color:** the site footer's "Seed Directory" text renders in the gold accent-ink `#7d621c`, matching the header — verified as still wrong on production (evidence below), so this is a real fix, not a closure.

## Item 1 — F-1: last-list delete suppresses the no-lists state

- **Cause, from the source** (`app/src/components/wishlist/ListsIndexPage.tsx`): the no-lists state renders only when `lists.length === 0 && !deletedName`. After deleting the only list, the landing therefore shows the C-12 deleted line and a bare create form, but NOT the C-18 sentence and NOT the `empty-no-sellers` ThemeArt that a fresh zero-lists visit to the same page shows. Quinn observed this in a real browser (gate record §5 B7 + §6 F-1).
- **Fix:** the no-lists state is the state of having no lists — key it on `lists.length === 0` alone. The C-12 deleted line already renders independently in the index's `role="status"` region above the state block; it must still appear on the delete landing. The create form stays INSIDE the no-lists state (as the fresh-visit state has it).
- **Do not change:** any copy (`copy.ts` untouched — C-12, C-18 and all other strings stay verbatim); the C-b focus-to-h1 behaviour on a delete landing; the delete flow itself; the grid/cards rendering when lists exist; the signed-out / failed / loading states.

## Item 2 — Footer "Seed Directory" text color

- **Live evidence (coordinator, 2026-12-03, production assets fetched from https://seeds.hues.flowers):** the deployed shell stylesheet carries `.site-footer-wordmark { color: var(--sys-color-text) }` → `#2e4438` (dark park green), while the header's `.site-wordmark { color: var(--sys-color-accent-ink) }` → `#7d621c` (gold). The footer's "hues" script logo (`.site-footer-logo`) is already accent-ink — PR #125 fixed the script; the TEXT beside it was never aligned. No other production stylesheet overrides `.site-footer-wordmark`.
- **Fix:** in `app/src/shell.css`, the `.site-footer-wordmark` rule (line ~532): `color: var(--sys-color-text)` → `color: var(--sys-color-accent-ink)`. That one declaration only — no other property, no other selector, no token changes.

## Tests — discriminating, first, recorded

Write/extend tests FIRST, run them against the starting tree, and record the starting-tree output for each in the PR body. Both must be RED on the starting tree for the stated reason.

1. **F-1 (DOM test, in the wishlist DOM test family — e.g. `app/tests/dom/wishlist-states.test.tsx` or the file that already covers the delete landing; extend the natural home):** render the lists index in the post-delete-last-list state (zero lists, a deleted-list name pending) and assert ALL of: the C-18 sentence is present; the `empty-no-sellers` ThemeArt is present; the create form is inside the no-lists state; AND the C-12 "…deleted." line is present in the status region. On the starting tree the C-18 sentence and the art are absent → RED. Also keep a delete-landing-with-lists-remaining case green (grid + status line, no no-lists state) so the fix cannot over-fire.
2. **Footer (rendered computed-style test, house standard — a string grep of the stylesheet does NOT count):** with the production token + shell stylesheets loaded, the footer wordmark element computes `color: rgb(125, 98, 28)` (`#7d621c`). On the starting tree it computes `rgb(46, 68, 56)` (`#2e4438`) → RED. Put it in the rendered-DOM test family that already loads real stylesheets (cf. `app/tests/dom/admin-polish-rendered.test.tsx`'s approach) or an equal-strength harness; name the file in the PR body.
3. Adapted existing tests must be stronger or equal, never weakened; enumerate every adapted test in the PR body with its reason. No `.skip`/`.todo` additions.

## Scope fence — do not touch anything else

- `app/src/components/wishlist/ListsIndexPage.tsx`: the state-condition change ONLY.
- `app/src/shell.css`: the one `.site-footer-wordmark` color declaration ONLY.
- Test files under `app/tests/` for the two tests above.
- No `v2/`, no `copy.ts`, no other components or stylesheets, no new tokens, no new dependencies, no workflow files, no price string anywhere.

## Gate + accounting

- `npm run verify` in `app/` green on the final tree (lint + typecheck + full vitest), plus `npm run build` green.
- PR body hygiene (the F-2 lesson from PR #130 — all required): the effective diff vs current main (two-dot: files + ±), the starting-tree RED output for both tests above, the **`app/`** verify tally (files + tests) correctly labelled as `app/` — never `v2/` — and every adapted test enumerated with its reason. Pre-template the Gate record section.
- Quinn's gate (after this run) will re-run verify locally, review the diff against this brief, and take rendered proof: the post-delete-last-list landing showing the full no-lists state with the deleted line, and the footer wordmark's computed color read from the rendered page.
