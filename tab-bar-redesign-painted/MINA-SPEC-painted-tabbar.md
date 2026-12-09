# MINA SPEC — Seed Directory painted tab bar (REDO)

**Author:** Mina, UI Design · 2026-12-08
**Status:** Mechanics spec + geometry lock for build. Companion files: `tabbar.lock.json` (the lock, DTCG format, mirroring the main site's `tabbar.lock.json` + `comp.tabbar.json`), `ELENA-ART-REQUIREMENTS.md` (art production targets).
**Scope:** the construction/material of the Seed Directory phone tab bar only. Its interaction behaviours are settled and out of scope (§8).

---

## 1. Why this redo exists

PR #139 shipped a CSS-primitive bar — flat `#F0E5CB` panel, 1px CSS top rule, outline SVG icons, the shipped favicon clipped into a CSS-bordered circle. Dustin rejected it on sight. The defect record is `~/workspace/tabbar-compare-2026-12-08/COMPARISON.md`; every one of its eight defects traces to a single decision: **re-expressing artwork in CSS primitives.**

The main site's bar (hues.flowers) is a **painted object**: one piece of artwork forms the panel, the arch silhouette, the stitching, and the socket the centre disc sits in; every tab icon is its own small painting; geometry is token-locked so art, tokens, and code are one pipeline. This redo rebuilds the Seeds bar **in exactly that construction**, with Seeds' five tabs, Seeds' tokens, and Seeds' settled hide-on-scroll behaviour.

The rule the build works under, taken from the main site's lock: **every dimension is a token; any future change to the bar's geometry is an artwork-pipeline job (Elena), never a CSS edit.**

## 2. Fixed decisions (given, not revisited)

- Tab order: **Home · Varieties · Crops · Sellers · Search**. No Account tab.
- Crops is the centre disc tab: href `/crop`, also active on `/series`.
- Plate box **390 × 112 CSS px** (art 1170 × 336 @3×). Disc **74 × 74** box at top 10px, centred (art 222 × 222). Flank medallions **32 × 32** boxes at top 55px (art 96 × 96). Labels at top **92px**.
- Bar hidden at **≥768px** (desktop/iPad use header nav — D-H1). Hide-on-scroll retained.
- The PR #139 stem-rule device is **deleted**. The vertical translateY "arch" offsets are **deleted**. Active state is carried by the lit medallion artwork + label weight/color (flanks), and by the disc glow + label weight/color (Crops) — as on the main site.
- Seeds tokens: paper-1 `#f7f1de`, paper-deep `#F0E5CB`, gold-ink/accent `#7d621c`, text-strong `#23362b`, park ink `#2e4438`, line-strong `#91825C`, sage `#7d9b76`. (Where this spec binds a label colour, it binds the Seeds *sys* token of that role — §7 records the actual hexes those tokens carry in `tokens.css`.)

## 3. Geometry lock

All values are in `tabbar.lock.json`, every entry LOCKED. Summary (CSS px, plate box coordinates, origin top-left of the 390 × 112 plate box):

| Token | Value | Notes |
|---|---|---|
| plate-width | 390px | Centred; below 390 viewport width the box is `min(390px, 100%)` and the art scales with it (§5.3) |
| plate-height | 112px | Bar A height of the plate layer |
| panel-top | 47px | The painting's flat panel top edge; wide-viewport continuation starts here |
| disc-size | 74px | Crops disc box, 74 × 74 |
| disc-top | 10px | Disc centre = **(195, 47)** |
| medallion-size | 32px | Flank medallion boxes, 32 × 32 |
| medallion-top | 55px | Medallion centre y = **71** |
| label-top | 92px | Label band 92–112 (20px) |
| column-width | 78px | Five equal columns; centres x = 39, 117, 195, 273, 351 |
| shift-home / varieties / disc / sellers / search | **0 / 0 / 0 / 0 / 0** | §3.2 |
| press-scale | 0.92 | All tab links, over press-duration 150ms / press-ease `cubic-bezier(0.22, 0.9, 0.3, 1)` |
| flourish-duration | 780ms | Crops press flourish, one full turn |
| flourish-ease | `cubic-bezier(0.25, 0.7, 0.3, 1)` | The flourish keeps its own curve, not the house ease |
| flourish-swell | 1.08 @ 55% | Keyframe: rotate 198deg + scale 1.08 at 55%, rotate 360deg + scale 1 at 100% |
| disc-glow | `drop-shadow(0 0 9px color-mix(in srgb, {sys.color.accent-ink} 65%, transparent))` | Active Crops only (§6.2, §7) |
| disc-max-width / medallion-max-width | none | §5.4 |

### 3.1 What Elena paints to

The lock is the art's coordinate system: disc centre (195, 47), medallion centres (39, 71), (117, 71), (273, 71), (351, 71), seat diameter 44, socket interior Ø 74 with dark ring to Ø 86. Full production targets: `ELENA-ART-REQUIREMENTS.md`.

### 3.2 The shift decision: all zeros, and why

On the main site the shifts are **horizontal** seat adjustments (Home 0, Visit −3.5, Help −7.1, Arcade +7.1, Music +3.6, More 0, disc 0): its seven columns are 55.714px wide, so the inner flank medallions (centres x = 139.3 and 250.7) sit with their edges only ≈2.7px from the 74px disc's edge (disc spans 158–232) — the shifts push those medallions (and their labels) outward onto their painted seats, clear of the disc and its socket.

Seeds has five 78px columns. At zero shift:

- Varieties medallion spans x = 101–133; the disc spans 158–232 → **25px clear**.
- Its painted seat (Ø 44, spans 95–139) clears the socket's dark ring (Ø 86, spans 152–238) by **13px**.
- Sellers mirrors Varieties exactly. Home and Search are a full column further out.
- Labels stay centred on their columns, so each label, its medallion, its painted seat, and its tap target share one centre line.

There is nothing for a shift to clear. Copying the main site's numbers (as PR #139 did — and it applied them *vertically*, inventing the fake arch) would push medallions off their column centres and off the seats Elena paints, buying a misalignment to solve a collision that does not exist at 78px columns. **Locked: all five shifts are 0.** The shift tokens still exist in the lock and in the CSS (one `translate` per tab item, reading its token), so if a future artwork revision ever needs a seat adjustment, it is a token + repaint job in the main site's manner — never a hand edit.

## 4. Component structure

Mirror the main site's `TabBar.tsx` / `tabbar.css` assembly, adapted to the Seeds app (Vike page context for the route, the existing `useHideTabBar` hook, Seeds class/token conventions):

```
<nav class="tabbar" aria-label="Primary" data-tabbar-hidden={...}>   ← hide hook's rigid unit (§8)
  <div class="tabbar-plate" role="presentation">                     ← plate layer
    <img class="tabbar-plate-art" src={plateArt} alt="" aria-hidden="true">
  </div>
  <ul class="tabbar-tabs">                                           ← tabs layer
    <li class="tabbar-tab tabbar-tab--home" data-active={...}>
      <a class="tabbar-link" href="/" aria-current="page">
        <img class="tabbar-medallion" src={homeLit | home} alt="" aria-hidden="true">
        <span class="tabbar-label">Home</span>
      </a>
    </li>
    … Varieties …
    <li class="tabbar-tab tabbar-tab--crops" data-active={...}>      ← disc tab
      <a class="tabbar-link" href="/crop" aria-current="page">
        <img class="tabbar-disc" src={cropsDisc} alt="" aria-hidden="true"
             data-glow={...} data-flourish={...}>
        <span class="tabbar-label">Crops</span>
      </a>
    </li>
    … Sellers, Search …
  </ul>
</nav>
```

Rules carried from the main component:

- **Art is `<img>`, always.** Plate, disc, and medallions are image elements with `alt=""` / `aria-hidden="true"` (the link's label text carries the name; the art is presentation). No background-image substitutions, no inline SVG, no CSS shapes.
- **Active logic** is the current Seeds matching, unchanged: Home exact `/`; Varieties prefix `/variety`; Crops prefix `/crop` **or** `/series`; Sellers prefix `/seller` **or** `/state`; Search prefix `/search`. The route comes from Vike's page context so prerendered HTML carries the correct active tab, lit art, and `aria-current="page"` per route — the lit swap and glow are therefore correct on first paint, not only after hydration.
- **Lit swap:** a flank's img src is its `-lit` painting when its tab is active, its rest painting otherwise (main site's `medallionLit` pattern). Crops has one disc painting; its active signal is §6.2.
- **The Crops press handler** lives on the disc tab's link click (pointer and Enter both fire click): it restarts the flourish (§6.3) unless reduced motion. No other tab has a press handler beyond the CSS `:active` scale. No tab sounds, ever (main site rule).
- **No extra wrappers.** PR #139's `.tabbar-content` wrapper (which carried the fake arch), `.tabbar-slot`, `.tabbar-stem`, and the disc's `<span>` seat wrapper are all deleted. The medallion/disc img is positioned directly in the link, as on the main site.
- **One mechanical adaptation — the label strand.** On the main site the label is absolutely positioned and the bar is a fixed-height object. Seeds' settled gate contract (AH2/AH9) requires the bar's measured height — and therefore its clearance — to *grow* when label text grows, which an absolutely-positioned label cannot drive. So in Seeds the label is an **in-flow block** inside its link, seated by `padding-top: var(--comp-tabbar-label-top)` on the link (§5.2). At Bar A its top edge lands on exactly the locked 92px and every rendered measurement is identical to the main site's construction; the difference exists only so growth has a driver. Recorded as departure §11.4.
- The desktop header nav and its PR #139 stem-rule treatment (D-H1's desktop half) are **outside this redo** — untouched.

## 5. Assembly CSS (the bar's stylesheet section)

Every dimension below reads a lock token via the Seeds `--comp-tabbar-*` custom properties (§9's mapping). No raw pixel values, no hex literals in the bar's CSS.

### 5.1 Nav and plate layer

- `.tabbar`: `position: fixed; inset-inline: 0; bottom: 0; z-index: 40` (Seeds' existing value); `padding-bottom: env(safe-area-inset-bottom)`. **No background, no border** — the PR #139 `background: paper-deep` and `border-top: 1px line-strong` are deleted; the painting is the panel and its edge. Hide transform and transitions: unchanged (§8).
- `.tabbar-plate`: `position: absolute; inset-inline: 0; top: 0; bottom: env(safe-area-inset-bottom); pointer-events: none`. The layer spans the nav's full content height and the art inside it is **top-anchored** — at Bar A this is pixel-identical to the main site's bottom-anchored plate (nav height = 112 + S either way), and under Bar B growth (§8.3) top-anchoring is what keeps the painting registered with the medallions, disc, and labels, which are all positioned from the top.
- `.tabbar-plate-art`: `display: block; width: var(--comp-tabbar-plate-width); max-width: 100%; height: var(--comp-tabbar-plate-height); margin: 0 auto; object-fit: fill`. The asset is a 3× export of exactly this box, so `fill` scales it undistorted (the main site's comment records why `object-fit: none` is wrong: it drew the art at natural size, centre-cropped, doubling the socket).

### 5.2 Tabs layer

- `.tabbar-tabs`: `position: relative; display: flex; width: var(--comp-tabbar-plate-width); max-width: 100%; min-height: var(--comp-tabbar-plate-height); margin: 0 auto; padding: 0; list-style: none`. (Bar A height is the locked 112px; the layer grows only under §8.3's Bar B conditions.)
- `.tabbar-tab`: `flex: 1 1 0; min-width: 0`, plus one rule per tab: `translate: var(--comp-tabbar-shift-<tab>)` — all zeros in this lock, present so the mechanism is the main site's.
- `.tabbar-link`: `position: relative; display: block; min-height: var(--comp-tabbar-plate-height); padding-top: var(--comp-tabbar-label-top); text-decoration: none; transition: scale var(--comp-tabbar-press-duration) var(--comp-tabbar-press-ease)`. Tap targets are therefore 78 wide × 112 tall at 390px wide (64 × 112 at 320px) — far above the 44px floor, and the full plate height is tappable, including over the disc and the socket hump.
- `.tabbar-medallion`: `position: absolute; top: var(--comp-tabbar-medallion-top); left: 50%; width/height: var(--comp-tabbar-medallion-size); max-width: var(--comp-tabbar-medallion-max-width); translate: -50% 0`.
- `.tabbar-disc`: same pattern with disc tokens: top 10px, 74 × 74, `max-width: var(--comp-tabbar-disc-max-width)`.
- `.tabbar-label`: `display: block; text-align: center`, with the §7 type tokens — in-flow per §4's label-strand adaptation, its top edge seated at the locked 92px by the link's padding-top. `overflow-wrap: anywhere` is retained from PR #139 so a label under spacing/text overrides wraps inside its column instead of clipping sideways; a wrapped second line is what grows the bar under §8.3.

### 5.3 Below 390px wide

The plate box is `min(390px, 100%)` wide and the plate art is `object-fit: fill`, so the painting — panel, socket, and seats — scales horizontally with the box; the flex columns scale identically, so medallion centres stay on painted seat centres at any width (both are the same linear fraction of the box). The disc and medallions do **not** scale: their boxes are locked px, centred on their columns. Check at 320px: columns are 64px; disc spans x = 123–197; Varieties medallion spans 80–112 and Sellers 208–240 → 11px clear each side. The painted seat at 320 renders Ø ≈ 36px under a 32px medallion — a 2px reveal; acceptable, and it is the main site's own behaviour below 390.

### 5.4 The squeeze rule (2026-11-02 lesson)

Tailwind-style global `img { max-width: 100% }` rules have already squeezed this exact component once (the main site's disc rendered 55.7 × 74 when its link box was 55.714px wide). Defence, all three parts mandatory:

1. Every art img in the bar computes **`max-width: none`** (disc and medallion tokens, §3).
2. The gate measures **rendered rects**, not natural sizes alone (§10, P2).
3. No bar img is ever sized by its container's content width — boxes are lock tokens, full stop.

## 6. States

### 6.1 Rest

Painted plate; rest medallions; disc seated in its socket with **no shadow and no glow** (PR #139's constant 18px halo and flat shadow are deleted — on the main site the glow is a state, not a constant). Labels at rest weight/colour (§7).

### 6.2 Active

- **Flanks:** the medallion img swaps to its separately painted **lit** variant; the label steps to weight 600 and the active colour. Nothing else changes — no rule, dot, underline, background well, or offset (the stem rule and PR #139's other devices stay deleted).
- **Crops:** the disc img gains `data-glow` → `filter: var(--comp-tabbar-disc-glow)`; the label steps as above. The disc painting itself does not swap.
- `aria-current="page"` on the active link in every state, shown and hidden (§8).
- Active is a **route state**, rendered in the prerendered HTML (main site pattern, §4).

### 6.3 Press

- **Every tab link:** `:active { scale: var(--comp-tabbar-press-scale) }` — 0.92 over 150ms on the house press ease, transitioning the standalone `scale` property (main site pattern). The press feedback replaces PR #139's flat tint well and disc outline halo, both deleted. Pressing never resizes the link box, moves a label, or changes any other tab.
- **Crops flourish:** pressing the Crops link (click) runs one flourish on the disc img: keyframes `seeds-flourish` — `0% { rotate: 0deg; scale: 1 }`, `55% { rotate: 198deg; scale: var(--comp-tabbar-flourish-swell) }`, `100% { rotate: 360deg; scale: 1 }` — duration 780ms, ease `cubic-bezier(0.25, 0.7, 0.3, 1)`, animating the standalone `rotate`/`scale` properties, **never `transform`** (the 2026-11-13 lesson recorded in the main lock: the hidden state's transform and the press scale must never fight the flourish). Re-pressing restarts it (clear the flag, re-set it in `requestAnimationFrame` — the main component's pattern). The flourish composes with the glow: an active, pressed Crops disc spins *and* glows.
- **Reduced motion:** the flourish never runs — the component does not set the flourish flag when reduced motion is preferred (the hook already exposes `reducedMotion`; the main component's `usePrefersReducedMotion` gate is the model). The press scale's transition collapses under the Seeds global reduced-motion rule (durations → ~0), so press feedback is instant, not animated. Hide/show behaviour under reduced motion is unchanged (§8).

### 6.4 Focus

`:focus-visible` on a tab link: the Seeds focus ring — **3px solid `var(--sys-color-focus)` (#7a3e10)** — as gate-verified in PR #139; it must render fully visible against the plate at rest (the link is the full plate height, so the ring is never clipped by the bar's own box). Focus into a hidden bar snaps it visible — the hook's settled behaviour (§8), unchanged.

### 6.5 Disabled / loading / error

Not applicable: the bar has no disabled, loading, or error states. With JavaScript disabled the bar renders visible and fully usable (H16 carries over, §10).

## 7. Labels — type and colour, with the consultant rulings

### 7.1 Thea (Typography) — ruling recorded

Labels take the **caption role**, exactly as the main site's Thea handoff set it: **Source Sans 3, 12px, line-height 1.45, tracking 0.02em, weight 500 at rest → 600 active.** This corrects PR #139's 600/700 weights and 1.0 line-height, which were the Seeds bar's own invention. The 12px size is the caption floor — labels never go below it. The role is a composite token set (face/size/leading/tracking/weights) in the lock's comp group; the build consumes the tokens, never loose values. Fit check: 12px × 1.45 = 17.4px of line box in the 20px label band (92 + 17.4 = 109.4 ≤ 112); under the WCAG 1.4.12 line-height override (1.5 × 12px = 18px), 92 + 18 = 110 ≤ 112 — the locked geometry absorbs the override with no growth and no clipping.

### 7.2 Iris (Color Theory) — rulings recorded

1. **Label colours bind to the Seeds sys tokens of the same roles the main site uses.** Main: inactive = sage-ink `text-faint` `#4e5d47`, active = `text-strong` `#23362b`. Seeds: inactive = `--sys-color-text-muted` **`#4e5d47`** (the identical hex — Seeds carries the house sage-ink in its muted-text role), active = `--sys-color-text-strong` **`#23362b`**. PR #139's `#4a4438` / `#1e4634` pair is retired from the bar. Colour is never the sole active signal: weight steps with it, flanks swap artwork, and `aria-current` carries the state programmatically (Iris's value-structure rule: the hierarchy must survive grayscale — here it does, on weight + artwork alone).
2. **The disc glow takes Seeds gold-ink `#7d621c`, not the main site's gold-2 `#b08d37`.** `#b08d37` is not a Seeds token; Seeds' gold family runs through gold-ink (its `--sys-color-accent-ink`, already the PR #139 halo's colour). The glow's *form* is the main site's, unchanged: `drop-shadow(0 0 9px … 65%)`. Bringing a foreign hex into the Seeds palette for one filter is exactly the drift the token system exists to prevent.
3. **The plate's panel tone is paper-1 `#f7f1de`** (the art requirement, §2.1 of Elena's document): it is the Seeds page ground, so the painted panel, the wide-viewport continuation panel (§8.4), and the page meet in one tone, and it is the ground the label contrast below was locked against. The continuation panel's top line is Seeds' border token `#e0d5b8` at 60% — the same hex the main site mixes from its line-1; decorative only, never an interactive boundary.

### 7.3 Ada (Accessibility) — floor verification, measured

WCAG 2.2 AA: normal text ≥ 4.5:1. Labels are 12px normal text. Ratios computed from relative luminance (Iris's method, Ada's floor), measured against the plate's panel tone — paper-1 (the locked painting tone) and, as the worst case, paper-deep (the darkest flat tone Elena's painting is permitted to reach in the label band):

| Pair | On paper-1 `#f7f1de` | On paper-deep `#F0E5CB` | Floor | Verdict |
|---|---|---|---|---|
| Inactive label `#4e5d47` (500) | **6.2374:1** | **5.6280:1** | 4.5:1 | PASS on both |
| Active label `#23362b` (600) | **11.3779:1** | **10.2662:1** | 4.5:1 | PASS on both |

Both pairs pass with headroom on either tone; no nearest-passing-value adjustment was needed, so Iris's values stand unmodified. Unrounded values recorded per Ada's no-rounding rule.

Non-text notes: the disc glow (gold-ink at 65% over paper) is a state *enhancement*, not a component boundary or the sole state indicator, so 1.4.11 does not bind it; the state is independently carried by label weight + colour, the lit artwork swap, and `aria-current`. The painted medallion/disc artwork is decorative presentation for named links (the label is the name), so the artwork itself carries no contrast obligation. Focus ring: Seeds' existing 3px `#7a3e10` ring, gate-verified in PR #139 (its forced-colors form is §8.5).

## 8. Hide-on-scroll integration

### 8.1 What does not change

`useHideTabBar.ts` is kept. Every behaviour Quinn's PR #139 gate verified carries over unchanged: the run accumulator (24px down hides / 12px up shows, 2px dead zone, >300px jump reset), the **220ms dwell** (D-H2), press suppression, focus snap + suppression, keyboard suppression, the transform-only hidden state (tree, names, focus order, and `aria-current` identical shown and hidden; no `inert`, no `aria-hidden`, no live-region changes), the hide/show motion tokens (180ms hide / 220ms show), and D-H1 (bar absent ≥768px, no hide behaviour on desktop). The whole artwork assembly — plate layer + tabs layer inside the one `<nav>` — hides as **one rigid unit** under the nav's single transform; no element inside the bar ever transforms independently for hiding.

### 8.2 What re-derives (geometry constants only)

Two constants inside the hook encode the *old bar's geometry*; they are re-derived for the plate, and nothing else in the hook changes:

- **`BAR_A_H`: 64 → 112.** The fallback/seed measured height is now the plate height. At Bar A the nav's measured border-box height is **112 + S**, where S = `env(safe-area-inset-bottom)` (the nav's bottom padding) — the ResizeObserver measurement reads the real box, so the fallback only seeds the first frame.
- **`PLATE_RISE_PX`: 20 → 0.** PR #139's disc rose 20px *above* its band; in the painted construction the disc and the socket hump live **inside** the 112px plate box (disc top 10px, hump top ≈3px) — nothing rises above the nav's box. The top zone therefore re-derives to **H + 0 + 16** (measured H + top-zone pad). This also retires Quinn's N-V1 note: the disc no longer overlaps page content above the bar at all.

### 8.3 Clearance contract (re-derived)

Unchanged in form, re-derived in values:

- `scroll-padding-bottom` (html) and the site footer's bottom padding both read **`var(--tabbar-h) + 28px + S`**, where `--tabbar-h` is the hook's ResizeObserver-measured nav border-box height and S is the safe-area inset — identical in shown and hidden states (AH1's contract).
- At Bar A: H = 112 + S, so clearance = **140 + 2S** (140px where S = 0). The +28px breathing term and the formula's shape are the settled PR #139 contract; only H's value changed with the taller plate.
- **Growth (Bar B):** if label content grows the bar past 112px (a wrapped second label line under text/spacing overrides, driven by the in-flow label strand, §5.2), the plate art stays **top-anchored** at its locked 112px (art never stretches vertically), the grown strip below the painting is backed by the continuation panel (§8.4's paper panel spans the plate layer's full height, so it fills the strip automatically), and — because clearance, top zone, and hide travel all read the *measured* H — every contract follows the grown height in the same frame (AH2/AH9/H13/H14 mechanics, unchanged). Medallion and disc positions are absolute from the plate's top and never move under growth; a label's own second line is the only thing that extends, into the panel strip below the painting.
- **Hide travel:** `translateY(calc(100% + 40px))` — unchanged token. 100% of the grown-or-Bar-A nav height plus 40px guarantees the full assembly (hump included, since the hump is inside the box) clears the viewport with no painted remnant (AH5/R6 mechanics, unchanged).

### 8.4 Wide viewports, 391–767px

The main site's `::after` continuation, mirrored — with one mechanical difference: because the Seeds plate layer spans the nav's full content height (§5.1) rather than a fixed 112px, the panel is **always rendered** and is visible exactly where the plate art does not cover it, which reproduces the main site's toggle behaviour without a toggle:

- `.tabbar-plate::after`: `content: ""; position: absolute; inset-inline: 0; bottom: 0; top: var(--comp-tabbar-panel-top)` (47px); `background: var(--comp-tabbar-panel)` (paper-1 `#f7f1de`); `border-top: 1px solid var(--comp-tabbar-panel-line)` (`#e0d5b8` at 60%).
- The plate art (390px, centred, opaque from its own panel-top down) paints over the panel wherever the art reaches: at ≤390px viewport width the art spans the full width and the panel is fully occluded at Bar A — the main site's `display: none` below 391px and this construction are visually identical there. Beyond 390px the panel shows in the wings past the centred plate, from y = 47 down — the transparent zone above the panel line stays transparent at every width, exactly as the main site's bar behaves on wide phones/small tablets in portrait.
- Under Bar B growth (§8.3) the same panel fills the strip below the 112px painting at every width, including ≤390px — the one place its always-on form is visible where the main site's toggled form would show nothing (the main site's bar cannot grow; Seeds' must, §11.4).
- The whole bar (panel included) is `display: none` at ≥768px.

### 8.5 Forced colors

Researched from the main site's own handling — `packages/ui/src/styles/forced-colors.css` — and mirrored, with the PR #139 gate's bar-specific findings kept:

1. **The main site does not exempt its painted bar from forced-colors adjustment.** `forced-color-adjust: none` in its stylesheet is reserved for true colour specimens (botanical plates, flower-card photos) — never the tab bar. **Seeds mirrors this: no `forced-color-adjust: none` anywhere in the bar.** The painted plate/disc/medallions are `<img>` artwork; the OS palette remaps the interface chrome around them, and the bar's *meaning* never lived in the paint.
2. **The disc glow is removed:** `.tabbar-disc[data-glow] { filter: none }` under `(forced-colors: active)` — the main site's exact rule for its disc. State in forced colors is carried by `aria-current`, the label weight step, and the system-palette label colour, none of which the glow was ever the sole carrier of (Ada: never let state live in a shadow — or a filter).
3. **Focus:** tab bar `:focus-visible` outline colour becomes **`Highlight`** (the main site's rule for its tab bar), keeping the Seeds ring's 3px geometry. Focus is an outline, never a shadow, so it survives intact.
4. **Labels are real text** (never baked into art), so they render in the system palette at full legibility in both shown and hidden states; the hidden state paints no remnant (the transform-only hide is palette-independent — AH7's mechanism, re-verified against the new construction in §10).
5. There is no CSS border or background in the bar to remap (both were deleted with the panel, §5.1) — which is precisely why the painted construction survives forced colors at least as well as PR #139's CSS panel did: everything load-bearing (text, outline, programmatic state) is a real DOM/text construct, and everything painted is decoration.

### 8.6 Reduced motion

Covered in §6.3 (flourish) and §8.1 (hide/show instant swap, AH4) — both settled patterns, unchanged.

## 9. Token mapping for the build

The lock (`tabbar.lock.json`) is the source of truth. The build generates/exposes these Seeds custom properties (existing `--comp-tabbar-*` convention in `tokens.css`):

| Lock entry | CSS property |
|---|---|
| lock.plate-width / plate-height | `--comp-tabbar-plate-width` / `--comp-tabbar-plate-height` |
| lock.panel-top | `--comp-tabbar-panel-top` |
| lock.disc-size / disc-top | `--comp-tabbar-disc-size` / `--comp-tabbar-disc-top` |
| lock.medallion-size / medallion-top | `--comp-tabbar-medallion-size` / `--comp-tabbar-medallion-top` |
| lock.label-top | `--comp-tabbar-label-top` |
| lock.column-width | (structural — the flex tabs layer; exposed as `--comp-tabbar-column-width` for tests) |
| lock.shift-home / varieties / disc / sellers / search | `--comp-tabbar-shift-home` etc. (disc shift is recorded for lock parity; the disc is centred, its shift is 0 and unapplied) |
| lock.press-scale / press-duration / press-ease | `--comp-tabbar-press-scale` / `--comp-tabbar-press-duration` / `--comp-tabbar-press-ease` |
| lock.flourish-duration / flourish-ease / flourish-swell | `--comp-tabbar-flourish-duration` / `--comp-tabbar-flourish-ease` / `--comp-tabbar-flourish-swell` |
| comp.label-inactive / label-active | `--comp-tabbar-label-inactive` / `--comp-tabbar-label-active` |
| comp.label-face / size / leading / tracking / weight / weight-active | `--comp-tabbar-label-face` / `-size` / `-leading` / `-tracking` / `-weight` / `-weight-active` |
| comp.disc-glow | `--comp-tabbar-disc-glow` |
| comp.panel / panel-line | `--comp-tabbar-panel` / `--comp-tabbar-panel-line` |
| comp.disc-max-width / medallion-max-width | `--comp-tabbar-disc-max-width` / `--comp-tabbar-medallion-max-width` |

Retired PR #139 bar tokens: `--comp-tabbar-background`, `--comp-tabbar-border`, `--comp-tabbar-text`, `--comp-tabbar-active-text`, `--comp-tabbar-dot` (the bar's uses are deleted; the desktop header's own tokens are untouched). Retained unchanged: `--comp-tabbar-hide-translate`, `--comp-tabbar-motion-hide`, `--comp-tabbar-motion-show`.

**Art URLs:** the ten files of `ELENA-ART-REQUIREMENTS.md`, hosted at `media.hues.flowers/seeds/tabbar/<file>` (main site pattern — media-hosted, self-hosted, never hotlinked from a third party, never the favicon).

## 10. Test / assertion list for the build

PR #139's passed assertions adapt as follows. **Carried over unchanged** (hook behaviours, re-run against the new construction): AH1–AH9 (with AH1/AH2/AH5/R6 numbers re-derived per §8.2–8.3: Bar A clearance 140 + 2S at S-inclusive measurement — i.e. measured-H + 28 + S; full-hide travel = measured border-box + 40), H1–H6, H8–H11, H13–H19, D-H1, D-H2. (H7/H12 remain device-owed, as at the PR #139 gate.) **Retired with the construction they measured:** R1 (favicon disc rect — replaced by P2), R3 (vertical arch shifts — replaced by P6), R4 (static halo — replaced by P5), R5 (tint-well press — replaced by P7), R8 (arch label line + stem slot — replaced by P11), A4b (CSS ring), A5-V1/A6-V1 (CSS panel pair — replaced by P3/P10), the stem-rule half of D-H1's evidence (desktop header untouched, its stem evidence stands as-is).

**New assertions for the artwork construction:**

- **P1 — Art integrity.** Every art img's natural size equals its locked export: plate 1170 × 336; disc 222 × 222; each medallion (rest and lit) 96 × 96. All ten files load; none is the favicon or any pre-existing brand file.
- **P2 — Rendered rects (the squeeze test).** At 390 × 844, DSF 2, measured via `getBoundingClientRect()`: disc img rect = **74 × 74**; each medallion img rect = **32 × 32**; plate img rect = **390 × 112**. Computed `max-width` is `none` on disc and medallion imgs. Repeat at 320px wide: disc still 74 × 74, medallions 32 × 32, plate rect = 320 × 112.
- **P3 — No CSS-drawn bar.** Computed style of the nav: `background-color` transparent, `border-top-width` 0. Disc and medallion elements and any wrapper: no border, no box-shadow, no background, no border-radius clipping anywhere in the bar. Source grep over the bar's CSS/component: no `border-radius: 999px`/`50%` seat construction, no `#F8F1E1`, no inline SVG icons, no stem-rule element or class in the DOM.
- **P4 — Lit swap.** On `/`, Home's img src is the `-lit` file and the other three flanks are rest files; on `/variety/…` Varieties is lit and Home is not; on `/seller/…`, `/state/…` Sellers lit; on `/search` Search lit; on `/crop` and `/series` **no flank is lit** (Crops carries the state). Swapping changes no img rect and no label position (rest/lit geometry identical).
- **P5 — Glow discipline.** Disc computed `filter` is the lock's drop-shadow token on `/crop` and `/series`, and `none` on every other route and on all medallions on every route. No element in the bar has a box-shadow in any state. At rest (non-Crops routes) the disc has no filter, no shadow, no outline.
- **P6 — Seat alignment (shifts = 0).** Each tab item's computed `translate` x-component is 0. Each medallion img's centre x equals its column centre (39/117/273/351) within 0.5px, and its centre y = 71 within 0.5px; disc centre = (195, 47) within 0.5px. (This is the assertion that the medallions sit on Elena's painted seats, whose centres the art requirements lock to the same coordinates.)
- **P7 — Press.** With `:active` forced on each link in turn, computed `scale` = 0.92 and the link's rect is unchanged in size/position (standalone `scale` property, box unmoved). Crops press fires the flourish: the disc's animation is 780ms with the lock's ease; sampled mid-animation the disc's standalone `rotate` is non-zero and its `scale` peaks at 1.08 at the 55% keyframe; `transform` stays `none` throughout. Under reduced-motion emulation: no flourish animation runs on Crops press.
- **P8 — Rigid-unit hide.** Shown vs fully hidden: the disc's offset from the nav's top is identical at both ends; exactly one element (the nav) carries the hide transform; plate, disc, medallion, and label transforms are `none` in both states.
- **P9 — Wide continuation.** At 391px and 767px viewport width: the plate layer's `::after` panel is painted in the wings beyond the centred 390px plate — its top edge at panel-top (47px within the plate layer), background paper-1, top border the panel-line token; plate img remains 390 wide and centred; the zone above y = 47 outside the plate's width is transparent (page shows through). At 390px and 320px: no panel visible beyond the plate art at Bar A (the art spans the full width). At 768px: the whole bar is `display: none` (D-H1). Under induced Bar B growth at 390px: the strip below the 112px painting is paper-1 panel, not transparency and not stretched art (plate img rect still 390 × 112).
- **P10 — Forced colors, both states.** Emulated forced colors, shown: all five labels legible (real text), focus ring renders with `Highlight` outline colour at 3px, disc `filter: none` even on `/crop`, no `forced-color-adjust: none` computed on any bar element. Hidden: no painted remnant of the bar in the viewport (screenshot + plate-layer rect fully below the viewport).
- **P11 — Label lock.** Computed label style on every tab: font-family Source Sans 3 stack, 12px, line-height 17.4px (1.45), letter-spacing 0.02em; rest weight 500 / colour `#4e5d47`; active weight 600 / colour `#23362b`. All five label tops at 92px within the plate box. No stem element exists; activating any tab changes no other tab's label position.
- **P12 — Targets.** Every link rect ≥ 44 × 44 (actual: 78 × 112 at 390px, 64 × 112 at 320px), links abut with no gaps or overlaps, in tab order Home · Varieties · Crops · Sellers · Search with the specified hrefs and match rules (§4).
- **P13 — 1.4.12 spacing overrides.** With the WCAG spacing overrides applied: no label clips (each label's scrollWidth ≤ clientWidth within its column), labels stay inside the 112px plate (line-height override fits the band, §7.1), clearance still reads measured-H + 28 + S.
- **P14 — No-JS / prerender.** With JavaScript disabled, and in the prerendered HTML of `/`, `/crop`, and `/variety/…`: the bar renders visible (no hide transform), the correct tab carries `aria-current`, the correct lit art / glow state is in the markup, and all five links are usable.

## 11. Departures from the main site's construction (all deliberate, all recorded)

1. **Shifts: all 0** (main: ±3.5/±7.1 on inner tabs). Reason: §3.2 — 78px columns clear the disc and socket at zero; the main site's shifts exist for its 55.714px columns.
2. **Glow gold: Seeds gold-ink `#7d621c`** (main: gold-2 `#b08d37`). Iris's ruling, §7.2 — `#b08d37` is not a Seeds token; the glow's form is unchanged.
3. **Hide-on-scroll retained** (main site's bar does not hide). Settled Seeds behaviour, gate-verified in PR #139; the assembly hides as one rigid unit so the painted construction is indifferent to it.
4. **Hook geometry constants re-derived** (`BAR_A_H` 112, rise 0), **the label is an in-flow strand** instead of the main site's absolutely-positioned label (identical Bar A geometry; §4, §5.2), **the plate layer is top-anchored and full-height** instead of bottom-anchored at fixed height, and **the continuation panel is always rendered** (occluded by the art wherever the art reaches) instead of toggled at 391px. One cause for all four: the main site has no hide hook and a fixed-height bar, while Seeds' gate contract (AH1/AH2/AH9) requires measured-height clearance that follows label growth — so growth must have a driver (the in-flow label), registration under growth must be specified (top-anchoring), and the grown strip must be backed (the full-height panel). No hook *behaviour* changes.
5. **`medallion-max-width: none` added** (main locks it for the disc only). Same squeeze lesson, applied to every art img in the bar; the main site's medallions happen to sit in wide-enough cells that the clamp never bit.
6. **Five tabs, 78px columns** (main: seven tabs, 55.714px). The Seeds information architecture, fixed by decision — the construction, proportions, and lock discipline are the main site's.

Everything else — plate/disc/medallion boxes, panel-top, label role and tokens, press scale, flourish, lit-swap active state, glow form, wide-panel continuation, forced-colors handling, art-as-`<img>`, lock format — follows the main site exactly.

## 12. Verification checklist (this seat, before handoff)

- [x] Structure unchanged from the settled Seeds IA — five tabs, order, hrefs, match rules identical to PR #139; only construction/material changed
- [x] Every spacing, size, colour, and type value traces to the lock (`tabbar.lock.json`) — no raw values in this spec's CSS sketches that are not lock entries
- [x] All states specified: rest, active (lit swap / glow), press (scale + flourish), focus, hidden, forced-colors, reduced-motion, no-JS; disabled/loading/error recorded as not applicable
- [x] Hierarchy: the disc is the single focal point (size + socket + centre); grayscale test passes — active state survives on weight + artwork + glow-free cues
- [x] Geometry checked at 390 and 320 by arithmetic against the lock (disc/medallion clearances, seat/socket clearances, label band fit, 1.4.12 fit)
- [x] Ada's floor: label pairs measured on both permitted panel tones, unrounded values recorded (§7.3); focus and forced-colors treatments specified (§6.4, §8.5)
- [x] Artwork placed to the art seat's handling: art is `<img>` at locked boxes, never cropped (full-bleed circles, transparent corners), never stretched except the plate's designed `object-fit: fill` into its own export box; all art self-hosted on media.hues.flowers
- [ ] Deliberately left unchecked by this seat: the built product (the bench build + Quinn's gate own P1–P14 against the live render, including rendered screenshots at phone/iPad/desktop per the standing visual-gate rule); the painted artwork itself (Elena's production, gated separately); H7/H12 device behaviours (owed on physical hardware, as at the PR #139 gate)

*— Mina, UI Design · 2026-12-08*
