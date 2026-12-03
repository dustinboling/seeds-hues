# Task: Warmth alignment repair — the on-accent seam (app/ only, confined)

Quinn's gate on PR #120 returned **HOLD** on exactly one blocker (gate record:
`QUINN-GATE-warmth-alignment.md` on main). Everything else in the warmth build
is gate-clean — tokens exact, header point-by-point, contrast 25/25. This
repair fixes ONLY the seam. Do not touch anything else.

## The defect

PR #120 branched before PR #118 merged. PR #118 added `sys.color.on-accent`,
ruled in the token files as *"the surface value, never a new hex"* (value
#fffdf6, `from: seeds.surface`). PR #120 moved `sys.color.surface` to park
paper-0 #fffdf4 but never moved on-accent. On the merged tree (your starting
tree IS that merged tree — main + PR #120, prepared by the coordinator):

- `app/src/design-system/tokens/theme.seeds.json`: `sys.color.on-accent` is
  `{ "value": "#fffdf6", "from": "seeds.surface", ... }` while
  `sys.color.surface` is now `{ "value": "#fffdf4", "from": "design.paper-0", ... }`.
- `app/src/design-system/tokens/tokens.sys.json`: `sys.color.on-accent` is
  `{ "ref": "seeds.surface", ... }`.
- CI on the merged tree: 96 files / 1,710 tests, exactly 1 failure —
  `crop-index-contrast.test.ts > defines --sys-color-on-accent as the surface
  value` — `expected '#fffdf6' to be '#fffdf4'`.

## The fix (Quinn's re-gate criteria, verbatim in effect)

1. Repoint on-accent to follow the surface's new source: in
   `theme.seeds.json` set `sys.color.on-accent` to value `#fffdf4`,
   `from: design.paper-0`, keeping its ruling note's meaning ("the surface
   value, never a new hex" — update the note to record that it now follows
   design.paper-0 per the warmth alignment). In `tokens.sys.json` set its
   `ref` to `design.paper-0`.
2. Regenerate `tokens.css` (`npm run gen:tokens-css` in `app/`) — the
   generated `--sys-color-on-accent` must read #fffdf4 and regeneration must
   produce no further diff. Check `token-mapping.json` / its test: if the
   mapping records on-accent's ref, follow it; no mapping may be dropped.
3. Update the ONE hard-coded hex in the failing test
   (`app/tests/unit/crop-index-contrast.test.ts`, #fffdf6 → #fffdf4). The
   equality assertion stays at full strength — update the value, never
   weaken, skip, or delete the assertion.
4. `npm run gen:contrast` must produce no diff (CONTRAST.md untouched by
   this seam, or regenerated consistently if the generator reads the slot).

## Guard — do not undo a gate-accepted change

`app/tests/unit/filter-ui-combined.test.ts` contains an assertion that
accent-ink on the accent-ink tint is `≥ 4.5` (it flipped direction in
PR #120 and Quinn scrutinized and ACCEPTED the flip — the new gold computes
4.95 on the tint). Do NOT flip it back and do not touch that file at all.

## Acceptance (all green on your starting tree + this fix)

- `cd app && npm ci && npm run verify` — green, zero failures (the merged
  tree's only failure was the seam).
- `cd app && npm run build` — green.
- `cd v2 && npm run verify` — green (untouched).
- Your diff is confined to: `theme.seeds.json`, `tokens.sys.json`,
  `tokens.css` (generated), `crop-index-contrast.test.ts`, and
  `token-mapping.json` + its test ONLY if the mapping records the ref.
  Anything beyond that list fails the re-gate on scope.

The PR this run opens SUPERSEDES PR #120 (same warmth build + this seam
fix, based on current main). Say so in the PR body, cite the gate record,
and carry both verify tallies (app/ and v2/) in the body.
