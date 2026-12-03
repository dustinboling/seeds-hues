# Quinn gate — Crops page A–Z alphabet index + Common/Latin selector (PR #118)

**Verdict: PASS WITH NOTES**
Task: `muse-tasks/crops-alphabet-index.md` · PR head `39517ec` · Gate run 2026-12-02 (PT) by the coordinator acting as Quinn, per the QA playbook. No Dustin sign-off — the no-sign-off rule applies; a HOLD would auto-return to the maker.

## Verify accounting (the PR body cited only the v2/ tally — completed here)

- **app/ verify, run by the gate** in a scratch worktree at the PR head (`npm ci`, then `npm run verify` = lint + typecheck + full vitest): **exit 0 — 89 test files / 1,649 tests, all passed.** This is the tally the task requires in the PR body; it has been appended there.
- The bench's own pre-PR gate ran v2/ verify (89/1649) — a different tree's suite; both are green, but only the app/ tally governs this PR.

## Starting-red / discrimination (merge-base `7452010` + the PR's test files only)

- `tests/unit/crop-index-sort.test.ts` — fails to resolve `cropIndexSort` (module does not exist on the base tree): file red.
- `tests/dom/crop-index.test.tsx` — fails to resolve `CropIndex`: file red.
- `tests/unit/crop-index-contrast.test.ts` — exactly its 3 new tests fail (the `--sys-color-on-accent` token and both ≥4.5:1 on-accent floors); its pre-existing tests pass.
- `tests/unit/worker.test.ts` — exactly the 2 new `/crop?sort=` static-bypass tests fail; all pre-existing worker tests pass.
- `tests/build/crop-index-az.test.ts` — red on the base tree via a build failure inside the gate's scratch worktree (captured output truncates at config warnings; cause not isolated — consistent with the known no-fetch-timeout live-API build flake). NOT counted as assertion-level discrimination; the server-floor behaviour it targets is covered by the worker bypass tests above and by the gate's post-deploy live checks on `/crop?sort=latin`.

## Dustin's five spec points — checked against the implementation and the tests that pin them

1. **Sticky A–Z bar, tap a letter → jump to that section, like the Dahlias page.** One bar instance; live letters are real `<a href="#crop-letter-<letter>">` links, never intercepted (no preventDefault, no history writes); headings carry `tabindex="-1"` and `scroll-margin-top: 60px` (52px bar + 8px). DOM tests pin non-interception, the tabindex floor, and scrollspy marking the jumped letter current. CSS: `.az-sticky { position: sticky; top: 0 }`, keys `flex: 1 0 44px`, bar height invariant at 52px.
2. **Letters with no crops greyed out and NOT clickable.** Empty letters render as a plain `<span class="az-key az-key-empty">` — no href, no tabindex, no role — with visually-hidden ", no crops" text; muted token colour at 100% opacity (contrast test pins the floors). Build test asserts empty letters are non-link spans in the prerender.
3. **Letter section headings match the Dahlias page treatment.** Fraunces glyph at `var(--sys-color-accent-ink)`, 1.625rem / weight 640, muted count inline, hairline rule to the row's edge (Thea's ruling, translated to seeds tokens — no copied hex). Card names demoted h2→h3 with zero visual change, per the brief's mandatory companion change.
4. **Two-pill selector, Common name default; Latin mode re-keys bar + headings.** Pills are links (`/crop`, `/crop?sort=latin`) in a labelled group, active pill `aria-current="true"`, solid fill vs plain outline. `parseCropSortMode`: only exactly `?sort=latin` selects Latin — absence, other values, and casing all render Common. DOM tests pin the in-place re-sort (one history entry, focus kept on the pill, count line flips, scroll resets), re-tap no-op, and Back/Forward restore. Latin mode carries `noindex` + canonical `/crop`; the edge-cache bypass routes `/crop?sort=*` to the renderer instead of the resting Common prerender (+data resolves the mode server-side — the no-JS floor holds).
5. **The six crops without a Latin name stay findable in BOTH modes.** Candytuft, Clarkia, Cress → C; Euphorbia → E; Ornamental Grass → O; Statice → S — filed by common-name string, interleaved inside the normal sections, counted in group counts, named in the Latin-mode note ("6 crops have no Latin name recorded — they are filed by their common name.", count derived from data, never hard-coded). In Latin mode their cards keep the common name as the heading with NO secondary line and no placeholder Latin. Unit tests pin the C/C/C/E/O/S filing, the interleaving, the ×-ignoring tie-break ("Viola × wittrockiana" → Viola/wittrockiana), Antirrhinum under A, group counts summing to the total in both modes, and bar letter set == group letter set in both modes. No Latin name is invented anywhere in the diff.

## Scope

Diff is exactly the briefed shape: 18 files, +2076/−73, **all under `app/`** — no v2/, no workflow files. The `--sys-color-on-accent` token was added at the token-mirror sources (`theme.seeds.json`, `tokens.sys.json`) with `tokens.css` regenerated (single added line, value = the surface value per Elena's ruling) — not hand-edited. The one modified pre-existing test (`slice2-surface.test.ts`, 1 line) updates the count-line regex to the brief's new ruled text; the live-total assertion is unchanged at full strength.

## Notes (non-blocking)

1. The bench PR body's gate accounting cited the v2/ tally; the gate supplied the app/ accounting above and appended it to the PR body before merge.
2. Visual proof (bar rendering, heading treatment, pill read at real widths) is Hue's post-deploy browser drive, per the coordinator split — this gate claims code-, test-, and HTTP-level verification only.
3. The base-tree build failure noted under discrimination is recorded as observed; if it recurs on a clean tree it deserves its own look under the known build-fetch flake.
