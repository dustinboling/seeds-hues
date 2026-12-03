# Variety Page Overhaul — Visual Treatment (Elena, Art Direction / Visual Design)

**Surface:** the individual variety page, `seeds.hues.flowers/variety/<slug>`
**Authority:** Nadia's audit (`NADIA-AUDIT.md`, same folder) is the binding UX contract — findings F-01…F-16, proposed structure, 15-point gate list. This document decides **how it looks**, at bench-buildable precision. Where this treatment and the audit could be read two ways, the audit's gate list wins.
**Theme:** `THEME-ART-DIRECTION.md` — "The Illustrated Seed Catalogue": the UI is the paper the art is printed on. Ground is always paper or surface, never white; serif is the printed world (Fraunces display, Newsreader text), sans is the instrument layer; green works, petal accents; no shadows heavier than the shipped card shadow; no grey bands.
**Tokens:** all colour references are to the **live** token sheet on `origin/main` (`app/src/design-system/tokens.css`, generated mirror — values quoted below are the live ones, which differ from the theme doc's draft hexes). Type/spacing references are to `app/src/variety.css` on `origin/main`. Every contrast ratio in this document was computed from the hex values, not eyeballed.
**Widths:** phone 390×844, iPad landscape 1180×820 (a first-class layout, designed against 820px of height), desktop 1440×900. Content measure: the shell (`.shell-main`) caps at 72rem (1,152px) with 1rem inline padding → **1,120px content** at 1180; §1.4 widens the shell for this page only at ≥1280px → **1,248px content** at 1440.

---

## Reconciliation recorded first (coordinator's ruling — F-02 × Ada §5)

Nadia F-02 requires the media region to exist on **every** variety page at identical geometry, carrying the crop's dried seed-form plate for unpainted varieties. Ada's alt ruling §5 prefers the page stay imageless for an unpainted variety and forbids the seed-form plate being presented as the variety's portrait. Both are honoured, exactly as the coordinator ruled:

- The plate sits in the media slot; **page structure never branches on media presence** — one grid, one set of areas, the asset varies (own plate → seed-form plate → pod-motif device).
- The seed-form plate is presented as a **secondary crop-level illustration**, never as the variety's portrait:
  - Its `<img>` alt is Ada's §3 template, verbatim in shape: **`{cropName} with seed pods — generic crop illustration, not the variety`** (e.g. "Snapdragon with seed pods — generic crop illustration, not the variety"). It is **never** rendered through `VarietyHeroImage`'s `{variety} — illustration` alt, and the variety's name appears nowhere in its alt, its caption label, or its figure.
  - It carries a **visible caption** (§1.5) that names it as the crop in its seed phase.
  - Its figure carries the caption label **"Crop plate — in seed"** (§1.5), a standing visual demotion no own-plate figure carries in that form.
- The variety's **own plate** keeps its existing treatment: `VarietyHeroImage`, alt `{label} — illustration`, minimal caption (§1.5).
- Where a crop has **no seed-form plate yet**, the region renders the existing pod-motif device at the same geometry, decorative (`alt=""` + `aria-hidden`, as tiers 3–4 already implement it), with the motif caption (§1.5).
- The seed-form asset and its resolution table are consumed from the card lane's `seed-form-plates.ts` (see COORDINATION.md); this treatment specifies only the hero-slot presentation.

---

## 1. The three layouts — each structurally its own (F-01, F-02, F-03)

### 1.0 Source order (all widths — one DOM, placed three ways)

DOM order is fixed for every width and every state, and it is the phone's reading order:

```
Breadcrumbs
Header / answer block            (§3)
Core region  ── grid container ──
   Action column (buy / zero-seller region)   (§4, §5, §7)
   Media figure (plate + caption)             (§1.5)
   Facts panel                                (§6)
About (only when a real description exists)   (§8)
Page report line                              (§10)
Sibling strip                                 (§9)
```

The action column precedes the media figure in source because on phone the sellers *are* the page's job and must be reached first (F-03); at ≥768px CSS grid areas place the figure to the left without changing source order. The figure is not focusable and the facts contain at most one link, so keyboard order (seller links → facts link → report → siblings) stays meaningful at every width. The grid container **always renders** — painted, unpainted, motif-only, zero-seller (F-02: no `className={media ? … : undefined}` branch, no conditional figure).

### 1.1 Phone — 390 (applies <768px)

Single column, full content width (358px at 390, 288px at 320 — no horizontal scroll, as today).

| Order | Block | Spec |
|---|---|---|
| 1 | Breadcrumbs | As §10 (44px targets at every width). |
| 2 | Header / answer | Stacked, full measure (§3). Budget: ≈180px tall for a two-line H1 + three-line answer. |
| 3 | Action column | Buy region (§4/§5) or zero-seller region (§7), full width. **First listing card top ≈ y515, bottom ≈ y667 at 390×844 — fully inside the first screenful** (budget in §2). Zero-seller: Join button bottom ≈ y511. |
| 4 | Media figure | After the buy region (§2 for the plate's phone presentation). |
| 5 | Facts panel | Full width (§6.1). |
| 6 | About | Only with a real description (§8). |
| 7 | Report line, sibling strip | §10, §9.1. |

The 200%-text case (effective ≈590 CSS px on the iPad, F-16) falls into this same stack, so the buy region stays reachable there too — the F-03 fix covers it as a side effect, as Nadia required.

### 1.2 Intermediate — 768–1023px (iPad portrait and small windows)

Not one of Nadia's three named widths, but it must not break between them: two columns, `grid-template-columns: 240px minmax(0,1fr)`, gap 1.5rem; areas `"media action" / "facts facts"` — plate 240×480 left, action column right, facts panel full width below the core with its inner two-column grid (§6.2). This is a stepping stone, not a stretch of either named layout.

### 1.3 iPad landscape — 1024–1279px, designed at 1180×820 (F-01)

Three columns, one row — the facts take the rail the current design leaves as a 352px void (F-01/F-06):

```
grid-template-columns: 248px minmax(0, 1fr) 248px;
grid-template-areas: "media action facts";
column-gap: 1.5rem;  /* 24px */
```

At 1180 (content 1,120px): **media 248 · action 576 · facts 248** (248 + 24 + 576 + 24 + 248 = 1,120).

**Height budget, planned against the 820px viewport** (site header ≈57px + shell top padding 24px → breadcrumbs at y≈81):

| Element | y (approx.) | Height |
|---|---|---|
| Breadcrumbs (44px targets, §10) | 81–125 | 44 + 12 margin |
| Header block (§3, one-line H1, one-line answer, no series line) | 137–228 | ≈91 |
| Core grid top | **248** | — |
| Plate image 248×496 | 248–744 | 496 |
| Plate caption (§1.5, label + ≤2 lines) | 752–815 | ≈63 |
| Action: H2 | 248–278 | 30 |
| Action: status line (§4) | 286–308 | 22 |
| Action: honesty line (2 lines at 576 measure) | 314–358 | 44 |
| Action: filter chips (when the control qualifies) | 370–414 | 44 |
| **First listing card** | **≈430–558** | ≈128 (§5.2) |

So in the first screen: the **whole plate**, its caption, the status line, and the **first listing card complete** — Nadia's requirement (status line + first listing share the first screen with the plate) is met with the plate entire, not a visible portion. When a series line is present (§3) everything below the header shifts +48px: the plate image still ends at y≈792, inside the screen; the caption's last line may sit at the fold — that is the designed tolerance for the series case, and it is the only one. A second listing card is substantially visible below the first.

Facts rail: panel top aligned with the core top (y248), single-column stacked rows (§6.3); with only known facts rendering, the panel is ≈340–420px tall and ends well above the action column's end. Nothing in this layout is a scaled phone or desktop arrangement: three columns, a rail, a height-budgeted plate.

### 1.4 Desktop — ≥1280px, designed at 1440×900 (F-01)

The extra width must visibly do work — today 1440 is 1180 with wider margins, which the gate fails. Two changes:

1. **The shell widens for this page only:** at ≥1280px the variety route's `.shell-main` cap becomes **80rem (1,280px)** → content **1,248px** at 1440 (§11, item W — the sheet is code-split to this route; the value is binding, the selector mechanism is the bench's to fit the shell).
2. **The grid re-plans:** two columns, facts move into the left rail **under the plate**:

```
grid-template-columns: 320px minmax(0, 1fr);   /* action = 896px at 1440 */
grid-template-areas: "media action" "facts action";
grid-template-rows: auto 1fr;
column-gap: 2rem;  /* 32px */
```

Plate 320×640 + caption — the full plate-book measure, larger than at any other width. Facts panel 320 wide under it (§6.4). The action column at 896px runs its listings **two-up** (§5.3) — a treatment neither other width has. Header answer measure stays capped (§3) so the widened shell does not stretch prose.

### 1.5 The media figure — one slot, three assets (F-02, F-16)

- **Image box — identical in every state and state-change:** `aspect-ratio: 1 / 2`, width = column width, `object-fit: contain`, ground `--sys-color-bg` (#f8f6ec), **1px border `--variety-card-border`** (§11 item T1 — `--sys-color-border-strong` #91825C, **3.49:1 on the page ground**, computed; replaces the current 1.35:1 hairline), radius **18px** (the theme's plate-frame radius). Fixed width/height attributes (1120×2240) stay — no layout shift, as today.
- **Own plate:** rendered by `VarietyHeroImage` as today (alt `{label} — illustration`, eager, `fetchPriority="high"`). Caption, minimal, same slot: *"{VarietyName} — illustration."* — visible text matching its alt, nothing more.
- **Seed-form plate:** separate render path (never `VarietyHeroImage`'s label alt). Alt = Ada §3 template verbatim in shape: **`{cropName} with seed pods — generic crop illustration, not the variety`**. Caption (the honesty mechanism, F-02 condition 1):

  > **Crop plate — in seed**
  > *{CropName} with dried seed pods — not this variety.*

  Wording is fixed in this shape: the label line names the level (crop) and the phase (in seed); the sentence names the crop, states the seed structures, and denies the variety. The variety's name never appears. For Snapdragon at 248px the sentence wraps to two lines — budgeted in §1.3.
- **Pod-motif device (no seed-form plate yet):** the existing device at the same box geometry, decorative (`alt=""`, `aria-hidden="true"`). Caption:

  > **Crop plate — in seed**
  > *{CropName} seed pods — a placeholder motif, not this variety.*

- **Caption form (all three):** `<figcaption class="variety-media-caption">`, margin-top 0.5rem, text-align left. Label line: sans, 0.6875rem, weight 700, uppercase, letter-spacing +0.09em, `--sys-color-text-soft` (#4a4438, 8.91:1 on page ground). Sentence: Newsreader italic, 0.9375rem/1.35, `--sys-color-text-muted` (#595959, 6.47:1 on page ground). The caption slot renders in **all** states (own plate included) so the region's rhythm never changes with the asset. No caption exists anywhere else for this figure (F-16's missing-caption gap is closed here).

---

## 2. Phone plate treatment (F-03)

**Positional requirement (Nadia, binding):** first listing card — or the waiting-list button — within the first screenful after the header/answer at 390×844, or one short scroll.

**Treatment:** the plate moves **after the complete buy region** in the phone stack (§1.1) and is shown at **reduced measure, whole**:

- Width: `min(224px, 62vw)` → **224×448px at 390**, 182×364px at 320. Centred in the measure (`margin-inline: auto`).
- The painting is shown **entire — never cropped, never stretched.** No `object-fit: cover`, no focal crop, no aspect change at any width, on any state. The house rule stands (plates are 1120×2240, padded onto paper, shown whole); a designed crop of a 1:2 botanical plate would cut the stem or the seed head — the subject — and is not used.
- **Why the reduction does not harm the piece:** the plates are painted to read at card size (sibling and browse cards already present them at ≈175px wide); at 224px the bloom / seed head, the stem habit and the inked detail all survive, and the plate's own cream ground is the page's paper family, so a smaller leaf still reads as a plate-book leaf, not a thumbnail. What the phone loses is monumentality, which is exactly the trade F-03 demands: on the small screen the sellers are the monument.
- Caption (§1.5) sits under the plate at the same 224px measure, left-aligned — at phone it wraps to ≈3 lines; it is below the buy region, so its height costs nothing positional.

**Reachability budget at 390×844** (site header ≈57 + shell padding 24 → breadcrumbs y81):

| Element | Height |
|---|---|
| Breadcrumbs | 44 + 12 margin |
| Header (§3: eyebrow 18 + H1 two lines 74 + answer three lines at full 358 measure ≈78 + gaps) | ≈180 |
| Buy H2 + status + honesty (2 lines) + chips | ≈178 |
| **First listing card top** | **≈y515** |
| First listing card (§5.1, ≤176px) bottom | ≈y667 — **inside the first screenful (844)** |

Zero-seller: region top ≈y337; Join button (§7) bottom ≈y511 — inside the first screenful. Both states pass gate point 3 by measurement, with >170px to spare for longer variety names.

`sizes` for both plate images: `(max-width: 767px) 224px, (max-width: 1023px) 240px, (max-width: 1279px) 248px, 320px` (replaces the current `…, 380px`).

---

## 3. Header — identity + answer in one glance (F-10, F-15)

The 64×64 disc beside a squeezed heading column goes. The header is a **single stacked block**, full measure at every width:

1. **Eyebrow row** — flex, align centre, gap 0.5rem:
   - **Colour chip, demoted to a fact:** `Swatch` at a new 20px size (`swatch-xs`, §11), inline at the head of the eyebrow row, **only when the resolved chip kind is not `none`**. Flat hex and Mixed gradient both render (both are real data). When there is no colour on file, **nothing renders** — no disc, no hatch, no reserved space (F-02/F-10: absence is the honest signal). The chip's accessible label stays the existing `Swatch` label mechanism; the raw hex never appears as visible text anywhere on the page (F-06).
   - **Eyebrow text:** `{Crop}` in the existing eyebrow style (sans 700, 0.75rem, uppercase, +0.09em, ink-soft) + ` · ` + Latin in Newsreader italic, normal case, `--sys-color-text-muted`. Crop and Latin appear **here and nowhere else** on the page (F-06).
2. **H1 — the variety name only.** Fraunces 600, `--sys-color-text`; 1.875rem/1.15 at phone, 2rem/1.15 at ≥768px. The `"{Crop} seeds"` second line is **deleted from the visible H1** (it survives where it belongs — the document `<title>` and JSON-LD, which are not this treatment's surface). One name, one line where it fits, no repeated crop.
3. **Answer — the page's one market statement** (F-05): Newsreader, 1.125rem/1.45, weight 500, `--sys-color-text`, margin-top 0.5rem, **full measure on phone** (358px, not the current 278px squeeze), `max-width: 68ch` at ≥768px so the widened desktop shell never stretches it.
4. **Series context line (only when a series exists, F-15):** below the answer, margin-top 0.25rem: *"Part of the {Series} series"* — the series name is the link (`/series/{slug}`), Newsreader italic 0.9375rem, link colour `--comp-link-text` (#1B5E37, 7.17:1 on page ground); the link is a standalone line, so it carries the §10 target treatment (inline-flex, min-height 44px, align centre). When there is no series, no line, no "None" anywhere (F-06).

Header block spacing: margin-top 0.25rem under the breadcrumbs; the core grid follows at margin-top 1.25rem. Total header height ≈91px at 1180 in the common case (§1.3 budget).

---

## 4. Buy region — one status line, an honest line at full measure, a legend on demand (F-05, F-09)

Applies to the with-listings state. (Zero-seller is §7; nothing in this section renders there.)

**Order inside the action column:**

1. **H2** — "Where to buy {Variety} {Crop} seeds", existing `.section-title-lg` (Fraunces 1.5rem/600). Unchanged wording; it is true in this state.
2. **Honesty line** — directly under the H2, with-listings **only**: the existing sentence, restyled: Newsreader 0.9375rem/1.5, `--sys-color-text-muted`, margin-top 0.5rem, **`max-width: 72ch`** — the 34ch straitjacket is removed (§11); at 1180's 576px column it sets in two comfortable lines, at 1440 it may set in one. It never renders in the zero-seller state (F-04: there are no shops to have checked).
3. **The single status line** — one line replaces both the old summary ("4 shops · 3 in stock") and the old count line ("4 listings."). It is rendered where the count line lives today (inside the seller-filter section, keeping its element identity, its `id`, and its **`aria-live="polite"`** behaviour — the filter lane's live-region discipline is untouched), restyled as `.buy-status`: sans, 0.875rem, weight 600, `--sys-color-text-soft`, margin-top 0.75rem. Its copy describes **the current view**, always:
   - Unfiltered: `"{total} listings · {inStock} in stock"` — e.g. "4 listings · 3 in stock".
   - Filtered: `"{shown} of {total} listings · Small farms only · {shownInStock} in stock"` — e.g. "2 of 4 listings · Small farms only · 1 in stock". The full-set number appears only inside this line, explicitly framed by "of" (F-09; gate point 5). Counts are listing counts in both clauses — one vocabulary, no shops/listings mix. The answer at the top remains the page's seller-count statement (F-05); this line never restates seller names or the answer's date (F-16: the mixed-age date problem dissolves — currency lives in each card's "Checked {date}", and this line carries no date).
   - The old `.listing-summary` element in `VarietyView` is **removed** (§11) — one statement of the numbers, in one place.
4. **Filter chips** — placement only (internals are the filter lane's, per COORDINATION.md): the existing chip row, margin-top 0.75rem, 44px chips as today. Nothing about `aria-pressed`, history, focus, or the no-JS link form changes.
5. **Small Farm gloss — the legend demoted to on-demand** (F-09): the standing badge-replica-plus-paragraph (~90px on every badged page) becomes a `<details class="small-farm-gloss">` rendered in the legend's current slot (only when at least one listing is badged, as today):
   - `<summary>`: inline-flex, align centre, gap 0.375rem, **min-height 44px**, sans 0.8125rem weight 600, `--comp-link-text`, text "What does 'Small farm' mean?" with the Small Farm badge mark (the existing mark, 16px) before it. Native disclosure — works with no JS, keyboard and screen reader without new code.
   - Panel (open state): margin-top 0.25rem, surface ground `--sys-color-surface`, 1px border `--variety-card-border`, radius 12px, padding 0.75rem 1rem; inside, the existing legend sentence verbatim in Newsreader 0.9375rem/1.5 `--sys-color-text` (11.57:1-class pairing — ink on surface is 14:1 per the theme sheet), with the full badge replica at its head if the sentence needs its referent — badge + sentence, nothing else. Default **closed** in both URL forms.
   - This is a presentation change to the legend's render slot inside `SellerFilterSection`; chip behaviour, the count/status live region, and the filtered-empty focus handoff are explicitly out of its reach (§11, build notes).
6. **Listing stack** — margin-top 0.75rem, gap 0.75rem (phone/1180) — §5.

---

## 5. Listing cards — content height, designed packet states, a real edge (F-07, F-14)

The Quiet Ledger anatomy is kept (seller name loudest, location, quiet status line, footer) — what changes is that the card is **sized by its content** and laid out **horizontally where the column is wide**. No fixed height anywhere; the 233px frame is gone.

### 5.1 Phone anatomy (<768px) — target ≤176px with no packets/notes (vs 233 today)

Padding 0.875rem 1rem 0.75rem. Stack, with tightened rhythm:

| Row | Spec |
|---|---|
| Name row | H3 seller name, Fraunces 600 1.25rem/1.2, link per §10; Small Farm badge inline after the name (as today). |
| Location | margin-top 0.125rem, Newsreader 1rem, muted. |
| Status line | margin-top 0.25rem, existing dot + word + "· Checked {date}" (dot + word: colour is never the only channel, as today). Status words sit on the card surface or the sold-out ground — **never on the unknown tint** (the 4.44:1 pairing Nadia flagged is designed out; unknown word `--comp-badge-unknown-text` #86691F is **5.09:1 on surface, 4.78:1 on page ground**, computed). |
| Packets / no-packets | §5.4. |
| Stem rule | Existing `.listing-stem-rule`, margins tightened to 0.625rem 0 0.5rem. |
| Footer | Report link left (§10), Visit pill right (44px, as today). |

### 5.2 Wide anatomy (≥768px) — the column used horizontally, target ≤128px with no packets/notes

The card becomes a two-zone grid: `grid-template-columns: minmax(0,1fr) auto; column-gap: 1rem`.

- **Left zone:** name row (as phone) → **meta line**: location and status on **one line** (location · dot + word + checked date), Newsreader 1rem / sans status as today, wrapping to two lines only when the content forces it → packets / no-packets (§5.4) full left-zone width.
- **Right zone:** Visit pill at the top; **"Report this listing"** (§10) directly under it, right-aligned — the footer row and stem rule do not render at ≥768px (the zone split does their grouping work). The pill never stretches.
- At 1180 the action column is 576px: left zone ≈400px — a seller name, a meta line and a packets band all set comfortably. Card height ≈116–128px; four listings + gaps ≈540px, which is what makes the §1.3 first-screen budget work.

### 5.3 Desktop two-up (≥1280px)

The listing stack becomes `grid-template-columns: repeat(2, minmax(0,1fr)); gap: 0.75rem` — each card ≈440px wide at 1440, using the §5.2 horizontal anatomy unchanged (440px fits name + pill zones; a long seller name wraps to two lines and that row of cards grows together — grid stretch, pill stays top-aligned). A lone listing, or an odd last listing, keeps its half-width cell — it does not stretch across the column. Below 1280px the stack is single-column at every width.

### 5.4 Packets — presence and absence are both designed states (F-07)

- **Present:** the packets (and the seller's notes, when both exist) sit in a **band**: margin-top 0.5rem, padding 0.5rem 0.75rem, radius 8px, ground `--sys-color-accent-tint` (#E3EAD8). Inside: the existing `PacketList` line — label "Packets:" sans 0.8125rem weight 700 `--sys-color-text`, sizes Newsreader 0.9375rem `--sys-color-text` (**11.57:1 on the tint**, computed) — and notes, when present, on a second line, Newsreader italic 0.9375rem `--sys-color-text-soft` (7.83:1 on the tint). The band is the comparison material Nadia asked the wide card to carry; on phone it spans the card width the same way.
- **Absent (no packets, no notes):** one compact line, `.listing-nopackets`: margin-top 0.375rem, sans 0.8125rem, `--sys-color-text-muted`: **"Packet sizes not listed — see the shop for details."** No reserved band, no empty space — the card closes up around the line (this line is part of the §5.1/§5.2 height targets).
- **Notes without packets:** notes render as the band (same dress) with the notes line only — one band component, two contents.

### 5.5 Sold-out demotion — more than an outline (F-07)

In-stock order stays first, sold-out last (existing honest ordering). A sold-out card differs in **four** visible ways:

1. **Ground steps down** (existing): card ground `--sys-color-bg` instead of surface, shipped shadow removed.
2. **Name quietens:** seller-name link colour `--sys-color-text-soft` (from `--sys-color-text`), weight stays 600 — it reads as a lesser offer before any word is read.
3. **The action demotes:** the Visit pill loses its fill — background transparent, border **1px** `--sys-color-border-strong` (from 1.5px accent-strong), text `--sys-color-text-soft` (**8.91:1 on the sold-out ground**, computed). Label stays "Visit shop →" and the pill is **never disabled** (existing ruling) — it is visibly the secondary action, not a broken one. In-stock pill unchanged: `--comp-visit-fill` ground, accent-strong text (**8.84:1**, computed).
4. **Status word** stays petal `--comp-badge-sold-out-text` (#8E2A52, **7.45:1 on the sold-out ground**) with its dot — word + dot, as today.

### 5.6 Card boundary — a real edge (F-14)

**Every** listing card (and the facts panel, §6, and the sibling cards, §9) takes:

- `border: 1px solid var(--variety-card-border)` where **`--variety-card-border: var(--sys-color-border-strong)`** (#91825C) — **3.49:1 against the page ground** #f8f6ec, **3.72:1 against surface**, computed — clearing WCAG 1.4.11's 3:1 for component boundaries with margin, using an **existing** sys token (no new colour is introduced anywhere in this treatment).
- Radius stays 12px (Quiet Ledger); the shipped soft shadow `0 1px 2px rgb(46 42 35 / 0.08)` stays on in-stock cards only.
- Hover (pointer-fine only, per theme): border colour does not change (it is already the strong token); the existing card hover lift is not imported here — listing cards are ledger rows, not navigation cards.

---

## 6. Facts — known facts only, sowing folded in (F-06, F-13)

### 6.0 What renders

A row renders **only when its value is known**. The full inventory:

| Row | Renders when | Form |
|---|---|---|
| Hue | a colour family is on file | The word only ("Red"). No chip (the chip lives once, in the header, §3), **no hex, ever**. |
| Season | always known today | Text. |
| Sowing method | always known today | Text — and see §6.5: this row is the head of the folded-in sowing block. |
| Pollination | value ≠ unknown | Text ("Open-pollinated" / "F1 hybrid"). |
| Height | a value or range exists | Text (existing formatters). |
| Days to bloom | a value or range exists | Text. |
| Also sold as | aliases exist | Alias list, text. Absent otherwise — "No other names on file" never renders. |
| Tags | tags exist | Existing `.chip-tag` pills. |
| Protection | `showsProtection(...)` is true | The existing `ProtectionBadge` notice, under the panel (as today). |

**Never renders:** Crop, Latin name (header only, §3), Series (header only, §3/§15), Rating (removed until ratings exist — the hard-coded "Not yet rated" row goes), Swatch-as-row, and any row whose value would be "Unknown", "None", or a raw hex string. On the audited pages this takes the grid from 13 rows (roughly half apologies) to **4–6 honest rows** — Black Prince keeps Hue, Season, Sowing method, Tags; Cannes keeps Season and Sowing method only, and its panel is short because its record is short. That is the design, not a defect: the panel's height is allowed to vary with the truth.

### 6.1 Form — phone (<768px)

Panel: surface ground `--comp-card-background`, 1px border `--variety-card-border`, radius 18px, padding 1rem 1.25rem. Heading "Variety facts" (`.section-title`, Fraunces 1.25rem) above the panel, as today. Inside, a `<dl>` of **label/value rows**: each row `grid-template-columns: 7rem minmax(0,1fr); column-gap: 1rem; padding: 0.5rem 0`, divided by 1px hairlines `--sys-color-border` (decorative hairline — permitted below 3:1 because it identifies nothing; the panel's own border does the identifying). Label: sans 0.75rem weight 700 uppercase +0.06em, `--sys-color-text-muted`, padding-top 0.1875rem (optical alignment with the value's first line). Value: Newsreader 1rem/1.45, `--sys-color-text`. Tags row and the sowing block (§6.5) span the full panel width.

### 6.2 Form — 768–1023px

Same panel, full width below the core (§1.2); inner grid two columns of §6.1 rows, column-gap 2rem.

### 6.3 Form — 1180 (1024–1279px), the right rail

Panel in the 248px rail (§1.3), padding 1rem. Rows go **stacked**: label above value (the rail is too narrow for the 7rem label column), padding 0.4375rem 0, same hairlines, same type. The rail panel ends where the facts end — no stretching to the action column's height.

### 6.4 Form — 1440 (≥1280px), the left rail

Panel in the 320px left rail under the plate (§1.4), padding 1rem 1.25rem, rows in the §6.1 label/value form (7rem label column fits at 320). Placement — not form — is what distinguishes 1440's facts from 1180's, which is the split Nadia left to this treatment: **1180 = third column beside the buy region; 1440 = left rail under the plate.**

### 6.5 Sowing folded in (F-13)

Sowing is variety data, so it lives **inside the facts panel**, as its last block, in every state:

- A full-width sub-block under the rows, separated by the panel's hairline: sub-heading "Sowing & growing" (sans 0.75rem weight 700 uppercase +0.06em, muted — same voice as the row labels, so it reads as part of the ledger, not a new section).
- The **Sowing method** row stays in the grid above (it is a fact); the sub-block carries prose: the variety's own sowing notes first (Newsreader 1rem/1.55, ink), then crop-level guidance when it exists, introduced by a lead-in line "For {Crop} generally —" (Newsreader italic, text-soft) so crop knowledge is never mistaken for variety knowledge. The old sage-tint `.crop-guidance` box is **retired** — one panel, one ground; tint boxes inside the panel would nest a second card.
- **Designed absence:** when neither variety notes nor crop guidance exists (all three audited Snapdragons), the sub-block renders exactly one line, Newsreader italic 0.9375rem, `--sys-color-text-muted`: **"Sowing notes for {Crop} are still being gathered."** The panel's shape is therefore identical on every variety page — the section never silently vanishes and reshapes the page (F-13) — and the line is a statement about the directory's record, not a fake fact about the plant. (Which crops lack guidance is the data lane's list to publish; this treatment only guarantees the gap has a designed form.)
- The standalone "Sowing and growing" section below the facts is **deleted**; nothing renders after the panel in its place.

---

## 7. Zero-seller region — a state, not a failed buy section (F-04)

The action column in the zero-seller state. It contains, in order, and nothing else:

1. **H2 that tells the truth:** **"Not listed yet"** — `.section-title-lg` (Fraunces 1.5rem/600). "Where to buy" never appears on a page where buying is impossible.
2. **One statement, once:** the existing zero-seller sentence as a standalone paragraph (Newsreader 1.0625rem/1.55, `--sys-color-text`): **"No seller found selling {Variety} yet."** — the builder's existing wording, now the region's *only* statement of the fact (the header answer carries it at page level; the About shadow copy is gone per §8; the bold-lead-in-prose third rendering is deleted). Under it, one quiet line, Newsreader 0.9375rem muted: "Join the waiting list and we'll let you know when a seller lists it." — this is the invitation's explanation, not a second statement of the fact.
3. **The primary action, at the top of the region** (where the first listing card would have been): the waiting-list block's invitation state — its shipped heading, sub copy and account note verbatim (the pop-up lane's settled strings; this treatment does not rewrite them) inside the block's shipped `.card waitlist-block` dress (surface, 1px `--sys-color-border`, 18px radius, shipped shadow, 1rem padding — **unchanged**, per the pop-up lane's rulings), ending in the **"Join the waiting list" button**:
   - `.btn btn-primary`: fill `--comp-button-primary-background` (#1B4332, white text **11.08:1**, computed; hover `--comp-button-primary-hover-background` #2D6A4F, white on it 6.39:1), radius 12px, sans 1rem weight 600, **height 52px**, padding 0 1.75rem.
   - **Full-width below 768px; content-width, left-aligned, at ≥768px** (the pop-up lane's ruled geometry).
   - Minimum target 52×(full or content width) — clears the 44px house standard on both axes.
   - The block is the region's one card. There is **no region panel around it** — a panel around the block's card would nest card in card; heading and statement sit on the paper, the card carries the action, recovery links sit on the paper under it.
4. **Recovery links**, one row under the card, margin-top 1rem, flex wrap, gap 0.25rem 1.5rem — quiet text links, Newsreader 1rem, `--comp-link-text`, each with the §10 target treatment (inline-flex, min-height 44px): **"Browse all sellers"** (`/seller`) · **"More {crop} varieties"** (`/crop/{slug}`) · **"Tell us about a seller"** (`/report?type=correct&variety={slug}` — the scoped label replaces the bare "Tell us", §10). The "other varieties" path is *here*, in the region — not only buried in the strip at the page's foot (F-04/F-08).

**Resting height:** at 1180 ≈ **390px** total (H2 30 + statement ≈54 + invitation line 24 + block card ≈240 + recovery row 44, with margins) against the current 736px form block alone; at 390 the button's bottom lands ≈y511 (§2). The honesty line does not render (no shops). No filter, no status line, no summary.

**The empty-state art's fate: removed from this page.** `ThemeArt name="empty-no-sellers"` no longer renders on the variety page in any state. Rationale: the page already carries a full plate in the media slot beside this region; a second, 220px picture competing with it was F-04 evidence item 3, and demoting it to a "small motif" still puts two artworks in one region saying the same sad thing. The asset itself is not deleted from the theme library — it simply has no place on this page. (The media slot's pod-motif fallback, §1.5, is a different device in a different slot and is unaffected.)

### 7.1 The pop-up — dialog chrome (the form's internals are the pop-up lane's)

The button opens the waiting-list form in the **shared public Sheet** — the primitive and values already ruled in `waitlist-popup-design/RULINGS.md` §4 (this seat's binding values there) and built by the pop-up lane's brief. This treatment **adopts them verbatim and forbids a fork**: the overhaul build consumes `.sheet-dimmer / .sheet / .sheet-head / .sheet-title / .sheet-close / .sheet-body` from `forms.css` exactly as that lane ships them. The values, for the record:

- **Backdrop:** fixed inset 0, `rgb(0 0 0 / 0.4)` exactly — no blur, no tint, no gradient.
- **Phone (<768px) — bottom sheet:** dimmer flex align-end; panel width 100%, radius **12px 12px 0 0**, `padding-bottom: env(safe-area-inset-bottom)`; drag handle (phone only) 36×4px, radius 999px, `--sys-color-border-strong`, margin 0.5rem auto 0, `aria-hidden`.
- **≥768px — centred dialog** (correct at iPad landscape, a named check width in that lane): dimmer padding 2rem, panel width 100%, **max-width 560px**, radius 12px.
- **Panel:** ground `--comp-sheet-background` (= `--sys-color-surface`), **no shadow**, 1px transparent border (so forced-colors mode renders a real edge), max-height **90dvh**, panel is the scroll container (`overflow-y: auto`).
- **Head:** sticky at the panel's top, panel ground, padding 1rem 1.25rem, border-bottom 1px `--sys-color-border`. Title `.sheet-title`: Fraunces 1.25rem/600, `--sys-color-text`, text "Join the waiting list". Close `.sheet-close`: 44×44px minimum, no border/background, "×" at 1.5rem, `--sys-color-text-soft`, at the head's right edge.
- **Body:** padding 1.25rem, panel ground, **no nested card, border or inner background** — the sheet is the container; the shipped form's field dress renders inside it unchanged.
- **No animation** (the app ships no sheet animation; none is invented), and nothing here moves under `prefers-reduced-motion` because nothing moves at all.
- Behaviour — trap, `inert` background, scroll lock, initial focus to the heading, dismissal paths, focus landings, busy-close guard — is Ada's ruling in that document and the pop-up lane's build; this treatment specifies chrome only and changes none of it.

### 7.2 The no-JS floor's presentation

The floor does not collapse (pop-up lane Ruling §5, binding): the server-rendered resting floor is the **full inline form**, and it renders **inside the block's card in this region**, in the same position the invitation card occupies in the enhanced render — same card dress, padding 1.25rem at ≥768px (1rem on phone), form fields stacked with the shipped 1rem gap, form content `max-width: 36rem` inside the card at ≥768px so field lines never stretch across the 576/896px column. Heading and statement (§7 items 1–2) precede it unchanged; the recovery links follow it. So with JS disabled the region reads: truthful heading → one statement → the working form in its card → recovery links — long, but coherent, and the same region shape as the enhanced state. The prerender never ships button-only; if JS or the status fetch fails, this floor is what remains (no skeleton, no interim shell).

---

## 8. About — real description only (F-05)

- The section renders **only when the variety has a real description** (`v.description`). The templated sentence never gets a section: when there is no real description there is **no About section at all** — no heading, no placeholder.
- When it renders, the real description stands **alone**: the "Directory summary:" shadow paragraph (`.variety-template-description`) is deleted in all cases — a real description is never followed by its own template restating the eyebrow and the answer.
- **Placement:** after the core region (media + action + facts), before the report line — colour after the point, per Nadia's structure. It is a plain block on the paper, no panel, no tint.
- **Typography:** H2 "About {Variety} {Crop}" (`.section-title-lg`, Fraunces 1.5rem/600); body Newsreader 1.0625rem/1.65, `--sys-color-text`, `max-width: 68ch` at every width (46rem cap on the block), margin-top 0.5rem. Multi-paragraph descriptions keep paragraph spacing 0.75rem.

---

## 9. Sibling strip — navigation, not a second catalogue (F-08)

The strip reuses the existing `VarietyCard` (browse context) and `VarietyCardImage` — so the image tiers, the seed-form fallback and Ada's browse-context decorative treatment (`alt=""` inside the card's `aria-label` link) come free and unchanged — and **compacts it by CSS scoped to `.variety-siblings`** (§11). The card's anatomy (Latin line when present → name → crop → seller count) is unchanged; only its scale and arrangement change. The 1:2 plate is shown whole inside its art area (`object-fit: contain`, paper ground) at every width — never cropped.

### 9.1 Phone (<768px) — horizontal rows

The grid becomes a **single column of row cards**, gap 0.5rem. Each card: flex row, align centre, gap 0.75rem, padding 0.5rem 0.75rem 0.5rem 0.5rem, **height 96px**, surface ground, 1px border `--variety-card-border`, radius 12px.

- Art area: **48×96px** plate, flush to the card's left inner edge (the image container's own radius clips to 8px left side; ground `--sys-color-bg`).
- Text: Latin (when present) Newsreader italic 0.8125rem muted, one line; name Fraunces 600 1rem/1.25, **two-line clamp**; meta line sans 0.8125rem muted: "{Crop} · {n} sellers" (or the existing zero-seller short form).
- Strip total at 390: heading block ≈46 + 6 rows × 96 + 5 × 8 gap ≈ **662px** (vs 1,546 today).

### 9.2 Wide (≥768px) — one row of six compact cards

Grid: **6 columns**, gap 0.875rem at 1180 (card ≈176px wide), gap 1rem at ≥1280 (card ≈196px). Each card: column, padding 0, overflow hidden, surface, 1px border `--variety-card-border`, radius 12px.

- Art area: **height 100px**, full card width, paper ground; the plate sits centred at **50×100px** (whole, contain). A plate at 50px wide is a colour-and-shape thumb — that is the honest scale for a cross-link, and the card's text does the identifying.
- Text block: padding 0.5rem 0.625rem 0.625rem; Latin one line (when present); name Fraunces 600 0.9375rem/1.25, two-line clamp; meta one line as §9.1. Text block ≈74px → **card height ≈174px**.
- **Strip total at 1180: heading row ≈40 + 12 margin + 174 ≈ 226px** — against 1,454px today (36% of the page) this lands at **≈15% of the overhauled page's height**, meeting Nadia's target (gate point 9 reports both numbers). At 1440 the strip is the same 226px on a similar page — also ≈15%.

### 9.3 Selection label

Heading row: H2 "More {crop} varieties" (`.section-title-lg`) left; at ≥768px the **"All {Crop} varieties →"** link sits at the row's right edge (it moves up from its current orphan line under the grid; on phone it renders as a full-width line under the rows, min-height 44px). The heading is the label: the selection *is* "more varieties of this crop", and the strip claims nothing narrower (not same-series, not in-stock-first). If the data lane later changes the selection rule, the heading must change with it — that dependency is recorded here so the label can never quietly become a lie.

---

## 10. Report affordances and target sizes (F-11, F-12)

House standard: **every interactive target ≥44px on its smaller axis**, at all three widths, both axes measured at the gate. Text size never grows to achieve it — padding and min-height do.

### 10.1 Report affordances — one per scope, labelled by scope (F-11)

| Affordance | Label (exact) | Placement & dress |
|---|---|---|
| Per-listing | **"Report this listing"** | Phone: card footer, left. ≥768px: right zone, under the Visit pill, right-aligned. Dress (both): sans 0.8125rem, `--sys-color-text-muted`, underline with 3px offset, **inline-flex, min-height 44px, align centre**, padding 0.5rem 0.25rem. It is a correction channel — muted, small, never pill-shaped, never competing with Visit shop. |
| Page-level | **"Report a problem with this page"** | The whole phrase is the link (today "with this page." sits outside it). One line after About (or after the core region when no About), margin-top 2rem: Newsreader 0.9375rem, `--sys-color-text-muted`, underline, inline-flex min-height 44px align centre. One per page. |
| Zero-seller recovery | **"Tell us about a seller"** | In the §7 recovery row, same row dress as its neighbours. The bare "Tell us" phrasing is retired — three scopes, three distinguishable labels, no two alike on one page. |

The old per-card "Report a problem" string survives nowhere on this page.

### 10.2 Target fixes (F-12) — exact specs

- **Seller-name links** (`.listing-seller-link`): the link wraps the H3 text. Give the anchor `display: inline-block; padding-block: 0.625rem; margin-block: -0.625rem;` — the hit box becomes 24px text + 20px padding = **44px** while the visual rhythm is unchanged (the negative margins return the space). Applies in both card anatomies.
- **Page report link:** §10.1 (min-height 44px inline-flex) — fixes today's 126×17px, which fails even the 24px AA floor.
- **Facts links:** the Crop link leaves the facts entirely (§6); any link that remains inside a facts value (e.g. a series or alias link if data ever adds one) gets `display: inline-flex; min-height: 44px; align-items: center;` within its row — the row grows, the text doesn't.
- **Breadcrumb links at ≥640px:** the `templates.css` rule that removes their 44px min-height at ≥640px is **deleted** (§11 item X) — breadcrumbs keep `min-height: 44px` at every width. This is the one change in this treatment that touches a shared sheet; it affects every surface's breadcrumbs in the direction of the house standard, and it is named here so the bench brief can flag it in the PR.
- **Series line link** (§3), **recovery links** (§7), **"All varieties" link** (§9.3), **gloss summary** (§4): all inline-flex / min-height 44px as specified in their sections.
- Already compliant and unchanged: filter chips (44px), Visit pills (44px), per-listing report links' existing min-height (kept, label changed), waitlist channel rows (44px), the Join button (52px, §7).

---

## 11. Token / CSS change list — what the bench brief may quote

No new colours are introduced anywhere. One new **page-scoped** custom property (variety.css already defines page-scoped properties — `--variety-sans`, `--variety-display` — so this follows the sheet's own precedent and does **not** touch the generated `tokens.css` mirror).

### New / changed tokens

- **T1 — `--variety-card-border: var(--sys-color-border-strong);`** — new, in `variety.css` `:root`. Value #91825C: **3.49:1 on page ground #f8f6ec, 3.72:1 on surface #fffdf6** (computed). Used by: listing cards, facts panel, sibling cards, plate frame, gloss panel. (F-14)
- No other token changes. `--comp-card-border` and `--comp-listing-hairline` keep their values for every other surface; this page simply stops using them for its card boundaries.

### `variety.css` — structural

- **S1 — Header:** `.variety-header` becomes `display: block` (flex row deleted); `.variety-heading` full width. New `.swatch-xs { width: 20px; height: 20px; }` (a `Swatch` size — component change, §11 TSX list). `.variety-title` loses the `.variety-title-crop` second-line rule (rule deleted); sizes 1.875rem base / 2rem at ≥768px. `.variety-answer { max-width: 68ch; }`. New `.variety-series-line` per §3.
- **S2 — Core grid:** `.variety-media-layout` is replaced by an always-rendered grid container (rename at the bench's discretion, e.g. `.variety-core`): base = single-column grid with areas `"action" "media" "facts"`; `@media (min-width: 768px)` = §1.2 (240px / 1fr, areas `"media action" "facts facts"`, gap 1.5rem); `@media (min-width: 1024px)` = §1.3 (248px / 1fr / 248px, areas `"media action facts"`, gap 1.5rem); `@media (min-width: 1280px)` = §1.4 (320px / 1fr, areas `"media action" "facts action"`, rows auto 1fr, gap 2rem). `align-items: start`. The old single 768px `380px minmax(0,1fr)` rule is deleted. `.variety-buy`, `.variety-facts` lose their `max-width: 48rem` caps and 1.5rem top margins inside the grid (the grid owns placement); `.variety-about` keeps a 46rem cap (§8).
- **S3 — Media:** `.variety-hero` margin-top becomes 0 inside the grid (the phone stack's spacing comes from the grid gap, 1.5rem). `.variety-hero-img`: border `1px solid var(--variety-card-border)`, radius 18px, `max-width: none` (column width governs; the 380px cap is deleted); phone width rule per §2 (`width: min(224px, 62vw); margin-inline: auto` below 768px — applies to the figure, all three asset states). New `.variety-media-caption` + `.variety-media-caption-label` per §1.5.
- **S4 — Buy header:** `.listing-summary` rules deleted (element removed, §4). `.honesty-line { max-width: 72ch; font-size: 0.9375rem; }`. New `.buy-status` per §4 (the status line element keeps its existing id/live-region wiring; only class + copy format change). New `.small-farm-gloss`, `.small-farm-gloss summary`, `.small-farm-gloss-panel` per §4.
- **S5 — Listing cards:** `.listing-card { border-color: var(--variety-card-border); padding: 0.875rem 1rem 0.75rem; }`; `@media (min-width: 768px)` two-zone grid per §5.2 (footer/stem-rule `display: none` at ≥768px, report link re-placed in the right zone); `@media (min-width: 1280px)` `.listing-stack { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); }` per §5.3. `.listing-card-soldout` keeps its ground/shadow rules; add name-link colour and the demoted pill per §5.5 (`.visit-pill` sold-out variant: `background: transparent; border: 1px solid var(--sys-color-border-strong); color: var(--sys-color-text-soft);` — replaces the current outline-only variant). New `.listing-nopackets` per §5.4; `.listing-packets` band dress per §5.4 (background `--sys-color-accent-tint`, radius 8px, padding 0.5rem 0.75rem — applied to the packets/notes wrapper). `.listing-seller-link` hit-area rule per §10.2. `.listing-report` label is a TSX change; its dress gains the §10.1 padding.
- **S6 — Facts:** `.facts-grid` loses the `.card` dress dependency: panel rules per §6 (surface, `--variety-card-border`, radius 18px, padding per width); row rules per §6.1/§6.3 (label column 7rem / stacked in the 248px rail); hairline dividers `--sys-color-border` between rows. `.swatch-hex` and the facts-swatch row rules deleted. New `.facts-sowing` sub-block + `.facts-sowing-empty` per §6.5. `.crop-guidance` sage-tint box rules deleted (guidance renders as panel prose). The standalone `.variety-sowing` section rules deleted.
- **S7 — Zero-seller:** `.empty-no-sellers` rule deleted (art no longer rendered). `.zero-seller-copy` replaced by the §7 statement + invitation-line rules. New `.variety-zero-actions` (recovery row) per §7. Region-scoped Join button height: `.variety-zero .btn-primary { min-height: 52px; }` (button width behaviour per §7 — full-width <768px via the block's existing rules if present, else add). Floor form inside the card: `.waitlist-block .waitlist-form { max-width: 36rem; }` at ≥768px (§7.2) — presentation only, the block's internals untouched.
- **S8 — About:** `.variety-template-description` and `.variety-template-label` rules deleted. `.variety-about { max-width: 46rem; }`, body per §8.
- **S9 — Siblings:** scoped compaction under `.variety-siblings`: grid → 1 column (phone, gap 0.5rem) / 6 columns (≥768px, gap 0.875rem; 1rem at ≥1280px); `.variety-siblings .variety-card` per §9 (row at phone, column at ≥768px, border `--variety-card-border`, radius 12px); `.variety-siblings .variety-card-image { aspect-ratio: auto; }` with art-area heights 96px (phone, width 48px) / 100px (≥768px, plate centred at 50×100px); `.variety-siblings .variety-card-text { min-height: 0; }` (the 9.75rem floor is deleted in this scope) with name two-line clamp kept. `.variety-siblings-all` becomes the §9.3 heading-row / under-row link with min-height 44px.
- **S10 — Report line:** `.variety-report a { display: inline-flex; min-height: 44px; align-items: center; }` + §10.1 dress.

### Shared / shell sheets

- **W — Shell widening at ≥1280px (§1.4):** the variety route's content cap rises from 72rem to **80rem**. Mechanism is the bench's to fit the shell — the variety sheet is code-split to this route, so a `@media (min-width: 1280px) { .shell-main { max-width: 80rem; } }` rule in `variety.css` is the expected route; if the bench finds this sheet loaded on any other route, it scopes the rule with a variety-page class on the article's wrapper instead. The **value** (80rem cap → 1,248px content at 1440) is binding; header/footer inner caps are untouched (they keep the 72rem site rhythm — only the page content widens).
- **X — `templates.css`:** delete the `@media (min-width: 640px)` override that sets `.breadcrumbs a { min-height: 0; }` (§10.2). One rule, named here so it is not smuggled.

### TSX / component changes the CSS assumes

- `VarietyView`: header restructured per §3 (chip size `xs`, conditional on kind ≠ `none`; H1 name-only; series line); About conditional on a real description only, shadow paragraph deleted; core grid always rendered with the three areas; summary `<p>` deleted; honesty line conditional on listings > 0; zero-seller branch per §7 (heading, statement, invitation line, block, recovery row; `ThemeArt` import/usage removed); facts array filtered to known values (§6.0) with Rating/Swatch/Crop/Latin/Series rows removed; sowing folded into the facts panel (§6.5), standalone section deleted; report link label per §10.1.
- `VarietyHeroImage`: `sizes` per §2. Seed-form / motif figures are **not** this component (§1.5) — new figure markup in `VarietyView` (or a sibling component) consuming `seed-form-plates.ts`, with the §3-template alt for the plate and decorative handling for the motif.
- `SellerFilterSection`: the count line becomes the single status line (§4 — copy format + `.buy-status` class; element identity, `aria-live`, and all filter behaviour unchanged); the legend renders as the §4 `<details>` gloss in its existing slot.
- `ListingRow`: report label "Report this listing"; packets/notes wrapper takes the band dress; no-packets line (§5.4) renders when neither packets nor notes exist.
- `Swatch`: gains the `xs` (20px) size.

---

## Build notes — what the bench brief must not get wrong

1. **Structure never branches.** One grid, one figure slot, one facts panel, in every state. If any conditional (`media[0] ? …`) survives in the new `VarietyView`, the build has failed F-02 regardless of how it looks.
2. **The seed-form plate is not the variety.** Never through `VarietyHeroImage`, never the `{variety} — illustration` alt, never the variety's name in its alt/caption/label. Alt is Ada's §3 template shape verbatim; caption is §1.5 verbatim in shape. Getting this wrong re-creates the exact misleading the seed-form programme exists to remove.
3. **Never crop the plate.** No `object-fit: cover`, no aspect change, at any width, in the hero slot or the sibling thumbs. Reduced measure and `contain` are the only tools.
4. **1180 is not 1440.** The gate compares box geometry across widths (gate point 1): three columns + facts rail at 1180; widened shell (80rem) + two columns + left-rail facts + two-up listings at 1440. A build where 1440 is 1180 with bigger margins fails, however pretty.
5. **The status line is one element with its live region intact.** The merge of summary + count happens in the filter section's existing count element (id and `aria-live="polite"` preserved — `ResultsScrollClamp` targets it). Do not create a second live region, and do not move the honesty line into the zero-seller state.
6. **Filter and sheet seams are load-bearing.** Chip internals, history/focus discipline, and the filtered-empty handoff are untouched (gate point 12 re-proves them); the gloss is a `<details>` in the legend's slot, not a JS widget. The waitlist Sheet classes are consumed from the pop-up lane exactly as shipped — no forked geometry, no second sheet. Sequencing per COORDINATION.md: whichever of the overhaul / pop-up / seed-form-card builds lands second rebases; the overhaul consumes `seed-form-plates.ts` and the Sheet primitive, it does not create its own.
7. **Heights are targets, not decorations.** Listing card ≤176px (phone) / ≤128px (≥768px) with no packets; sibling strip ≈226px total at 1180; zero-seller region ≈390px resting at 1180; first listing fully inside 390×844. The gate measures these — a build that restores airy 233px cards "for breathing room" fails F-07.
8. **Contrast discipline:** text pairings and the 3px focus outline are exactly as they are today (they pass; Nadia: preserve). The only contrast change is boundaries rising to `--variety-card-border` (3.49:1). Status words never sit on the unknown tint. No new hex values anywhere in the diff.
9. **`templates.css` item X affects every surface's breadcrumbs.** It is correct (house standard) but must be flagged in the PR body as a shared-sheet change, not buried in the variety diff.
10. **Copy strings fixed by this treatment** (bench copies verbatim): status-line formats (§4), "Packet sizes not listed — see the shop for details.", "Sowing notes for {Crop} are still being gathered.", the §1.5 captions, "Not listed yet", "Report this listing", "Report a problem with this page", "Tell us about a seller", "What does 'Small farm' mean?". All other copy — the answer, the honesty sentence, the waitlist block's settled strings, the legend sentence — is existing copy, unchanged.

— Elena, art direction / visual design. Judged against Nadia's 15-point gate; iPad landscape (1180×820) is the width this page will be judged at, and it is the width this treatment was designed against first.
