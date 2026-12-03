# Admin polish Build 1 — follow-up: Movement column alignment + code-field test fidelity

**Outcome (one):** close the two findings from the signed-in live proof drive on production (2026-12-03, app version `222ddbfd`, which includes PR #127): (A) the Statistics Variety popularity table's Movement column right-aligns like the other numeric columns; (B) the rendered-DOM code-field check is hardened to full production fidelity so the code-field question is closed on evidence, in-tree.

## Finding A — Movement column (the real code fix)

- Live, in the Statistics popularity table, Rank and Views right-align correctly but the Movement column (`▲ 6`, `New`, …) renders left-aligned.
- Cause, from the source: in `app/src/components/admin/StatisticsView.tsx` (`PopularityTables`, views/clicks branch) the Movement header `<th scope="col">Movement</th>` and its cell `<td>{r.movement?.text ?? "—"}</td>` are the only numeric columns that do NOT carry the `admin-table-num` class. Rank and the value column carry it; Movement never did.
- Fix: add `admin-table-num` to exactly those two elements (header + cell) in the views/clicks popularity table. No other markup, no CSS change, no data change. (The waitlist and searches tables have no Movement column; the screen-reader-only trend table inside `TrendBars` is out of scope.)

## Finding B — Code field (evidence closure — NO CSS change expected)

The live drive reported the admin code field at `https://seeds.hues.flowers/admin/sign-in/code` as ordinary-sized despite PR #127. The coordinator investigated against the actual deployed artifacts before writing this brief; the evidence says the fix IS live and the drive's check was a measurement artifact:

- The production `admin.css` asset was fetched live from `seeds.hues.flowers` and is byte-identical to the deployed tree's build (same content hash): it contains PR #127's `input.admin-code-field { font-size: 1.25rem; letter-spacing: .35em; font-weight: 600; text-align: center; max-width: 16rem; … }`, and production `forms.css` is likewise identical (`.field { font-size: 1rem; … }`).
- A real Chromium computed-style probe over the exact production asset set, in the production `<link>` order, with the code page's exact markup, computes the field at **20px font / 7px letter-spacing / 600 / centred / max-width 256px** — the specified dress.
- The drive judged an EMPTY code field: with no glyphs in the box, font-size and letter-spacing are not visible, and the box it measured (~250–275px wide, ~47px tall) matches the FIXED field's geometry (256px max-width cap; the 44px `.field` min-height both states share). The login specialist's own note hedged that text size/spacing needed confirming from saved views.

So do NOT change any CSS for Finding B. The genuine gap it exposes is in PR #127's rendered-DOM test (`app/tests/dom/admin-polish-rendered.test.tsx`): it loads only TWO of the six stylesheets the production code page links (admin.css + forms.css), so it does not prove the cascade under production conditions. Cure that:

- Extend the rendered-DOM test so the code-field assertions run with ALL SIX production stylesheets loaded as separate `<style>` elements in the production link order: `src/design-system/tokens.css`, `src/design-system/fonts.css`, `src/shell.css`, `src/templates.css`, `src/components/admin/admin.css`, `src/forms.css` — asserting the same computed values (font-size 20px, letter-spacing 7px, weight 600, centred, tabular-nums, max-width 256px).
- Expected result: GREEN on the starting tree. Record the starting-tree output honestly in the PR body as a green starting state — do not manufacture a failure and do not touch CSS to "fix" a pass.
- If the full-fidelity check unexpectedly FAILS on the starting tree, stop and diagnose the real cascade cause from the six sheets, and fix it admin-scoped inside `admin.css` only (the scope fence below opens for exactly that case, and only that case). Say in the PR body which branch happened.

## Tests — discriminating, first, recorded

Write/extend tests FIRST and record their starting-tree output in the PR body, then implement.

1. **Finding A (must be RED on the starting tree):** extend the rendered-DOM statistics assertions in `app/tests/dom/admin-polish-rendered.test.tsx` to cover the Movement column: render `StatisticsView` with a popularity row that has a movement value; assert the Movement header cell and the movement body cell compute `text-align: right` and `font-variant-numeric: tabular-nums`. On the starting tree the class is absent, so this fails — record that failing output.
2. **Finding B (expected GREEN on the starting tree):** the six-sheet fidelity version of the code-field check described above; record the starting-tree output either way.
3. Adapted existing tests must be stronger or equal, never weakened; enumerate every adapted test in the PR body with its reason. The existing two-sheet code-field and statistics assertions may be subsumed by the stronger versions — that counts as strengthening, say so explicitly if you do it.

## Scope fence — do not touch anything else

- `app/src/components/admin/StatisticsView.tsx`: the two Movement class additions ONLY.
- `app/tests/dom/admin-polish-rendered.test.tsx` (and, only if the Finding B failure branch triggers, `app/src/components/admin/admin.css`).
- No `v2/`, no `app/pages/`, no `forms.css` / `templates.css` / shell / tokens edits, no data-flow/handler/fetch edits, no price string anywhere, no new dependencies, no workflow files.

## Gate + accounting

- `npm run verify` in `app/` green on the final tree (lint + typecheck + full vitest), plus `npm run build` green.
- PR body: the **app/** verify tally (files + tests), correctly labelled as `app/` — never `v2/` (standing trap on this repo). Starting-tree outputs for both test items above. The Finding B branch taken (green-as-expected, or failure-diagnosed-and-fixed with the cause named).
- Quinn's gate (after this run) will re-run verify locally, review the diff against this brief, and take rendered proof in real Chromium via the stub harness (`app/tests/stub/admin-server.ts`): the statistics popularity table with Movement right-aligned, and the code step WITH DIGITS TYPED into the field, reading computed font-size/letter-spacing from the filled field — not an empty-box eyeball.
