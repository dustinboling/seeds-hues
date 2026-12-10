# TAB BAR ROUND 3 — CONSULT: Mina (mechanics) + Iris (colour) + Ada (contrast)

**Date:** 2026-12-09 · **Round:** 3, artwork-quality only. Elena repaints the full 10-file set richer. **No mechanics, geometry, or token changes.**
**Verified against:** `MINA-SPEC-painted-tabbar.md`, `ELENA-ART-REQUIREMENTS.md`, spec `tabbar.lock.json`; `origin/main` of `dustinboling/seeds-hues` — app `app/src/design-system/tabbar.lock.json` is **byte-identical** to the spec lock (diff: clean), `app/src/components/TabBar.tsx`, `app/src/components/useHideTabBar.ts`, `app/src/shell.css`, `app/src/design-system/tokens.css`, gate tests under `app/tests/dom/tabbar-*`.
**New hosting:** `https://media.hues.flowers/seeds/tabbar/v3/` — same 10 filenames, same canvas sizes.

---

## 1. MINA — Mechanics confirmation: artwork swap only — CONFIRMED

Every locked value below lives in the lock / `tokens.css` / `shell.css` / `useHideTabBar.ts`, **not** in image bytes. `TabBar.tsx` only interpolates `${ART_BASE}/<filename>` and sets `<img>` width/height attributes. Changing the base string cannot move any of them.

| Locked value | Value — UNTOUCHED |
|---|---|
| Plate box / canvas | 390×112 CSS px / 1170×336 @3×, `object-fit: fill` |
| Panel-top | 47px (canvas y=141) |
| Disc | 74×74, top 10px, centre **(195, 47)**; socket interior Ø74, dark ring to Ø86, seats n/a |
| Medallions | 32×32, top 55px, centres x **39 / 117 / 273 / 351**, centre y **71** |
| Painted seats | Ø44 at y 71, same four centres (6px reveal around each medallion) |
| Columns / label-top | 78px ×5; label-top 92px, band 92–112 |
| Shifts | home / varieties / disc / sellers / search = **0 / 0 / 0 / 0 / 0** |
| Press | scale **0.92**, 150ms, `cubic-bezier(0.22, 0.9, 0.3, 1)`, standalone `scale`, all links |
| Flourish (Crops press) | **780ms**, `cubic-bezier(0.25, 0.7, 0.3, 1)`, swell **1.08 @ 55%** (rotate 198°), 360° at 100%, standalone `rotate`/`scale` only, suppressed under reduced motion |
| Disc glow | `drop-shadow(0 0 9px color-mix(in srgb, {sys.color.accent-ink} 65%, transparent))` — **Crops-active only** (`data-glow`); `none` at rest, on all other routes, on all medallions, and under forced-colors |
| Active (flanks) | lit-art swap + label 500→600 / colour step only; no offset, rule, dot, or well |
| Hide-on-scroll (`useHideTabBar.ts`) | 24px down hides / 12px up shows, yanks 48/24, dead zone 2px, jump reset >300px, dwell **220ms**, gesture 100ms, focus grace 500ms, `BAR_A_H` **112**, `PLATE_RISE_PX` **0**, top-zone pad 16px, bottom zone 2px, keyboard drop 100px; travel `translateY(calc(100% + 40px))`; motion-hide 180ms / motion-show 220ms; clearance `measured-H + 28px + safe-area`; hidden ≥768px; whole nav hides as one rigid unit |
| Squeeze defence | disc + medallion `max-width: none` |

### The only code changes in Round 3 (2 strings, nothing else)

1. `app/src/components/TabBar.tsx:9` — `ART_BASE = "https://media.hues.flowers/seeds/tabbar"` → `"https://media.hues.flowers/seeds/tabbar/v3"`.
2. `app/tests/dom/tabbar-gate-helpers.tsx:74` — its duplicate exported `ART_BASE`, same change. This is the test-side base the assertions use; `tabbar.test.tsx`, `tabbar-painted.test.tsx` (P4 lit-swap srcs), and `tabbar-plate.test.tsx` (P1 src set) all import it — **no other literal of the old base exists** in `app/`.

