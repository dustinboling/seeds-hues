# Tab Bar D1 — Reconciliation Addendum (2026-12-08)

**Status: BINDING on the TAB build.** Dustin directed the build on 2026-12-08
("a fancier tab bar like the main website has"), unfreezing the D1 design.
This addendum reconciles the frozen 2026-11-22 design with the main website's
(hues.flowers) tab bar AS IT STANDS on 2026-12-08, measured from the live
site's shipped HTML/CSS by Hue. Where this addendum and the frozen design
documents conflict, this addendum governs; every conflict is named inside.

Settled and NOT reopened by this addendum: five tabs Home · Varieties ·
Crops · Sellers · Search; Crops crowned centre; the centre plate carries the
three-seeds icon art (the shipped favicon art); the painted medallion stays
OUT; hide-on-scroll per the delta gate (220 ms dwell, AH8, clearance formula,
transform-only hidden state); desktop header stem-rule active treatment,
header never hides.

Contents: §A Mina (mechanics) · §B Elena (visual) · §C Ada (ruling on Delta
V1, with A5-V1 / A6-V1 verbatim — these two assertions REPLACE A5 / A6 in the
build gate list).

---

# §A — Mina, UI mechanics

# Tab Bar Reconciliation Addendum — MECHANICS half

**Seat:** Mina, UI Design (mechanics — geometry, targets, motion values, transit
mechanics. The visual layer is Elena's half, `RECONCILE-ELENA.md`; behaviour is
Nadia's `HIDE-BEHAVIOR-UX.md`; floors are Ada's `ADA-RULINGS-HIDE.md`; the gate
list amended in §3 is Quinn's `QA-GATE-delta-hide.md` §4.)
**Commission:** Dustin's direction to build the frozen D1 "Center Plate" bar for
seeds.hues.flowers, "fancier, like the main website has."
**Record reconciled:** `UI-DESIGN.md`, `UX-STRUCTURE.md`,
`HIDE-BEHAVIOR-UI.md` (esp. §1.3), `HIDE-BEHAVIOR-UX.md`,
`QA-GATE-delta-hide.md` (esp. §4), `ADA-RULINGS-HIDE.md`, build brief
`muse-tasks/tab-bar-d1-build.md` — all on `origin/main` — against the main
site's (hues.flowers) CURRENT live bar, pulled 2026-12-08 (ground truth as
handed to this seat, §1, column 2).
**Settled and NOT re-opened:** set **Home · Varieties · Crops (plate) ·
Sellers · Search**; Crops crowned centre, plate carries Elena's three-seeds
art (same art as the favicon); hide-on-scroll per the delta-gated spec
(**220 ms dwell governs**, AH8 no-hide-during-press, clearance =
**measured H + 28 px + safe-area** in both states, transform-only hidden
state, focus-forced show snaps); desktop header gets the stem-rule active
treatment and **never** hides; bar hidden at **≥ 768 px**; `line-strong` in
this component **#91825C**.
**Method:** minimal adoption. A main-site trait is adopted only where it is
genuinely better or is what "like the main website" plainly means. Every
adoption, partial adoption, and deliberate non-adoption is registered in §1.
Everything not listed there is frozen D1, unchanged.

**Coordinate system for all of §2** (state it once, build from it): origin
**y = 0 at the disc's top edge**. The panel's top rule sits at **y = 20**;
the band runs **y = 21 … 85** (64 px); the safe-area strip **S** follows.
**H** keeps its frozen meaning throughout: the rendered **band** height
(64 px at 100 % text, grown under Bar B). The nav's border box is the band
only — **65 px + S** (1 px rule + H + S padding) — and the disc overflows it
upward by design, exactly as frozen.

---

## 1. Delta table — main site's evolution vs the Nov 22 D1 design

| # | Main site, current (live 2026-12-08) | Nov 22 D1 / current seeds | Seeds adopts | Why |
|---|---|---|---|---|
| M1 | **Layered construction:** a painted plate artwork image over a **solid** panel (`:before`, `background: var(--color-bg)`) | Bar ground is `paper-deep` at 92 % + backdrop blur (frozen A5/A6); plate is a disc set into that wash | **ADOPT the construction, in seeds' materials:** solid panel (nav background, solid `paper-deep`, no translucency, no backdrop filter anywhere in the component) + the painted plate layer on top of it. Panel's top border at **full-strength `line-strong` #91825C** — main's 60 %-strength border is **not** adopted | Solid ground is genuinely better: it kills the worst-pixel contrast variance Ada's A1 exists to sample, and a blurred panel cannot leave cleanly on hide (Elena V1, concurred). The 60 % border would composite to ≈ 2.2 : 1 on `paper-deep` — below the SC 1.4.11 floor the #91825C value sits exactly on (3.0217 : 1, A-H6). The floor wins over the recipe |
| M2 | Bar box is **390 × 112 px, fully contained** — the arch lives inside the box; panel top edge at **47 px**, so the flat panel is **65 px** tall | Disc **overflows** the band: nav box 65 px + S, disc rises 20 px above it; band + rule = **65 px** | **DO NOT adopt the 112 px box or the 47 px offset.** The D1 envelope stands whole: 64 px band, 20 px rise, disc overflow, and every number derived from them (clearance formula, hide travel form, top zone) | The two panels are the *same* 65 px — main spent its extra 47 px on arch headroom seeds doesn't carry (no wide arch painting, Elena §0). Re-boxing the bar would re-derive the entire delta-gated hide package for a silhouette Dustin didn't ask to change. What transfers is the *layering principle* (M1), not the dimensions |
| M3 | Tabs row **flex, 390 px wide, centred**; every link is the **full 112 px** height — the whole column is the target | Row `max-w-lg` (512 px), five equal columns; flank links = band height (64 px); **centre link already = column × (band + rise)** as frozen | **PARTIAL.** (a) Row width becomes **`min(390px, 100%)`, centred** — main's tight centred cluster replaces the 512 px cap. (b) Full-height targets: **centre only**, as frozen — flank links stay band-height | (a) "Like the main website" plainly includes its centred 390 px cluster; at ≥ 390 px each column is 78 px, the shipped comfort benchmark. (b) Main can run full-height links because its arch art fills the headroom over every tab; seeds has paint over the centre only. Extending flank targets 20 px into bare page is invisible target over content — a mis-tap surface, not a mechanic improvement |
| M4 | **Per-tab vertical shifts ride the arch:** Home 0, Visit −3.5, Help −7.1, Arcade +7.1, Music +3.6, More 0 (translate on the `li`) | No shifts — all five content groups on one baseline | **ADOPT the magnitudes, symmetrised:** Home **+7.1**, Varieties **+3.6**, Crops **0**, Sellers **+3.6**, Search **+7.1** px, on the content wrapper (§2.4) | Main's sign pattern is a *slope* across six tabs around an off-centre crown. Seeds' crown is the centred disc, so the arch is symmetric: content sits lower as it leaves the crown (+ = down). Same values, same mechanic, correct symmetry for this bar's geometry |
| M5 | Each flank tab carries a **painted medallion image, 32 × 32 px**, at top 55 px | Flanks carry Mina's filled-silhouette glyphs, 24 px (§1.1 of `UI-DESIGN.md`) | **DO NOT adopt painted flank medallions. ADOPT the 32 px slot:** glyph renders 24 px centred inside a 32 × 32 px slot (§2.4) | The medallion is ruled out by Dustin for this bar (Elena §3, concurred); four new paintings is also the chroma budget spent four extra times. The 32 px slot is free — it is the size main's eye expects over a label, and the silhouette family was drawn for it |
| M6 | Centre-special tab: **74 px disc at top 10 px** (its centre lands exactly on the panel line at 47 px), **gold drop-shadow glow**, and a **flourish animation, 0.78 s, swell 1.08** | Centre plate: **56 px disc**, 20 px rise / 36 px seated (centre 8 px *below* the rule), `shadow-listing-flat` only, artwork never scales | **PARTIAL.** Disc stays **56 px at D1's seat** (§2.3). **Gold glow ADOPTED** (Elena V3): a static gold halo in seeds' `accent-ink` #7D621C, layered *with* `shadow-listing-flat`, identical in every state. **Flourish / swell NOT adopted** | 74 px would re-derive rise, obstruction, and clearance against the settled formula for size alone. The glow is the centrepiece's identity and costs no geometry. The swell is a scale on the landmark — frozen D1 bars it outright ("artwork is not a state channel"; a scale moves the target under the finger), and a 0.78 s animation on the crown is exactly what the reduced-motion floor exists to refuse |
| M7 | Labels at fixed **top 92 px**, caption size, letter-spacing **.02 em**, weight **500** inactive / **semibold** active, faint / strong colour | Thea's setting: **12 px, 600 / 700, +0.01 em**, sentence case, flow-laid under the glyph | **Placement principle ADOPTED** (one fixed label line under the mark, §2.4 gives the tops); **values NOT adopted** — Thea's setting stands whole (Elena V4, concurred) | Thea ruled this bar's label role in the D1 chain; main's 500-weight faint label is *quieter* than seeds' floor discipline allows an inactive label to be. Nothing about "like the main website" asks seeds to whisper its navigation |
| M8 | **Press feedback: link `transform` scale, 150 ms `cubic-bezier(.22,.9,.3,1)`; `:active` scale .92** | Pressed = `leaf-50` well (flanks) / halo (plate) fades in, colour only, **150 ms ease-out** (`tabbar.motion`); "pressed never resizes or moves the control" | **DO NOT adopt the scale.** Frozen well / halo and the 150 ms ease-out stand unchanged (Elena, press notes, concurred) | A .92 scale shrinks the painted target under a resting finger — the precise failure AH8's no-hide-during-press rule guards in the scroll axis. Seeds already has a press channel that costs no geometry. Main's curve and seeds' ease-out at the same 150 ms are the same feel family; the difference is not worth a moving target |
| M9 | The main bar **does not hide on scroll** | Seeds: hide-on-scroll is **Dustin's Q6 ruling**, delta-gated with Ada's rulings | **DO NOT adopt.** Seeds' hide stands, untouched, on the new construction (§2.6) | Q6 is a direct ruling for *this* bar that post-dates and overrides any inference from the main site's behaviour. "Like the main website" was said about fancy, not about scroll behaviour |
| M10 | Active state in the bar = colour + weight only, **no marker shape** | Flank **stem rule** (28 × 3 px, reserved slot) + plate **ring** (2 px rest / real 3 px `leaf` active) + `aria-current` | **DO NOT adopt.** The frozen channels stand (Elena V5, concurred) | Main's model is *weaker* than seeds' settled one: it spends the state on colour alone, which fails seeds' shape-channel discipline and grayscale read. Evolution is not automatically improvement; this trait is a regression for this bar |
| M11 | Bar renders **only in mobile chrome** (desktop uses the header); fixed bottom, **z-index 40**, `padding-bottom: env(safe-area-inset-bottom)` | Identical: `md:hidden` (hidden ≥ 768 px), z-40, safe-area padding shipped | **NO DELTA** — already the same mechanic on both sites | Recorded so the build doesn't "reconcile" what was never different |

