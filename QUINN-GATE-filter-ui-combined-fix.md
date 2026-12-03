# Quinn Gate — Filter UI combined fix (PR #114)

- **PR:** dustinboling/seeds-hues #114, branch `muse/47021259891`
- **Head gated:** `4a816bf1e3804ada9b073e8f6880b13a166e1c37` · **Base:** `a90683c`
- **Standard:** `muse-tasks/filter-ui-combined-fix.md` (Nadia F-01…F-05, Elena form, Iris color, [RECONCILED] decisions, Nadia's 13-item do-not-regress list)
- **Evaluator structure:** single evaluator (Quinn), independent of the build. Evidence labeled per axis: Severity / Evidence / Coverage / Verdict kept separate.
- **Date:** 2026-12-02

## VERDICT: PASS WITH NOTES

No product defect found at any severity. Every ruled value in sections A–F is present in the diff and confirmed in the rendered, hydrated product at desktop and phone widths. The notes are documentation/process items (PR-body accounting) and one environment artifact, each with its return condition named. The coordinator merges; the PR-body append in Note 1 should land before or with the merge.

---

## 1. Verify tallies

| Run | Result |
|---|---|
| `npm run verify` in head worktree `app/` (lint + typecheck + tests), run by Quinn on the exact head tree | **exit 0 — Test Files 90 passed (90), Tests 1600 passed (1600)** |
| PR body citation (workflow's v2-chained run) | 90 files / 1600 tests |
| Consistency | **Consistent.** Quinn's independent app-suite run reproduces the cited tally exactly; the app tally the brief required is 90 / 1600, confirmed first-hand, not taken from the body. |
| `filter-strip-containment.test.ts` (Nadia item 12) | Passes at full strength inside the 1600 (no assertion in any existing test file was touched — see §4). |
| Token regeneration check | `npm run gen:tokens-css` re-run by Quinn on the head tree produced a **byte-identical** `tokens.css` (clean `git status` after regen): the generated file is genuinely generated from `tokens.comp.json`, not hand-edited. |

## 2. Starting red (new tests copied onto the BASE worktree, same paths)

25 new tests across the 5 new files. On base: **20 failed, 5 passed**. On head: **25/25 pass** (inside the green verify).

| File | Tests | On base | On head | Judgment |
|---|---|---|---|---|
| `tests/dom/applied-row.test.tsx` | 2 | 0 pass / 2 fail | 2 pass | Pins new dress on browse + crop surfaces. Red ✓ |
| `tests/dom/filter-focus-handoff.test.tsx` | 4 | 0 / 4 | 4 pass | F-04 crop+shop, remove-last + Clear All. Red ✓ |
| `tests/dom/filter-strip.test.tsx` | 6 | 3 / 3 | 6 pass | The 3 base passes pin **genuinely pre-existing behavior**: arrows already rendered post-hydration on base (overlaid + natively disabled), the ~70% scroll click already worked, and a non-overflowing strip already rendered no buttons. The 3 failures are exactly the new behavior (DOM order, `--scrollable` modifier, aria-disabled focus survival). Acceptable — not a finding. |
| `tests/dom/filter-zero-states.test.tsx` | 5 | 2 / 3 | 5 pass | The 2 base passes are the brief-mandated **unchanged** states (Search no-filters not-in-catalog; Shop query-only) — regression guards F-05 explicitly required to stay identical. The 3 failures are the new filter-cause branches. Acceptable — not a finding. |
| `tests/unit/filter-ui-combined.test.ts` | 8 | 0 / 8 | 8 pass | Token repoints, four applied tokens, AA pairs, grid columns, aria-disabled styling, selected dress, applied/Clear-All dress, forced-colors rules. Red ✓ |

## 3. Per-section conformance (diff vs brief)

**A. Scroll arrows — CONFORMANT.** `FilterStrip.tsx`: DOM order is left button → list → right button in source and in the hydrated DOM (probe §5). At-end uses `aria-disabled` with a guarded no-op click; the native `disabled` attribute is gone. `templates.css`: 3-column grid `2.75rem minmax(0,1fr) 2.75rem`, 0.5rem gap, inside `@media (hover:hover) and (pointer:fine)` only; flat 44px circle, surface fill, `#91825C` border via token, shadow removed; hover/active steps as ruled; the `opacity: 0.4` rule is **deleted** — at-end keys off `[aria-disabled="true"]` → glyph `--sys-color-text-muted`, opacity 1; fades inset to 3.25rem on scrollable strips; `scroll-padding-inline` 3rem → 0.375rem. Coarse-pointer CSS unchanged.

**B. Selected pill — CONFORMANT.** Token mirror + generated CSS: `--comp-chip-active-background` → `--sys-color-accent-strong` (#1B4332); `--comp-chip-active-text` → literal `#ffffff` ([RECONCILED] Iris value); border unchanged. Both selectors (`a[aria-current="true"]`, `button[aria-pressed="true"]`) share one combined rule incl. `font-weight: 700`; selected+hover steps to `--sys-color-accent` with light text (never back to tint); `.chip-count`/`.browse-chip-count` inside selected → accent-tint; `.swatch-dot` inside selected → surface border ring. No check glyph (as ruled).

**C. Applied chips — CONFORMANT.** `.chip-applied` on both hydrated `<button>` and no-JS `<a>` removers; semantics/labels/`data-filter-remove` unchanged. Squared tag: radius 8px, min-height 44px, padding `0.375rem 0.5rem 0.375rem 0.875rem`, 0.875rem/600 Source Sans. Four new tokens present in mirror + generated CSS with the ruled mappings (gold tint bg, ink text, gold-ink border, bg-deep hover). `.chip-applied-x` 24px disc in the applied-border gold with surface glyph; hover fill → hover token and disc → petal, hover only. Visible "Applied filters" eyebrow label rendered at the row's start; `role="group"` + aria-label kept; row absent when nothing active.

**D. Clear All — CONFORMANT.** `.clear-all` on both forms: underlined text action, underline-offset 3px, leading 14px `ChipRemoveIcon`, min-height 44px, transparent background, no border, `margin-inline-start: 0.5rem`; text `--sys-color-link` #1B5E37, hover → accent-strong + 2px underline thickness. Not a pill, not petal, not red. Label logic unchanged.

**E. F-04 focus handoff — CONFORMANT.** `firstAllRef` attached to the first group's All chip (hydrated button form, `gi === 0 && o.value === null`) in `CropDetailFilters.tsx` and in `ShopBrowse.tsx`'s `ShopFilters`, mirroring the `BrowseFilters` pattern. Nothing else about the handoff changed. Proven by the 4 new DOM tests (red on base, green on head).

**F. F-05 zero states — CONFORMANT.** Search: filter-active zero branch names the filters ("Nothing matches "q" with these filters.") + inline Clear (hydrated `link-button` → `select(clearAll, "first-all")`; no-JS anchor to cleared URL); did-you-mean and the report link survive for the no-filters case, unchanged. Shop: both the filter-only zero (`shop-zero-combination`) and the query+filters zero now carry the cause line + inline Clear ("Clear filters" / "Clear search and filters"); query-only state unchanged. Variety/Crop/Home wording untouched.

**Scope — CLEAN.** Exactly the 13 brief files, all under `app/`. No `v2/`, no admin, no homepage files, no out-of-scope components. `templates.css` hunks are confined to the chip rules, filter-strip block, and applied-row block (plus their forced-colors block) — PR #102's homepage sections untouched. The superseded `filter-strip-scroll-arrows.md` brief is not present in either tree (nothing to delete). **No existing test file was modified**: the test diff is 5 new files, +589/−0.

## 4. Rendered proof (head worktree built with `npm run build`, served locally via `npm run serve`, live catalog data)

Method note: this VM's stock headless Chromium reports a coarse/no-hover pointer, which correctly yields the touch dress (no arrows). Fine-pointer evidence was captured with Chromium launched with Playwright's `--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4`, driven over CDP with JS enabled and hydration settled; geometry in CSS pixels, viewport 1280 wide, DPR 1. Screenshots: `~/workspace/seeds-hues-filter-review/gate-pr114/`.

- **/variety?color_family=red&season=warm, desktop fine pointer** (`variety-filters-desktop-fine.png` + probe): selected pill computed **bg #1B4332, color #ffffff, weight 700** beside unselected **bg #fffdf6, color #2e2a23, weight 600** — the side-by-side read is unmistakable (owner fault 2 closed). Applied tag computed: bg **#f7edd3**, color **#2e2a23**, radius **8px**, height **44px**; × disc **#86691f, 24×24, round**; Clear All computed: **#1B5E37, underline, transparent, no border, 44px**, leading ×; visible "Applied filters" label present. 1 scrollable strip.
- **/crop/snapdragon, desktop fine pointer** (`crop-snapdragon-desktop-fine.png` + probe): Hue strip overflows → arrows at rest in reserved columns. Measured: left button rect x80 w44, list starts x132 (button end 124 + 8px gap), right button x1156 (list end 1148 + 8px gap) — **no overlap at any point**. Left button at scroll start: `aria-disabled="true"`, **no `disabled` attribute**, computed bg #fffdf6, glyph color **#595959**, **opacity 1**, display flex — full silhouette, dimmed glyph (owner fault 1 closed). DOM order in the hydrated document: left button → list → (aria-hidden fade) → right button, so tab order is left-arrow → chips → right-arrow as ruled.
- **390px phone** (`variety-filters-phone.png`, `crop-snapdragon-phone.png`): no arrows, no grid, swipe rows with fades, selected pills dark, applied tags + underlined Clear All stack cleanly, no layout breakage (Nadia item 10 holds).
- **Shop** `/seller/baker-creek-heirloom-seed-co?color_family=red` (`shop-filters-desktop-fine.png` + probe): 2 scrollable strips; applied row, tag, disc, Clear All all compute to the same ruled values as /variety.
- **Shop F-05 zero state** `/seller/baker-creek-heirloom-seed-co?color_family=chocolate&crop=amaranth` (`shop-zero-state-desktop.png`): "No listings in Baker Creek Heirloom Seed Co.'s shop match those filters. **Clear filters**." with the applied row above it — recovery in place, cause named.
- **Forced colors** (`variety-forced-colors.png` + probe): under CDP `forced-colors: active` emulation (`matchMedia` true), the selected chip's computed background, color, and border-color all resolve to the system **Highlight/HighlightText/Highlight** set, and the applied tag's border-color resolves to Highlight — the §B/§C forced-colors dress fires in a real browser engine. **Environment artifact, not a defect:** in this headless build's forced-colors *screenshot paint*, Highlight/HighlightText text renders as a blank backplate box. Quinn proved this environmental with a control: a hand-written plain `<button style="background:Highlight;color:HighlightText">` with no project CSS renders the identical artifact in the same emulation. The computed values — the link of the chain the CSS controls — are exactly as ruled. A post-deploy glance in a real Windows high-contrast session remains a worthwhile spot check but is not a gate condition.
- **No-JS floor (Nadia item 1), directly observed:** the server-rendered HTML for the filtered /variety and shop URLs already contains the `chip-applied` removers, `clear-all`, visible label, and `aria-current` selected anchors — the new dress is not hydration-dependent.

## 5. Do-not-regress confirmation (Nadia's 13 items)

The full app suite — which carries the pending-discipline, live-region, URL/history, focus, and containment suites — passes at full strength on the head tree (1600/1600, zero existing assertions modified). Items 1 (no-JS floor) and 10 (touch strips) were additionally observed directly in rendered/SSR evidence above; item 12 (containment) passes inside the suite; items 2–9, 11, 13 are covered by the unmodified suites that pin them plus the diff review (no behavior, URL, history, label-copy, or handoff logic changed outside §E/§F's ruled branches). No regression found.

## 6. Notes (non-blocking)

1. **PR-body accounting is missing (Minor, process).** The brief's Acceptance requires the PR body to carry (a) per-fix diagnosis, (b) the [RECONCILED] decisions — including the §A instruction to state the aria-disabled choice in the PR body — (c) starting-red evidence, and (d) both verify tallies labeled. The workflow-generated body carries only the tally line. This record supplies all of it (§§1–3); **return condition:** the coordinator appends the accounting (or a link to this record) to the PR body before/with merge. Not a product defect; does not block the code.
2. **U-07 (applied-row layout shift) is visible in the phone/desktop shots** — the row inserts when the first filter activates. Pre-existing behavior, already recorded by Nadia as a follow-up and deliberately out of this build's scope. Noted for the record only.
3. **Coverage ledger.** Population: the 13 changed files, 6 brief sections, 25 new tests, 13 do-not-regress items, 4 surfaces (variety, crop, shop, search) × 2 widths × 2 pointer classes, forced-colors. Checked: all of it, as itemized above. Exclusions: a real-device (owner's phone/iPad) pass and a real Windows high-contrast session — access limits, owned by the post-deploy live check, named here rather than rounded into coverage. Evaluator structure: single evaluator; no second rater was commissioned for this gate. Residual risk: the class of defect this coverage could still miss is real-user learnability friction (e.g. U-01 tab-stop load), which Nadia already scoped to a follow-up testing round — no gate evidence here speaks to it, and none is claimed.

*— Quinn, quality assurance specialist seat. Independent of the build. Verdict: **PASS WITH NOTES**.*