**No change needed:** filenames (`ART_FILES`), natural sizes (`ART_NATURAL`: plate 1170×336, disc 222×222, medallions 96×96), weight budgets, lock, `tokens.css`, `shell.css`, `useHideTabBar.ts`. CSP is origin-only — `app/src/server/headers.ts` allows `https://media.hues.flowers`, no path — so `/v3/` is already covered; `headers.test.ts` needs nothing.

### Risks flagged

- **Publish before deploy, all 10.** If code ships before the v3 files are live, every art `<img>` 404s. Verify each of the 10 v3 URLs returns 200 + WebP before merge/deploy.
- **Do not overwrite the old base in place.** The `/v3/` path is the cache-bust; reusing the old path risks stale cached Round 2 art.
- **Tests do not verify remote bytes.** P1 in `tabbar-plate.test.tsx` reads the *local archive* (`app/../tab-bar-redesign-painted/artwork`) for canvas/alpha/weight — a green gate does not prove the hosted v3 files match the exports. Publish byte-identical copies and checksum the hosted files against the exports after upload.
- **Weight budget is the likeliest Round 3 failure.** Richer shading must still meet plate ≤180 KB, disc ≤80 KB, each medallion ≤20 KB, set ≤420 KB. If a file busts, cut palette/compression artefacts — never canvas size.
- **Registration is painted, not coded.** Socket centre (585, 141) canvas, seat centres/Ø132 canvas, panel edge y=141 must land exactly as in Round 2 (assertions P1/P2/P6). Richness that shifts a seat or the socket fails the gate even with code untouched.

---

## 2. IRIS — Colour guardrails for a richer repaint (in family)

**Principle:** richness comes from value depth, shading, texture, and ornament in the disc, medallions, socket, and seats — **never from darkening the ground the labels sit on.**

### Hard lock — label band (plate)

- Flat panel tone stays **paper-1 `#f7f1de`**; the whole label band (canvas **y 276–336**) must flat-sample `#f7f1de` and **never go darker than paper-deep `#F0E5CB` at any pixel** (lock §2.1). No vignette, gradient, grain darkening, or ornament in this band. The lower stitch seam crossing it stays at Round 2 weight or lighter.
- Panel shading/texture is welcome only above the band and around the socket/seats, and must fade out before y 276.

### Where richness may go — concrete bounds

- **Medallion grounds — may deepen 1–2 value steps, no further.** Rest grounds may move from cream/taupe down through fern **`#2D6A4F`** to a deepest permitted ground of seeds-deep **`#1B4332`** / park ink **`#2e4438`** / text-strong **`#23362b`**. Nothing darker than `#23362b`, no black, no hue change to get depth — deepen in value, keep the hue family. Keep each glyph in paper-0 **`#fffdf4`** or light warm gold on a deep ground (paper-0 measures 6.27:1 on `#2D6A4F`, 10.87:1 on `#1B4332`) so glyphs still read instantly at 32px.
- **Disc ground — pick ONE and hold it across the set:** (a) **preferred — deep green enamel, `#1B4332`–`#23362b`**, cream/gold emblem: maximum focal contrast against the paper panel (9.81–11.38:1 ground-vs-panel) and the natural seat for the gold glow; or (b) cream, paper-0 `#fffdf4` / paper-1 `#f7f1de`, with a deep-green + gold emblem at the same values as (a). Do not mix — one disc, one ground decision.
- **Golds — one warm antique family under the glow.** All painted gold (rims, stitch dashes, socket ring) stays in the family anchored by gold-ink **`#7d621c`** (the CSS glow colour, 65% drop-shadow). Painted highlights may rise toward the main disc's gold-2 **`#b08d37`** as *paint only* — it is not a Seeds token and must not enter code/tokens. No orange, no yellow-green, no grey/silver metal. Rim gold must differ enough from the glow gold that the active glow still reads as a halo outside the rim, not a rim extension.
- **Seats and socket:** seats may deepen toward line-strong **`#91825C`** with the dark outline in park ink `#2e4438`, but keep each seat **at least one clear value step apart from its medallion's ground** — deep medallion on deep seat erases the 6px reveal. Socket floor stays pale cream; the dark ring stays the disc's frame, not a new black.
- **Stitches:** light gold, low contrast, decorative — Round 2 weight or lighter everywhere, and lighter still where the lower seam crosses the label band.
- **Chroma budget:** saturation lives in the disc and medallion grounds/glyphs only. Panel, seats, and seams stay gentle/luminous (Print Edition sensibility); no new hue families anywhere in the set.

