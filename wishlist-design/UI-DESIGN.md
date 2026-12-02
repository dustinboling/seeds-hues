# UI design — Seed Directory wishlist (Mina, UI design — SPEC §11.1)

**Seat:** Mina, UI Design. **Status:** Final visual design for the design set — no sign-off checkpoint, nothing escalated (Dustin's 2026-12-02 process rule). Quinn's design gate reviews the full set after Ada's pass.
**Inputs, all normative and not reopened here:** Nadia's `SPEC.md` (structure, routes §4, save placement §5, picker behavior §6, list-page anatomy §7, states §8); Elena's `ART-RULING.md` (plate rail admitted with size bands; terminal groups rail-less; `empty-no-sellers` on the lists index only); Priya's `DATA-RULINGS.md` (`ready_count` computed — it stays on the lists-index cards and the account section, §3/§4 below).
**Standing collaborators applied inside this pass:** Iris (color theory — feeling/color choices; every place her standards changed a value is marked **[Iris]**; the WCAG floor itself is Ada's, §11.3, and no contrast claim below is a floor ruling) and Thea (typography — every visible-text value in §8 is set to her standards inside the app's shipped type system).
**Ground truth:** the live SPA on `origin/main`, read via `git show` — `app/src/design-system/tokens.css` (the @hues token mirror: `--sys-color-*` / `--comp-*`), `app/src/shell.css`, `app/src/templates.css`, `app/src/forms.css`, `app/src/variety.css`, `app/src/components/admin/admin.css` + `Sheet.tsx` (the app's only sheet/dialog family), `AccountPanel.tsx` / `AccountPage.tsx`, `ListingRow.tsx`, `VarietyCard.tsx` (both contexts — untouched by this design; WL-4's byte-identical requirement is unaffected), `VarietyView.tsx`, `ThemeArt.tsx`, `icons.tsx`, and `app/src/design-system/CONTRAST.md`. Every value below is either a shipped class reused verbatim, a shipped token, or a number on the app's existing spacing ladder. **New-token proposals: none** (§10.3).

---

## 0. The system this design is built from (measured, not assumed)

- **Grounds and surfaces:** page ground `--sys-color-bg` #f8f6ec (paper, over the shell's paper-grain); cards/panels `--sys-color-surface` #fffdf6; deep paper `--sys-color-bg-deep` #f0e5cb. No wishlist surface introduces a new ground.
- **Spacing ladder (the only steps used anywhere below):** 0.25 / 0.5 / 0.75 / 1 / 1.25 / 1.5 / 2 / 3 rem — the ladder `forms.css` / `variety.css` / `templates.css` already run on (4px base). Section separation on account-class surfaces is the `.form-stack-loose` step, 2rem; card padding is `.field-pad`, 1rem; stack gaps are 0.75rem (`.form-stack-tight`, `.listing-stack`).
- **Radius ladder (shipped):** 18px cards and art frames (`.card`, `.art-frame`); 12px listing cards, buttons, sheet panel (`.listing-card`, `.btn`, `.admin-sheet`); 10px fields (`.field`); 8px card-image frames (`.variety-card-image`); 999px pills and chips (`.visit-pill`, `.chip-filter`, `.badge`).
- **Breakpoints (public ladder only):** 640 / 768 / 1024px. The admin sheet switches presentation at 744px; the public picker uses **768px** (§2.1) so the public surfaces keep one ladder.
- **Elevation:** the shipped card shadow only (`0 1px 2px rgb(90 70 20 / 0.08), 0 1px 1px rgb(90 70 20 / 0.05)` on `.card` / `.alerts-list`); listing cards carry their lighter `0 1px 2px rgb(46 42 35 / 0.08)`. The sheet/dialog sits on the shipped dimmer `rgb(0 0 0 / 0.4)` with **no** panel shadow — exactly as `.admin-sheet` ships. No new shadow anywhere.
- **Focus (global, inherited, not redesigned):** `:focus-visible` — 3px solid `--sys-color-focus` #7a3e10, 2px offset, 4px radius (`shell.css`). Every wishlist control inherits it; §9 states the clearance each container owes it.
- **Motion:** the shipped button transition only (background/border-color 160ms ease-out, `.btn`). Toggles and rows take the same 160ms color transition. No other animation is introduced; skeleton blocks are static (§6).
- **Faces (Thea's assignment, §8):** Fraunces — headings only (the shell sets `h1/h2/h3` in Fraunces; wishlist headings inherit, never override). Newsreader — the shell body face; prose and inherited account-panel lines render in it exactly as `AccountPanel` ships. Source Sans 3 — the UI layer: every control, label, field, count, state word, and summary line, via the shell's element rule (`button, input, select, textarea, label`) or an explicit sans class where the element is not a control (`.listing-summary` precedent).

---

## 1. The Save control (variety page header — SPEC §5.1)

### 1.1 Dress — the shipped secondary button, verbatim

The control is `<button class="btn btn-secondary save-control">` with no property overridden:

| Property | Value | Source |
| --- | --- | --- |
| Background | `--sys-color-surface` | `.btn-secondary` |
| Text | `--sys-color-accent-strong` #1B4332 | `.btn-secondary` |
| Border | 1px solid `--sys-color-border-strong` #91825C | `.btn-secondary` |
| Radius / padding | 12px / 0.5rem 1rem | `.btn` |
| Type | Source Sans 3, 1rem, 600, line-height 1.5, sentence case | `.btn` |
| Height | min-height 44px; computed height **44px** (24px line + 16px padding + border, min-height governing) | `.btn` |
| Hover (pointer-fine only) | background `--sys-color-accent-tint` #e3ead8, text unchanged | `.btn-secondary:hover` |
| Transition | background/border-color 160ms ease-out | `.btn` |

It is deliberately the quietest button dress the app owns. The `/go/` "Visit shop →" pill (1.5px accent-strong border, `--comp-visit-fill` ground, 44px, 999px) remains every page's loudest element by border weight, fill, and shape — the Save control never competes with it (Nadia's §11.1 recommendation, upheld). **[Iris]** An earlier candidate dress — filled primary green for the saved state — was rejected on Iris's chroma-budget rule: the directory's green fill is spent once per page on the buying action; a second filled green block in the header would spend the accent twice and flatten the hierarchy. The saved dress below carries the state at tint chroma instead.

### 1.2 Glyph

- **Bookmark outline**, drawn in the `icons.tsx` family discipline: 24px grid, 20px live area, stroke 1.8, `currentColor`, no fill, round caps/joins, `aria-hidden`. New glyph in that file (`BookmarkIcon`), path: a bookmark ribbon — `M7 3.5h10V21l-5-3.8L7 21Z` — rendered at **20×20px** inside the button (the shipped 20px icon size: `PhoneIcon`/`MailIcon`).
- The glyph is **identical in both states** — outline, never filled. State is carried by the summary line's text (§1.3) and the dress (§1.4); the glyph is a redundant channel only, per SPEC §5.1 ("never carried by the icon or color alone") and the control-keeps-its-face rule: size, shape, and position never change between states.
- Button layout: shipped `.btn` flex — glyph, 0.5rem gap, label [C-1]. The label text is the same string in both states (C-1 is the neutral label slot; C-2 carries the state), so the button's width and height are state-invariant.

### 1.3 The state summary line and the reserved block (no layout shift)

Directly under the button, a single summary line [C-2]:

- Type: Source Sans 3, 0.875rem, 400, line-height 1.25rem, `--sys-color-text-soft` #4a4438 on the paper ground. (Text-soft, not muted: this line is state information, and text-soft is the stronger of the two quiet steps — contrast 8.91:1 on the ground per `CONTRAST.md`.)
- **Reserved geometry (both states, both viewports):** the line's box is `min-height: 1.25rem` with `margin-top: 0.5rem`, rendered from first paint — empty (neutral read pending), the C-1-neutral summary, or the C-2 saved summary all occupy the identical box. At 200% text the box grows (min-height, never fixed height — Thea's resize rule); at 100% nothing on the page moves when membership lands.
- **Total reserved block:** button 44px + 8px gap + line 20px = **72px tall**, width = button width (content-sized; the line may extend past the button's right edge up to the heading column's measure — it never wraps at 390px for C-2's forms: "Saved in 2 lists" class strings are ≤ 34 characters ≈ 240px at 0.875rem).
- The line is the persistent live region SPEC §11.3(b) requires; visually it is plain text — no badge, no pill, no background in either state.

### 1.4 Saved dress

When the variety is in ≥1 list, the button (only) changes dress to the app's shipped pressed-toggle token set — the `.chip-filter[aria-pressed="true"]` / `--comp-chip-active-*` values:

- Background `--comp-chip-active-background` = `--sys-color-accent-tint` #e3ead8; border 1px solid `--comp-chip-active-border` = `--sys-color-accent-strong`; text `--comp-chip-active-text` = `--sys-color-accent-strong`.
- The change from neutral is therefore: ground steps surface → tint, border steps border-strong → accent-strong. In grayscale the saved state still reads (darker border + darker ground step + the summary text + the §2 check channel in the picker) — the squint/grayscale test passes without hue. **[Iris]** Tint, not fill: the leaf tint is the palette's quiet "kept" register — low chroma, light value, the same ground the in-stock badge already uses — so *saved* reads as settled and filed, not as an alarm or a second call to action.
- Hover in the saved state: no further change (background already at the hover value; border holds accent-strong). Pressed/active instant state: the dress applies on tap in the same frame (in-place discipline) — membership toggles happen in the picker, so the page control's saved dress lands when the picker closes or the summary updates, per SPEC §3.2 step 3.

### 1.5 Placement metrics within the variety-page header

- The control block is a **new block after the `<header class="variety-header">` element, before `.variety-about`** — not inside the header's flex row (the swatch + heading row keeps its shipped geometry untouched; the Save block takes the full content column, left-aligned, button at content width — never stretched full-width: a secondary action does not take the row).
- `margin-top: 1rem` above the block (measured from the header's bottom edge, i.e. from the answer sentence). `.variety-about` keeps its shipped `margin-top: 1.5rem`, now measured from the Save block — answer → Save rhythm 1rem, Save → About rhythm 1.5rem, so the control groups with the header it belongs to (proximity) and About keeps its section step.
- Identical at 390px and desktop: the app does not scale `.btn` or the summary line across breakpoints, and neither does this design. At ≥1024px the block sits at the same left edge and size inside the 48rem variety measure.
- Signed-out, pending, and failed-read renders use the identical box (§1.3) — the control is present and tappable in neutral dress from first paint (SPEC §5.1, §8.3).

---

## 2. The list picker (SPEC §6.1 — one component, two presentations)

### 2.1 Presentation geometry — the app's Sheet family, public ladder

The picker adapts `admin.css`'s `.admin-sheet` geometry to public classes (admin CSS does not load on public routes; the values, not the classes, are reused):

| Property | Phone (bottom sheet) | Desktop (dialog) |
| --- | --- | --- |
| Breakpoint | < 768px | ≥ 768px |
| Dimmer | fixed, inset 0, `rgb(0 0 0 / 0.4)`, flex align-end / center | same dimmer, align-center, padding 2rem |
| Panel ground | `--sys-color-surface` | same |
| Panel radius | 12px 12px 0 0 | 12px all corners |
| Panel width | 100% | 100%, max-width 560px (the Sheet's cap) |
| Panel max-height | 90dvh | 90dvh |
| Scroll | panel `overflow-y: auto` (§2.5) | same |
| Bottom inset | panel padding-bottom `env(safe-area-inset-bottom)` | n/a |

- **Drag handle (phone only):** a 36×4px bar, radius 999px, background `--sys-color-border-strong`, margin 0.5rem auto 0, decorative (`aria-hidden`). It is the one visual element the admin Sheet does not have; SPEC §6.1 names it, and its geometry is fixed here so the build does not improvise it. On desktop it is not rendered.
- **Head (sticky, §2.5):** `position: sticky; top: 0`, surface ground, padding 1rem 1.25rem, border-bottom 1px solid `--sys-color-border` — the Sheet head verbatim. Title [C-7]: the panel's `<h2>`, Fraunces 1.25rem / 600 / line-height 1.2 (shell heading rule + `.admin-sheet-title` size), color `--sys-color-text`, sentence case.
- **Close affordance:** the Sheet's close verbatim — a 44×44px minimum button, no border, no background, the `×` character at 1.5rem / line-height 1, color `--sys-color-text-soft`, at the head's right edge (`.admin-sheet-close`). One close dress for every sheet-family surface in the app; no new SVG close glyph is invented for the public side.
- **Body padding:** 1.25rem on all sides (`.admin-sheet-body`), with the internal rhythm of §2.2.

### 2.2 Internal rhythm

Body is a flex column, gap 1rem: heading block (head is separate, above) → rows region → create footer. The footer is separated by its own hairline (§2.4), not by gap alone. Failure lines (§8.4 of the SPEC) render in place inside the region they belong to, in the shipped `.field-error` dress (Source Sans 3 0.875rem / line-height 1.25rem, `--comp-field-error-text` = `--sys-color-accent-ink` #86691f, warning glyph at the shipped field-states size) with `margin-top: 0.5rem` — never as a panel-level banner.

### 2.3 Row anatomy and toggle dress

Rows reuse the account surfaces' row anatomy (`.alerts-list` / `.alerts-row`) for their layout and the chip family's pressed language for their toggle state — see the refinement note in §11.1 of this document.

- **Container:** a `<ul>` in the `.alerts-list` dress minus the card shadow (the panel already elevates it): 1px solid `--sys-color-border`, radius 18px, surface ground, `overflow: hidden`; rows separated by 1px `--sys-color-border` top borders (`.alerts-list > li + li` verbatim). Row-to-row separation is the hairline, so the rows region has no internal gaps.
- **Row:** min-height 64px, padding 0.75rem 1rem, flex row, align-center, gap 0.75rem. Contents, left to right:
  1. **Main column** (flex 1, min-width 0): list name — Source Sans 3 (button element rule), 1rem, 600, line-height 1.375, `--sys-color-text`, sentence case, wraps to two lines before it would crowd the state cluster; below it the variety-count line — 0.875rem, 400, line-height 1.25rem, `--sys-color-text-muted`. Name + count + 0.25rem gap = 42px of text inside 24px of vertical padding → the 64px min-height is met by construction at one-line names and grows honestly with wrapped names or 200% text.
  2. **Check slot:** a fixed 20×20px box, always rendered. In-list: the check glyph (icons family: 24 grid, stroke 1.8, `currentColor`, path `m5 12.5 4.5 4.5L19 7.5` — the FieldSuccess check without its circle; the circle belongs to field success and is not reused). Not-in-list: the box is empty. The slot never appears/disappears — toggling moves no pixels.
  3. **State word** [Wren's slot, carried in the row's text]: Source Sans 3, 0.875rem, 600, in a fixed-width slot `min-width: 3.25rem`, text-align left. The slot is sized for the longest expected state word at this size ("Saved" class, ≤ 7 characters ≈ 52px); a longer Wren word wraps inside the slot rather than moving the name column. State is text + check + dress — never color alone.
  4. **View slot:** a fixed 52px-wide slot at the row's right edge, always reserved. When the variety is in the list, it holds the row's "View" link to `/account/lists/{id}` (F-6's picker door): Source Sans 3, 0.875rem, 600, `--sys-color-link`, underline offset 0.15em (global link dress), `min-height: 44px` inline-flex centered — its target height is the row's own height. When not in the list, the slot is empty. (Placement reasoning and the §6.1 contents question: §11.2.)
- The whole row except the View link is the toggle `<button aria-pressed>` — the button is transparent inside the row container (the `<li>` carries the dress), text-align left, font inherited from the button rule. The View link is a sibling of the button inside the `<li>`, never nested in it.
- **Toggle dress:**
  - *Not in list:* row ground `--sys-color-surface`; name `--sys-color-text`; state word `--sys-color-text-muted`.
  - *In list (`aria-pressed="true"`):* row ground `--comp-chip-active-background` (`--sys-color-accent-tint`); name and state word `--comp-chip-active-text` (`--sys-color-accent-strong`); check glyph accent-strong; count line stays `--sys-color-text-muted` (it is data, not state — and muted on the tint is the pair Ada checks, §9). This is the `.chip-filter[aria-pressed="true"]` token set applied to a row instead of a pill — the app's one pressed language, no new toggle vocabulary. **[Iris]** The tint step is a *value* step as much as a hue step (surface → tint darkens by roughly one value step), so the state survives grayscale and every common deficiency simulation; hue is the third channel, never the only one.
  - *Hover (pointer-fine):* not-in-list rows take `--sys-color-accent-tint` ground (the `.btn-secondary:hover` value); in-list rows hold (already at tint). The difference between hover and membership is the border-weight channel: the container's hairlines hold, and the in-list row's name/state/check all step to accent-strong — hover changes ground only.
  - *Focus:* the toggle button's global `:focus-visible` ring renders inside the row (the button is inset by the row's padding box, so the 2px offset clears the hairlines); the View link's ring likewise. No row clips its ring: the container's `overflow: hidden` is on the `<ul>`'s radius, and first/last rows keep their rings inside the panel body padding (§9).
- **Row order and count:** most-recently-used first (SPEC §6.1) — no visual numbering; order is the only signal.
- **Count line, in-session** (Gate fix Q-6, 2026-12-02; behavior ruled by Nadia, SPEC §6.1 as amended): the variety-count line is **live in-session** — toggling this variety into a list updates that row's count **in place, +1**, in the same frame as the row's toggle dress; toggling it out updates it **−1**; a failed toggle **reverts the count with the row** to its pre-toggle value, with the row's dress and state word (§9, SPEC §8.4). The number is the same deduped `item_count` the lists read reports (Priya, DATA-RULINGS C-5) — the in-session rendering and the server value are one number. **No layout shift:** the count renders with `font-variant-numeric: tabular-nums` (Thea's rule for figures that update in place — the §5.1 summary line's treatment) inside its own reserved line box — the line's full 1.25rem line-height box is rendered at all times, single-line, in the main column, whose width is set by the row's flex (the row's total width minus the fixed check, state-word, and View slots), never by the count text. A number that gains a digit therefore grows only inside its own line: the row's height, the check/state/View slots, the name above it, and every row below it stay exactly where they were. A list **created from the picker** (§2.4) is born showing **1 variety** on its new row's count line — the variety saved into it in the same act — never 0.

### 2.4 Create footer

- The footer is the picker's bottom band: border-top 1px solid `--sys-color-border`, padding-top 1rem, and it is **sticky at the panel's bottom** (§2.5). Ground: surface (the panel's own), so rows scrolling beneath it are covered cleanly.
- Layout — the one create form (SPEC §6.2) in its picker home: `.form-label` (Source Sans 3, 0.875rem, 600) above a `.form-row` (flex, wrap, gap 0.5rem, align-center): the name field (`.field` verbatim — min-height 44px, radius 10px, 1px `--sys-color-border-field` #71806c, surface ground, Source Sans 3 1rem text, placeholder `--comp-field-placeholder`) at `flex: 1 1 10rem`, and the submit as `.btn btn-secondary` (the account forms' submit dress — every account-panel submit ships secondary; the create act does not take primary green). At 320px / 200% text the row wraps: field takes the full line, submit sits below it at its natural width, left-aligned. Nothing is clipped and nothing shrinks below 44px.
- Field states are the shipped field-states system, unmodified: filled border `--comp-field-filled-border`, error border `--comp-field-error-border` (accent-ink) with the `.field-error` line below the row (0.5rem above it), hint in `.field-hint` dress (0.875rem, `--comp-field-hint-text`) only per SPEC §6.2's posture. Input is never cleared on failure.
- Creating from the picker saves the variety into the new list in the same act (SPEC §3.2 step 4): on success the rows region gains the new row at the top (most-recently-used), already in the in-list dress, its count line born showing **1 variety** (Gate fix Q-6, 2026-12-02 — §2.3's count rule), and the footer field clears — the panel does not close, resize, or repaint beyond the rows region.

### 2.5 The 200%-text internal scroll (Ada's §11.3(g) check, designed for here)

- The panel is the scroll container (`overflow-y: auto`, max-height 90dvh). Head is sticky-top, footer is sticky-bottom, both at surface ground with their hairlines — so at 200% text, with the rows region taller than the panel, the rows scroll **between two fixed bands** and the create footer is reachable and unclipped at every scroll position. The footer is never pushed off-panel and never overlays rows without its ground.
- At 200% text the panel's own width is unchanged (100% / 560px cap); rows grow vertically (name wraps, min-heights are floors not ceilings); the dimmer never scrolls horizontally. At 320px wide the sheet is full-width with body padding 1.25rem → 280px content — the create row wraps per §2.4.
- Swipe-down / scrim / Escape dismissal are behavior (SPEC §6.1); visually, dismissal is instant — no slide animation is specified (the app ships no sheet animation; none is invented).

### 2.6 Zero-lists main-area state

When the visitor owns no lists (the first-save landing, SPEC §3.3 step 4):

- The rows region and the footer **do not render**. In their place, the body holds, in order: the teaching line [C-18] — Source Sans 3, 1rem, line-height 1.5, `--sys-color-text-soft` — then the create form **in the main area** (identical form to §2.4: label, field row, error line; no border-top, no sticky positioning — it is content, not a band), with `margin-top: 1rem` between line and form.
- **No art** (Elena, Ruling 2): no ThemeArt, no placeholder frame, nothing reserved for one.
- Initial focus lands on the create field (SPEC §6.1/§8.2) — the field's focus ring is the state's only accent.

---

## 3. Lists index (`/account/lists`)

### 3.1 Page frame

- Container: the full shell content column (max-width 72rem) — the index is where desktop width is spent (SPEC §7.4). Heading block at the account measure: `<h1 class="page-title">` verbatim (Fraunces, 1.875rem, 600, `--sys-color-accent-strong` — the account H1 dress from `AccountPanel`), intro line [C-5 family] in `.form-muted` dress where Wren places it, then the create block, then the grid.
- **Create block:** a `.card field-pad` section (surface, 1px `--sys-color-border`, radius 18px, shipped card shadow, padding 1rem) holding the one create form (§2.4's form, second home): label + field row + error line, identical values. Max-width 42rem (`form.form-stack`'s shipped cap) so the form does not stretch across the desktop column. Margin-top 1.5rem below the heading block (`.form-page > * + *` step).

### 3.2 Card composition

Each list is one whole-card link — `<a class="card card-hover wishlist-card" href="/account/lists/{id}">` (the browse `VarietyCard` precedent: one link, `.card` dress, `.card-hover`'s 160ms border/transform transition) — padding 1rem, height 100% of its grid cell:

1. **List name:** Fraunces, 1.25rem, 600, line-height 1.2, `--sys-color-text`, sentence case, no clamp (names are ≤ 60 characters by SPEC §6.2; at the desktop cell width ≈ 357px the longest names wrap to two lines, and the grid row stretches — §3.3).
2. **Counts line** [C-14 forms], `margin-top: 0.25rem`: Source Sans 3, 0.875rem, line-height 1.25rem, `--sys-color-text-soft`. Two segments: variety count in 400; the ready-to-order segment ("5 ready to order" form) in **600, `--sys-color-accent-strong`** when ready_count > 0, and in 400 text-soft when it is 0 — readiness is the card's one emphasis, carried by weight + color + the words themselves, never color alone. **[Iris]** The ready segment is the only accent-strong text on the card: one accent per card, spent on the ordering signal (the index's J-2 job). `ready_count` is Priya's computed value (DATA-RULINGS Q-D2) — the card renders it, never derives a different one. **Exception at n=0** (Gate fix Q-12, 2026-12-02): when the variety count is 0, the counts line renders the **single segment "0 varieties"** (400, text-soft) — no ready segment follows it, in either dress; the two-segment description above governs n ≥ 1 only. (Wren's C-14 table governs the words and already states this; this clause is the composition's exception note, not a second wording.)
3. Nothing else: no updated-date line (order carries recency, §3.3), no art, no per-card actions. **Rename is not offered on the card** (Nadia's §3.4 optional slot — declined here): a whole-card link cannot carry a second control without the §5.2 tangle, and rename is mandatory on the list page, one tap in. Recorded as this seat's composition call inside Nadia's option.

- Hover: `.card-hover` border steps to `--comp-card-hover-border` (`--sys-color-border-strong`) — the shipped card hover, nothing added. Focus: global ring on the card link.

### 3.3 Grid measures

| Viewport | Columns | Gap | Cell width (in 72rem shell, 1rem page padding) |
| --- | --- | --- | --- |
| < 768px | 1 | 1rem (vertical) | full column (358px at 390px) |
| ≥ 768px | 2 | 1rem | ≈ (min(72rem, vw) − 2rem − 1rem) / 2 |
| ≥ 1024px | 3 | 1rem | ≈ 357px at 1280px |

- Order: `updated_at` descending (Priya's `updated_at DESC, id DESC`) — most recently used first, left-to-right, top-to-bottom. No order labels; the create block above the grid is the page's fixed anchor.
- Rows stretch (`align-items: stretch`, card height 100%) so a two-line name never leaves a ragged row; within a card, the counts line follows the name directly (top-aligned composition — counts do **not** pin to the card bottom; these are text cards, not product cards).

### 3.4 No-lists state (full-size home — Elena Ruling 2)

One composition, in flow order, inside a 48rem measure:

1. Page heading (as §3.1).
2. Teaching line [C-18]: Newsreader (shell body), 1.0625rem, line-height 1.6, `--sys-color-text`, `margin-top: 0.75rem` (`.page-lede`'s step and measure, without its size bump — the line is one breath, not a lede).
3. **Art:** `<ThemeArt name="empty-no-sellers" className="art-frame …">` at the family's shipped empty-state presentation — height **220px**, width auto, centered (`margin: 1rem auto 0`), inside `.art-frame` (1px `--sys-color-border`, radius 18px, `--sys-color-bg` ground, overflow hidden) — byte-for-byte the `.empty-no-sellers` / `.search-empty-art` geometry the piece already renders at on the variety and search pages. Decorative (`alt=""`, as every ThemeArt placement ships). No other art, no frame variation.
4. **Create form in the state itself** (SPEC §8.2): the `.card field-pad` create block of §3.1, `margin-top: 1.5rem`, max-width 42rem — same form, same dress, third home for the one form (picker footer / index block / this state share §2.4's values exactly).

The signed-out frame, load-failure, and offline states of this route follow SPEC §8 and wear the account frame's shipped dresses (`.form-message-alert` for failure lines, Retry as `.btn btn-secondary`) — no new state dress is designed for them.

---

## 4. Account panel — "Your lists" section (`AccountPanel`, SPEC §4.3)

### 4.1 Section composition — the Alerts section's vocabulary, mirrored

The section is inserted immediately after the Alerts `<section>` inside the panel's `.form-stack-loose` (2rem section gap — inherited, not restated). It mirrors Alerts' structure exactly, because adjacency is the teaching device (SPEC §4.3):

- Wrapper: `<section class="form-stack-tight">` (Alerts' wrapper — bare section, **not** a card; the panel's card sections are its form sections, and lists, like alerts, are a collection, not a form).
- Heading [C-4]: `<h2 class="section-heading">` verbatim — Fraunces, 1.5rem, 600 (shell heading rule), `--sys-color-text` by inheritance.
- Intro line [C-5]: `.form-muted` verbatim (Newsreader by inheritance, 0.875rem, `--sys-color-text-muted`) — one sentence, Alerts' intro's exact slot and dress.
- Rows: up to three lists, most recently updated first, in a `<ul>` wearing the `.alerts-list` dress in full — surface ground, 1px `--sys-color-border`, radius 18px, the shipped card shadow, hairline row separators.
- View-all link [C-6]: a plain link (global `a` dress — `--sys-color-link`, hover `--sys-color-accent-strong`, underline offset 0.15em) on its own line under the list, inside the section's 0.75rem stack gap. No button dress: Alerts has no equivalent link, and the panel's links inside sections are text links (the Alerts empty state's "Browse varieties" precedent).

### 4.2 Row composition

Mirrors `.alerts-row` with the action swapped for a link row's anatomy:

- Row: padding 1rem, flex row, align-center, gap 0.75rem.
- Main column (flex 1, min-width 0): the list name as a link in `.alerts-name` dress (600 weight; Newsreader by inheritance at the body size — exactly as alert variety names render), `display: flex; min-height: 44px; align-items: center` so the name itself is a full-height target (Alerts rows get their 44px from the Leave button; a lists row's only control is its link, so the link takes the height — Ada's floor met by the row's own padding box: 1rem padding + 44px link = a 76px row whose entire main column is tappable). Below the name, the counts line in `.alert-status` dress (0.875rem, `--sys-color-text-muted`, flex, gap 0.5rem): variety count, then the ready segment — 600 / `--sys-color-accent-strong` when > 0 (the §3.2 rule, same emphasis language as the index card, so the two surfaces teach one reading).
- Trailing: `ChevronRightIcon` (icons family, 24px, stroke 1.8, `currentColor`) in `--sys-color-text-muted`, `aria-hidden`, flex-shrink 0 — the row-is-a-door signal the filter strip already uses the chevron family for. No Leave/Remove button: list management lives on the list page and index; this section is a door, not a manager (SPEC §3.4: no create affordance on the panel — and by the same ruling, no per-row management here).

### 4.3 Compact no-lists form

- **No art** (Elena Ruling 2). The state is the Alerts empty state's dress verbatim: a single `<p class="card field-pad">` — surface card, padding 1rem, body text — holding the compact teaching line [C-18 short form / C-5 family] and the create door as an **inline link** to `/account/lists` (where creation lives), exactly as Alerts' empty card holds its sentence plus its "Browse varieties" link. No button, no form, no second sentence.

---

## 5. List page (`/account/lists/{listId}` — SPEC §7)

### 5.1 Frame and heading block

- Frame: one column, max-width **48rem**, `margin-inline: auto` inside the shell column (Nadia's §7.4 centering ruling — noted in §11.4: the variety page's sections sit left at the same measure; the list page follows Nadia's explicit ruling for this surface). All measures below are inside that 48rem.
- **Back line** [C-6 family]: a text link with `ChevronLeftIcon` at 20px — Source Sans 3, 0.875rem, 600, `--sys-color-link`, `display: inline-flex; align-items: center; gap: 0.25rem; min-height: 44px`. (The `.breadcrumbs a` dress reaches the same 44px by padding; this line takes it by min-height so the heading block's rhythm below is exact.)
- **Heading row:** flex, align-start, gap 0.75rem. `<h1>` — the list name in `.page-title` dress (Fraunces, 1.875rem, 600, line-height 1.2 by the shell heading rule, `--sys-color-accent-strong`), flex 1, min-width 0. **Rename action** at the row's right: `.btn btn-secondary` verbatim (44px, flex-shrink 0) — the account vocabulary's in-place action dress.
- **Summary line** [C-14] (the persistent live region): the variety page's `.listing-summary` dress verbatim — Source Sans 3 (`--variety-sans`), 0.8125rem, 600, `--sys-color-text-soft`, `margin-top: 0.625rem` — plus `font-variant-numeric: tabular-nums` (Thea: figures that update in place are tabular, so a count change never shifts the line's width). The ready segment takes `--sys-color-accent-strong` (the §3.2 emphasis rule, third surface, same reading).
- **No status region in the heading block** (Gate fix Q-1, 2026-12-02): the heading block carries no remove/Undo status and reserves no space for one. The removal status and its Undo live in the anchored removal notice in the group flow (below, this section); every other action's feedback stays in place beside its own control (SPEC §8.4), not in the heading block.
- **Ordering line** [Wren's slot over SPEC §7.2's ready-first order] (Gate fix Q-4, 2026-12-02 — decision recorded below, this section): a static line in the heading block, present from first paint, directly under the summary line at `margin-top: 0.5rem`. Dress: Source Sans 3, 0.875rem, 400, line-height 1.25rem, `--sys-color-text-soft` (the §1.3 / §3.2 quiet-line dress — no new token, no new type step). It is plain text, never a badge or pill, and it does not appear or disappear with any state change, so it never shifts the block.
- **Honesty line** [C-15]: `.honesty-line` verbatim — Newsreader by inheritance, 0.9375rem, line-height 1.45, `--sys-color-text-muted`, max-width 34ch, `margin-top: 0.625rem`. It sits under the ordering line, last in the heading block.
- Heading block total rhythm: back line (44) → 1rem → heading row (44, button-governed) → summary (0.625rem step) → ordering line (0.5rem step) → honesty line (0.625rem step). Then the first group at §5.2's step. (Gate fix Q-1, 2026-12-02: no status step remains in this rhythm; Gate fix Q-4, 2026-12-02: the ordering line's step replaces it.)

**Gate fix Q-4 decision, 2026-12-02 (Mina, for Wren): the ordering signal is (b) — the heading-block ordering line above, NOT visible section headings.** Wren words the line; its slot is the one specified in the ordering-line bullet (under the summary, above the honesty line). Section headings are not introduced: the `<h1>` / group `<h2>` outline is unchanged (no Ada heading-outline change follows from this decision), the uniform 2rem group gap of §5.2 is unchanged, and no heading is invented out of whitespace at a section boundary.

**Anchored removal notice — in the group flow, at the removed group's own place** (Gate fix Q-1, 2026-12-02; placement ruled by Nadia, SPEC §3.6 and §7.1 item 6 as amended — this passage replaces the former heading-block status region in full):

- **Position:** on a removal, a compact in-flow notice takes the removed group's own place in the group flow — at exactly the position the group occupied, with the group's own spacing: the §5.2 step above it (2rem below the heading block for a first group; the 2rem group-to-group step otherwise), and the following group keeps its own 2rem step below the notice. It is not a card, not a fake group, and not a page-level banner. Exactly one notice exists at a time: it persists until the visitor navigates away or removes another variety, and a second removal replaces it at the new removal's position (one level of undo, per SPEC §3.6).
- **Dress and geometry (the former status region's values, moved unchanged — no new tokens):** flex row, align-center, gap 0.75rem, `min-height: 2.75rem` (44px — exactly the Undo button's height, so the notice's height is button-governed). No background, no border, no shadow, no radius — the notice is a status row, not a surface. Contents, left to right: the removal text [C-12] — flex 1, min-width 0, Source Sans 3, 0.875rem, 500 (`.form-message` weight), line-height 1.25rem, `--sys-color-text`, wrapping inside its own column at 200% text (the row's min-height grows; nothing is clipped and the Undo button never shrinks) — then **Undo** as `.btn btn-secondary` verbatim, flex-shrink 0, 44px. A failed removal renders no notice: the group reverts and the failure is stated in place beside Remove (SPEC §8.4), in the shipped `.form-message-alert` color (`--comp-field-error-text`, accent-ink) — not a red, and not in this notice.
- **First / middle group removed:** the notice sits **immediately before the next group's heading in flow and in tab order** — in DOM order the notice (its Undo the notice's only tab stop; the notice itself carries no `tabindex` in this case) is followed by the next group. Focus lands on that next group's `<h2>` (SPEC §3.6), so Undo is one Shift+Tab from the focus landing and sits in the same screenful, directly above the landed heading.
- **Last group removed (other groups remain):** there is no next heading, so **the notice itself is the focus landing** — the notice container carries `tabindex="-1"` in this case only (programmatic landing only; it does not enter the tab order), with no change to its dress or geometry for being focused. **Undo is the next tab stop (one Tab)** from that landing. The delete zone's 3rem step (§5.6) is then measured from the notice, as it was from the last group.
- **Only group removed (the list is now empty):** focus lands on the list `<h1>` (SPEC §3.6), and the notice sits **between the heading block and the §5.7 empty-list body** — at the first group's 2rem step below the heading block, in the same screenful as the landing, with the empty-list body following it at the 2rem group step. The empty body does not replace or dismiss the notice; both render, and Undo restores the group at its §7.2 position with focus on the restored group's heading.
- **Announcer:** the notice is also the list page's removal announcer — the announcement function the former heading-block status region carried now follows this anchored notice (Ada's B3 mechanics follow it here; there is no second removal announcer and no heading-block region left to announce from).

### 5.2 Section and group rhythm

- **Group-to-group gap: 2rem** (the `.form-stack-loose` section step) — the page's largest internal step, so each variety reads as its own entry in the work queue. First group: `margin-top: 2rem` below the heading block. There are no visible section headings (SPEC §7.2; Gate fix Q-4, 2026-12-02 — the ordering signal is §5.1's heading-block ordering line, not headings); the ready-first order is carried by that line plus each group's own stock lines, and the gap is uniform across the invisible section boundaries (a larger break at a boundary would invent a heading out of whitespace — not done). The anchored removal notice (§5.1, Gate fix Q-1, 2026-12-02) takes a removed group's slot in this same rhythm — its own 2rem step above, the next group's 2rem step below — and changes no gap.
- **Inside a group:** header (§5.3) → body at `margin-top: 0.75rem`. Listing bodies are `.listing-stack` verbatim (flex column, gap 0.75rem) of shipped `ListingRow` cards — **no property of the listing card is touched**: not its padding (1rem 1rem 0.75rem), radius (12px), hairline (`--comp-listing-hairline`), sold-out ground step, status line, packet list, stem rule, footer, or the `/go/` pill. §7.3's reuse ruling is a dress ruling too.
- **Zero-seller body:** the sentence in `.zero-seller-copy` dress (Newsreader by inheritance, `--sys-color-text-muted`, `margin-top: 0.5rem` — as shipped under the variety page's art; here it follows the header directly at the body's 0.75rem step), then the waiting-list handoff at `margin-top: 0.75rem`: join as `.btn btn-secondary` [C-9]; joined state as an `.alert-status`-dress line (0.875rem, muted, with its Alerts link in global link dress) [C-10]. No card wraps this body — it is prose plus one action, like the variety page's zero-seller block minus its art (the list page's art budget is spent in the headers, §5.3).

### 5.3 Group header composition (with Elena's rail)

Flex row, align-start, gap **0.75rem** — rail-to-name gap deliberately smaller than the 2rem group gap and equal to the listing-stack step, so the rail binds to its own header by proximity and never to the listings above it (Elena note 7). Header contents:

1. **The rail** (non-terminal groups only): a fixed box, `flex-shrink: 0`, aligned to the header block's top (its top edge is the `<h2>` line's top edge — never centered against the group).
   - **Size (one fixed size per breakpoint, every tier, every group):** < 768px — **112px tall × 56px wide** (inside Elena's 96–128px band at 390px); ≥ 768px — **128 × 64px**; ≥ 1024px — **144 × 72px** (Elena's cap, reached only at the widest step). Aspect is the plate's 1:2 throughout.
   - **Frame dress:** background `--sys-color-bg` (paper — the `.variety-card-image` / `.art-frame` ground), 1px solid `--sys-color-border`, radius **8px** (the card-image radius), `overflow: hidden`. The image: `object-fit: contain`, width/height 100%, shown **whole** — never `object-cover`, never cropped, never stretched (Elena note 3). Tier resolution and alt discipline are the unified card's (SPEC-GRID-CARD §4.3; Elena note 1) — this design sets only the box.
   - **Tiers 3–4** (pod placeholder / in-frame stem): the device renders centered inside the same box on `--sys-color-bg-deep` (the `.variety-card-placeholder` ground) — the box's geometry and border do not change; only the inner ground steps, exactly as the card's placeholder does.
   - The rail is **not a link** and carries no interaction (Elena note 4); it sits outside the `<h2>`'s link element in the DOM.
   - **Squeeze behavior (Elena note 6):** at 320px, or when 200% text makes the header unable to hold rail + name + Remove at their floors, the rail does not render and the header is name-only (§5.4's geometry) — the rail yields before the name truncates and before Remove shrinks. This is a reflow of this header, not a second header design.
2. **Name block** (flex 1, min-width 0):
   - `<h2>` variety name as the group's one link: Fraunces, 1.25rem, 600, line-height 1.2, color `--sys-color-text` (not link green — the `.listing-seller-link` precedent: a heading link in text color), underline on hover with `--sys-color-text-soft` decoration, 1px, offset 3px (that class's shipped values); hover color steps to `--sys-color-accent-strong` (global link hover). No clamp — the name wraps whole.
   - Crop common-name line: 0.875rem, line-height 1.25rem, `--sys-color-text-muted`, `margin-top: 0.125rem` (the `.variety-card-crop` values).
   - Latin line (when the crop carries one): same size/line-height/color, the name in italic Newsreader `<i>` (the card's Latin treatment — serif italic inside a sans-adjacent stack, verbatim from `.variety-card-latin` rendering), `margin-top: 0.125rem`. Absent Latin = no node, no reserved slot (the card's rule).
   - Text block height: name 24px + crop 20px + Latin 20px + 2×2px gaps = **68px** — shorter than the rail at every breakpoint, so the rail governs header height (112 / 128 / 144px) and the header is the same height for every group on the page, whatever its tier or Latin presence. The queue's rhythm is metronomic (Elena note 2/5).
3. **Remove action** [C-11]: `.btn btn-secondary` verbatim, flex-shrink 0, at the header row's right — the account row-action dress (the Alerts Leave button is the same class), 44px target, never smaller under squeeze (it outranks the rail, Elena note 6). Its visible label is short; the variety is carried to assistive tech by the shipped sr-only pattern (SPEC §11.3(h)) — visually nothing extra appears.

### 5.4 Terminal groups (§7.5) — the stepped-down dress

- **No rail, no placeholder, no frame box** (Elena Ruling 1, limits) — the header is name block + Remove only, at the text block's natural 68px-class height (name + statement, below).
- Name: Fraunces 1.25rem / 600 / 1.2 in `--sys-color-text-soft` (one step down from text — the variety is gone from the catalog, and the name is a record, not a door), **not a link**, no hover state.
- Terminal statement [C-17] under the name at `margin-top: 0.25rem`: Source Sans 3, 0.875rem, line-height 1.25rem, `--sys-color-text-muted`.
- No body. Remove (`.btn btn-secondary`, §5.3) is the group's only action and keeps its full dress and target — the one act the group still offers is not visually punished.
- Terminal groups sort last (SPEC §7.5); the 2rem group gap holds above them as everywhere — their difference is carried by the missing rail + stepped-down name + the statement, three channels, not by spacing.

### 5.5 Rename — in-place dress

Activating Rename swaps the heading row's `<h1>` for the create form's field, in place, in the same row:

- Field: `.field` verbatim (min-height 44px, radius 10px, `--sys-color-border-field` border, surface ground), prefilled with the current name, `flex: 1 1 auto`, Source Sans 3 1rem (the input element rule — the name being edited renders in the UI face while it is a form value; it returns to Fraunces when it returns to being a heading). The field's height is 44px — exactly the heading row's button-governed height — so entering and leaving edit mode moves nothing vertically.
- Actions beside it, in a `.form-row` (gap 0.5rem): **Save** and **Cancel**, both `.btn btn-secondary` — the `AccountPanel` finish-profile precedent ships its Save / Not now pair in exactly this double-secondary dress, and rename follows it. No primary is introduced for a heading edit.
- Error: the `.field-error` line (accent-ink, §2.2 values) under the row at `margin-top: 0.5rem`, field border stepping to `--comp-field-error-border`, typed value preserved (SPEC §6.3). The summary/ordering/honesty lines below do not move except by the error line's own height — errors are the one sanctioned growth in the heading block, and they grow downward into the first group's 2rem step, never sideways. (Gate fix Q-1, 2026-12-02: no status line remains in the heading block for this sentence to name.)

### 5.6 Delete zone — the quiet dress

- Placement and separation: the page's foot, `margin-top: 3rem` below the last group (the design's largest step — a full step beyond the group rhythm, so the zone reads as page furniture, not as another group), border-top 1px solid `--sys-color-border`, `padding-top: 1.5rem`.
- The control: a single `.btn btn-secondary`, left-aligned, alone in the zone — **the `AccountPanel` "Delete my account" resting dress verbatim**: neutral surface, accent-strong text, border-strong edge. No red, no danger token, no icon, no heading, no explanatory paragraph in the zone. **[Iris]** Red is a taught signal in this palette (sold-out petal, error accent-ink — each already assigned); a red delete button would be a third red-family meaning and the loudest object on a work page. The house's shipped answer is the correct one: the destructive act is quiet at rest, and its weight lives in the confirmation, where the consequence is spelled out. The delete zone's quietness is the design, not an omission.
- **Confirmation** (SPEC §6.4): the picker component family (§2.1 geometry — sheet on phone, dialog on desktop, same head/close/dimmer). Body: the consequence text [Wren's slot over SPEC §6.4's facts] in Newsreader body (1.0625rem / 1.6, `--sys-color-text`), naming the list. Actions row (`.form-row`, gap 0.5rem, `margin-top: 1.25rem`): **Cancel** `.btn btn-secondary` first (initial focus, the safe default), **Delete** `.btn btn-primary` — accent-strong fill, white text, the shipped primary dress, which is also the `AccountPanel` account-deletion confirm's dress. The build does not invent a destructive-button variant; none exists in the public app, and this design does not create one (§11.3).
- After deletion the visitor lands on the index with its status line (SPEC §3.4) — that line wears the same status text dress as §5.1's anchored removal notice (Source Sans 3 0.875rem / 500, `--sys-color-text`) at the index heading block, in the index's own `min-height: 2.75rem` reserved region, so the index does not shift when the line is present vs absent. (Gate fix Q-1, 2026-12-02: this reserved region is the index's alone — the list page's notice is anchored in the group flow and the list-page heading block reserves nothing; this deletion-landing line is a separate surface's line, not the removal notice moved back.)

### 5.7 Empty list

Heading block as §5.1 (summary in its "0 varieties" form), then the empty body at the first group's 2rem step: the starting-empty line in Newsreader body dress, and the two doors (browse varieties / crops index) as `.btn btn-secondary` links in a `.form-row` (gap 0.5rem) at `margin-top: 1rem`. No section scaffolding, no fake group, **no art** (Elena Ruling 2 extension). Rename and the delete zone render as usual. (Gate fix Q-1, 2026-12-02 — only-group removal case: when this state is reached by removing the list's only group, §5.1's anchored notice sits between the heading block and this body at the first group's 2rem step, and this body follows the notice at the 2rem group step; a list that was already empty when opened renders no notice.)

---

## 6. Skeletons (SPEC §8.3 — geometry parity by construction)

The app ships no skeleton component (browse surfaces use the `browse-pending` bar for in-place loads — a different job). These skeletons are therefore a **new pattern built only from existing tokens**, specified here so the build invents nothing: every skeleton block is a static rectangle, background `--sys-color-bg-deep`, radius equal to its host element's radius, `aria-hidden`, inside a region marked busy per the house discipline. **No shimmer, no pulse, no animation** — the app has no skeleton motion language, and a first-load skeleton under reduced-motion and forced-colors stays honest as flat paper-deep blocks. **[Iris]** Skeleton ground is bg-deep, never accent-tint: the tint is reserved for interactive state meaning (saved/pressed) across this whole design, and a loading block wearing it would teach the wrong association before any data arrives.

Parity rule for both skeletons: the skeleton uses the **same container, padding, gaps, and line-heights** as the loaded layout, with text replaced by blocks of the same height — so heights derive identically rather than being matched by a second set of numbers.

### 6.1 Lists-index skeleton

- The §3.3 grid, same breakpoints/gap, holding **6 skeleton cards** (two full rows at 3 columns, three at 2 — a plausible page, never a claim about the visitor's count).
- Each skeleton card: `.card` dress in full (surface, border, radius 18px, shadow, padding 1rem), containing: name block — height 1.5rem (1.25rem × 1.2 line-height), width 60%, radius 4px (the focus-radius step; blocks take 4px — there is no smaller shipped radius for a text-line block); counts block — height 1.25rem, width 45%, `margin-top: 0.25rem`, radius 4px. Card height = the loaded one-line-name card height (1rem + 24px + 4px + 20px + 1rem = **80px**). A loaded card whose name wraps to two lines is taller; the skeleton matches the modal card, and the swap to a taller card happens inside the grid region only, once, at load — the §8.3 discipline (geometry-matched, nothing above the region moves: heading block and create block are real from first paint and never skeleton).

### 6.2 List-page skeleton

- Heading block is real text only when the name is known — it is not (the read carries it), so: back-line block (height 44px, width 7rem, radius 4px — the reserved min-height of §5.1's link), title block (height 2.25rem = 1.875rem × 1.2, width 55%, radius 4px, `margin-top: 1rem`), summary block (height 1.3rem — the `.listing-summary` line at its inherited 1.6 line-height, width 40%, `margin-top: 0.625rem`), ordering-line block (height 1.25rem, width 60%, radius 4px, `margin-top: 0.5rem` — Gate fix Q-4, 2026-12-02), honesty block (height 0.9375rem × 1.45 ≈ 1.375rem, width 34ch capped at 100%, `margin-top: 0.625rem`). No status-region block and no reserved status space appear in the skeleton (Gate fix Q-1, 2026-12-02 — the heading block has none in the loaded state either, so absence is parity; the anchored removal notice is a post-action element and is never part of a load skeleton).
- **3 group skeletons** at the 2rem group gap. Each: a header row (gap 0.75rem) holding the **rail box at its exact final size for the breakpoint** (112×56 / 128×64 / 144×72, radius 8px, border included — Elena note 5: the skeleton's rail box and the loaded rail box are the same box), a name block (height 1.5rem, width 50%, radius 4px) with a crop block under it (height 1.25rem, width 35%, `margin-top: 0.125rem`), and a Remove-sized block at the right (44×88px ≈ the `.btn` box, radius 12px); then a body of **2 listing-card skeletons** in the `.listing-stack` (gap 0.75rem, `margin-top: 0.75rem`).
- Each listing-card skeleton: `.listing-card` box in full (radius 12px, `--comp-listing-hairline` border, surface ground, padding 1rem 1rem 0.75rem) containing blocks at `ListingRow`'s line metrics: name block height 1.5rem (1.25rem × 1.2) width 55%; location block height 1.25rem width 40% at `margin-top: 0.25rem`; status block height 1.25rem width 50% at `margin-top: 0.375rem`; footer row at the stem-rule step (`margin-top: 0.75rem` + the footer's own line) holding a right-aligned pill block, 44px tall × 7.5rem wide, radius 999px. The skeleton card's height therefore equals the loaded no-packets/no-notes listing card's height by construction; cards with packets/notes load taller, once, inside the group.
- The Save control (§1) and the account section (§4) have **no skeleton**: the control renders immediately in neutral dress (§8.3), and the account panel's own load pattern governs its section — the section's rows region reserves the §6.1-style row geometry only if the panel's existing pattern does so for Alerts; this design adds no account-panel skeleton of its own.

---

## 7. Color — every value, as its token (Iris applied)

| Role | Token | Value | Used on |
| --- | --- | --- | --- |
| Page ground | `--sys-color-bg` | #f8f6ec | rail ground, art frame ground |
| Surface | `--sys-color-surface` | #fffdf6 | buttons (neutral), picker panel + rows, cards, fields |
| Deep paper | `--sys-color-bg-deep` | #f0e5cb | skeleton blocks, rail placeholder-tier ground |
| Text | `--sys-color-text` | #2e2a23 | names, headings in text color, body |
| Text soft | `--sys-color-text-soft` | #4a4438 | summary/save lines, counts, close glyph, terminal name |
| Text muted | `--sys-color-text-muted` | #595959 | count sublines, crop/Latin lines, intro lines |
| Accent strong | `--sys-color-accent-strong` | #1B4332 | page H1, saved/pressed text + border, ready segments, primary confirm |
| Accent | `--sys-color-accent` | #2D6A4F | primary hover (shipped `.btn-primary:hover`) only |
| Accent tint | `--sys-color-accent-tint` (= `--comp-chip-active-background`, `--comp-visit-fill` family) | #e3ead8 | saved dress, pressed rows, secondary hover |
| Link | `--sys-color-link` | #1B5E37 | text links, View slot, back line |
| Border | `--sys-color-border` | #e0d5b8 | card/row/panel hairlines |
| Border strong | `--sys-color-border-strong` (= `--comp-chip-border`) | #91825C | neutral button border, drag handle |
| Field border | `--sys-color-border-field` | #71806c | create/rename fields (shipped `.field`) |
| Error ink | `--sys-color-accent-ink` (= `--comp-field-error-text` / `-border`) | #86691f | field errors, failure lines (shipped field-states dress) |
| Focus | `--sys-color-focus` | #7a3e10 | the global `:focus-visible` ring, inherited |
| Dimmer | literal `rgb(0 0 0 / 0.4)` | — | picker/delete dimmer (the Sheet's shipped literal) |

- **Deliberately unused:** `--sys-color-petal` / petal-tint (the sold-out signal — it belongs to `ListingRow`'s shipped dress inside groups and appears nowhere in wishlist chrome), `--sys-color-danger` (admin-only in the shipped app; §5.6 records why no wishlist surface takes it), `--sys-color-sage` (not used by any surface in this design).
- **Feeling read (Iris, stated as a read, evidence grade: strong for the association literature):** the wishlist surfaces are built to read as *a quiet ledger page in the same book* — light value key, warm paper ground, chroma held at tint level everywhere except the one filled element the page already had (the `/go/` pill). Membership reads as "filed," readiness as the single green emphasis, absence (terminal) as a value step down rather than a warning color. Recorded pairs from the app's own `CONTRAST.md` (ground pairs): text 13.17:1, text-soft 8.91:1, muted 6.47:1, link 7.17:1. Pairs on surface and on tint are Ada's to compute in her pass (§9) — no pair in this design was chosen by eye against an unmeasured ground: every quiet text step above already ships on surface or tint somewhere in the account/listing system (muted on surface in `ListingRow`; accent-strong on tint in `.badge-in-stock` / chip-active).

---

## 8. Type — every text value (Thea applied)

Faces: **Fraunces** = display/headings only. **Newsreader** = shell body/prose (inherited — listed where a line renders in it so the build does not "fix" it into sans). **Source Sans 3** = the UI layer. All sizes are shipped scale steps; no new size is introduced. Tracking is 0 everywhere except the shell heading rule (−0.01em, inherited by Fraunces headings) — no letterspaced labels are introduced; no uppercase text is introduced anywhere in the wishlist (the shipped `.eyebrow` is not used).

| Element | Face | Size | Weight | Line-height | Case | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Save button label | Source Sans 3 | 1rem | 600 | 1.5 | sentence | `.btn` verbatim |
| Save summary line | Source Sans 3 | 0.875rem | 400 | 1.25rem | sentence | reserved box, §1.3 |
| Picker title | Fraunces | 1.25rem | 600 | 1.2 | sentence | sheet head |
| Picker row name | Source Sans 3 | 1rem | 600 | 1.375 | sentence | button rule |
| Picker row count | Source Sans 3 | 0.875rem | 400 | 1.25rem | sentence | muted; tabular-nums, updates in place (Gate fix Q-6, 2026-12-02) |
| Picker state word | Source Sans 3 | 0.875rem | 600 | 1.25rem | sentence | fixed slot, §2.3 |
| Picker teaching line (zero-lists) | Source Sans 3 | 1rem | 400 | 1.5 | sentence | text-soft |
| Field label | Source Sans 3 | 0.875rem | 600 | inherited | sentence | `.form-label` |
| Field text / placeholder | Source Sans 3 | 1rem | 400 | inherited | as typed | `.field` |
| Field hint / error | Source Sans 3 | 0.875rem | 400 | 1.25rem (error) | sentence | shipped field dress |
| Index page H1 | Fraunces | 1.875rem | 600 | 1.2 | sentence | `.page-title` (accent-strong) |
| Index card name | Fraunces | 1.25rem | 600 | 1.2 | sentence | |
| Index card counts | Source Sans 3 | 0.875rem | 400 (ready: 600) | 1.25rem | sentence | §3.2 emphasis rule |
| Index teaching line | Newsreader | 1.0625rem | 400 | 1.6 | sentence | shell body |
| Account section heading | Fraunces | 1.5rem | 600 | 1.2 | sentence | `.section-heading` |
| Account intro line | Newsreader | 0.875rem | 400 | 1.6 (inherited) | sentence | `.form-muted` as shipped |
| Account row name | Newsreader | 1.0625rem (inherited) | 600 | 1.6 (inherited) | sentence | `.alerts-name` as shipped |
| Account row counts | Newsreader | 0.875rem | 400 (ready: 600) | inherited | sentence | `.alert-status` dress |
| List page H1 | Fraunces | 1.875rem | 600 | 1.2 | sentence | `.page-title` |
| List summary line | Source Sans 3 | 0.8125rem | 600 | inherited (1.6 → 1.3rem) | sentence | `.listing-summary` + tabular-nums |
| Removal notice text | Source Sans 3 | 0.875rem | 500 | 1.25rem | sentence | anchored notice, §5.1 (Gate fix Q-1, 2026-12-02) |
| Ordering line | Source Sans 3 | 0.875rem | 400 | 1.25rem | sentence | heading block, §5.1 (Gate fix Q-4, 2026-12-02) |
| Honesty line | Newsreader | 0.9375rem | 400 | 1.45 | sentence | `.honesty-line`, ≤ 34ch |
| Group name (`<h2>`) | Fraunces | 1.25rem | 600 | 1.2 | sentence | heading link, §5.3 |
| Crop / Latin lines | Source Sans 3 / Newsreader italic (`<i>`) | 0.875rem | 400 | 1.25rem | sentence; Latin italic | card lines' values |
| Terminal statement | Source Sans 3 | 0.875rem | 400 | 1.25rem | sentence | muted |
| Zero-seller sentence | Newsreader | 1.0625rem (inherited) | 400 | 1.6 | sentence | `.zero-seller-copy` |
| Delete consequence text | Newsreader | 1.0625rem | 400 | 1.6 | sentence | dialog body |
| Buttons (Rename / Remove / Undo / submits / Cancel / Delete) | Source Sans 3 | 1rem | 600 | 1.5 | sentence | `.btn` verbatim, all of them |

Thea's rules as applied: hierarchy by size + weight + spacing before color (three Fraunces levels — 1.875 / 1.5 / 1.25 — each a shipped step, never within a point of its neighbor); body/UI text never below 0.8125rem and that step used once (the shipped summary line); lining figures in the UI face for all counts, tabular in the lines that update in place (the list-page summary and, Gate fix Q-6, 2026-12-02, the picker row count); no faux anything (Source Sans 3 ships true 400/600/700; Fraunces variable 400–700 — the 600s above are real); every container holding text uses min-height or auto height, never a fixed height, so 200% resize and the 1.4.12 spacing overrides grow boxes instead of clipping them (the §1.3 reserved box and the §5.1 anchored notice's 2.75rem floor are min-heights for exactly this reason — Gate fix Q-1, 2026-12-02: the notice's min-height is a floor on a notice that exists, not a reserved blank box in the heading block).

---

## 9. State matrix and the floor inputs this design hands Ada

Every interactive element above ships these states; values not repeated here are §1–§5's:

- **Hover:** pointer-fine only, per the shipped `@media (hover: hover) and (pointer: fine)` pattern — `.btn-secondary:hover` tint; card border step; heading-link underline; picker row tint (neutral rows only). No hover state changes geometry.
- **Focus-visible:** global ring (3px `--sys-color-focus`, 2px offset) on every control. Clearance owed: picker panel body padding (1.25rem) and row padding keep every ring inside the panel at every scroll position; the sticky head/footer grounds are opaque surface, so a ring never sits over scrolled rows; the list page's controls sit in open page flow with the shell's `scroll-padding-bottom` keeping them clear of the tab bar (shipped).
- **Pressed/active:** dress applies in the same frame as the tap (no transition delay beyond the shipped 160ms color ease); picker toggles are optimistic per SPEC §8.4 — a revert returns the row to its prior dress and lands the `.field-error`-dress failure line in the picker body (§2.2), never a panel repaint.
- **Disabled:** no wishlist control uses a disabled state (Save stays tappable on a failed read, SPEC §8.3; submits follow the account forms' busy pattern — `aria-busy` on the form, dress unchanged, per the shipped `.btn-primary:disabled` note: grounds and colors hold, no opacity reduction). If the build disables a submit while busy, it uses the shipped forms' behavior exactly, not a new dim.
- **Forced colors:** all state here is carried by text + border + ground steps that map to system colors through the shipped patterns (chip-active and field dresses already survive forced-colors in the shipped app; the rail and ThemeArt follow the shipped image treatment). The check glyph and bookmark are `currentColor` strokes — they take the button's forced color. Nothing in this design is a background-image or a box-shadow carrying meaning.
- **For Ada's computations:** the new pairs this design introduces are — accent-strong on accent-tint (saved button, pressed rows, ready segments on cards sit on surface — ready segments are accent-strong on surface, the `.badge-in-stock` pair family), text-muted on accent-tint (pressed-row count line), text-soft on `--sys-color-bg` (save summary — recorded 8.91:1 in `CONTRAST.md`), accent-ink on surface (error lines — shipped pair). Flagged for her pass, not ruled here.

---

## 10. New tokens, new glyphs, new patterns — the explicit list

1. **New design tokens: none.** Every color, size, radius, and spacing value above resolves to a shipped `--sys-*` / `--comp-*` token, a shipped class, or the app's spacing ladder. Nothing is proposed, provisional or otherwise.
2. **New glyphs (icons family, not tokens):** `BookmarkIcon` (§1.2) and the picker check (§2.3) — both drawn to `icons.tsx`'s standing discipline (24 grid, 20 live area, stroke 1.8, currentColor, no fill). They enter the icon file, not the token mirror.
3. **New pattern:** static skeleton blocks (§6) — the app's first skeleton pattern, built from bg-deep + shipped radii only. Recorded as a pattern introduction for Quinn's gate, not smuggled in as an existing convention.
4. **New classes** the build will need (wishlist-scoped names mirroring the classes they extend — e.g. the picker panel beside `.admin-sheet`, the lists grid beside `.alerts-list`) are implementation of the values above, not new values. Any class the build writes must resolve every property to this document; a property it cannot resolve is a defect in this document (§12), and the build flags it back rather than improvising.

---

## 11. Refinements and pushback — the record

1. **Picker row dress (refinement of Nadia's §11.1 recommendation — seat: Mina, recorded for Nadia).** Nadia recommended the picker rows reuse the account surfaces' row/button vocabulary *rather than inventing a toggle language*. Followed in anatomy (`.alerts-list`/`.alerts-row` layout, hairlines, padding) — but the account surfaces contain no whole-row toggle: their rows pair a link with a separate `.btn-secondary`, and a picker row *is* the toggle (SPEC §6.1). Its state dress therefore comes from the app's only existing pressed language, `.chip-filter[aria-pressed="true"]`'s `--comp-chip-active-*` set. No toggle language was invented; two existing vocabularies were composed, each where it is strong. If Nadia reads §6.1's rows as needing a literal button-per-row instead, the anatomy survives the change (the button is already the row's full surface) — only the container dress moves.
2. **The picker's View link (discrepancy inside SPEC — seat: Nadia).** F-6/§4.1 mention a "view list" link on a saved picker row; §6.1's normative contents list does not include one. This design satisfies both without breaking §6.1's anatomy: a reserved 52px View slot inside the row container, sibling to (never nested in) the toggle button, populated only when the variety is in that list (§2.3). If Nadia rules §6.1 exhaustive, the link is deleted and the reserved slot stays — no geometry changes either way.
3. **List-page centering (Nadia's §7.4 followed, divergence noted — seat: Nadia).** The variety page's 48rem sections sit at the shell's left edge; §7.4 rules the list page's column *centered*. Followed as ruled (`margin-inline: auto`). Flagged only so the gate does not mistake the divergence for drift.
4. **Delete dress (precedent followed over the obvious invention — seats: Iris/Mina, recorded).** No red/danger button was designed for list deletion, although `--sys-color-danger` exists: in the shipped public app it is unused (admin banners only), and the account system's own destructive flow rests quiet (`.btn-secondary`) and confirms in `.btn-primary`. This design mirrors that exactly (§5.6). If Iris wants red admitted as the destructive signal on public surfaces, that is a palette-semantics ruling for her seat at the gate — it would change §5.6's two values and the account precedent with them, so it is not made unilaterally here.
5. **Elena's bands, fixed (no pushback).** Rail: 112×56 phone (mid-band of her 96–128), 128×64 at ≥768, 144×72 only at ≥1024 (her cap). Her squeeze order (Remove → name → crop/Latin → rail) is implemented as §5.3's reflow. The no-lists art is placed at the family's exact shipped presentation; the compact and picker forms carry none, as she ruled.
6. **Priya's `ready_count` (no pushback).** It appears in both compositions she named — index cards (§3.2) and the account section (§4.2) — with one shared emphasis rule so the two surfaces can never teach different readings of the same number.

---

## 12. Values the build must not improvise

Anything below that the build finds underspecified is a defect in this document to flag back to this seat — not a build choice:

1. The Save block's total reserved height (72px at 100% text) and its two-line anatomy — button over summary line, never side-by-side, never a badge.
2. The bookmark glyph: outline in both states, 20px, stroke 1.8 — no filled "saved" variant, no heart, no star.
3. Saved/pressed dress = the `--comp-chip-active-*` token set, on the Save button and picker rows alike — no other green, no opacity variant.
4. Picker geometry: 560px cap, 90dvh, 12px radii, 768px presentation switch, 1.25rem body padding, sticky head and sticky create footer, 36×4px drag handle (phone only), the Sheet's `×` close at 44×44.
5. Picker row: 64px min-height, hairline-separated list (no gaps, no per-row cards), fixed 20px check slot and fixed 52px View slot — both rendered empty when unused.
6. Create form: `.field` + `.btn-secondary` submit in all three homes (picker footer, index block, no-lists state) — identical values, no primary submit anywhere for create/rename.
7. Index grid: 1 / 2 / 3 columns at <768 / ≥768 / ≥1024, gap 1rem, whole-card links, no per-card actions, counts-line emphasis rule (§3.2) exactly.
8. The no-lists art: `empty-no-sellers`, height 220px, `.art-frame`, centered — and no art in the account compact form, the picker zero-lists state, or the empty-list state.
9. Account section: Alerts-mirrored bare section, `.alerts-list` row dress, name link at min-height 44px, chevron trailing, view-all as a text link, max three rows.
10. List page: 48rem centered column; heading rhythm of §5.1 (tabular-nums summary, the Gate fix Q-4, 2026-12-02 ordering line under it, honesty line last — and **no status region in the heading block**, Gate fix Q-1, 2026-12-02); the anchored removal notice in the group flow at §5.1's dress and geometry, taking the removed group's own slot (first/middle: immediately before the next group's heading in flow and tab order; last group: the notice itself is the `tabindex="-1"` focus landing; only group: between the heading block and the §5.7 empty-list body); 2rem group gap everywhere including across section boundaries, above terminal groups, and around the anchored notice; listing bodies = shipped `ListingRow` with zero property changes.
11. Rail: 112×56 / 128×64 / 144×72 by breakpoint, radius 8px, `--sys-color-bg` ground (bg-deep for tiers 3–4), `object-contain`, outside the `<h2>` link, top-aligned, absent on terminal groups and under Elena's squeeze rule — and present in the skeleton at identical size.
12. Remove, Rename, Undo, join: `.btn btn-secondary` verbatim in every instance. Delete: quiet `.btn-secondary` at the foot (3rem step, hairline, 1.5rem padding) and `.btn-primary` only inside its confirmation, beside a `.btn-secondary` Cancel.
13. Skeletons: static bg-deep blocks at §6's derived geometry — 6 index cards, 3 list groups — no animation, no other ground color.
14. Type: the §8 table — no size, weight, face, or case outside it; no uppercase, no letterspacing, no italic except the Latin line's shipped `<i>`.
15. `VarietyCard` in both contexts: untouched (WL-4). No wishlist property reaches into `ListingRow`, `AvailabilityBadge`, or the `/go/` pill.

---

## Verification performed for this pass

- Structure checked against SPEC §§4–8: no route, flow, order, or content decision in this document alters Nadia's — §11 records the two places her text needed interpretation.
- Every color named as its token from `tokens.css` on `origin/main`; every reused class read from its shipped CSS (`shell.css`, `templates.css`, `forms.css`, `variety.css`, `admin.css`) — values above are quoted from those files, not from memory of them.
- Squint/grayscale reasoning run per surface (§1.4, §2.3, §7): hierarchy on every wishlist surface is carried by Fraunces size steps, the 2rem/1rem/0.75rem spacing steps, and ground/border value steps before any hue.
- Geometry arithmetic checked at 390px (Save block 72px; picker row 64px floor; group header 112px rail-governed; index cell 358px) and at 1280px (index cell ≈ 357px at 3 columns; list column 48rem centered).
- Deliberately left unchecked (named, per this seat's handoff rule): live rendered measurement (this is a design pass — Quinn's gate drives the build), contrast computation for the surface/tint pairs (Ada's §11.3 pass), final copy in every C-slot (Wren's §11.2 pass).

*— Mina, UI Design. Playbooks applied: `specialist_ui_design/SKILL.md` (this seat), `specialist_color_theory/SKILL.md` (Iris — feeling/color choices, marked [Iris] where her standards changed a value), `specialist_typography/SKILL.md` (Thea — §8 in full). Ground truth: `origin/main` via `git show` as listed in the header. No code was written or changed; this file is the deliverable and is intentionally uncommitted — the coordinator handles records.*

---

## Nadia rulings on §11 items (2026-12-02 — Nadia, UX Design; final for the design)

1. **Picker row vocabulary (§11 item 1) — Mina's composition is accepted as designed (§2.3 stands).** Reasoning: SPEC §6.1 makes the whole row itself the `aria-pressed` toggle, a form the account surfaces contain no dress for, so composing the Alerts-row anatomy with the chip family's existing pressed token set reuses two shipped vocabularies and invents no toggle language — §11.1's intent is met.
2. **Picker "View list" link (§11 item 2) — the View slot stands; SPEC §6.1 is amended by this ruling to include it.** Reasoning: F-6 (§3.7) and §4.1 both name the picker's view-list link as a door to the list, so §6.1's contents list was incomplete rather than exhaustive, and Mina's fixed 52px slot — sibling to, never nested in, the toggle button, populated only on in-list rows — satisfies both texts with zero geometry change. Amended §6.1 contents, top to bottom: heading, list rows (each row: the whole-row toggle plus, when the variety is in that list, its View link in the reserved slot), create footer, close control.

*— Nadia, UX Design.*
