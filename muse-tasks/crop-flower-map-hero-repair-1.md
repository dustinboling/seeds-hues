# Repair 1 — /crop state-flower map hero (PR #133, branch muse/47269573174)

Start from branch `muse/47269573174` (the open PR #133 branch) and push fixes to the SAME branch. Do not open a new PR. Scope fence: `app/src/components/crop/StateFlowerMap.tsx`, `app/src/components/crop/crop-map.css` (only if strictly needed), and the crop-map test files. Nothing else — no geometry, mapping-data, painting, or page changes.

Context: Quinn gate on PR #133 returned HOLD with two build defects (a third finding, painting registration, is being repaired in a separate art lane and is NOT yours). Fix exactly these two, tests-first: add the regression tests, show them RED against the current code, then fix to GREEN. Put the starting-red output and the fix evidence in the PR body under a "Repair 1" heading.

## F-1 — Pressed treatment must land on pointerdown (Mina M§4.3, UX-SPEC §10.1)

Standard: "pointerdown on any state adds the pressed treatment immediately" (first visible change ≤100ms). Today `data-pressed` is set only inside `activate()`, so a plain pointer press shows nothing until activation; non-linked states never show pressed at all. Gate evidence (real Chromium): 120ms after mouse-down on California, `data-pressed` was still null.

Fix: in the pointerdown handler, resolve the state under the pointer (same resolver the hover path uses) and set pressed for it immediately, for every pointer type and for linked and non-linked states alike. Clear pressed on pointerup / pointercancel, and when the pointer leaves the figure. Keep the existing activation behavior (pressed + departing set synchronously before navigation). Do not change the pressed visual values (Elena: shade 0.30 / reduced-motion 0.34, 90ms in).

Regression tests (DOM suite): pointerdown on a linked state → `data-pressed` present before any click event; pointerdown on a non-linked state → pressed present; pointerup clears it; existing activation tests stay green.

## F-2 — Hover selection must track the pointer across states (Mina §7, UX-SPEC §10)

Standard: moving the mouse across the map moves hover/selection state-to-state; the caption names the state under the pointer; a rapid sweep ends with exactly the final state selected. Today the component resolves hover only on `pointerover`; every layer in the figure is `pointer-events: none`, so the browser fires exactly one `pointerover` (on figure entry, target = paper background) and hover never updates again — desktop hover is stuck on the first state touched. Gate evidence (real Chromium): a five-state sweep produced 1 pointerover event total and the selection stayed on the first state; per-state moves CA→TX→NE left the selection on CA.

Fix: resolve hover on `pointermove` as well (coalesce with rAF or an equivalent cheap throttle; the resolver is fill-point sampling — keep it off the layout path). Preserve all existing semantics: the keyboard-focus guard (no hover resolution while a map control holds focus), hover-owned selection cleared by the 250ms settle timer only when the pointer has left the figure, touch pointers must not create hover selection (the existing pointerType handling stays), and no caption flicker on a sweep (the caption still crossfades per the last-write-wins layer). The current DOM tests simulate `pointerover` dispatched directly on elements, which is why this shipped — update/add tests so hover is exercised via `pointermove` dispatched the way a browser delivers it (target = figure/paper, coordinates over successive states).

Regression tests: pointermove from state A to state B (coordinates over B) → selection/caption follow to B; a fast A→B→C sequence ends on C; pointermove with keyboard focus inside the map does not steal selection from the focused control.

## Invariants

- Full app verify (`cd app && npm run verify`) and `npm run build` green; the five crop-map suites green; budgets still enforced (hero JS ≤6KB gz, CSS ≤4KB gz — re-measure and report the numbers in the PR body).
- No other behavior changes: tap-through (all 13 linked states), two-tap touch model, keyboard walk, restoration, entrance, floors — all as gated. If an existing test needs adaptation, enumerate it in the PR body with the reason; adaptations must be equal-or-stronger.