---

## 3. ADA — Contrast floor: valid ONLY if the band lock holds

Labels are real text, 12px Source Sans 3, 500 rest / 600 active (WCAG 2.2 AA, normal text ≥4.5:1, criterion 1.4.3). Ratios from the lock, recomputed and confirmed unrounded:

| Pair | On paper-1 `#f7f1de` | On paper-deep `#F0E5CB` | Floor | Verdict |
|---|---|---|---|---|
| Inactive `#4e5d47` | **6.2374:1** | **5.6280:1** | 4.5:1 | PASS both |
| Active `#23362b` | **11.3779:1** | **10.2662:1** | 4.5:1 | PASS both |

These numbers were measured against those two tones only. **Any pixel in the label band darker than `#F0E5CB` invalidates them** — the repaint inherits the pass only by inheriting the ground.

### Exact sampling check Elena must run before handoff (plate, native canvas)

1. Open the exported `tab-plate.webp` at native **1170×336** (no screenshot, no resize, no recompression).
2. Sample **every pixel in canvas y 276–336** across the full width — the strip a label glyph can touch in any of the five columns (centres canvas x 117 / 351 / 585 / 819 / 1053).
3. Report in the handoff note: the modal (flat) value, the **single darkest pixel's hex + its (x, y)**, and the two ratios recomputed against that darkest pixel.
4. **Pass condition, no exceptions in this strip (stitch dashes included):** modal = `#f7f1de`; no pixel darker — in relative luminance — than `#F0E5CB`; recomputed inactive ratio ≥5.6280:1 and active ≥10.2662:1 against the darkest pixel found. Any failure = repaint the band flat; do not adjust label colours (they are locked tokens).

### Other accessibility guardrails the richer art must respect

- **Lit step visible at 32px, in value not hue alone** (1.4.1): each lit variant must differ from rest by a clear lightness/warmth step a viewer catches at 32 CSS px in daylight and in grayscale. State never rides on the painting alone — label weight + colour step and `aria-current` already carry it; the painting must not weaken that redundancy.
- **No baked text, letters, shadows, or direction:** no words/glyphs-as-text in plate, disc, or any medallion; no baked drop shadow anywhere (it would spin with the flourish on the disc); no painted "up" outside the disc emblem itself.
- **Forced-colors unchanged:** no `forced-color-adjust: none` anywhere in the bar; glow `filter: none` under `(forced-colors: active)`; focus stays the 3px `Highlight` outline. All CSS-side — an artwork swap neither needs nor may change any of it, and richer/darker art is not a reason to exempt the bar.
- **Decorative status preserved:** all art stays `<img alt="" aria-hidden="true">` presentation; richness must not paint anything that looks like a control, label, or status indicator into the plate.
- **Alpha discipline unchanged:** alpha 0 above panel-top (y <141 canvas) outside the socket hump; full opacity y 141–336.

---

**Bottom line for Elena:** repaint freely inside §2's bounds, hold §3's band check as a handoff gate, and change nothing in §1 — Round 3 ships as two `ART_BASE` strings plus ten new paintings at `…/seeds/tabbar/v3/`.

*— Mina, UI Design · Iris, Color Theory · Ada, Accessibility — consult pass, 2026-12-09*