---

## 2. Buildable mechanics for the seeds bar

### 2.1 Layer stack (bottom to top)

1. **Panel** — the nav element itself: `position: fixed; bottom: 0; z-index: 40`,
   solid `paper-deep` background (no translucency, no `backdrop-filter`),
   `border-top: 1px solid #91825C`, `padding-bottom: env(safe-area-inset-bottom)`.
   Main builds this as a `:before` over 47 px of artwork; seeds' panel *is* the
   bar body, because seeds' painted layer is the disc, not a wide arch (M2).
   The panel background paints through the safe-area strip, as shipped.
2. **Tabs row** — `ul`, width `min(390px, 100%)`, centred, height = **H**
   (64 px at Bar A), five equal columns (78 px at 390 px viewport; 64 px at
   320 px). At viewports between 391 and 767 px the row stays 390 px centred
   and the panel runs full width behind it — main's cluster on a full-width
   strip.
3. **Centre disc** — inside the centre link (§2.3), painted above the panel,
   carrying the 52 × 52 px three-seeds image (Elena §2.2 composition).

No other layers. No wide artwork image exists in this component.

### 2.2 Plate / panel geometry — the explicit reconciliation

Main's construction, decomposed: **total 112 = 47 headroom + 65 panel**, and
its 74 px disc is centred on the panel line (top 10 + 37 = 47).
Seeds' construction, decomposed: **total painted height 85 + S = 20 rise +
65 panel**, and the 56 px disc is seated 20 / 36 across the rule.

The mapping is therefore one line: **the panel is the same 65 px on both
sites; main's 47 px of arch headroom is the part seeds does not carry.**
Seeds' disc keeps D1's seat — it is *not* re-centred on the panel line
(main-style centring would give a 28 px rise and void the settled clearance
formula for an 8 px silhouette change):

| Quantity | Value |
|---|---|
| Disc diameter (`tabbar.plate.diameter`) | **56 px** |
| Disc top | **y = 0** (20 px above the rule) |
| Disc bottom | **y = 56** (36 px seated in the band) |
| Disc centre | y = 28 — **8 px below the rule** (the frozen 20 / 36 split, stated unambiguously; `UI-DESIGN.md` §2's "centre on the rule" wording is superseded by these numbers, which are the ones its own rise figure already implied) |
| Panel top rule | **y = 20**, 1 px, #91825C full strength |
| Band | y = 21 … 85, **H = 64 px** at Bar A |
| Total painted obstruction | **85 px + S** — unchanged from the frozen derivation |
| Clearance (both states, state-independent) | **`scroll-padding-bottom` and footer clearance = H + 28 px + S** (= 92 px + S at Bar A) — the settled formula, verbatim, because H and the rise did not move |

New / amended tokens: `tabbar.row.width` = `min(390px, 100%)` (NEW);
`tabbar.arch.shift.inner` = 3.6 px, `tabbar.arch.shift.outer` = 7.1 px (NEW);
`tabbar.glow` = gold halo per Elena V3 (NEW, §2.3);
`tabbar.hide.translate` **amended** (§2.6). All other D1 tokens stand.

### 2.3 Centre Crops treatment (the analogue of main's 74 px raised disc)

- **Disc:** Ø **56 px**, top at y = 0, horizontally centred on the centre
  column. Construction per Elena §2.2: `paper` #F8F1E1 ground, three-seeds
  image rendered **52 × 52 px centred inside the disc** (subject inside the
  Ø 48 px safe disc), rest ring **2 px #91825C**, active ring **real 3 px
  border** in the active green (A4b construction), `aria-current` on the link.
- **Glow (adopted from main's gold drop-shadow, in seeds' form):** main
  glows a raster disc with a filter; seeds' disc is a bordered element, so
  the glow is a **box-shadow halo** — indicatively `0 0 18px` in
  `accent-ink` #7D621C at ~35 % alpha (Elena V3) — **layered with**
  `shadow-listing-flat` under the lower arc, which keeps the disc seated.
  The glow is **static and identical in every state** (rest / active /
  pressed / focused): decoration only, never a state or boundary channel.
  It paints up to ~18 px above the disc's top over the page; it is paint
  only — box-shadow is never hit-testable and intercepts no pointer.
- **No flourish, no swell, no scale, ever** (M6): the disc and its artwork
  carry no animation and no transform in any state, at any motion setting.
- **Pressed:** the frozen `leaf-50` halo ring outside the ring, colour only.
- **Label "Crops":** inside the band under the disc, top at **band-local
  y = 38** (disc bottom is band-local 36; 2 px gap), same type setting as
  every flank (§2.4). No stem rule on the centre tab — the ring is its
  marker, as frozen.

### 2.4 Flank tabs — slots, arch shifts, label line, stem rule

Layout inside each flank link is **flow** (this is what lets Bar B grow,
§2.8); the Bar A positions it produces, band-local (rule = 0):

| Part | Bar A position |
|---|---|
| Medallion slot (NEW size, M5) | 32 × 32 px, top **3 px** (flow: `padding-top: 3px` on the content wrapper) |
| Glyph inside slot | filled silhouette, **24 px**, centred in the slot |
| Label | top **38 px**, 12 px / line-height 1 (flow: 3 px margin under the slot) — one label line for all five tabs; the centre label (§2.3) lands on the same 38 px line before shifts |
| Stem-rule slot | **5 px reserved on every flank**, top **52 px**; the rule itself 28 × 3 px, radius 4 px, centred, painted only on the active flank |

**Arch shifts (M4)** apply to the **content wrapper** (slot + label + stem
slot as one group) as a static `transform: translateY(…)`:

| Tab | Home | Varieties | **Crops** | Sellers | Search |
|---|---|---|---|---|---|
| Shift | **+7.1 px** | **+3.6 px** | **0** (disc seat is fixed) | **+3.6 px** | **+7.1 px** |

Worst case check, outer tabs shifted +7.1: stem rule paints at
52 + 1 + 7.1 = **60.1 … 63.1 px < 64** — inside the band, never in the
safe-area strip. The shift is a transform on the wrapper only: **the link's
hit box never moves** (§2.5), and the shift does not participate in layout,
so it cannot change H.

### 2.5 Tap-target geometry

- **Flank links:** full column width × **H** (78 × 64 px at 390 px viewport;
  64 × 64 px at 320 px) — ≥ 44 px on both axes everywhere, as shipped.
- **Centre link:** full column width × **(H + 20 px)** — the link extends
  20 px above the band to contain the disc (Bar A: 78 × 85 px; 64 × 85 px
  at 320 px). The disc (56 px) sits wholly inside it. This is the frozen D1
  centre target; main's full-height-everywhere model is not adopted (M3).
- Targets abut with no gap, as on main and as shipped; no target enters
  the safe-area strip (links live in the row; S is nav padding below it).
- Focus: the global 3 px `:focus-visible` ring renders inside the link
  box; on the centre link the ring follows the full (H + 20) box, disc
  included — nothing in the layer stack clips it (no `overflow: hidden`
  on nav, row, or centre cell, as frozen).

### 2.6 Hide-on-scroll transit over this construction

Behaviour is Nadia's, values frozen (24 down / 12 up, 2 px dead zone,
**220 ms dwell**, zones, AH8 press suppression, focus contract) — this
section is only the transit mechanics over the reconciled layers:

- **One transform, on the nav, carrying everything:** panel, row, all
  wrappers (with their static arch shifts undisturbed), disc, artwork,
  rings, and glow translate as **one rigid unit**. No child gains, loses,
  or changes a transform during transit; opacity never animates; the only
  animated property is the nav's `transform` (frozen §2.3/§3 form).
- **Distance — one forced amendment.** The frozen value
  `translateY(calc(100% + 22px))` was derived when nothing painted above
  the disc. The adopted glow (§2.3) reaches ~18 px above the disc's top,
  so at the old offset the glow's upper fringe would remain painted at
  full hide — an AH5 failure wearing the crown's own light. The token is
  therefore amended to:

  > `tabbar.hide.translate` = **`translateY(calc(100% + 40px))`**
  > (20 px rise + 18 px glow reach + 2 px edge clearance)

  Total travel at Bar A: 65 + S + 40 = **105 px + S**, putting the disc's
  top 20 px past the viewport edge and the glow's reach 2 px past it.
  **AH5's assertion (nothing painted, nothing hit-testable) stands
  unamended** — only the travel value that satisfies it grows. See §3, C1.
- **Durations / curves:** frozen — hide **180 ms** `cubic-bezier(0.4, 0, 1, 1)`,
  show **220 ms** `cubic-bezier(0, 0, 0.2, 1)`; interruption reverses from
  the current rendered offset; two resting states only. Reduced motion:
  instant swaps under the shipped global rule + AH4's script gate.
  Focus-forced show **snaps** (A-H3), glow and all, in the first frame.
- **Clearance does not move:** §2.2's formula holds identically in shown
  and hidden states; no hidden-state selector touches either property
  (AH1). The glow is not obstruction and enters no clearance figure — it
  is translucent paint over content that remains visible beneath it.

### 2.7 Safe area

Unchanged from shipped/frozen, restated on the new layers: nav
`padding-bottom: env(safe-area-inset-bottom)`; the solid panel background
paints through the strip in the shown state; no target, label, rule, or
disc part ever sits in it (worst case §2.4: lowest paint at band-local
63.1 px); in the hidden state the strip leaves inside the translated box
and nothing — panel, glow, or shadow — remains painted in it.

### 2.8 ≥ 768 px and Bar B (200 % text) on this geometry

- **≥ 768 px:** the nav is `display: none` (current seeds behaviour,
  kept). Every reconciled layer lives inside the nav, so nothing else
  needs hiding. The desktop header receives the stem-rule treatment only
  and **never hides** (D-H1 stands).
- **Bar B:** labels wrap inside their slots and the band grows — **H** is
  measured, never capped. On this geometry, growth is panel-only and
  downward: the disc (56 px), its 52 px image, the glow, the rise (20 px),
  and the arch shifts are all **fixed** (artwork and transforms do not
  scale with text); flow layout (§2.4) pushes each label's stem slot down
  ahead of the growth; the centre label wraps under the unmoved disc.
  Every derived value follows by its existing form, with no new constant:
  clearance = **H + 28 px + S**; hide travel = `calc(100% + 40px)`, whose
  percentage absorbs the grown box while its +40 px (rise + glow +
  clearance) is text-independent and unchanged; top zone follows Nadia's
  formula on the measured obstruction. AH2 / AH9 re-run on this box (§3).

---

## 3. Assertion-list changes to `QA-GATE-delta-hide.md` §4

**Additions only.** Every item in the §4 list as amended by the delta gate
(A1, A3–A5 as re-stated, AH1–AH9, H1–H19, D-H1, D-H2) stands, except the
two named conflicts at the end of this section. New assertions, prefixed R:

- **R1 — Disc and artwork rendered rects.** At 390 px and 320 px: the
  disc's rendered rect measures a true **56 × 56 px** at y = −20 relative
  to the band top, and the three-seeds image's rendered rect a true
  **52 × 52 px** centred inside it (the fitted-artwork exemption from
  `img { max-width: 100% }` must be present — measure the DOM rect, not
  the file). Joins the existing plate render check in §4.
- **R2 — Solid panel.** The nav's computed background is solid `paper-deep`
  with **no `backdrop-filter`** anywhere in the component; computed
  `border-top` is 1 px **#91825C** (extends AH6's token check to the
  panel's computed style on the solid ground).
- **R3 — Row and arch shifts.** Row rendered width = `min(390px, 100%)`,
  centred. Computed transforms on the five content wrappers measure
  **+7.1 / +3.6 / 0 / +3.6 / +7.1 px** in tab order, while the five link
  rects are unshifted, abutting, and each ≥ 44 × 44 px (centre link
  height = H + 20). At 320 px the outer stem rule, when active, paints
  no lower than band-local 63.1 px.
- **R4 — Glow discipline.** The disc's computed `box-shadow` includes the
  gold halo and `shadow-listing-flat`, **identical in rest, active,
  pressed, and focus states**; the disc and its image carry **no
  animation and no transform in any state**, including `:active`
  (no flourish, no swell — the M6 non-adoption, made testable).
- **R5 — Press form.** Flank `:active` shows the `leaf-50` well and the
  plate `:active` the `leaf-50` halo, with **no scale or size change on
  any link in any state** (computed transform on a pressed flank link =
  the wrapper's arch shift only, on the wrapper; the link itself
  untransformed). Extends A3's pressed-state check.
- **R6 — Hide over the layered construction.** At full hide, sampled at
  the centre column and both outer columns: **zero painted pixels** of
  panel, disc, artwork, ring, **or glow**, and computed nav travel =
  border-box height + **40 px**. Mid-transit frames show one shared nav
  transform with no child-transform delta. Extends AH5 / H1.
- **R7 — Bar B on the reconciled box.** At 200 % text: disc rect still
  56 × 56, image still 52 × 52, glow and arch shifts unchanged, artwork
  unscaled; clearance measures **H + 28 px + S** against the grown H and
  the R6 full-hide measurement still passes. Extends AH2 / AH9.
- **R8 — Label line.** At Bar A, all five labels' tops measure at
  band-local **38 px + their tab's arch shift** (45.1 / 41.6 / 38 / 41.6 /
  45.1 in tab order — centre unshifted), and activating any flank moves
  no label, glyph, or rule (the reserved-slot no-shift check, extended
  to the shifted wrappers).

