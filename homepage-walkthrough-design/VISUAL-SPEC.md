# VISUAL SPEC — Seed Directory homepage: welcome + feature walkthrough

- **Surface:** seeds.hues.flowers homepage (`/` only), visual layer for the structure in `UX-SPEC.md` (Nadia) holding the wording in `COPY-DECK.md` (Wren), as ruled in `LEAD-DECISIONS.md` (Hue).
- **Author:** Mina (UI design specialist), 2026-12-02, with the two standing consults applied explicitly: Iris (color theory) and Thea (typography); Ada's WCAG 2.2 AA floor binds every pairing below (nearest passing value of the same color where a value fails — never a different color).
- **Method:** audited from `origin/main` — `app/pages/index/+Page.tsx`, the `home-*` rules in `app/src/templates.css`, `app/src/shell.css`, and the token mirror (`app/src/design-system/tokens.css`, generated from `tokens/tokens.ref.json` → `tokens.sys.json` → `tokens/theme.seeds.json` → `tokens.comp.json`). This redesign **reuses the existing visual system** — hero plate framing, the `.home-how` tinted region, the `.home-how-grid` card layout, `.card`, `PodDivider` / `HomeMotifDivider`, the site's ground tints. No new look is introduced; every value below traces to an existing rule or token, and anything that does not exist is flagged as a question in §9, not invented.
- **Contrast method:** WCAG 2.2 relative-luminance formula (sRGB channels linearized, weighted 0.2126 / 0.7152 / 0.0722; ratio = (L₁ + 0.05) / (L₂ + 0.05)), computed programmatically from the token hex values — not judged by eye, and no ratio is rounded up into a pass.

---

## 1. Audit summary — what the existing system gives this redesign

| System piece | Existing form (source) | Used for |
| --- | --- | --- |
| Page ground | `--sys-color-bg` `#f8f6ec` (`shell.css` `html` / `body::before` grain over it) | Page, notice-strip surround |
| Deeper ground tint | `--sys-color-bg-deep` `#f0e5cb` (ref `seeds.paper-deep`); already the `.site-footer` ground and `--comp-tabbar-background` | Seller band (§6), notice strip (§5) |
| Teaching-region tint | `--sys-color-accent-tint` `#e3ead8` (ref `seeds.leaf-50`); the current `.home-how` ground | Walkthrough region (§3, §4) |
| Card | `.card` — `--sys-color-surface` `#fffdf6`, 1px `--sys-color-border`, radius 18px, soft warm shadow; `.home-how-grid li` padding 1rem | Step cards, feature cards |
| Tinted region | `.home-how` — margin-block 1.5rem, radius 18px, padding 1.5rem 1rem (inline 1.5rem ≥768px) | Walkthrough region container |
| Section heading | `.home-section h2` / `.home-how h2` — Fraunces, 1.5rem, weight 600, margin 0 (shell `h1–h3`: line-height 1.2, letter-spacing −0.01em, `text-wrap: balance`) | Walkthrough H2, band H2 |
| Card heading | `.home-how-grid h3` — 1.0625rem, weight 600, margin 0 | Step H3s, feature-card H3s |
| Card paragraph | `.home-how-grid p` — 0.875rem, `--sys-color-text-muted`, margin-top 0.25rem, line-height inherited 1.6 (Newsreader body) | Step paragraphs, feature-card text |
| Primary button | `.btn` + `.btn-primary` — min-height 44px, padding 0.5rem 1rem, radius 12px, Source Sans 3 1rem/600/1.5, ground `--sys-color-accent-strong`, text `#fff` (comp literal); hover ground `--sys-color-accent` | Band CTA (§6) |
| Pill modifier | `.btn-pill` — radius 999px; the state page's Add Your Farm link is `btn btn-primary btn-pill` (`StateView.tsx`) | Band CTA (§6) |
| Secondary button | `.btn` + `.btn-secondary` — surface ground, `--sys-color-accent-strong` text, 1px `--sys-color-border-strong` (the "hub-link dress") | Notice strip's primary link (§5) |
| Text link row | `.home-section-link` / `.tap` — inline-flex, min-height 44px, 0.875rem, weight 500 | Step / card link rows (§3, §4), strip's secondary link (§5) |
| Notice tokens | `--comp-notice-background` = `--sys-color-bg-deep`; `--comp-notice-border` = `--sys-color-text-soft` (comp layer, from the v2 notice dress) | Notice strip (§5) |
| Coverage line | `.home-coverage` — Fraunces, 0.875rem, `--sys-color-text-muted`, margin-top 1rem | Band proof line (§6) |
| Focus | `:focus-visible` — 3px solid `--sys-color-focus` `#7a3e10`, offset 2px (shell) | All new links/CTA, unchanged |
| Tab-bar clearance | `.tabbar` is 4rem + `env(safe-area-inset-bottom)`, mobile only (<768px); `.site-footer` carries `padding-bottom: calc(6rem + env(safe-area-inset-bottom))` below 768px; `html` carries `scroll-padding-bottom: calc(5rem + env(safe-area-inset-bottom))` | Band CTA clearance (§6) |

