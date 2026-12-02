# Accessibility rulings — Seed Directory wishlist (Ada, accessibility — SPEC §11.3)

**Seat:** Ada, Accessibility. **Status:** Final floor rulings for the design set — binding on the build, no sign-off checkpoint, nothing escalated (Dustin's 2026-12-02 process rule). Quinn's design gate runs on the completed set next; §6 below is my input to its build gate.
**Floor:** WCAG 2.2 AA, criterion by criterion. Text ≥ 4.5:1 (≥ 3:1 large text only); non-text — component boundaries, states, focus — ≥ 3:1 (1.4.11); no meaning by color alone (1.4.1); targets ≥ 44×44px on this design (SPEC §11.3(f) sets the house target above the 2.5.8 AA minimum of 24×24); reflow at 320 CSS px and 200% text resize with no loss (1.4.10 / 1.4.4); text-spacing overrides survive (1.4.12). **No ruling here claims certification** — these are design-stage measurements and mechanics; certification is a specialist firm testing with assistive technology, and nothing in this file says otherwise.
**Inputs read in full:** SPEC.md (§11.3 floors (a)–(i) are my slot; flows §3, picker §6.1, §3.6 exception, states §8, titles §9), UI-DESIGN.md (Mina, incl. Nadia's appended rulings), COPY.md (Wren, incl. the four recorded compromises), ART-RULING.md (Elena), DATA-RULINGS.md (Priya), COLOR-RULING.md (Iris).
**Ground truth:** `origin/main` via `git show` — `tokens.css` (all values below), `CONTRAST.md`, `shell.css` (`:focus-visible` is a real 3px **outline**, not a shadow — this matters in §3(i)), `ListingRow.tsx` (seller name is `<h3>`; status = aria-hidden dot + word + checked date; `/go/` pill carries sr-only "Shop at {seller} (opens in a new tab)"), `AccountPanel.tsx` (section order, `role="status"` message discipline, sr-only " for {variety name}" pattern), admin `Sheet.tsx` (Escape + initial focus, **no focus trap** — see (a), ruling A2).
**Method for §2:** every ratio computed by me from the shipped hex values using the WCAG relative-luminance formula, recorded unrounded to 2dp in the table (full-precision values were checked before rounding for display; no pass depends on rounding — the nearest pass is 5.09, the one failure is 4.44 and is inherited, §2.3).

---

## 1. The §11.3 floors (a)–(i) — binding values and confirmations

### (a) Picker — dialog semantics, trap, focus

- **A1 — Semantics.** `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing at the C-7 heading ("Save {varietyName}") — **not** the admin Sheet's `aria-label` pattern: the heading is visible text and must be the label, so the announced name and the visible name are the same string. The heading carries `id`, not focus duties alone (A3).
- **A2 — Focus trap is required, and the shipped Sheet does not provide one.** `Sheet.tsx` implements Escape + initial focus only; Tab can walk out of it into the page behind. The picker (and the delete confirmation, §1(c)) must add a true trap: Tab / Shift+Tab cycle inside the panel, the background is inert while open, and page scroll is locked. This is a build requirement, not an assumption the build may inherit from the Sheet family. (2.1.2 No Keyboard Trap's converse — a modal must contain focus; 2.4.3 Focus Order.)
- **A3 — Initial focus.** Normal state: focus lands on the **heading** (`<h2 tabindex="-1">`), so the context (act + variety) is announced before any row. Zero-lists state: focus lands on the **create field** (SPEC §6.1/§8.2, confirmed — the field is the state's only act, and its label "Name your list" announces the task). Delete confirmation: focus lands on **Cancel** (SPEC §6.4 — this overrides A3's heading rule for that dialog, deliberately).
- **A4 — Dismissal and return.** Escape, scrim tap, close control, and swipe-down (phone) all dismiss; every dismissal path **returns focus to the Save control** on the variety page (to the Delete button for the confirmation). No dismissal path may leave focus on `<body>` or on a removed node. Toggles already applied stay applied (SPEC §3.2 step 5) — dismissal is never a cancel.
- **A5 — Row toggles.** Each row's toggle is a `<button aria-pressed>` whose accessible name is its full visible text (list name + count + state word — Mina §2.3 keeps all three inside the button). `aria-pressed` carries the state programmatically; the state word ("Saved" / "Add", C-7) and the check glyph carry it visibly; the tint dress is the third, redundant channel. The **View link is a sibling, never nested** (Nadia's appended ruling — confirmed floor-clean: two distinct targets, two distinct names, "View {list name}" per (h)).
- **A6 — Focus not obscured inside the sheet.** The panel scrolls internally (§1(g)); sticky head and footer are opaque bands that a focused row can slide under. Binding: the scroll container carries `scroll-padding-top` ≥ head height and `scroll-padding-bottom` ≥ footer height, so focus-reveal scrolling always lands the focused row fully clear of both bands (2.4.11 Focus Not Obscured — Minimum).

### (b) Announcements — what announces, once, in which region

This is the one place I **correct the set's mechanics** (Mina §1.3 designates the visible summary line as the live region; SPEC §7.1 item 2 designates the list-page summary line likewise). A visible line whose text is the C-2/C-14 summary cannot also speak the C-12 twins without either announcing the wrong string or visibly changing text it shouldn't. Binding mechanics, replacing those two designations (the visible lines themselves are unchanged):

- **B1 — Variety page.** The C-2 summary line is **plain text, not a live region**. Announcements ride a **visually hidden, persistent** `aria-live="polite" aria-atomic="true"` region mounted with the Save control, present in the DOM before any change, never remounted. On each picker toggle it speaks exactly one C-12 twin — "{varietyName} saved in {list name}." / "{varietyName} removed from {list name}." — once, naming the list that changed (the C-2 count form cannot do this, which is why it is not the announcement). Created-from-picker announces the *saved in* twin once (Wren's ruling, confirmed: one act, one announcement).
- **B2 — Inside the open picker**, the B1 region sits behind an `aria-modal` dialog and cannot be relied on to speak. The picker therefore carries **its own** visually hidden persistent polite region inside the panel, speaking the same C-12 twin on each toggle. The focused toggle's `aria-pressed` change is natively announced as well — that is the control's own state reporting, not a second announcement, and the build must not add a third (no `role="alert"`, no toast). On close, **nothing re-announces**: the summary line updates silently.
- **B3 — List page.** *(Gate fix Q-1, 2026-12-02 — announcer assignment restated to follow Nadia's anchored placement, SPEC §3.6 + §7.1 item 6.)* Exactly one announcing region for removals: the **anchored removal notice** is the list page's removal announcer, at its anchored position — it takes the removed group's own place in the group flow (SPEC §3.6), it is **not** in the heading block, and the heading block carries no remove/Undo status and no reserved status space. The notice is `role="status"` (polite, atomic); on each removal it is inserted at the removed group's position with its complete C-12 removal twin text in a single update (never mounted empty and filled in steps, never a moved-and-retexted reuse of a previous notice — a second removal creates the notice fresh at the new position), and it speaks that twin **once per removal**. Per SPEC §3.6's amended announcement rule, the twin states that **Undo is available and where it is** — at the removed variety's own place in the list. The Undo button inside the notice is a normal focusable control, not part of the announcement text. The **summary line is plain text, not a live region** (superseding SPEC §7.1 item 2's parenthetical): its count change is silent, and the counts remain readable in place. One deliberate change = one announcement (the house dynamic discipline, SPEC §11.3(b) as drafted, is met by this assignment and by no other in the set).
- **B4 — Lists index after delete-and-navigate.** The index status region (Mina §5.6, reserved 2.75rem) is the same pattern: persistent `role="status"`, speaking "“{list name}” deleted." (C-12) once on landing.
- **B5 — Nothing else announces.** Rename success, create success on the index, and join-from-list-page do not use a live region: rename's result is the heading the visitor is looking at (focus rule in (c)); index creation moves focus to the new card (c); join replaces the button with the C-10 line in place. Load/action failures are **not** live-region announcements — they render in place beside their control per SPEC §8.4, and where the failing control keeps focus (picker toggle revert, field errors) they must be programmatically associated (`aria-describedby` to the error line; field errors also `aria-invalid="true"`), so the failure is announced in context when the control is next read. The list-page summary's `aria-atomic` live designation in SPEC §7.1 is the only text in the set that conflicts with B1–B5; it is resolved as above and recorded here so the gate does not flag the build for following this ruling over §7.1's parenthesis.

### (c) Focus landing — removal, deletion, and the management acts

- **C-a — Group removal (SPEC §3.6 exception, confirmed and pinned).** *(Gate fix Q-1, 2026-12-02 — rationale corrected and focus rules amended to Nadia's anchored placement, SPEC §3.6 + §7.1 item 6. My original rationale for this rule is **withdrawn**: I described the heading-block Undo as "one Shift+Tab / a short navigation away," and Quinn's F-5 drive killed that claim — it held only for the first group (and, via the `<h1>` landing, the last); for a removal below the first screenful of a working list, the heading-block status region was several screenfuls away, and reaching it by keyboard meant tabbing backward through every earlier group's links, Remove buttons, and shop pills. A reversibility bargain the remover cannot see or reach at the point of the act is not reversibility, so the placement, not the landing logic, is what changes: the status/Undo is now the **anchored removal notice** (B3), taking the removed group's own place in the group flow.)* After a group is removed:
  - **First or middle group:** focus lands on the **next group's `<h2>`** (`tabindex="-1"`) — the work queue advances, as before. The anchored notice sits **immediately before that heading in reading and tab order**, directly above the landed heading in the same screenful, so **Undo is one Shift+Tab from the focus landing**.
  - **Last group (other groups remain):** focus lands on the **anchored notice itself** (`tabindex="-1"`, on the notice container — **not** on the Undo button), at the position the visitor was already working. **Undo is the next tab stop (one Tab)** from that landing. **Ruling on the exception — ACCEPTED, as a bounded exception** to my standing rule that focus never lands on the status region: that rule was written against a status region at the page top, where landing on it yanks a keyboard user away from their place in the queue; the anchored notice is at the act's own position, so the harm the rule exists to prevent does not occur, and the alternative landing (the list `<h1>`) would scroll the visitor away from the notice at the foot and strand Undo exactly as Q-1 found. The exception holds **only** under all of these conditions: (i) it applies solely to this landing — last-group removal with other groups remaining — and creates no precedent for landing focus on any other status region or on the heading-block regions, which remain never-landing zones; (ii) the landing is on the notice container, so its removal text is read in context before the control — never directly on Undo, which would put an irreversible-feeling commit under a user's first keystroke and announce a button with no context; (iii) Undo is exactly one Tab from the landing and the notice, Undo included, is visible in the current screenful at the landing — if a build cannot keep both true, the placement fails this floor and returns, it does not improvise a different landing; (iv) the notice's own focus indicator meets the focus-visibility condition below.
  - **Only group (list now empty):** focus lands on the **list `<h1>`** (`tabindex="-1"`); the page has collapsed to heading block + anchored notice + the §8.2 empty-list body, so the notice sits **directly below the heading in the same screenful** and Undo is in view at the landing.
  - **Undo** returns the group at its §7.2 position and lands focus on the **restored group's `<h2>`** (`tabindex="-1"`), in all three cases.
  - **New floor conditions created by the anchored placement — ruled here, binding on the build (Gate fix Q-1, 2026-12-02):** (1) *Focus visibility on the notice landing (2.4.7 / 2.4.11 / 1.4.11):* when the notice container receives programmatic focus in the last-group case, it shows the shipped global indicator — the 3px outline at `--sys-color-focus` (≥ 3:1 on every wishlist ground, §2.2) — with no `outline: none` or equivalent suppression for `tabindex="-1"` containers, no clipping by the group-flow spacing around it, and the landing scroll position keeps the focused notice fully unobscured in view. (2) *Target size (house 44px, §1(f)):* the notice's Undo is the `.btn` control already measured in (f) at 44px min-height — a compact text-link Undo inside the notice would fail this floor; the notice grows to contain the full-size button. (3) *Reflow of the in-flow notice (1.4.10 / 1.4.4 / 1.4.12):* the notice is a normal in-flow block at the group column's full measure — no fixed height (G3 applies: min-height or auto only), its text wraps and the Undo button wraps below the text when the measure requires it, and at **320 CSS px** and at **200% text** (with the 1.4.12 spacing overrides applied) it renders with no horizontal scroll, no clipping, and no overlap — at 320px it simply takes the name-only group measure G1 already rules, since it carries no rail. Its insertion occupies the space the removed group vacated, so groups below move up into that space rather than being pushed by an added overlay; nothing about the notice is sticky, fixed, or overlaid, so it can never obscure the focus landing that follows it (first/middle) or be obscured itself (last group).
- **C-b — List deletion.** Confirming delete navigates to `/account/lists`; on landing, focus moves to the **index `<h1>`** (`tabindex="-1"`) — the SPA route-change rule, not the shell's main-landmark default — and B4's region speaks the deletion twin. A silent route change that leaves focus on `<body>` fails this floor.
- **C-c — Rename.** Save success: the field unmounts; focus lands on the restored **Rename button**. Cancel: focus lands on the Rename button. Failure: focus **stays in the field**, value preserved, error associated per B5.
- **C-d — Create.** From the picker: focus moves to the **new row's toggle button** (the object just created, already in its pressed state — its name and `aria-pressed="true"` announce the completed act). On the index / no-lists state: focus moves to the **new card's link**. In both cases the field's job is done and keeping focus on a cleared field would announce nothing.

### (d) Heading order — confirmed, with the account insertion pinned

- **Account panel (`/account`).** `<h1>` = account title (shipped). Sections are `<h2>` in shipped order — Finish profile (when present) → Alerts → **Your wishlists (new, immediately after Alerts, per SPEC §4.3 — confirmed: no level skip, adjacency preserved)** → Email → Texts → Alert preferences → Your details → Session. The section wrapper uses `aria-labelledby` to its `<h2 id>` exactly as the Alerts section ships. List names inside the section are **links, not headings** (Mina §4.2 `.alerts-name` dress — confirmed); the ready-count emphasis inside them creates no heading.
- **Lists index.** `<h1>` "Your wishlists" (C-4). Card names are **link text, not headings** (Mina §3.2 whole-card `<a>` — confirmed; a card name styled in Fraunces is not a heading and must not be marked as one). No `<h2>` exists on this page and none is needed.
- **List page.** `<h1>` = list name → per group `<h2>` = variety name → per listing `<h3>` = seller name. The `<h3>` is **already what `ListingRow` ships** — the reuse is heading-correct with zero modification, which is a further argument for §7.3's reuse ruling. Terminal groups keep their `<h2>` (name as text, not a link — heading level unchanged). The honesty line, summary line, and status region are never headings.
- **Picker / delete dialog.** The dialog title is `<h2>` under the page's `<h1>` (variety name / list name respectively) — correct nesting for a modal layered on the page.
- **Document titles (§9 tension — ruled).** SPEC §9 keeps the visitor's list name **out** of the document title (body only); Wren's set follows it. **Ruled: no floor conflict — the privacy call stands.** A generic title ("Your wishlists" for both lists routes) costs a screen-reader user nothing they rely on: the `<h1>` — the heading they land on and navigate by — carries the list name in the body, announced on arrival via C-b/C-d focus landings. Title and `<h1>` are permitted to differ; no criterion requires them to match. The build must not "helpfully" restore the list name to the title, and Quinn's WL-11 already tests that it doesn't.

### (e) Color never carries meaning alone — confirmed across the set

- Stock state: inherited from `ListingRow` — dot (aria-hidden) + availability **word** + "· Checked {date}" — three channels, the word being text. Readiness (§7.2 section order) is **not** a carrier: every listing prints its own word inside its group (SPEC §11.3(e) as drafted — verified true of the design).
- Picker membership: state word + check glyph + `aria-pressed` + tint (four channels; tint is the weakest and the only expendable one).
- Saved state on the variety page: C-2 summary **text** + dress step (text carries it; dress is redundant).
- Ready count emphasis (index card, account row, list summary): weight step + accent-strong color + the words "ready to order" themselves (text carries it).
- Terminal state: stepped-down name color + **missing rail** + C-17 statement text (text carries it).
- Sold-out dress inside groups: card ground step + petal status **word** + outline `/go/` pill (word carries it).
- Delete: no color signal at any point (COLOR-RULING — §2.4 below); the consequence is carried by the confirmation's words and Cancel's initial focus. Confirmed floor-clean: nothing about the delete flow asks color to mean anything.
- **No new meaning is assigned to any hue by this design**, so the pre-existing petal overload in my opening case file (sold out / badge / required / tab) is neither worsened nor relied on here. Recorded, not reopened.

### (f) Targets — measured values, all ≥ 44px both axes

| Control | Size (per UI-DESIGN) | Verdict |
| --- | --- | --- |
| Save button | 44px tall (`.btn` min-height governs), content width ≥ label + glyph ≈ 150px | Pass |
| Picker row toggle | ≥ 64px tall, full row width | Pass |
| Picker **View** link | **52px slot × min-height 44px — binding condition:** the link box must fill its 52px slot width (`display:flex; width:100%` of the slot), not shrink to its ~32px text width. As literally specified ("inline-flex centered" in the slot) the box is ambiguous; filled, it measures 52×44. **Owner of the fix: Mina's value, build's implementation — the slot is reserved at 52px precisely so the link can fill it; a text-width link fails this floor.** | Pass, conditioned |
| Picker close (×) | 44×44px | Pass |
| Create field / submit | 44px min-height each; submit content width | Pass |
| Rename / Remove / Undo / Join / Retry | `.btn` verbatim, 44px min-height | Pass |
| Account row name link | min-height 44px, full main-column width (row ≈ 76px) | Pass |
| Index card | whole card, ≥ 80px tall | Pass |
| List-page back line | min-height 44px, content width | Pass |
| `/go/` pill, Report link (inherited) | shipped; pill 44px. Report link is shipped dress inside `ListingRow` — §7.3 forbids touching it; it is not a new target of this design and is not re-ruled here. | Inherited |

Focus clearance: the global ring is a 3px outline at 2px offset (real outline — survives everywhere, §3(i)). No wishlist container clips it (Mina §9's clearance accounting is accepted) **except** as provided in A6 for the sheet's sticky bands. The shell's shipped `scroll-padding-bottom` keeps page controls clear of the tab bar; the list page's delete zone sits 3rem above the page foot, inside normal flow — no sticky element on any wishlist surface other than the sheet's own bands can cover a focused control.

### (g) Reflow — 320px, 200% text, text-spacing overrides

- **G1 — The rail-drop yield is binding, with a hard trigger.** Elena note 6 / Mina §5.3: at **320 CSS px the rail does not render** — full stop, not "if the header feels tight." At 390px the rail renders (Elena's gate check 4). Between 321–389px the build may keep the rail only while rail + name (untruncated, wrapping) + Remove at 44px all fit without horizontal scroll; the moment they cannot, the rail yields — never the name, never the target. At 200% text at any width, the same test applies with the enlarged text. (1.4.10.)
- **G2 — Picker internal scroll.** Panel is the scroll container (max-height 90dvh), head sticky-top, create footer sticky-bottom, both opaque with hairlines (Mina §2.5 — confirmed as the §11.3(g) mechanism). At 200% text the footer is reachable and unclipped at **every** scroll position, and A6's scroll-padding keeps focused rows clear of both bands. The dimmer never scrolls; no horizontal scrollbar at 320px (sheet is full-width, body padding leaves 280px content, create row wraps field-over-submit per Mina §2.4 — confirmed workable at that measure).
- **G3 — No fixed heights anywhere.** Every text container in the set is min-height or auto (Mina §8, Thea's rule — verified across §§1.3, 2.3, 5.1: the two reserved boxes are min-heights). The 1.4.12 spacing overrides (line-height 1.5×, paragraph 2×, letter 0.12em, word 0.16em) therefore grow boxes instead of clipping them. **One binding prohibition that follows: no `line-clamp`, no truncation, no `text-overflow: ellipsis` on any list name, variety name, or summary text, anywhere in this design.** Mina's picker-row wording ("wraps to two lines before it would crowd the state cluster") is ruled to mean *wraps, and the row grows* — a two-line clamp on a 60-character list name would clip content under 1.4.12 and hide the very name the toggle announces. Owner if the build reads it otherwise: Mina (clarify) / build (implement wrap-only).
- **G4 — Long unbroken names.** A 60-character name may be one unbroken string. List names in the `<h1>`, picker rows, index cards, and account rows must carry `overflow-wrap: anywhere` (or equivalent) so no name can force horizontal scroll at 320px. (Not specified in UI-DESIGN; this is a floor value I am setting, smallest possible — one property on name-bearing elements.)
- **G5 — Index and list page at 320px.** Index: one column (Mina §3.3), cards wrap names freely, grid gap holds. List page: one column at 48rem cap collapses to viewport; group headers go name-only per G1; listing cards are shipped and already reflow. Desktop measures (§7.4 one-column ruling) introduce no second reflow risk.
- **G6 — C-2's long-name wrap (Wren compromise 1) — ruled PASS.** A near-60-character list name wraps the summary line to two lines inside its min-height box: growth, not clipping, overlap, or scroll (Mina §1.3's box is min-height by construction). This satisfies 1.4.4/1.4.10/1.4.12. The gate eyeballs the case (Wren's note) as a visual check, not a floor question.

### (h) Screen-reader names — every control's announced name matches its visible label

- **Remove**: visible "Remove" + sr-only " {varietyName} from this list" → announced "Remove {varietyName} from this list" (C-11). Label-in-name satisfied (2.5.3): the visible word is the announced name's first word. Confirmed — this is the shipped Alerts pattern extended, correctly.
- **View** (picker): visible "View" + sr-only " {list name}" → "View {list name}". Pass, same basis.
- **Save**: "Save to a list" in both states (C-1) — the state lives in the summary line and B1's announcements, never in a changing button name. A button whose name changed with state would fail consistency; this one doesn't. Pass.
- **Picker toggles**: announced name = list name + count + state word, with `aria-pressed` state (A5). One caution ruled here: the state word "Add" is an imperative, not a state — acceptable **because** `aria-pressed="false"` carries the state programmatically and "Saved"/check carry it when true; the pair (word + pressed) is unambiguous in context. No change to Wren's words.
- **Rail images — alt ruled for this placement.** Elena note 1 imports the unified card's per-tier alt rule. In **this** header the rail sits immediately beside the `<h2>` that names the same variety, and is not a link: a plate alt repeating the variety name would make a screen reader speak the name twice per group, thirty times down a queue. **Binding for the list-page rail only: `alt=""` (decorative) at every tier.** The card surfaces keep their own rule untouched. (This refines Elena note 1's import for this placement; her ruling's substance — tiers, wholeness, geometry — is unaffected.)
- **ThemeArt** in the no-lists state: `alt=""` shipped discipline — confirmed (the teaching line carries the meaning in text).
- **Skeleton regions**: skeleton blocks are `aria-hidden`; their container carries `aria-busy="true"` **and a visually hidden text equivalent** ("Loading your lists…" / "Loading this list…" — wording to Wren's pattern if she wants it, the requirement is mine): in forced-colors the blocks vanish (§3(i)) and without a text equivalent the loading state would be a silent blank to exactly the users who wait longest. When data lands, `aria-busy` clears and content replaces the skeleton in the same region — no live announcement of arrival is required (the content is simply there, at the focus position the page already holds).
- **`/go/` pill**: shipped sr-only "Shop at {seller} (opens in a new tab)" — pass, inherited whole.
- **Dialog close**: `aria-label="Close"` (Sheet dress) — visible "×" is a symbol, not a label; 2.5.3 is satisfied because there is no visible text label to match. Pass.

### (i) Forced-colors survival — specifics

The shipped focus indicator is a real `outline` (shell.css) — outlines survive forced-colors; box-shadows do not, and **no state in this design is carried by a shadow** (Mina §9 — verified: card shadows are elevation only). Binding specifics:

- **Picker toggle / Save saved dress.** The tint ground (`--sys-color-accent-tint`) is stripped in forced-colors, so the pressed/saved ground step **disappears**. What must survive, and does: the state word (text), the check glyph (`currentColor` stroke), the summary text, and `aria-pressed`. **Plus one binding addition**, because a sighted forced-colors user scanning the rows deserves the row-level distinction the tint gave everyone else: at `@media (forced-colors: active)`, a pressed picker row and the saved-state Save button take `outline: 2px solid Highlight; outline-offset: -2px` (row) / `2px` (button). One media block, system colors only — the smallest addition that restores the visual channel. Owner: build, to this ruling's values.
- **Sold-out dress.** Ground step stripped; the petal status **word** survives as text (its color is remapped, its wording isn't), the `/go/` pill's outline variant keeps a real border, and the card keeps its border. State survives on text alone if necessary. Pass.
- **Borders generally.** Hairlines (`--sys-color-border`, 1.43:1) are decorative and remapped like everything else; component boundaries that matter — buttons, fields, cards — all carry real 1px borders in shipped dress (border-strong 3.72:1, field border 4.12:1 in normal mode) and survive as borders in forced-colors. Pass.
- **Drag handle** (background-only, decorative, `aria-hidden`): vanishes in forced-colors. Acceptable — it signals nothing that swipe/Escape/close don't also offer. No fix.
- **Skeleton blocks** (bg-deep rectangles): vanish in forced-colors — handled by (h)'s text equivalent. Pass as conditioned there.
- **Rail / ThemeArt images**: real `<img>` elements are not stripped in forced-colors; plates remain visible. Tiers 3–4 devices drawn in `currentColor`/border survive by the shipped card treatment, which this design inherits unchanged.

---

## 2. Contrast verification — every new pairing the design introduces

Computed from shipped token values (WCAG relative luminance). Floors: normal text 4.5:1; non-text 3:1. **Every new pairing passes.** Details:

### 2.1 Text pairs

| Pair (foreground on ground) | Where | Ratio | Floor | Verdict |
| --- | --- | --- | --- | --- |
| `--sys-color-accent-strong` #1B4332 on `--sys-color-accent-tint` #e3ead8 | Save saved dress; pressed picker row name + state word; in-stock family dress | **8.98:1** | 4.5 | Pass |
| `--sys-color-text` #2E2A23 on tint #e3ead8 | Pressed-row content in text color | **11.57:1** | 4.5 | Pass |
| `--sys-color-text-muted` #595959 on tint #e3ead8 | Pressed-row count line (the pair Mina flagged for me) | **5.68:1** | 4.5 | Pass |
| `--sys-color-link` #1B5E37 on tint #e3ead8 | Picker View link on a pressed (in-list) row | **6.30:1** | 4.5 | Pass |
| `--sys-color-accent-strong` on `--sys-color-surface` #FFFDF6 | Ready-count segments (index card, account row); neutral Save text; Cancel/Delete-zone text | **10.89:1** | 4.5 | Pass |
| `--sys-color-accent-strong` on `--sys-color-bg` #F8F6EC | Ready segment in the list-page summary line | **10.23:1** | 4.5 | Pass |
| `--sys-color-text-soft` #4A4438 on bg #F8F6EC | Save summary line (C-2); list summary line | **8.91:1** | 4.5 | Pass (matches CONTRAST.md) |
| `--sys-color-text-soft` on surface | Index card counts line | **9.49:1** | 4.5 | Pass |
| `--sys-color-text-muted` on surface | Picker count line (unpressed), crop/Latin lines, intro lines | **6.88:1** | 4.5 | Pass |
| `--sys-color-text-muted` on bg | Honesty line, zero-seller sentence, terminal statement context | **6.47:1** | 4.5 | Pass (matches CONTRAST.md) |
| `--sys-color-text` on surface | Names, headings in text color, delete consequence text | **14.02:1** | 4.5 | Pass |
| `--sys-color-link` on surface / on bg | View-all link, back line, C-10's "Your alerts" | **7.63:1 / 7.17:1** | 4.5 | Pass |
| `--sys-color-accent-ink` #86691F on surface | Field errors, failure lines (`.field-error` dress) | **5.09:1** | 4.5 | Pass |
| `#FFFFFF` on `--sys-color-accent-strong` | Delete confirmation's Delete button (`.btn-primary`) | **11.08:1** | 4.5 | Pass |
| `#FFFFFF` on `--sys-color-accent` #2D6A4F | Same button, hover | **6.39:1** | 4.5 | Pass |
| `--sys-color-petal` #8E2A52 word on bg (sold-out card ground step) | Inherited `ListingRow` status word, as it renders inside list-page groups | **7.45:1** | 4.5 | Pass (inherited pair, verified in its new context) |

### 2.2 Non-text pairs (1.4.11, floor 3:1)

| Pair | Where | Ratio | Verdict |
| --- | --- | --- | --- |
| `--sys-color-focus` #7A3E10 on surface / tint / bg / bg-deep | Global focus outline against every wishlist ground | **8.17 / 6.75 / 7.68 / 6.65:1** | Pass, all grounds |
| `--sys-color-border-strong` #91825C on surface | Neutral button border (Save, Remove, Cancel, Delete-at-rest) — the boundary that identifies the control | **3.72:1** | Pass |
| `--sys-color-border-field` #71806C on surface | Create/rename field boundary | **4.12:1** | Pass |
| `--sys-color-accent-strong` on tint / on surface | Saved/pressed border step; check glyph on tint | **8.98 / 10.89:1** | Pass |
| `--sys-color-border` #E0D5B8 hairlines on surface | Card/row/panel separators | **1.43:1** | **No floor** — decorative separator per CONTRAST.md's own precedent ("line on ground… never carries text"); no component is identified by a hairline alone (every row/card carries text and, where interactive, its own border or full-area target). Not a failure. |
| Tint #e3ead8 against surface (pressed-row ground step) | State's ground channel | **1.21:1** | **No floor as used** — the ground step is never the state carrier (§1(e): word + check + pressed carry it). Recorded so no one later cites the step itself as the signal. |

### 2.3 One inherited failure, surfaced for the record — NOT a wishlist failure

`--sys-color-accent-ink` #86691F on `--sys-color-accent-ink-tint` #F7EDD3 (the shipped `.badge-unknown` pair) computes to **4.44:1** against the 4.5:1 floor at its shipped size (0.75rem bold — normal text, not large). It is **not introduced by this design and does not render on any wishlist surface** (list-page groups reuse `ListingRow`, whose unknown state is the status *word* — accent-ink on surface at 5.09:1, passing — not the badge). I record it because my pass re-measured the token family: it is a pre-existing shipped defect for the app's own backlog, with its nearest passing fix, when that backlog item is taken: **accent-ink #83651F on the same tint = 4.68:1** (same hue family, one small lightness step — Iris's choice to confirm, per my seat's rule that I move values, not colors). It does not block this design or its gate.

### 2.4 The delete flow (COLOR-RULING's named tokens) — verified

Iris ruled no danger red; the pairs her ruling names all pass, so the floor and the semantics agree and neither seat has to yield: Delete-at-rest = accent-strong text (10.89:1) + border-strong border (3.72:1) on surface; confirmation Delete = white on accent-strong (11.08:1), hover white on accent (6.39:1); Cancel = the at-rest pair. `--sys-color-danger` #8F1D12 is used nowhere in the design (it would itself pass on surface at 8.77:1 — recorded only to show the refusal was semantic, Iris's, not a floor escape). **The delete flow is floor-clean exactly as COLOR-RULING composed it.**

### 2.5 Binding placement rule arising from the math

`--sys-color-accent-ink` on tint computes to **4.20:1 — a failure**. No current surface puts error text on tint (Mina §2.2 places failure lines on the panel's surface ground, where the pair passes at 5.09:1). Ruled as a standing constraint on the build: **error/failure text and the error border never render on an accent-tint ground** — including the case of a failure line belonging to a pressed (tinted) picker row: the line renders in the rows region on surface, below the list container, not inside the tinted row. Owner: build; source of the risk: Mina §2.2's "inside the region they belong to," which this ruling pins to *surface ground within that region*.

---

## 3. Wren's four recorded compromises — floor rulings

1. **C-2 named form vs. the ≤34-char reserve** — **Pass** (G6): the box is min-height; wrapping is growth. No wording change, no reserve change.
2. **C-5's one long sentence** (~150 chars in `.form-muted` at 0.875rem, ≈3 wrapped lines under Alerts' intro) — **Pass.** No criterion governs sentence length; the container is auto-height, nothing clips under resize or spacing overrides, and the parallel-opening teaching structure is a comprehension *aid*. Whether to split it is a copy/comprehension preference, not a floor question — it stays Wren's call, and her recorded reasoning stands unopposed by this seat.
3. **C-13's "your waiting lists, your wishlists"** — **Pass.** Awkwardness is not a barrier; ambiguity would be, and the pair is deliberately *un*-collapsed so the deletion sentence enumerates both systems distinctly. The floor concern would be the opposite wording.
4. **C-15 verbatim** — **Pass.** A word-identical honesty sentence on both surfaces is a consistency asset (3.2.3/3.2.4-adjacent): same facts, same words, both places. No floor interest in varying it.
- **Announcement twins (C-12)** — adequacy ruled in B1–B4: each twin names the variety, the list, and the direction of change in one sentence; that is the complete fact set a listener needs. Adequate as written.
- **Wren's note 5** (shipped "Your lists are kept." in the alert-preferences note, meaning waiting lists) — agreed with her flag; it is shipped copy outside this design's slots, and her one-word fix ("Your waiting lists are kept.") is the right size. Not a floor failure of this set; recorded for the coordinator's backlog, owner: copy seat, whenever shipped copy is next touched.

---

## 4. Floor failures in the set as written — the complete list

**The floor is clean.** No document in the set, as written and as ruled above, contains a WCAG 2.2 AA failure. The items below are the binding conditions and corrections this pass attaches — each is a place where the set was ambiguous or incomplete at floor level, resolved here at the smallest size, so the build cannot drift into a failure by reading the set literally:

| # | Item | Document / section | Smallest fix | Owner |
| --- | --- | --- | --- | --- |
| 1 | Summary lines designated as live regions while C-12 twins are the announcement text — the two cannot share one element | UI-DESIGN §1.3; SPEC §7.1 item 2 vs. COPY C-12 | Announcement mechanics as ruled in **B1–B4** (visible lines plain; persistent polite regions speak the twins; status region is the list page's one region) | Build, to this ruling |
| 2 | Shipped Sheet has no focus trap; SPEC §6.1 requires one | SPEC §6.1 vs. `Sheet.tsx` on origin/main | Trap + inert background + A6 scroll-padding, per **A2/A6** | Build |
| 3 | View link's target box ambiguous (text-width vs. slot-width) | UI-DESIGN §2.3 | Link fills its 52px slot → 52×44px, per **(f)** | Build (Mina's slot already reserves the width) |
| 4 | Picker-row name "wraps to two lines" readable as a clamp | UI-DESIGN §2.3 | Wrap-only, row grows; no clamp/truncation anywhere, per **G3** | Mina (clarify) / build |
| 5 | Unbroken 60-char names could force horizontal scroll at 320px | SPEC §6.2 (names) × UI-DESIGN (no wrap value stated) | `overflow-wrap: anywhere` on name-bearing elements, per **G4** | Build, to this ruling |
| 6 | Pressed/saved state loses its visual channel in forced-colors when the tint is stripped | UI-DESIGN §9 (asserts survival via shipped patterns) | The one forced-colors outline rule in **(i)** | Build, to this ruling |
| 7 | Rail alt imported from the card rule would double-announce every group name | ART-RULING note 1 as applied at UI-DESIGN §5.3 | Rail `alt=""` at all tiers on the list page only, per **(h)** | Build (Elena's tiers/geometry unaffected) |
| 8 | Error text on a tint ground would fail at 4.20:1 | Risk latent in UI-DESIGN §2.2 | Placement constraint in **§2.5** (errors on surface ground only) | Build |
| 9 | Skeleton regions have no non-visual loading equivalent | UI-DESIGN §6 | `aria-busy` + visually hidden loading text, per **(h)** | Build |

None of these requires any seat to redo design work; items 1, 2, 5, 6, 8, 9 are floor values I am supplying inside my own slot, items 3, 4, 7 are one-line clarifications of values the owning seat already set.

---

## 5. Heading-order / title summary (for the gate's quick check)

Account: h1 → Alerts h2 → **Your wishlists h2** → Email h2 → … (no skips). Index: h1 only. List page: h1 → h2 groups → h3 sellers (shipped `ListingRow`, unmodified). Dialogs: h2 under the page h1. Document titles generic on both lists routes; list name in body only — ruled compatible with the floor in (d).

---

## 6. My checks for Quinn's build gate (WL-13 family — confirmed, sharpened, extended)

Nadia's WL-13 draft is confirmed in scope; the checks below replace its wording with testable versions and add what the draft missed. All run at 390px first, then 820px and 1280px, per the standing gate method.

**Keyboard & focus**
- **ADA-1.** Keyboard-only F-1: Tab reaches Save; Enter opens the picker; focus is on the heading (or the create field, zero-lists fixture); Tab cycles **inside** the panel through ≥ 20 presses including Shift+Tab reversal (trap proof — the shipped Sheet would fail this); Escape, scrim, close, and swipe each return focus to the Save button (assert `document.activeElement`).
- **ADA-2.** Delete confirmation: opens with focus on Cancel; trap holds; Escape returns focus to the Delete button.
- **ADA-3.** Focus visibility sweep: every interactive element on the variety header, picker, index, account section, and list page shows the 3px outline at ≥ 3:1 against its actual ground, and at no scroll position inside the sheet is a focused row covered by the sticky head or footer (A6 scroll-padding proof — focus the last row and the first row at 200% text).
- **ADA-4.** Removal landings (C-a; *Gate fix Q-1, 2026-12-02 — drive updated to the anchored placement*): on a ≥10-group fixture at 390px, remove first / middle / last / only group and assert the focus target each time — first/middle: focus on the **next group's h2**, with the anchored notice immediately before it in tab order, **Undo reached in one Shift+Tab** from the landing and the notice visible in the same screenful **without scrolling to the page top**; last (others remain): focus on the **anchored notice itself** (`tabindex="-1"`), its 3px focus outline visible and unobscured, **Undo as the next tab stop (one Tab)**; only group: focus on the **list h1**, with the notice directly below the heading in view. Undo restores the group and lands on the restored h2, from each landing. Delete-list landing: focus on the index h1 (C-b). Rename save/cancel land on Rename; rename failure keeps focus in the field (C-c).

**Announcements**
- **ADA-5.** Screen-reader pass (NVDA or JAWS desktop + VoiceOver mobile) with a live-region log: toggle on → exactly one announcement, the C-12 *saved in* twin naming the list; toggle off → one *removed from* twin; create-from-picker → one *saved in* twin; **no** announcement on picker close, no double announcement from `aria-pressed` + region (the pressed state report is expected and is not counted as a duplicate message — the twin is the only *message*); remove-on-list-page → one removal twin from the status region and **silence** from the summary line; delete → one deletion twin on the index.
- **ADA-6.** Failure association: fail a toggle and a create; the error line is read in context with its control (`aria-describedby` / `aria-invalid` present), the row reverts, focus does not move.

**Names & structure**
- **ADA-7.** Announced-name audit against (h): Remove ("Remove {variety} from this list"), View ("View {list name}"), Save ("Save to a list", both states), each picker toggle (list name + count + state word + pressed state), close ("Close"), the `/go/` pill ("Shop at {seller} (opens in a new tab)"). Visible-label match confirmed for each (2.5.3).
- **ADA-8.** Heading outline dump on all four surfaces matches §5 exactly; rail images report `alt=""`; skeleton containers report `aria-busy` + hidden loading text, clearing on load.

**Measurement**
- **ADA-9.** DOM-measured targets: every control in the (f) table ≥ 44×44px — **including the View link measured as its own box (52×44)**, picker rows, account-row name links, back line. Measured in the DOM at 390px and at 200% text, not read off the CSS.
- **ADA-10.** Contrast spot-verification on the **rendered** build for the five pairs likeliest to drift in implementation: accent-strong on tint (pressed row), muted on tint (its count line), link on tint (View), accent-ink on surface (error line), white on accent-strong (Delete confirm) — sampled from rendered pixels/styles, compared against §2's computed values.

**Reflow & modes**
- **ADA-11.** 320px: no horizontal scroll on picker, index, list page; **rail absent**; Remove still ≥ 44px; a fixture list with a 60-character unbroken name wraps without scroll or overlap (G4).
- **ADA-12.** 200% text (browser zoom equivalent + text-only resize): picker rows grow, footer sticky and reachable at every scroll position, focus never clipped (with ADA-3); C-2 with a 60-char list name wraps to two lines with no overlap of the About section; 1.4.12 spacing-override bookmarklet pass on list page and picker with no clipped or overlapping text.
- **ADA-13.** Forced-colors mode (Windows HC / emulated): pressed picker row and saved Save button show the Highlight outline from (i); state words and check glyphs visible; sold-out card's word and pill border visible; focus outline visible on every control; skeleton region presents its text equivalent.
- **ADA-14.** Reduced-motion: no animation exists to reduce (sheet opens instantly, skeletons static) — verify no transition beyond the shipped 160ms color ease was introduced by the build.
- **ADA-15.** Grayscale/color-vision spot pass (protanopia + deuteranopia simulation): picker membership, saved state, ready segments, and sold-out groups each remain distinguishable by their non-color channels (§1(e)).

---

*— Ada, Accessibility. Playbook: `specialist_accessibility/SKILL.md` read in full. All ratios computed by this seat from `origin/main` token values; unmeasured surfaces are named as such (rendered-pixel verification is ADA-10, at the build gate, where it belongs). This file is the deliverable and is intentionally uncommitted — the coordinator handles records.*