**Named conflicts (the only two):**

- **C1 — Hide travel value.** `HIDE-BEHAVIOR-UI.md` §9.2 /
  `tabbar.hide.translate` = `calc(100% + 22px)` is **superseded in value**
  by `calc(100% + 40px)` (§2.6), forced by the adopted glow's 18 px reach
  above the disc. AH5 and H1 stand unamended; the build brief must carry
  the amended value, and the gate measures travel against §2.6, not §9.2.
- **C2 — Ground freeze.** Ada's A5/A6 froze the bar ground at `paper-deep`
  **92 % + blur**; M1's solid panel changes that token, and under A6's own
  clause the affected ruling is void until re-measured. The §4 list's A1
  therefore re-runs **on the solid ground** (its worst-pixel sampling
  method is moot on a solid panel — the sample becomes a direct measure),
  and the build brief must carry a note that **Ada re-freezes the ground
  token** before the build gate closes. AH6's boundary ruling is
  unaffected: its 3.0217 : 1 figure was always computed on solid
  `paper-deep`.

Nothing else in §4 is touched. In particular the reconciliation does not
weaken AH1 (clearance identical in both states), AH3 (snap), AH4
(reduced-motion mechanism), AH7 (forced colors — the glow vanishes there,
the real borders carry every boundary, per Elena §4), or AH8 (press
suppression — §2.6's transit never begins under a resting finger, and
M8's rejected scale would have worked against it).

---

## Verification checklist (this seat's playbook)

- [x] Structure unchanged from the pick — set, order, crown, desktop scope
      exactly as ruled; only main-site *mechanics* reconciled, each in §1
- [x] Every value traces to a frozen token, a token named NEW/amended in
      §2.2, or Elena's visual half (glow, disc composition) — no raw
      one-off numbers in the spec body
- [x] All states covered on the new construction: rest · active · pressed ·
      focus-visible · no-tab-lit · shown · hidden · mid-transit ·
      reduced-motion swap · Bar A and Bar B · safe-area in both states
- [x] No layout shift: clearance static across states; arch shifts and
      press are transform/colour only and never move a hit box
- [x] Focus: ring unobscured on the full centre box; focus-forced snap
      carries every layer in the first frame (AH3)
- [x] Artwork: three-seeds image placed whole at 52 px inside the disc,
      never cropped or stretched; no wide artwork layer invented
- [x] Conflicts flagged, not resolved silently: the panel-line wording
      (§2.2), the travel value (C1), the ground freeze (C2)
- [ ] Deliberately unchecked by this seat: the visual deltas themselves
      (Elena's half), trigger thresholds (Nadia), floor re-measurement
      under C2 (Ada), rendered verification at 390 / 320 px and 200 %
      text (the build and Quinn's build gate, against §3)

— Mina, UI Design · 2026-12-08

---

# §B — Elena, art direction / visual

# Tab Bar Reconciliation Addendum — VISUAL half

**Seat:** Elena, Art Direction & Illustration (visual layer only — behaviour is
Nadia's/Mina's hide specs, floors are Ada's, the gate is Quinn's)
**Commission:** Dustin's direction to build the frozen D1 "Center Plate" bar for
seeds.hues.flowers, "fancier, like the main website has."
**Record reconciled against:** `UI-DESIGN.md` (Mina, 2026-11-22, esp. §6),
`HIDE-BEHAVIOR-UI.md` §1.3, `QA-GATE-design.md`, build brief
`muse-tasks/tab-bar-d1-build.md` — all on `origin/main`.
**New evidence:** the main site's CURRENT bar, pulled live 2026-12-08 (below).
**Settled and NOT re-opened by this addendum:** five tabs Home · Varieties ·
**Crops (plate, crowned centre)** · Sellers · Search; the plate carries the
three-seeds art; the painted medallion is OUT by Dustin's ruling and is not
revived anywhere in this document; site art style is gouache; seeds palette —
paper tones, gold ink `accent-ink` #7d621c, park ink #2e4438, `line-strong`
in this component #91825C.

---

## 0. The reconciliation in one paragraph

The main site's bar has evolved past the Nov 22 D1 drawing in one structural
way: its fancy layer is no longer a treatment *of* the bar, it is a **painted
artwork layer laid over a plain bar** — a single painted arched garden plate
(390 × 112 px, centred) floating over a flat solid panel whose only drawn
detail is a hairline top border (panel top edge at 47 px), with a larger
painted centre disc (74 px) raised at the top carrying a gold glow, and quiet
caption labels under the art (faint inactive, strong + semibold active).
Seeds adopts that **treatment**, not that silhouette: the frozen D1 geometry
(56 px disc, 20 px rise, 64 px band, hide-on-scroll clearance contracts)
stands untouched, and inside it the bar is rebuilt as *flat panel + hairline +
one painted plate*. What seeds does not adopt is named as plainly: the wide
arched plate geometry, and the per-tab painted medallions (32 px) the main
site now uses — the medallion is ruled out here, so seeds' four flank tabs
keep vector glyphs (§3). Every change below is registered as a numbered delta
against the Nov 22 design; everything not listed as a delta is unchanged.

---

## 1. The visual delta — what evolved, what seeds adopts

### Main site, current (live ground truth, 2026-12-08)

- Fancy layer = one painted plate artwork image (390 × 112 px, centred),
  an arched garden plate, laid over the panel.
- Beneath it: a flat solid panel, hairline top border, panel top edge at 47 px.
- Each tab carries a small painted medallion image (32 px) in place of a
  line icon.
- Centre tab: a larger painted disc (74 px), raised at the top, gold glow.
- Labels: quiet caption text under the art — faint when inactive, strong and
  semibold when active.

### Delta V1 — Panel finish: the blur wash is DROPPED; the panel goes flat solid

- **Nov 22 / current seeds bar:** `paper-deep` #F0E5CB at 92 % with
  `backdrop-blur` — the translucency *was* the finish.
- **Seeds adopts:** flat solid `paper-deep`, no translucency, no backdrop
  filter anywhere in the component. The panel becomes what the main site's
  panel is: a plain ground whose job is to carry the hairline and the plate.
- **Why (three reasons, in order of weight):**
  1. *The plate needs a still ground.* The plate's painting sits on paper
     #F8F1E1. Against blurred, moving page content, that paper reads dirty
     and the disc's edge fights whatever scrolls beneath the rise zone. A
     solid panel makes the painting read as a painting set into paper —
     the D1 one-line description ("a painted seal pressed into its centre")
     only becomes literally true on a solid ground.
  2. *It retires a measured risk by construction.* Ada's A1 item exists only
     because translucency makes the active label/glyph contrast depend on
     the worst content scrolled beneath. On a solid panel every recorded
     pair (ink-soft 7.7 : 1, the active green 9.4 : 1 on paper) is true by
     construction, not by worst-case sampling.
  3. *Hide-on-scroll stays honest.* A solid panel sliding away is a clean
     departure; a blurred translucent panel invites a ghost/sliver read at
     partial offsets and in the hidden state (HIDE-BEHAVIOR-UI §2.2: nothing
     may remain — a blur remnant is the hardest remnant to kill cleanly).
- **Cost, recorded:** page content no longer softens beneath the bar. Accepted:
  the band is 64 px, it hides on scroll down, and the site's register is
  paper, not glass.
- **⚠ Flag for Ada (not assumed by this seat):** A5/A6 froze the bar at
  exactly 92 % opacity, and A6 states any token change voids the affected
  ruling. V1 therefore **voids the 92 % freeze's premise** and needs Ada's
  re-rule before build. The direction of the change is favourable to every
  ratio she measured (all grounds become the lighter, known paper-deep),
  but the freeze is hers to lift, not this addendum's to spend.

### Delta V2 — Hairline: kept, and now the panel's only line

- **Unchanged in value:** 1 px top border, `line-strong` **#91825C** in this
  component (build brief / A-H6: measured 3.0217 : 1 on paper-deep; the
  globals value #97865F does not enter this component).
- **What changes is its job:** with the blur gone, the hairline is the
  panel's single drawn detail, exactly as on the main site. On the solid
  ground its measured pair is exact rather than a composite over unknown
  content. No second rule, no under-plate shadow line is added; the plate's
  ring (V4) is a separate, already-frozen element and is not a panel line.

### Delta V3 — The plate gains a gold glow (seeds' own gold, decorative only)

- **Nov 22:** the disc's only elevation was `shadow-listing-flat` under its
  lower arc — "set into the bar, not floating."
- **Seeds adopts the main site's crown treatment, translated:** a soft gold
  glow behind the disc, tinted with seeds' own gold ink `accent-ink`
  #7d621c (a warm box-shadow halo, indicatively `0 0 18px` at ~35 % alpha,
  layered with — not replacing — the flat lower-arc shadow, which keeps the
  disc seated). The glow is the bar's single warm accent outside the
  painting itself, and it is what makes the plate read as the crown at a
  glance before the ring or label is read.
- **Discipline:** the glow is **decoration, never a channel**. It does not
  carry active state (the frozen 3 px `leaf` ring + label do), it does not
  carry boundary (the real 2 px / 3 px borders do), it is identical in
  every state, and it travels with the disc as one painted unit on
  hide/show — at the full hide offset nothing of it remains (it is the
  disc's shadow, and the disc is gone). In forced-colors it disappears
  entirely, which is correct (§4).

### Delta V4 — Label treatment: no value change; the main site confirms the frozen setting

- The main site's labels (faint inactive / strong + semibold active) are the
  treatment the Nov 22 pass already set for seeds, and this addendum changes
  no label value: **12 px sans, +0.01 em, sentence case; inactive `ink-soft`
  #4A4438 at 600; active in the bar's deep park green at 700** (the frozen
  record's `leaf` #1E4634 in v2; park ink #2e4438 is the current token set's
  holder of this role — the build uses its token, never a raw value).
- One clarification the main site's example forces into words: "faint" is a
  *relative* read — the step from 600 ink-soft to 700 deep-green — never a
  drop toward the contrast floor. ink-soft's recorded 7.7 : 1 is the
  quietest an inactive label on this bar may ever be. Nothing in the main
  site's caption treatment licenses going lighter, and this addendum does
  not.
- The plate's label "Crops" follows the same setting, inside the band under
  the disc, as frozen.

### Delta V5 — Active state: the petal dot stays retired; the frozen channels are confirmed, not replaced

- The bar being replaced marks active with a 3 px `petal` dot. Nov 22
  retired it; this addendum confirms the retirement against the main site's
  evidence (the main site has no dot either — its active read is label
  strength plus the centre artwork) and confirms the frozen replacements
  unchanged:
  - **Flank tabs:** glyph + label in the active green at 700, plus the
    **stem rule** — 28 × 3 px, radius 4 px, centred under the label, in a
    slot reserved on every tab so nothing shifts. A shape channel: it
    survives grayscale and forced-colors (§4), which the dot never could.
  - **Plate:** ring turns to a real **3 px border** in the active green
    (Ada A4b construction — a border, not a shadow, so it survives
    forced-colors), label active-green at 700, `aria-current` set. The
    artwork never recolours, tints, or scales — artwork is not a state
    channel (frozen rule, kept).
  - `petal` leaves the bar entirely (no badge exists in this set), which
    keeps the chroma budget honest: the painting + its gold glow are the
    bar's one chroma event, as Iris's Nov 22 budget required.

### Press / feel notes (visual only)

- Pressed flank: the `leaf-50` well fades in inside the cell — colour only,
  target never resizes or moves (frozen, kept). Pressed plate: the frozen
  `leaf-50` halo outside the ring, colour only, no scale — a scale change
  on the landmark would move the target under the finger.
- No bounce, no overshoot, no opacity animation anywhere in the component.
  State colour transitions keep the frozen 150 ms ease-out; the hide/show
  slide is transform-only, panel + hairline + plate + glow moving as one
  painted unit (HIDE-BEHAVIOR-UI §2.3/§3, unchanged).
- Feel, in one line: the old bar felt like frosted glass over the page; the
  reconciled bar should feel like a paper ledger strip with a painted,
  gold-lit seal pressed into its centre — the site's two registers, tool
  and plate, in one bar.

---

## 2. The plate artwork specification

### 2.1 What the disc carries, and the two cuts of the existing art

Two shipped masters carry the three-seeds art (both 1024 × 1024, full
paper tiles, on `origin/main`):

- `v2/public/brand/sown-seeds-favicon.png` — the **bold cut**: three seeds
  in a tight triangle (dark chocolate-brown teardrop apex-up at top centre,
  gold round at lower left, sage-grey oval at lower right), heavy dark
  keylines, no sprout. This cut was designed and gate-tested to read at
  16–48 px.
- `v2/public/brand/sown-seeds-touch.png` — the **delicate cut**: the same
  three seeds looser, fine keylines, plus a small two-leaf sprout rising
  behind the sage seed. Designed for the 180 px home-screen tile.

**The plate is composed from the FAVICON cut.** At the disc's Ø 48 px safe
area, the touch cut's sprout leaves and fine keylines fall below the
≥ 3 px-at-48 load-bearing floor of the §6 discipline and would read as
smudge; the favicon cut's masses and keylines are exactly the ones already
proven at this size. The touch cut is not used, altered, or cropped for
this component.

### 2.2 Build-unblocking composition (ships first; the build is never blocked on art)

- **Source:** `v2/public/brand/sown-seeds-favicon.png` (1024 × 1024, RGB,
  SHA-256 `9c9bcc861b2e5d03eac7e8d0b23cdd2db903fa6a18927b734f6a936fd7ceed6a`
  per the icon-swap brief).
- **Composition:** the disc keeps its frozen construction — Ø 56 px disc,
  centre on the bar's top rule, 20 px rise, `paper` #F8F1E1 ground, 2 px
  `line-strong` #91825C rest ring / 3 px active-green active ring. The
  favicon tile is rendered as a **centred 52 × 52 px square image inside
  the disc**. The tile's own paper ground is #F8F1E1 — identical to the
  disc's ground — so the square's edges are invisible and the painting
  reads as painted directly on the disc. At that render size the painted
  subject envelope measures ≈ 44 px wide, i.e. ≈ 79 % of the disc diameter
  (inside the §6 band of 78–88 %) and wholly inside the Ø 48 px safe disc.
- **What is NOT done:** no extraction of the subject, no knockout of the
  ground, no recomposition of the painting. The icon SPEC's rule stands —
  the mark ships only on its paper tile, never bare; here the disc *is*
  the (round) tile. The painting is never cropped by the disc's edge and
  never stretched.
- **Build check (house rule — measure the rendered element, not the
  file):** the rendered `<img>` rect must measure a true 52 × 52 px at
  390 px and 320 px viewports (guard against the known `max-width: 100%`
  clamp failure — the image must carry whatever class the build uses to
  exempt fitted artwork from it), and the disc's rendered rect a true
  56 × 56 px.
- **Acceptance renders (per the §6 precedent):** 56 / 48 / 44 px, on
  `paper-deep` and on dark #20241F, plus a grayscale 48 px proof — judged
  at 1:1, disc first. Expected read, one glance: three seeds.

### 2.3 The target painting — a purpose-painted round plate (parallel commission, never blocking)

**Ruling:** the favicon composition is a square-tile mark used honestly in
a round home, and it will read well — but it reads as a *mark on a disc*.
The main site's plate is a painting composed *for its shape*. To fully
meet Dustin's "fancier, like the main website" in seeds' own geometry, a
purpose-painted round plate is commissioned as the plate's target art.
It is a parallel art task: **the build ships on §2.2 and swaps the image
file when the painting passes its acceptance renders — no build step
waits on it.**

- **Subject:** the three seeds of the brand mark, composed for the circle —
  dark chocolate-brown teardrop seed (point down) at top centre, round
  golden-ochre seed at lower left, sage-grey oval seed at lower right —
  encircled by a thin painted garland ring of small park-green leaves and
  tiny gold seed heads following the disc's inner edge. The garland is
  the fancy layer the square mark cannot give the disc; the seeds stay
  the single focal read. **No sprout** (the favicon cut's small-size
  precedent: at 48 px the sprout is sub-floor detail; the garland carries
  the delicacy instead, at a scale that survives).
- **Style:** gouache on paper, the site's painted register; bold dark-umber
  keylines as in the favicon cut; each seed one flat opaque mass with one
  soft lighter passage; ≤ 3 value masses per seed; adjacent masses
  ΔL\* ≥ 20 (the §6 discipline, carried over whole).
- **Dimensions / delivery:** master **1024 × 1024 px PNG**, painted for a
  circular read — subject + garland contained within the central Ø 860 px
  of the canvas (≈ 84 %), paper ground #F8F1E1 carried to all edges (the
  disc composition of §2.2 applies unchanged: rendered 52 × 52 px centred
  in the disc). Delivered under a fresh filename, self-hosted in the
  project's brand assets, never hotlinked.
- **Acceptance:** the §2.2 render set (56 / 48 / 44 px, both grounds,
  grayscale 48 px) plus a solid-black silhouette check of the seed cluster
  and a squint test at 1:1 — the seeds must be the first read, the garland
  the second, at every size. Checked against the favicon master side by
  side for brand consistency (same three seeds, same colours, same
  keyline hand) before handoff.
- **Exact generation prompt** (to be saved verbatim, with any fix-pass
  prompts, in a text file alongside the delivered painting, per the
  2026-11-21 house rule; the favicon master is fed as the reference image
  so the seeds are the brand's seeds, not a generic three seeds):

> Gouache painting on warm cream paper (#F8F1E1), a round garden plate
> medallion viewed straight from above: three large seeds arranged in a
> triangle at the centre — one dark chocolate-brown teardrop seed, point
> down, at the top; one round golden-ochre seed at lower left; one
> sage-grey oval seed at lower right — each seed a single flat mass of
> opaque gouache with one soft lighter passage, outlined with a bold dark
> umber keyline. Around the seeds, a thin circular garland wreath of small
> park-green leaves and tiny gold seed heads follows an invisible circle
> near the edge, evenly spaced, delicate but bold enough to read at small
> size. Flat, graphic, storybook botanical-plate style; matte gouache
> texture; no text, no letters, no shadow, no background scene; the three
> seeds are the only large shapes and must read instantly as seeds at 48
> pixels.

---

## 3. The other four tabs' marks — §1.1 CONFIRMED, not medallions

- **Confirmed:** UI-DESIGN §1.1's filled-silhouette glyph family stands
  exactly as specified — vector glyphs in `currentColor` on the 24 px
  grid (20 px live area), detail carried by one paper cut-line ≥ 2 px on
  the grid, rendered at 24 px in the bar. Home (house, door cut-line) ·
  Varieties (bloom head — five rounded petals as one mass — on a short
  stem mass) · Sellers (barn, door-cross cut-lines) · Search (solid ring
  Ø 15 px, 3 px thick, solid handle). The 1.8 px line-icon family stays
  retired.
- **Against the main site's painted medallions, explicitly:** the main
  site now paints its tab marks (32 px medallions). Seeds does **not**
  follow. Dustin's ruling removed the painted medallion from this bar, and
  it covers painted tab marks as a class, not only the centre one. These
  glyphs are **vector interface marks** — the tool register of the site's
  two-register system (sans/vector tools, painted world) — not paintings,
  not medallions, and not a revival by another name. The bar's one painted
  surface is the plate; that concentration is precisely what keeps the
  plate fancy.
- **One load-bearing change of circumstance, recorded:** in D1-as-drawn,
  Varieties was the plate and its bloom glyph was specified only for
  D2/D3 and the header menu. In the picked set Varieties is a **flank**
  tab, so the bloom glyph is now a shipping bar glyph and takes the full
  acceptance treatment (24 px bar render, grayscale and forced-colors
  reads, §4). The Crops pod glyph (rebuilt per Quinn's F4 — flat lid,
  neck step, plump body, tapered seam) is not seated in this bar; it
  stays in the family for header-menu parity, unchanged.
- Glyphs are build-constructed vectors to §1.1 (Mina's construction, per
  the Nov 22 record), checked at render — they are not an art commission
  and nothing in §2's painting touches them.

---

## 4. Forced-colors and grayscale behaviour of the visual layer

### Forced-colors mode

- **Panel & hairline:** the solid panel takes the system Canvas ground;
  the 1 px top border takes a system border colour. Nothing in the bar's
  structure may depend on #91825C being seen — the hairline's job in this
  mode is done by the system border, which is why V1's solid panel (a
  real surface with a real border) degrades more honestly than a blur
  wash, which forced-colors would flatten unpredictably.
- **Glyphs & labels:** `currentColor`-driven, so glyphs ride the system
  text/button colour untouched; labels are system text. Active remains
  distinguishable **without colour**: weight 700 + the stem rule's shape
  (a filled geometry that renders in the system colour) + `aria-current`
  as the programmatic channel. No state in the bar is colour-alone.
- **Plate:** the painting is an image and is not recoloured by
  forced-colors; its boundary therefore never rests on the painting. The
  disc's rest/active rings are **real borders** (2 px / 3 px, Ada A4b
  construction), which forced-colors maps to system border colours — the
  disc stays bounded and its active state stays visible as the heavier
  border. The gold glow (V3) is a box-shadow and is dropped entirely in
  this mode — by design: it is decoration, and nothing it carried needs
  replacing. The "Crops" label and the link semantics carry the tab's
  identity independent of the artwork.
- **Both visibility states** (shown / hidden) are rendered in
  forced-colors at the build gate (AH7, unchanged): the hidden state
  paints nothing and is trivially safe; the shown state must pass the
  checks above.

### Grayscale

- The bar reads on value alone: light paper panel, dark ink glyphs and
  labels; active adds a darker value step, weight, and the stem rule's
  shape — three non-hue channels.
- The plate art is value-built: the three seeds are three separated value
  masses (dark brown / mid gold / light-mid sage; the favicon cut was
  acceptance-tested in grayscale at icon sizes, and §2.3's painting is
  held to the same ΔL\* ≥ 20 discipline and the same grayscale 48 px
  proof). In grayscale the gold glow becomes a soft grey halo — it still
  reads as elevation around the crown, and since it never carried state,
  nothing is lost.
- No colour-only channel exists anywhere in the reconciled bar: the petal
  dot (the old colour-only signal) is gone, and nothing in V1–V5 adds one.

---

## 5. Delta register against the Nov 22 design (complete)

| # | Item | Nov 22 position | This addendum |
|---|---|---|---|
| V1 | Panel finish | `paper-deep` at 92 % + backdrop blur (Ada-frozen) | Flat solid `paper-deep`, no blur — **flagged: needs Ada's re-rule (A5/A6)** |
| V2 | Hairline | 1 px `line-strong` #91825C top rule | Value unchanged; role clarified — the panel's only line, measured pair now exact on solid ground |
| V3 | Plate glow | None; flat lower-arc shadow only | Gold glow added (`accent-ink` #7d621c halo) layered with the flat shadow; decorative only, all states |
| V4 | Labels | 12 px, 600 ink-soft / 700 active green | **No value change** — main site's caption treatment confirms the frozen setting; "faint" bounded at ink-soft's 7.7 : 1 |
| V5 | Active state | Stem rule + plate ring replace the petal dot | Confirmed unchanged; `petal` exits the bar entirely |
| A1 | Plate contents | Painted poppy-pod medallion (UI-DESIGN §6) | Three-seeds art (Dustin's post-freeze ruling; HIDE-BEHAVIOR-UI §1.3) — composed from `sown-seeds-favicon.png` per §2.2 |
| A2 | Plate target art | The medallion painting was the art | New purpose-painted round plate specified (§2.3, prompt saved alongside); §2.2 composition ships first, build never blocked |
| G1 | Flank marks | §1.1 filled-silhouette glyphs | Confirmed against the main site's painted medallions — glyphs stay vector; bloom glyph becomes load-bearing in the picked set |

**Unchanged, and not re-opened:** all geometry and tokens (band 64 px,
disc Ø 56 px, rise 20 px, safe disc Ø 48 px), the ring construction and
values, the stem rule, the pressed treatments, the hide/show geometry and
motion, the clearance contracts, Bar B at 200 % text, and every Ada/Quinn
build-gate assertion — except the single A5/A6 opacity freeze that V1
flags for Ada's re-rule.

— Elena, Art Direction & Illustration · 2026-12-08

---

# §C — Ada, accessibility ruling on Delta V1

# Tab Bar Redesign — Accessibility Ruling on Delta V1 (Ada, Accessibility Specialist)
### Seed Directory (seeds.hues.flowers) · 2026-12-08 · Ruling on Elena's RECONCILE-ELENA.md §1, Delta V1 only

**Question put to this seat.** Elena's visual reconciliation proposes Delta V1:
the tab bar's panel becomes flat solid `paper-deep`, dropping the current
`paper-deep` at 92% opacity with `backdrop-blur`. Elena flags — correctly —
that A5/A6 in `ADA-RULINGS.md` (2026-11-22) froze the bar at exactly 92%
opacity, and that A6 voids the affected rulings on any change to that figure.
The freeze is this seat's to lift or refuse. This ruling decides that one
delta and nothing else: V2–V5, the plate artwork, and the glyph family are
not ruled here except where V1 touches their already-frozen pairs.

**Basis.** `ADA-RULINGS.md` Items 1–4 and Assertions A1–A6;
`ADA-RULINGS-HIDE.md` (esp. A-H6/AH6, A-H7/AH7); `QA-GATE-delta-hide.md` §4
(the amended §6 assertion list); Elena §1 (V1, V2), §4 (forced-colors /
grayscale). Floor: WCAG 2.2 AA. All ratios below were computed by this seat
from relative luminance (WCAG formula), **unrounded**, from the token hex
values — Elena's figures were spot-checked, not taken on trust. This is an
engineering ruling, not certification — the site is built to WCAG 2.2 AA,
not formally certified.

**Tokens ruled on (unchanged by V1):** `paper` #F8F1E1 · `paper-deep`
#F0E5CB · `ink-soft` #4A4438 · `leaf` #1E4634 · `leaf-50` #E3EAD8 ·
`line-strong` #91825C · `focus` #7A3E10.

---

## Verdict

**THE 92% FREEZE IS LIFTED. Delta V1 is APPROVED on accessibility grounds,
subject to the conditions in §3 and to Assertions A5-V1 and A6-V1 (§2)
replacing A5 and A6 in the build-gate list.**

The direction of the change is not merely favourable, it is simplifying:
every pair the 92% ground made a *range over unknown scrolling content*
becomes a *single known value on a known ground* — and in each case that
value is the solid figure this seat already measured and recorded on
2026-11-22. No pair moves to a new value; the worst case of every range is
retired, and no pair's new fixed value is lower than its old worst case.

---

## 1. Measured facts — what the solid panel does to every affected pair

Under the 92% wash, the effective ground was the composite
0.92 × `paper-deep` + 0.08 × content, so each dark foreground's ratio ran
between its value over black (worst) and over white (best) — the method
note and ranges recorded in `ADA-RULINGS.md`. On solid `paper-deep` each
range collapses to its solid point:

| Pair (on the panel) | Criterion / floor | At 92% (recorded range) | On solid `paper-deep` (V1) | Result |
|---|---|---|---|---|
| `leaf` #1E4634 — active label (12px/700, normal text) + active glyph | SC 1.4.3 ≥ 4.5:1; SC 1.4.11 ≥ 3:1 | 7.1028:1 (over black) – 8.6271:1 (over white) | **8.4686:1** | **Pass** — worst case improves by 1.3658 points |
| `ink-soft` #4A4438 — inactive label (12px/600) + glyph | SC 1.4.3 ≥ 4.5:1; SC 1.4.11 ≥ 3:1 | 6.4684:1 (over black) – 7.8566:1 (over white) | **7.7123:1** | **Pass** — worst case improves by 1.2439 points; also clears the house 7:1 aim for text |
| `line-strong` #91825C — 1px top hairline; plate 2px rest ring (outside pair) | SC 1.4.11 ≥ 3:1 | A5/AH6 governing figure was the solid value, sampled on `paper-deep` | **3.0217:1** | **Pass** — see §1.2 |
| `line-strong` on `paper` (rest ring, inside pair) | SC 1.4.11 ≥ 3:1 | 3.3613:1 (disc ground was always solid) | **3.3613:1** | **Pass** — unchanged |
| `leaf` active ring (3px) — inside on `paper` / outside on panel | SC 1.4.11 ≥ 3:1, both adjacents (A4b) | 9.4205:1 / 7.1028:1 worst-case outside | **9.4205:1 / 8.4686:1** | **Pass** — both adjacents, by more than double |
| `leaf` on `leaf-50` pressed/active well (A3) | SC 1.4.3 ≥ 4.5:1 | 8.5957:1 (well is opaque; never composited) | **8.5957:1** | **Pass** — unchanged; A3's redundant-channel reasoning and void condition stand untouched |

### 1.1 Legibility, and content scrolling beneath the bar

- **No legibility regression exists to rule against.** The solid values sit
  inside the old ranges, at or near their top; the change removes variance,
  it does not trade contrast away. Elena's reason 2 is confirmed on the
  numbers, with one correction of phrasing for the record: the solid ground
  is not "lighter" than every composite (over white content the composite
  was marginally lighter and the dark-foreground ratios marginally higher —
  8.6271:1 vs 8.4686:1 for `leaf`). What the solid panel guarantees is the
  *floor* of behaviour: the ratio in the worst frame rises to the recorded
  solid figure and can no longer be dragged down by whatever scrolls
  beneath. A guarantee at 8.4686:1 is worth more than a range of
  7.1028–8.6271:1, and both are far above the 4.5:1 floor.
- **The see-through scrim question is retired by construction, as Elena
  says — and this seat records why in criterion terms.** Text over a
  translucent ground is text over a background the author does not control:
  it is the panel analogue of text over imagery, governed by the
  worst-content rule (the governing comparison is against the most adverse
  content behind the letters, never an average). A1 existed solely to
  police that exposure by sampling. A **solid panel is the strongest fix
  in the established order** (solid panel > scrim > gradient scrim > halo);
  at opacity 1.00 the content beneath the 64px band is occluded, not
  softened, so there is no longer any background behind the labels and
  glyphs other than `paper-deep` itself. Backdrop blur also goes with it:
  blur averaged neighbouring content pixels and could never be part of a
  guarantee; its removal takes no passing pair with it.
- **Transit frames.** The hide/show slide is transform-only (frozen,
  unchanged). Under the wash, `ADA-RULINGS-HIDE.md` already had to prohibit
  opacity animation because intermediate composites of the 92% ground are
  unmeasured pairs. At solid opacity 1.00 held through the transit, no
  intermediate composite is ever created at any offset — shown, hidden, or
  mid-slide, the panel's pairs are the table above. Condition C4 keeps the
  prohibition in force so this stays true.

### 1.2 The hairline — A5's boundary pair against the solid panel

**Confirmed: `line-strong` #91825C at 3.0217:1 unrounded on solid
`paper-deep` still satisfies this seat's boundary requirement under
SC 1.4.11 (floor 3:1), and it stands as the component's boundary line.**

- This is the same value A5 froze and AH6 already instructs Quinn's gate to
  expect (sampled on `paper-deep`, expected 3.0217:1). V1 changes its
  status, not its value: under the wash that figure was the reference pair
  for a ground whose effective value shifted with content; on the solid
  panel it is the literal pair in every frame, so AH6's expectation becomes
  exactly testable with no sampling context to argue about.
- The margin remains what it was — **0.0217 points, 0.7% headroom, no
  rounding**. V1 does not widen it and this ruling does not pretend
  otherwise. That is precisely why the A5 freeze on the *token* survives
  the lifting of the freeze on the *opacity*: see A5-V1. #97865F at
  2.8475:1 on `paper-deep` still fails and still appears nowhere in this
  component (A-H6/AH6, unchanged).

### 1.3 Forced-colors behaviour

**The solid panel survives forced colors at least as honestly as the wash,
and its boundary survives better. Elena §4 is confirmed.**

- In forced-colors mode the author's backgrounds are stripped and the
  system Canvas ground applies. A translucent wash contributed nothing
  there — backdrop filters do not operate in that mode — so V1 surrenders
  no forced-colors behaviour. What the shown bar's structure rests on is
  unchanged and is all real geometry: the 1px top border (mapped to a
  system border colour — the hairline's *job* is done by the system, which
  is why no part of the boundary may depend on #91825C being seen), the
  disc's real 2px/3px borders (A4b construction), `currentColor` glyphs,
  system-text labels, weight 700 + the stem rule's filled shape +
  `aria-current` for active state (no colour-alone channel anywhere —
  SC 1.4.1). The panel carries no boundary by shadow or by background
  alone, so nothing structural vanishes when backgrounds are stripped.
- AH7 stands and is extended by one panel check in A5-V1's gate text
  (shown state in forced colors: top boundary present as a system border;
  no `forced-color-adjust: none` on any interface part of the bar — the
  A-H7 condition, unchanged). The gold glow in Elena V3 is a box-shadow and
  is dropped in this mode; it is outside this ruling's delta, but the
  record notes it carries no state or boundary, so its disappearance needs
  no replacement channel.

### 1.4 What does not change

A1's pass marks, A3, A4/AH1 clearance, A4b, AH1–AH9, and H1–H19 are
untouched in substance. Two of them change in *expectation only*, and §2.3
records the exact amended readings so the gate does not test against stale
composite figures. Item 2's badge pairs are moot for the picked set
(QA-GATE-delta-hide §4); for the record, its disc pair against the bar
ground is now the fixed solid figure 6.4441:1 if that contingency is ever
revived.

---

## 2. Replacement assertions — exact text for the amended build-gate list

The build brief and Quinn's gate list must carry A5-V1 and A6-V1
**verbatim, in place of** A5 and A6. The §4 table in
`QA-GATE-delta-hide.md` is amended accordingly: the A5 row's disposition
"A5 … Stands, strengthened as AH6" is superseded by "A5 replaced by
A5-V1 (Ada, 2026-12-08); AH6 stands and is incorporated in A5-V1(c)".

### 2.1 A5-V1 (replaces A5)

> **A5-V1 — Solid-panel boundary freeze (replaces A5; incorporates AH6).**
> The tab-bar panel is flat solid `paper-deep` #F0E5CB at opacity 1.00,
> with no backdrop-filter or backdrop-blur and no translucent wash,
> overlay, or opacity animation on the panel in any state or in transit.
> `line-strong` in this component is #91825C exactly; its governing pair,
> #91825C on solid `paper-deep`, computes **3.0217:1 unrounded** and
> passes SC 1.4.11 (floor 3:1). Quinn's gate: (a) confirms the panel's
> computed background is the `paper-deep` token at alpha 1 and that no
> backdrop-filter is present in the component's computed styles in shown,
> hidden, and mid-transit frames; (b) samples the rendered 1px top rule
> and the plate's 2px rest ring against `paper-deep` — expected
> 3.0217:1 — and a sampled unrounded value below 3.0:1 is a build defect;
> (c) confirms #97865F appears nowhere in the bar in any role; (d) in the
> forced-colors shown-state render (AH7), confirms the panel's top
> boundary is present as a system border and that no interface part of
> the bar carries `forced-color-adjust: none`. No lightening of #91825C,
> no opacity reduction on the panel, the rule, or the rest ring, and no
> reduction of the rest ring below 2px is permitted; any such change
> voids A5-V1 and A-H6/AH6 until re-measured by this seat. The recorded
> nearest passing value stands: if `line-strong` is ever re-derived, it
> moves darker along its own hue until the unrounded pair on `paper-deep`
> reads ≥ 3.05:1, and Iris chooses within that constraint.

### 2.2 A6-V1 (replaces A6)

> **A6-V1 — Token-and-finish freeze scope, as amended by Delta V1
> (replaces A6).** Items 1–4 of `ADA-RULINGS.md` and the rulings in
> `ADA-RULINGS-HIDE.md` are measured on the tokens exactly as listed
> there (`paper-deep`, `leaf`, `leaf-50`, `petal`, `line-strong`) **and**
> on the panel finish ruled in `ADA-RULING-V1.md`: solid `paper-deep` at
> opacity 1.00 with no backdrop filter. The 92% bar opacity frozen by the
> original A6 is **superseded for this component** and must not be carried
> into the build brief, the gate list, or any test expectation. Any change
> to `paper-deep`, `leaf`, `leaf-50`, `petal`, or `line-strong`, to the
> panel's opacity, or to its backdrop treatment — including any
> reintroduction of translucency or backdrop blur in any state or transit
> frame — voids the affected item's ruling until re-measured by this
> seat. All other freezes stand unchanged, including the `line-strong`
> freeze in A5-V1.

### 2.3 Consequential amended readings (pass marks unchanged; exact text)

> **A1, as read after V1:** Quinn's gate samples the rendered active label
> and glyph at 390px and 320px with the darkest real content of the
> presentation set scrolled beneath the bar, as before. The sampled pairs
> must read the solid figures — `leaf` on `paper-deep` **8.4686:1**,
> `ink-soft` on `paper-deep` **7.7123:1** — and must not vary with the
> content beneath. A sample below 4.5:1, **or any sample that changes when
> the content beneath the bar changes**, is a build defect (wrong token,
> or translucency present contrary to A6-V1), not a design question.

> **A4b, as read after V1:** the active ring's outside pair is `leaf` on
> solid `paper-deep` = **8.4686:1** (inside pair unchanged: `leaf` on
> `paper` = 9.4205:1). The 92% composite worst-case figure of 7.1028:1 is
> retired from the gate's expectations.

---

## 3. Conditions of this ruling

- **C1 — Panel token exact.** The panel's background is the `paper-deep`
  token, #F0E5CB, at alpha 1 — not a new hex, not `paper`, not a
  near-value. A change to the token is a change under A6-V1.
- **C2 — No translucency anywhere in the component's panel treatment.**
  No `bg-paper-deep/92` or any other alpha variant, no `backdrop-blur` /
  `backdrop-filter`, no translucent overlay standing in for the panel, in
  shown, hidden, or transit frames.
- **C3 — No other token rides in under V1.** `leaf`, `ink-soft`, `paper`,
  `leaf-50`, `line-strong`, and `focus` keep the values listed above.
  In particular the hairline/rest-ring token stays #91825C at its frozen
  3.0217:1 (A5-V1); V1 is a finish change, not an occasion to re-derive
  any colour.
- **C4 — Opacity never animates.** Hide/show remains transform-only with
  the panel at opacity 1.00 throughout (the A-H4 / Mina §2.3 prohibition,
  retained verbatim in effect: an opacity transit would recreate
  unmeasured intermediate grounds and void this ruling's table).
- **C5 — Forced-colors discipline unchanged.** No
  `forced-color-adjust: none` on any interface part of the bar; boundaries
  and states remain carried by real borders, `currentColor`, weight, shape,
  and `aria-current` (A-H7/AH7 renders in both visibility states remain a
  gate requirement, joined by A5-V1(d)).
- **C6 — Gate list hygiene.** The build brief carries A5-V1 and A6-V1
  verbatim (§2), the amended A1/A4b readings (§2.3), and no surviving
  reference to 92% opacity, backdrop blur, or composite expected values
  anywhere in its assertions. A brief that ships with the old A5/A6 text
  is not covered by this ruling.

---

## Summary

| Item | Ruling |
|---|---|
| Delta V1 — flat solid `paper-deep` panel, blur wash dropped | **APPROVED — 92% freeze LIFTED**, subject to C1–C6 |
| Labels/glyphs on the solid panel | **Pass, improved at the worst case** — `leaf` 8.4686:1, `ink-soft` 7.7123:1, fixed values (SC 1.4.3 / 1.4.11); no legibility regression; worst-content sampling retired by construction (A1 as amended) |
| Hairline / rest-ring boundary | **Stands** — #91825C on solid `paper-deep` = 3.0217:1 unrounded ≥ 3:1 (SC 1.4.11); token freeze retained in full (A5-V1, incorporating AH6) |
| Forced colors | **Stands** — boundary carried by real border/system border; no colour-alone state; AH7 extended by A5-V1(d) |
| A5 / A6 | **Replaced** by A5-V1 / A6-V1 (§2, verbatim for the gate list); A1 and A4b expectations amended as recorded in §2.3 |

*Ada, accessibility specialist · 2026-12-08. Conformance language: this
ruling covers Delta V1 and the pairs it touches, on the token values and
finish stated. It is an engineering ruling toward WCAG 2.2 AA, not a
certification of the tab bar or of the site.*