**System fact that shapes this whole spec:** the token mirror is **color-only**. `tokens.comp.json` states it in its own header: "Colors only in slice 1 — radius/shadow/spacing comp roles port with their templates, not here." There are **no named type, spacing, radius, or shadow tokens** anywhere in the app. Type and spacing values below are therefore cited by the CSS rule that owns them today (e.g. "`.home-how-grid` gap"), which is the existing system's own form of the same discipline — one value, defined once, reused. Formal tokenization of those layers is flagged as a system question in §9 (Q1), not improvised inside this homepage change.

---

## 2. Page-level placement decisions (one line each)

- **Hero:** unchanged layout and machinery; reframed copy only — no CSS change (one copy-fit flag, §7).
- **Notice strip (filtered renders only):** new slim bordered strip on the deeper ground tint, directly under the hero, before `HomeMotifDivider` (§5).
- **Walkthrough (Parts 1 + 2):** one common region — the existing `.home-how` tinted, radius-18 region, reclassed for the walkthrough — holding the H2, the 3-step `<ol>`, the intro line, and the 2-card feature grid (§3, §4).
- **Recent feed:** moved between the two `PodDivider` bundles exactly as UX §3 orders; **no CSS change** (§8).
- **Seller invitation:** new full-content-width band on the deeper ground tint, plate-framed, last content section before the footer (§6).
- **Dividers:** `HomeMotifDivider` stays in its hero→body slot; cosmos bundle between walkthrough and feed, sunflower between feed and band — all existing classes, no CSS change.

---

## 3. Walkthrough Part 1 — the 3-step learning path

**Container.** The walkthrough region reuses `.home-how` geometry and ground verbatim: background `--sys-color-accent-tint`, border-radius 18px, margin-block 1.5rem, padding 1.5rem 1rem, padding-inline 1.5rem at ≥768px. (Build note: a new class name such as `.home-walkthrough` carrying these exact values, or `.home-how` retained — the values, not the name, are the spec.)

**The list.** `<ol>` with the existing `.home-how-grid` rules, unchanged:

- `list-style: none; margin: 1rem 0 0; padding: 0; display: grid; gap: 0.75rem;`
- One column by default (390px primary); `grid-template-columns: repeat(3, 1fr)` at ≥768px (the existing breakpoint — at 1280px the steps are three-across inside the 72rem shell, a proper desktop layout, not a stretched phone column).

**The cards — boxed, as today.** Each `<li>` keeps the existing `.card` treatment (`--sys-color-surface` ground, 1px `--sys-color-border`, radius 18px, the card shadow) with `.home-how-grid li` padding 1rem. Boxed is deliberate: the cards sit on a tinted region, and the surface card is what separates step from region ground; unboxed text on the tint would collapse the step boundaries the numbering exists to teach. Do **not** add `.card-hover` — these cards are not links; only the link inside them is interactive.

**Numeral treatment (new element, existing values only).**

- Element: a real text element as the first child of each step card, before the H3 — `<span class="home-step-num">1</span>` (and 2, 3). It is **not** a CSS counter or `::marker` (the grid rule sets `list-style: none`), and it is not `aria-hidden`: the numeral is content, read in DOM order, and the `<ol>` semantics carry the same order to assistive tech a second way — redundant encoding, never color-only (Iris).
- Face: the shell heading stack — Fraunces, `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, ui-serif, serif` (the same stack `h1–h3` use).
- Size / weight / leading: **1.5rem, weight 600, line-height 1.2, letter-spacing −0.01em** — the H2 size value (`.home-section h2`) at the shell heading settings. At 1.5rem (24px) the numeral is WCAG large text (3:1 floor); it passes the normal-text floor anyway (below).
- Color: `--sys-color-accent-strong` `#1B4332` on the card's `--sys-color-surface` — **10.89:1**. It is the darkest green in the palette, so the numeral wins the eye before the H3 without any new color or any size beyond the existing scale.
- Position: block, on its own line above the heading, `margin: 0 0 0.5rem` (0.5rem is an existing step — hero H1 margin, `.home-hero` gaps). Above-heading, not inline-left: an inline numeral would steal ~2rem from the step measure at every width and buy nothing; stacked, the full card measure belongs to the heading and paragraph, and the number → heading → text reading order is unambiguous in the squint test.

