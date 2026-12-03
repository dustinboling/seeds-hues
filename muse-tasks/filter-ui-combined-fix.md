# Task: Filter UI combined fix — arrows, selected state, applied chips, Clear All, focus handoff, zero-results (app/ only)

This brief SUPERSEDES `muse-tasks/filter-strip-scroll-arrows.md` (delete
that file in this run's PR if it is still present on the base — it was
folded into this combined pass at the owner's direction, 2026-12-02).
One combined PR; do not split it.

## Why (owner-reported live + specialist review, all verified in code)

Dustin (the owner), browsing the live site with a mouse on 2026-12-02,
found four faults in the filter UI, and then commissioned a full review
before building. The review is done and rules this build:

- Nadia (UX) — `NADIA-UX-REVIEW.md`: findings F-01…F-05 (must-fix),
  U-01…U-09 (follow-ups, NOT in this build), 13-item do-not-regress list.
- Elena (visual) — `ELENA-VISUAL-RULING.md`: form/shape/spacing rulings.
- Iris (color) — `IRIS-COLOR-RULING.md`: exact color values + token list.

(The three review files live in the coordinator's workspace, not the
repo; this brief carries everything the build needs. Where Elena and
Iris diverged, the lead reconciled by the standing role split — color
to Iris, form to Elena, behavior to Nadia — and the reconciliations are
marked [RECONCILED] below. Implement THIS brief, not a ruling file.)

The four owner faults:

1. **No findable scroll arrows.** Every scrolling pill row runs through
   the shared `app/src/components/browse/FilterStrip.tsx`. Its chevron
   buttons render only post-hydration, sit absolutely-positioned OVER
   the end chips under the edge fades, and the at-end button is
   `disabled` at `opacity: 0.4` (measured ≈2.3:1 glyph / ≈1.5:1 border —
   effectively invisible). The owner looked for arrows and found none.
   The scrollbar is also CSS-suppressed for all pointer types, so the
   pre-hydration / no-JS state has zero scroll affordance.
2. **Selected reads backwards.** Selected pill = pale sage tint
   `--comp-chip-active-background` `#e3ead8` — the palest, quietest
   surface in the row — so the chosen pill reads muted/inactive next to
   the crisp warm-white unselected pills. (Text contrast is 8.98:1;
   this is a salience failure, not legibility.) Compounding: selection
   is carried by color alone, and the generic hover rule paints
   unselected pills in the identical tint, so hover impersonates
   selection.
3. **Applied row is a second picker row.** In
   `app/src/components/browse/AppliedRow.tsx`, each remover AND Clear
   All wear the plain `.chip-filter` class — identical pill dress to
   the picker pills. The remover's only tell is a 14px × in a 6px gap;
   "Applied filters" exists only as an aria-label, invisible to sighted
   users.
4. **Clear All is just another pill** (same class, no glyph, inline in
   the wrap).

Plus two review-found must-fixes in the same components:

5. **F-04 — focus handoff silently broken on crop pages and shops.**
   `InPlaceNav.focusHandoff()` targets `firstAllRef`, but
   `CropDetailFilters.tsx` and `ShopBrowse.tsx`'s `ShopFilters` never
   attach it, so after remove-to-empty or Clear All on `/crop/:slug`
   and `/seller/:slug`, focus drops to `<body>`.
6. **F-05 — zero-results states blame the wrong cause.** Search's
   filter-caused zero state tells users to check spelling / report a
   missing variety and offers no Clear control; Shop's filter-caused
   zero state is a bare sentence with no recovery action. Variety /
   Crop / Home already ship the correct pattern (cause-naming copy +
   inline Clear) — adopt it, don't redesign it.

## Outcome — the six fixes

### A. Scroll arrows (FilterStrip — Elena form, Iris color, Nadia behavior)

- When a strip overflows AND the pointer is fine (`(hover: hover) and
  (pointer: fine)`), the strip becomes a 3-column grid
  (`2.75rem minmax(0,1fr) 2.75rem`, 0.5rem column gap, via a
  `filter-strip--scrollable` modifier class driven by the existing
  measured `state.overflow`): left arrow in column 1, the scrolling
  list in column 2, right arrow in column 3. Arrows sit in their own
  reserved space and NEVER overlap a chip at any scroll position.
  DOM order matches visual order: left button, list, right button
  (keyboard tab order follows the eye — Nadia F-01 item 5).
- Button form: flat 44px circle (remove the current double box-shadow),
  fill `--sys-color-surface` `#fffdf6`, border
  `1px solid --sys-color-border-strong` `#91825C`, existing drawn
  chevron icons at native size, glyph `--sys-color-text` `#2e2a23`.
  Hover: fill `--sys-color-accent-tint`, border-color
  `--sys-color-accent`, glyph `--sys-color-accent-strong`. `:active`:
  fill `--sys-color-accent-strong`, glyph `--sys-color-surface`.
- BOTH arrows are always visible at rest whenever the row overflows on
  a fine pointer — no hover-reveal. A non-overflowing row shows no
  arrows and reserves no space (layout identical to today).
- At-end state [RECONCILED — Nadia + Iris over Elena's border step]:
  the button keeps its FULL silhouette — same fill, same
  `#91825C` border, opacity 1 (the `opacity: 0.4` rule is DELETED) —
  and only the glyph dims to `--sys-color-text-muted` `#595959`
  (≥6.4:1 on the fill). It must read "arrow, currently at the end,"
  never "gone."
- Focus survival [Nadia F-01 item 5]: the at-end button must NOT be a
  native `disabled` button (focus would drop to `<body>` when it
  disables under focus). Use `aria-disabled="true"` instead: the
  button stays focusable, its click is a no-op at the end, and the
  dimmed-glyph styling keys off `[aria-disabled="true"]`. State this
  choice in the PR body.
- Fades stay, inset to the list column on scrollable fine-pointer
  strips (left fade at 3.25rem, right fade at 3.25rem); on coarse
  pointers fades stay at 0 as today. `scroll-padding-inline` on the
  list drops from 3rem to 0.375rem (arrows no longer overlay).
- Touch/coarse-pointer rendering is UNCHANGED: no arrows, no grid,
  swipe + fades as today, no layout shift at 390px.
- Clicking scrolls ~70% of the visible width, smooth; end-states
  update on scroll (existing measure/scroll logic — keep it). Real
  `<button>`s, existing aria-labels ("Scroll <legend> left/right"),
  global `:focus-visible` ring (shell.css, 3px, offset 2px) unchanged.
- The containment invariant survives: `app/tests/unit/
  filter-strip-containment.test.ts` passes at full strength.

### B. Selected pill state (token change — all three specialists agree)

Token edits go in the token SOURCE/MIRROR (find it under
`app/src/design-system/` — `tokens.css` is GENERATED; hand-edits to it
will be overwritten and fail review) + `npm run gen:tokens-css`:

- `--comp-chip-active-background`: accent-tint → `--sys-color-accent-strong` (`#1B4332`)
- `--comp-chip-active-text`: accent-strong → `#ffffff` (literal, the
  `--comp-button-primary-text` precedent; Elena's #fffdf6 measures
  10.89:1, Iris's #ffffff 11.08:1 — [RECONCILED] to Iris's value)
- `--comp-chip-active-border`: unchanged (`#1B4332`)

Plus, in `app/src/templates.css` chip rules (~968–1013):

- Selected pills take `font-weight: 700` (base 600) — with the value
  inversion this is the non-color channel Nadia F-02 requires
  (equivalent-cue clause; no check glyph — chips already carry counts
  and swatch dots, and the forced-colors dress below is the third
  channel). Say so in the PR body.
- `.chip-count` inside a selected pill (`[aria-pressed="true"]` /
  `[aria-current="true"]`) → `--sys-color-accent-tint` `#e3ead8`
  (8.98:1 on the dark fill). The global muted count color (~1.9:1 on
  the fill) must not survive inside a selected pill.
- `.swatch-dot` inside a selected pill gets a `--sys-color-surface`
  (Elena) / white (Iris) border so hue dots stay defined on the fill.
- Selected + hover: fill steps to `--sys-color-accent` `#2D6A4F`,
  text stays light (6.39:1) — a selected pill must never lighten back
  to the tint under the pointer. Unselected hover keeps the existing
  rule (tint wash) — after the token change the tint is no longer the
  selected fill, so hover no longer impersonates selection [Iris §2].
- The no-JS selector (`a[aria-current="true"]`) and hydrated selector
  (`button[aria-pressed="true"]`) receive the identical dress — no
  drift between the two rules.
- Forced colors [Iris §4]: add `@media (forced-colors: active)` rules —
  selected pill: `background: Highlight; color: HighlightText;
  border-color: Highlight;`. (Applied chip + arrows: see C and A —
  applied `border-color: Highlight;`, at-end arrow glyph `GrayText`.)

### C. Applied chips (AppliedRow — Elena form, Iris color)

- New class `.chip-applied` replaces `chip-filter chip-removable` on
  BOTH the hydrated `<button>` and the no-JS `<a>` remover controls
  (semantics, group-prefixed labels, remove aria-labels, and
  `data-filter-remove` unchanged):
  - Squared tag: `border-radius: 8px` (NOT the 999px pill),
    `min-height: 44px`, padding `0.375rem 0.5rem 0.375rem 0.875rem`,
    font 0.875rem/600, same Source Sans stack as `.chip-filter`.
  - Colors via FOUR NEW comp tokens (token mirror + regen, Iris §5):
    `--comp-chip-applied-background: var(--sys-color-accent-ink-tint)`
    (`#f7edd3`); `--comp-chip-applied-text: var(--sys-color-text)`
    (`#2e2a23`, 12.24:1 — do NOT use gold text on the gold tint, it
    measures 4.44:1 and fails AA); `--comp-chip-applied-border:
    var(--sys-color-accent-ink)` (`#86691f`);
    `--comp-chip-applied-hover-background: var(--sys-color-bg-deep)`
    (`#f0e5cb`).
  - The remove-well: wrap the existing `ChipRemoveIcon` in a span
    `.chip-applied-x` — a 24px filled disc at the tag's trailing edge,
    `background: var(--comp-chip-applied-border)` (the gold ink),
    glyph in `--sys-color-surface`. Whole tag stays the 44px hit
    target; the disc is the affordance, not the target.
  - Hover: fill → the applied-hover token; the disc steps to
    `--sys-color-petal` `#8e2a52` (remove-intent preview, hover only,
    never at rest).
- Visible row identity [Nadia F-03 item 2]: the applied row shows the
  words "Applied filters" visibly (a small eyebrow-styled label at the
  row's start), in addition to the existing `role="group"` +
  `aria-label`. The row is absent when nothing is active, as today.

### D. Clear All (AppliedRow — Elena form, Iris color) [RECONCILED]

- New class `.clear-all` replaces `chip-filter` on BOTH Clear All
  forms (button + no-JS anchor). It is NOT a pill and NOT a tag:
  underlined text action — `text-decoration: underline`,
  underline-offset 3px, leading `ChipRemoveIcon` (14px) before the
  label, `min-height: 44px`, transparent background, no border,
  `margin-inline-start: 0.5rem` so it stands apart from the tag
  cluster. Label logic unchanged ("Clear all filters"; the shop's
  "Clear search and filters" when a query is active).
- Color [RECONCILED — Iris over Elena's petal]: text
  `--sys-color-link` `#1B5E37` (7.17:1); hover → text
  `--sys-color-accent-strong` `#1B4332` + underline thickness 2px.
  NOT petal, NOT danger red (Iris §2: red teaches users to fear a
  reversible housekeeping action; petal is reserved). Petal appears
  in this build ONLY as the applied disc's hover preview (C).

### E. F-04 — focus handoff on crop pages and shops

- Attach `firstAllRef` to the first group's All chip (hydrated
  `<button>` form) in `app/src/components/crop/CropDetailFilters.tsx`
  and in `ShopBrowse.tsx`'s `ShopFilters`, mirroring the existing
  `BrowseFilters.tsx` / `StateFilter.tsx` pattern exactly. Nothing
  else about the handoff changes.

### F. F-05 — zero-results states on Search and Shop

- When active filters contribute to a zero result, the empty state on
  `app/src/components/search/SearchBrowse.tsx` and
  `app/src/components/seller/ShopBrowse.tsx` names the FILTERS as the
  cause and carries the same inline Clear control Variety/Crop/Home
  already ship (hydrated: `<button className="link-button">` calling
  `select(clearAll, "first-all")`; no-JS: anchor to the cleared URL).
- Search keeps its did-you-mean suggestion and the
  report-a-missing-variety link for the genuinely-not-in-catalog case
  (no filters active); Shop keeps did-you-mean for the query-caused
  case. Do NOT change Variety/Crop/Home zero-state wording — they are
  the pattern.

## Acceptance — tests first, starting red

- New/updated DOM tests (alongside the existing browse DOM suites)
  proving, with starting-red evidence in the PR body for each new
  behavior:
  1. Arrows: on a mocked overflowing strip, both arrow buttons render;
     DOM order is left-button → list → right-button; clicking right
     scrolls ~70% and clicking left scrolls back; at scroll start the
     left button carries `aria-disabled="true"` (NOT the `disabled`
     attribute), stays focusable, and its click is a no-op; a
     non-overflowing strip renders no buttons and no modifier class.
  2. Applied row: removers render with `.chip-applied` (not
     `.chip-filter`), Clear All with `.clear-all` (not `.chip-filter`),
     and the visible "Applied filters" label is present when the row
     renders — on a browse surface AND the crop surface.
  3. F-04: on crop and shop surfaces, after removing the last remover
     and after Clear All, `document.activeElement` is the first
     group's All chip.
  4. F-05: with filters active and zero results, Search and Shop show
     the filter-cause copy and an inline Clear control; with no
     filters active, Search's original not-in-catalog state is
     unchanged.
- Token/CSS-level assertions where the suites support them (the
  generated `tokens.css` carries the repointed active pair + the four
  new applied tokens; the contrast table/test regenerated if the repo
  has one — Elena's note).
- NO existing assertion is weakened, removed, or re-scoped. In
  particular: `filter-strip-containment.test.ts` at full strength;
  the pending-discipline, live-region, URL/history, and focus tests
  in the browse suites (Nadia's do-not-regress list, items 1–13 —
  the PR body must confirm each still passes, not just the totals).
- PR body accounting: (a) the diagnosis for each of the six fixes,
  naming the mechanism fixed; (b) the [RECONCILED] decisions (selected
  text #ffffff; at-end border unchanged + aria-disabled over native
  disabled; applied colors = Iris gold family in Elena's tag form;
  Clear All = link green in Elena's underlined-action form; non-color
  channel = value inversion + weight 700 + forced-colors dress, no
  check glyph); (c) starting-red evidence; (d) final verify tallies
  for BOTH suites (app + v2), labeled — this repo's PR bodies keep
  citing the v2 tally where the app tally is required.

## Out of scope (do not touch)

- Nadia's follow-ups U-01…U-09 (tab-stop load, failure-line wording
  unification, count-line placement, hue hint, seller-index empty
  state, transient pending focus, applied-row layout shift, shop
  blur-commit, thin scrollbar) — recorded, deliberately not built.
- `v2/**`, `.github/**`, admin surfaces — parallel lanes own them.
- Homepage components and `app/pages/index/**` (PR #102). NOTE:
  `app/src/templates.css` is also touched by PR #102 in its homepage
  sections — keep this diff confined to the chip, filter-strip, and
  applied-row sections so the two rebase cleanly.
- Seller `StateFilter` cloud dress beyond the shared token change it
  inherits (its layout and the no-Clear-All exception stay), the
  variety page's `SellerFilterSection` beyond the inherited
  `.chip-filter` token dress, chip counts/legends/labels copy (except
  F-05's zero-state branches), filter behavior, URLs, history
  discipline, and the no-JS link floor.

## Gate

- `npm run verify` in `app/` green on the final tree, AND the
  workflow's `npm run verify` in `v2/` (which chains the app suite)
  green — both tallies in the PR body.
- Rendered proof is the coordinator's gate after the PR lands:
  desktop + 390px on `/variety`, a crop page, and a shop page —
  arrows at rest in reserved columns, selected vs unselected
  side-by-side, the new applied row and Clear All, a keyboard walk
  (strip tab order; remove-to-empty and Clear All focus landing on
  crop + shop), and a forced-colors view of a selected chip.