**Heading and paragraph.** H3 exactly as `.home-how-grid h3` (1.0625rem/600, margin 0). Paragraph exactly as `.home-how-grid p` (0.875rem, `--sys-color-text-muted` on surface = **6.88:1**, margin-top 0.25rem, line-height 1.6 inherited). Step 1's `<strong>focal</strong>` / `<strong>fillers</strong>` inherit the paragraph color and take weight only — emphasis by weight, no new color, no color-only meaning.

**The step's one link — a link row, not an inline link.** Each step ends with its single link on its own row: `margin-top: 0.75rem` (the existing paragraph-rhythm step), rendered with the `.tap` + `.home-section-link` pattern — `display: inline-flex; align-items: center; min-height: 44px; font-size: 0.875rem; font-weight: 500;` color `--sys-color-link`, hover `--sys-color-accent-strong`. This applies to Step 3's "About the data" too: in the current card it sits inline at the end of the paragraph, where its target would be ~22px tall and fail UX §8's ≥44px rule; as the step's link row it keeps its copy, its position after the paragraph, and its status as Step 3's only exit (Lead Decision 3), and gains a passing target. No step gets a second link.

**Measure — the longest step paragraph sits comfortably.** Copy measured character-for-character from the deck (placeholders expanded at three digits, the widest realistic count width): **Step 2 is the longest step at 398 characters** (Step 1: 302; Step 3: 292). The rendered text width, both axes, from the shell outward:

- 390px: viewport 390 − shell padding 2×1rem = 358 → region padding 2×1rem = 326 → card padding 2×1rem = **294px of text width** ≈ 46 characters/line at 0.875rem Newsreader → Step 2 ≈ 9 lines.
- 1280px: shell caps at 72rem (1152) − padding 32 = 1120 → region inline padding 2×1.5rem = 1072 → 3 columns, 2 gaps × 0.75rem → column 349 → card padding 32 = **317px** ≈ 50 characters/line (Thea's 40–50 multi-column range) → Step 2 ≈ 8 lines.
- Height: no rule in this chain sets a fixed height — card height is content height, the grid stretches a desktop row to its tallest card only. Nine lines of paragraph cannot clip, overlap, or overflow at any width; §8 covers 320px and 200%.

---

## 4. Walkthrough Part 2 — the two feature cards

**Same region, same family.** The pair lives inside the same walkthrough region as §3 (Gestalt common region — one H2, "New to cut flowers? Start here," governs both groups), on the same `.card` treatment, with identical H3, paragraph, and link-row styling to the steps. What makes them one family with the steps is everything shared: card ground/border/radius/shadow, padding 1rem, type settings, link row, grid gap 0.75rem.

**What distinguishes them — three things, all structural, none decorative:**

1. **No numeral element.** Nothing in the card's first position; the H3 leads. Absence of the number is the signal — a visitor scanning the region reads "numbered = the path; unnumbered = branches" without a word of explanation.
2. **A different list element.** `<ul>`, not `<ol>` — semantics and styling agree that no order is promised.
3. **A wider grid.** New grid class (build name e.g. `.home-feature-grid`) reusing the `.home-how-grid` values — `list-style: none; margin: 1rem 0 0; padding: 0; display: grid; gap: 0.75rem;` — with `grid-template-columns: repeat(2, 1fr)` at ≥768px instead of three-across. Two-across is itself a distinguisher: the feature cards are visibly broader, calmer objects than the three step cards above them.

**Intro line.** Wren's "Two more things, here when you need them:" sits between the step grid and the feature grid: `margin: 1.5rem 0 0` (the layout-scale step that already separates sections inside this system), body face and size inherited (Newsreader 1.0625rem/1.6), color `--sys-color-text-soft` `#4a4438` on the region's `--sys-color-accent-tint` = **7.83:1**. It is a paragraph, not a heading — no H-level is spent on it (UX §4.4: no separate H2; cards carry H3s).

**Copy fit.** Card B is the longer card at 275 characters (Card A: 187). At 390px the text width is the same 294px as the steps ≈ 46 chars/line → ≈ 6 lines, auto height, no clip. Desktop measure is flagged honestly in §7/§9 (Q5).

---

## 5. Notice strip — Ruling 3 (filtered-URL renders only)

**Placement and presence.** Server-rendered only when `legacyFilterNotice` is non-null; inserted directly under the hero, before `HomeMotifDivider`. When absent, the element does not exist — no reserved space, no layout shift (UX §8). It is a plain `<section>` of page content: no `role="alert"`, no `aria-live`, no dismiss control (UX §5).

**Treatment — page content, not a banner.** The strip borrows the system's existing notice dress, not an alert vocabulary (no icon, no saturated ground, no petal/danger color anywhere near it):

- Ground: `--comp-notice-background` = `--sys-color-bg-deep` `#f0e5cb` — the deeper ground tint, one step warmer/darker than the page ground it sits on.
- Border: 1px solid `--sys-color-border-strong` `#91825C`, border-radius **12px** (the `.recent-list` radius value — the strip is a slim content strip, kin to the feed's list, not to the 18px cards). The border is structural, not decorative: it is what keeps the strip a bounded region when forced-colors mode drops the tint (§8). Border against its own ground: **3.02:1** — passes WCAG 1.4.11's 3:1 non-text floor as measured, not rounded.
- Padding: 0.75rem 1rem (the `.recent-list li` padding values).
- Margin: `margin-block: 0.5rem 0` — the hero's `padding-block-end: 1rem` above it sums to the system's 1.5rem rhythm; `HomeMotifDivider`'s existing `margin-block: 2.5rem 2rem` separates it below.
- Text: inherited body (Newsreader 1.0625rem/1.6), color `--sys-color-text` `#2e2a23` on the strip ground = **11.40:1**. The filter name(s) — in the both-filters form, "Warm season and Direct sow" — are set in `<strong>`, weight only, same color.

**The two links — primary reads primary by dress, not by color alone.**

- Row: `display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; margin-top: 0.5rem; align-items: center;`
- **Primary link** ("Browse varieties with this filter" → the filtered `/variety` view): `.btn` + `.btn-secondary` dress — surface ground, `--sys-color-accent-strong` text (**10.89:1** on its own ground), 1px `--sys-color-border-strong` border, radius 12px, Source Sans 3 1rem/600, min-height 44px from `.btn`. It is the only button-dressed element in the strip, which is what makes it primary; a filled `.btn-primary` here would shout at alert volume in a strip that must stay conversational.
- **Secondary link** ("Browse all crops" → `/crop`): a plain text link — `--sys-color-link` `#1B5E37` on the strip ground = **6.21:1**, base underline (`text-underline-offset: 0.15em`), `display: inline-flex; align-items: center; min-height: 44px` per the `.tap` pattern. Underline + position + the primary's button dress carry the primary/secondary distinction redundantly; color is never the only channel (Iris / WCAG 1.4.1).

**320px stacking.** Content width at 320px: 320 − shell 32 = 288 → strip padding 32 = **256px**. The primary label is 34 characters of Source Sans 3 600 at 1rem ≈ 272px + button padding 2rem — wider than 256px, so the spec is explicit: the button carries **no `white-space: nowrap`**; its label wraps to two lines inside the button (`.btn` sets no fixed height; min-height 44px grows), and `flex-wrap: wrap` puts the secondary link on its own row below. Nothing squeezes, nothing scrolls sideways, both targets stay ≥44px tall. The strip's own text at 256px ≈ 34 chars/line → the both-filters template (202 characters, the longest strip form) runs ≈ 6 lines — auto height, no clip.

---

## 6. Seller invitation band — §4.6

**Tokens named, exactly:**

- Ground: **`--sys-color-bg-deep` `#f0e5cb`** (sys slot `sys.color.bg-deep`, ref `seeds.paper-deep`) — the site's deeper ground tint: the `.site-footer` ground and `--comp-tabbar-background`. This is what separates the band from the walkthrough region (accent **tint**, a green) — the ending is a warm paper depth, not a second green region.
- Frame: border-radius **18px** and padding **1.5rem 1rem** (inline 1.5rem ≥768px) — the plate/region geometry of `.art-frame` / `.card` / `.home-how`; margin-block **1.5rem** (the `.home-how` section rhythm). The band spans the full content width of `.shell-main` (72rem cap) — full-width as a band within the page column, as `.home-how` already is; it does not bleed to the viewport edge, and no bleed mechanism exists in this system to reuse.
- Border token — one deliberate, Ada-driven substitution: `.art-frame` frames with 1px `--sys-color-border` `#e0d5b8`, which measures **1.17:1** against the band ground — a failure of the 3:1 non-text floor for a boundary that must survive forced-colors (§8). Per Ada's rule the fix is the nearest passing value in the same family: **1px solid `--sys-color-border-strong` `#91825C` = 3.02:1** against `--sys-color-bg-deep`. Same warm line family, one step deeper — the value `.packet::after` and `.btn-secondary` already frame with. Flagged here in the open, not smuggled: the band is framed *like* the hero's plate in geometry, with the plate's border token stepped to its nearest passing sibling.

**Contents, in UX order:**

1. **H2** at full section size — the `.home-section h2` values (Fraunces, 1.5rem, 600, line-height 1.2, margin 0), color `--sys-color-text` on the band ground = **11.40:1**. Same size as every other H2 on the page; the band's weight comes from its ground and frame, not from a bigger heading.
2. **Paragraph** — Newsreader body (1.0625rem/1.6 inherited), color `--sys-color-text-soft` `#4a4438` on `--sys-color-bg-deep` = **7.71:1** — the exact pairing the footer already ships on this identical ground. `max-width: 42rem` (the `.home-lede` measure cap), `margin-top: 0.75rem` (the lede's margin step). 266 characters: ≈ 6 lines at 390px (326px text width), and the 42rem cap keeps the desktop line inside the system's established measure (§7).
3. **Proof line** — the `.home-coverage` dress, deliberately: Fraunces, 0.875rem, `--sys-color-text-muted` on the band ground = **5.60:1**, `margin-top: 0.75rem`. The same datum as the hero's coverage line (`{{sellerCount}}`) wears the same typographic dress at both ends of the page.
4. **CTA** — `<a class="btn btn-primary btn-pill" href="/add-your-farm">Add Your Farm</a>`, in a row with `margin-top: 1rem`. This is the existing button style, named: `.btn` (min-height **44px**, padding 0.5rem 1rem, Source Sans 3 1rem/600/1.5, inline-flex) + `.btn-primary` (ground `--sys-color-accent-strong` via `--comp-button-primary-background`, text `#fff` via `--comp-button-primary-text`) + `.btn-pill` (radius 999px) — the identical class trio the state page already uses for its Add Your Farm link. Measured: white on `--sys-color-accent-strong` = **11.08:1**; hover, white on `--sys-color-accent` `#2D6A4F` = **6.39:1**. Both pass 4.5:1 for normal text. The 13-character label is one line at every viewport.

**Bottom spacing / tab-bar clearance.** The band needs **no new clearance value, and the build must not invent one**: the band is not the page's last element — the footer follows it, and the clearance machinery already exists and is already sized for exactly this bar. `.tabbar` height is 4rem + `env(safe-area-inset-bottom)` (mobile only); `.site-footer` carries `padding-bottom: calc(6rem + env(safe-area-inset-bottom))` below 768px — 2rem more than the bar — so the document can always scroll the band's CTA fully clear of the bar; and `html { scroll-padding-bottom: calc(5rem + env(safe-area-inset-bottom)) }` guarantees a *focused* CTA is never scrolled under the bar (WCAG 2.4.11, cited in the shell's own comment). The band's own `margin-block-end: 1.5rem` plus the footer's stem spacing separate it from the footer. At ≥768px the tab bar does not render and the footer's padding-bottom is 2rem — nothing to clear.

**Forced-colors.** The band's border is structural (§8); its text pairings are ordinary text on a ground and remap to system text colors; the CTA's forced-colors behavior is a flagged system question (Q3, §9).

---

## 7. Typography — Thea's standards applied to the existing system

The system has **no type tokens** (§1); the table cites the owning rule for every setting. Faces are the three self-hosted families in `fonts.css`: **Fraunces** (display/headings), **Newsreader** (body), **Source Sans 3** (UI/labels/buttons) — the Print Edition treatment: serif display, calm editorial hierarchy.

| Role | Face | Size | Weight | Line-height | Source rule | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| H1 (hero, unchanged) | Fraunces | 1.875rem / 3rem ≥768px | 600 | 1.2 | `.home-hero h1`, shell `h1–h3` | Color `--sys-color-accent-strong` |
| H2 (walkthrough, band) | Fraunces | 1.5rem | 600 | 1.2 | `.home-section h2` / `.home-how h2` | Letter-spacing −0.01em, `text-wrap: balance` from shell |
| Step numeral | Fraunces | 1.5rem | 600 | 1.2 | H2 size value, shell heading settings | §3 |
| H3 (steps, cards) | Fraunces | 1.0625rem | 600 | 1.2 | `.home-how-grid h3` | — |
| Lede (unchanged) | Newsreader (inherited) | 1rem / 1.125rem ≥768px | 400 | 1.6 | `.home-lede` | `max-width: 42rem`; color `--sys-color-text-muted` |
| Step / card paragraph | Newsreader (inherited) | 0.875rem | 400 | 1.6 (inherited) | `.home-how-grid p` | See flag Q2 |
| Band paragraph | Newsreader (inherited) | 1.0625rem | 400 | 1.6 | `body` | `max-width: 42rem` (lede cap) |
| Intro line (§4) | Newsreader (inherited) | 1.0625rem | 400 | 1.6 | `body` | — |
| Strip text | Newsreader (inherited) | 1.0625rem | 400 | 1.6 | `body` | §5 |
| Proof line | Fraunces | 0.875rem | 400 | 1.6 (inherited) | `.home-coverage` | §6 |
| Links (step/card rows, strip secondary) | Newsreader (inherited) / as `.home-section-link` | 0.875rem | 500 | — | `.home-section-link` | min-height 44px carries the target |
| Buttons (strip primary, band CTA) | Source Sans 3 | 1rem | 600 | 1.5 | `.btn` | — |

**Measure audit (Thea: 45–75 chars single-column, 40–50 in columns, ~66 ideal):**

- Step paragraphs: ≈46 chars/line at 390px, ≈50 at desktop column width — inside both ranges.
- Lede: 377 characters (longest hero text); at 390px the 42rem cap does not bind (358px available) → ≈48 chars/line; at desktop the cap binds at 1.125rem → ≈74 chars/line — at the top of, but inside, the 45–75 range.
- Band paragraph: ≈43 chars/line at 390px (326px at 1.0625rem — marginally under the 45 floor for six lines of short text; acceptable for a 266-character band paragraph, and the alternative is a narrower band, which the section's weight forbids); capped at 42rem on desktop → ≈84 chars/line at body size, which **exceeds** the 75 ceiling — but it is the site's own established lede measure, reused deliberately rather than a new cap invented for one section. Recorded here as a known, inherited deviation, not a silent one.
- Feature cards on desktop: ≈80 chars/line at 0.875rem across the 498px card text width — over the ceiling for Card B's 275 characters (≈4 lines). Flagged as Q5; the mitigations are the short text and the small size, and no existing cap value binds at that width (42rem = 672px > 498px), so a binding cap would be an invented value.

**Two copy-fit observations (measured, for Hue — not layout failures):**

- **H1:** UX §4.1 sets the replacement H1 the job of staying "one line at phone width." Wren's H1 is 49 characters; at Fraunces 600 / 1.875rem (average advance ≈ 0.48em ≈ 14.4px) it estimates ≈706px against 358px available — it will wrap. So did the old H1 (33 chars ≈ 475px). The layout holds the wrap gracefully (`text-wrap: balance`, auto height, no clipping at any width), so this is **not** a CSS problem and needs no CSS change — but if one-line is a hard requirement, only shorter copy can meet it. Hue/Wren's call (Q4).
- **Card paragraph size:** see Q2.

**Text-growth survival (Thea / WCAG 1.4.4, 1.4.10, 1.4.12):** every new or reused container in this design is height-auto with min-heights only (`.btn` 44px); line-height 1.6 already exceeds the 1.5× spacing-override floor; no fixed-height text box exists anywhere in the walkthrough, strip, or band rules. At 200% text / 320 CSS px equivalent, all measures roughly halve in characters per line and all heights grow — nothing clips because nothing is height-bound.

---

## 8. Color — Iris's standards applied

**Palette discipline.** Every pairing below is named as existing tokens; **no new hex was chosen at this drawing board.** Value structure first (Iris's order): the page's value key stays light — page ground ≈ value 9.6, region tint ≈ 9.1, band/strip ground ≈ 9.0, card surface ≈ 9.9 — with hierarchy carried by the one dark step, `--sys-color-accent-strong` (value ≈ 2.5), spent only on the H1, the numerals, and the primary button. Chroma stays gentle and garden-sourced (leaf greens, warm paper) per the Print Edition sensibility; the highest-chroma colors in the palette (`--sys-color-petal`, `--sys-color-danger`) appear **nowhere** in the new content — there is no signal on this page for them to carry, and red-family color is specified only where a signal is intended. Munsell notations are approximate screen readings (sRGB, D65), given so the values can be argued about precisely.

| Token | Hex | Approx. Munsell | Role in this design |
| --- | --- | --- | --- |
| `--sys-color-bg` | `#f8f6ec` | 5Y 9.6/1 | Page ground |
| `--sys-color-bg-deep` | `#f0e5cb` | 2.5Y 9.0/2 | Band ground; strip ground (via `--comp-notice-background`) |
| `--sys-color-accent-tint` | `#e3ead8` | 5GY 9.1/2 | Walkthrough region ground |
| `--sys-color-surface` | `#fffdf6` | 5Y 9.9/0.5 | Step/feature card ground; strip primary-link ground |
| `--sys-color-text` | `#2e2a23` | 5Y 1.6/1 | Band H2; strip text; (body default everywhere) |
| `--sys-color-text-soft` | `#4a4438` | 5Y 2.7/1 | Band paragraph; intro line on the tint |
| `--sys-color-text-muted` | `#595959` | N 3.6/0 | Step/card paragraphs (on surface); proof line (on band ground) |
| `--sys-color-link` | `#1B5E37` | 7.5GY 3.4/5 | Text links (hover: `--sys-color-accent-strong`) |
| `--sys-color-accent` | `#2D6A4F` | 7.5GY 4.0/4 | `.btn-primary` hover ground only |
| `--sys-color-accent-strong` | `#1B4332` | 7.5GY 2.5/3 | Numerals; band CTA ground; strip primary-link text |
| `--sys-color-border` | `#e0d5b8` | 2.5Y 8.5/2 | Card border (decorative hairline on surface cards) |
| `--sys-color-border-strong` | `#91825C` | 2.5Y 5.3/3 | Strip border; band frame border |
| `--sys-color-focus` | `#7a3e10` | 7.5YR 2.8/6 | Focus outline, unchanged |

**Measured pairings (WCAG 2.2 formula, computed from the hex values):**

| Pairing | Ratio | Floor | Verdict |
| --- | --- | --- | --- |
| Band H2: text on bg-deep | **11.40:1** | 4.5 (also passes large-text 3:1) | PASS |
| Band paragraph: text-soft on bg-deep | **7.71:1** | 4.5 | PASS (meets AAA normal-text 7:1) |
| Band proof line: text-muted on bg-deep | **5.60:1** | 4.5 | PASS |
| Band CTA: `#fff` on accent-strong | **11.08:1** | 4.5 | PASS |
| Band CTA hover: `#fff` on accent | **6.39:1** | 4.5 | PASS |
| Band frame: border-strong on bg-deep (non-text) | **3.02:1** | 3.0 (1.4.11) | PASS, as measured |
| Strip text: text on bg-deep | **11.40:1** | 4.5 | PASS |
| Strip primary link: accent-strong on surface | **10.89:1** | 4.5 | PASS |
| Strip secondary link: link on bg-deep | **6.21:1** | 4.5 | PASS |
| Strip border: border-strong on bg-deep (non-text) | **3.02:1** | 3.0 (1.4.11) | PASS, as measured |
| Numeral: accent-strong on surface | **10.89:1** | 3.0 large / 4.5 normal | PASS both |
| Step H3: text (inherited) on surface | **14.02:1** | 4.5 | PASS |
| Step/card paragraph: text-muted on surface | **6.88:1** | 4.5 | PASS |
| Step/card link: link on surface | **7.63:1** | 4.5 | PASS |
| Intro line: text-soft on accent-tint | **7.83:1** | 4.5 | PASS |
| Walkthrough H2: text (inherited) on accent-tint | **11.57:1** | 4.5 | PASS |
| Focus outline: focus on bg-deep / accent-tint / surface | **6.65 / 6.75 / 8.17:1** | 3.0 (1.4.11) | PASS |

**Grayscale / squint check (reasoned from the values):** with hue removed, the page still reads ground (9.6) → tint region (9.1) → white cards (9.9) → deep band (9.0, the darkest ground on the page, correctly last and heaviest) → dark numerals and CTA (2.5) as the only near-black accents. Hierarchy survives without color. No meaning on the page rides on hue alone: steps are numbered *and* ordered *and* listed; primary vs. secondary strip links differ by dress, underline, and position as well as color; the band is bounded by a border, not only a tint.

---

## 9. Responsive, states, and the recent feed

**Breakpoints.** Only the system's existing breakpoints are used: the grid switch at ≥768px (steps 3-across, features 2-across, hero two-column, band/region inline padding 1.5rem) and the shell's 72rem cap. 390px is the designed primary; 1280px is a proper wide layout (two grids at full column count, band at full content width — nothing is a centered phone column).

**320px / 200% reflow.** Widths recomputed at 320px: shell content 288px; walkthrough card text 224px (Step 2 ≈ 35 chars/line, ≈12 lines, auto height); strip text/links as §5 (button label wraps inside the button, secondary link wraps to its own row); band text 256px, CTA label one line. No rule in the design sets a fixed width or height on text content, no `nowrap` is introduced, and every grid is `1fr`-based with `min-width: 0` inherited from the box model — **no horizontal scroll at 320px, 390px, or 1280px, and none under 200% text or the 1.4.12 spacing overrides** (line-height 1.6 ≥ the 1.5× override; containers grow).

**Forced-colors survival.** Meanings are structural, per UX §8: the strip and the band are bounded by real 1px borders (which forced-colors remaps to system border colors — the regions remain regions when their tints drop to Canvas); the step/feature distinction is list semantics + the numeral glyph, not tint; links keep underlines (secondary) or button borders (`.btn-secondary`, band CTA — see Q3). The paper-grain `body::before` and the motif already carry their own forced-colors rules in the shell/templates and are untouched.

**Reduced motion.** The new content introduces no motion. The only transitions in reach are `.btn`'s existing 160ms background transition, and the shell's global `prefers-reduced-motion` kill-switch already covers it. Step/feature cards get no hover motion (no `.card-hover`, §3).

**States.** Per UX §8: recent-feed empty state unchanged ("Nothing new yet."); coverage line without `lastUpdated` unchanged; strip absent = element absent (no CLS on the resting prerender, since the strip only exists in SSR responses to filtered URLs); no selected/disabled/loading states exist in the new content.

**Recent feed — position change only, no CSS change (confirmed).** The feed's styling (`.home-section`, `.home-section h2`, `.recent-list` and children) is entirely class-based and position-independent: a grep of `templates.css` finds **no** `:first-child`, `:nth-*`, or sibling selector targeting `.home-section`, `.home-how`, or `.recent-list` (the only `nth-child` rules in the file belong to `.listing-swap`, an unrelated component). Moving the section between the cosmos and sunflower `PodDivider`s — whose own `margin-block: 0.5rem` travels with them — therefore needs **zero CSS changes**; the vertical rhythm at its new neighbors is composed entirely of existing values (divider 0.5rem + section `padding-block: 1.5rem`).

---

## 10. What the existing system lacks — flagged as questions, not decided

- **Q1 — No type / spacing / radius / shadow tokens exist.** The token mirror is color-only by its own header; every non-color value in this spec is cited by owning CSS rule. *Question for Hue:* should formal type/spacing tokenization be commissioned as its own system pass? This build should not invent token names for one page — but the gap is real and every future surface will hit it.
- **Q2 — Card paragraph size vs. Thea's floor.** `.home-how-grid p` sets step/card paragraphs at **0.875rem (14px)**, below Thea's 16px working floor for screen reading text (Butterick: 15–25px). It passes contrast (6.88:1) and the texts are short (≤398 chars), and it is the site-wide card voice — changing it for the walkthrough alone would break the card family this spec is required to reuse. *Question for Hue/Thea:* accept as the existing system's short-form card text, or commission a system-wide card-text size change as separate work? Not decided here.
- **Q3 — `.btn-primary` anchors in forced-colors mode.** `.btn` sets `border: 0` and `.btn-primary`'s identity is its filled ground; under forced-colors the fill drops and a link-button can lose its button read (the text remaps to LinkText on Canvas). This affects every `.btn-primary` anchor on the site (the state page's Add Your Farm link included), so any fix — e.g. a forced-colors border on `.btn-primary` — is a system change, not a homepage one. The band region itself survives forced-colors via its border regardless. *Question for Hue/Ada:* commission the system-level forced-colors button treatment?
- **Q4 — H1 one-line job vs. measured wrap.** §7: Wren's H1 wraps to two balanced lines at 390px by advance-width estimate, as the current H1 already does. Layout needs no change. *Question for Hue/Wren:* is one line a hard requirement (→ shorter copy) or a preference the balanced two-line wrap satisfies?
- **Q5 — Feature-card desktop measure.** ≈80 chars/line at desktop (§7), over Thea's 75 ceiling, for texts of ≤275 characters. No existing measure cap binds at that width, so capping would mean inventing a value. *Recommendation, not decision:* accept for these two short cards; revisit if card copy grows. Hue's call.
- **Decided-with-flag (not open): the band's border token.** `.art-frame`'s literal border token fails Ada's floor on the band ground (1.17:1), so §6 applies Ada's own rule — nearest passing value in the same family, `--sys-color-border-strong` at 3.02:1 — and records the substitution openly. If Hue prefers literal plate fidelity over the non-text floor, that is an Ada-floor waiver only Dustin can give; this spec does not waive it.

---

## 11. Verification — what was checked, and how

- **Longest-copy fit (the task's (d)):** every Wren string was measured character-for-character with placeholders at maximum realistic width. Longest overall: Step 2 paragraph, **398 chars**; lede 377; Step 1 302; Step 3 292; Card B 275; band paragraph 266; strip both-filters template 202. Fit was checked by **rendered-element arithmetic on both axes** — content width derived stepwise from the real rules (viewport → `.shell-main` padding → region padding → card padding → text width: 294px at 390px, 317px per desktop step column, 224px at 320px), characters-per-line estimated from the actual faces/sizes, and height checked against the rules: **no fixed height exists in any container in the chain**, so the longest paragraph (≈9 lines at 390px, ≈12 at 320px) cannot clip or overflow; the strip's longest form and its button label were checked the same way at 256px (§5). **Confirmed: the layout holds Wren's longest copy at 390px without clipping or overflow.**
- **Contrast:** every new pairing computed with the WCAG 2.2 luminance formula from the token hex values (§8 table) — band and strip pairings all pass 4.5:1 for text and 3:1 for the structural borders, with no rounding-up.
- **Tokens:** every color, type, and spacing value in §§3–6 traced to a named token or a named existing CSS rule; the only deviations are the flagged ones in §10.
- **Structure:** Nadia's section order, heading outline (one H1; H2s in page order; steps/cards H3), `<ol>`/`<ul>` semantics, link counts per step (exactly one), and Ruling 3's strip behavior are unchanged by anything in this visual layer.
- **Deliberately left unchecked (for the build + Quinn's gate, per UX §10):** rendered DOM measurement on the built surface (this spec is pre-build; the arithmetic above is the rendered-element logic the build's DOM checks must confirm, at 390/1280/320px and 200%), the filtered-URL matrix, and the live forced-colors render. Those belong to the build's handoff checklist, not to a paper spec.
