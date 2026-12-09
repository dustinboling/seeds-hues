# ELENA — ART REQUIREMENTS · Seed Directory painted tab bar

**From:** Mina, UI Design · 2026-12-08
**Companion documents:** `MINA-SPEC-painted-tabbar.md` (mechanics + geometry lock), `tabbar.lock.json` (the lock — every value below traces to it)
**Construction model:** the main site's plate, `../main-art-reference/tab-plate.webp` — study its construction before painting: transparent ground; flat panel top edge at the panel-top line; a raised circular socket hump at centre with a stitched gold-dash ring and a dark ring, empty socket inside; painted taupe medallion seats under each medallion position; stitched seams below the top edge and above the bottom edge. The Seeds plate is a new painting in that construction — **not** a re-skin of the main plate and **not** a copy of its seats: five tabs, different centres (below).

All geometry is given in CSS px (the 390 × 112 plate box) **and** in canvas px at 3× (the 1170 × 336 export). Paint and export at 3×.

---

## 1. File list — 10 exports

| File | Canvas (px @3×) | Box (CSS px) | Notes |
|---|---|---|---|
| `tab-plate.webp` | 1170 × 336 | 390 × 112 | The panel, socket hump, seats, seams — §2 |
| `crops-disc.webp` | 222 × 222 | 74 × 74 | Centre disc — §3 |
| `tab-home.webp` | 96 × 96 | 32 × 32 | Flank medallion, rest |
| `tab-home-lit.webp` | 96 × 96 | 32 × 32 | Flank medallion, lit (active) |
| `tab-varieties.webp` | 96 × 96 | 32 × 32 | Rest |
| `tab-varieties-lit.webp` | 96 × 96 | 32 × 32 | Lit |
| `tab-sellers.webp` | 96 × 96 | 32 × 32 | Rest |
| `tab-sellers-lit.webp` | 96 × 96 | 32 × 32 | Lit |
| `tab-search.webp` | 96 × 96 | 32 × 32 | Rest |
| `tab-search-lit.webp` | 96 × 96 | 32 × 32 | Lit |

There is **no lit variant of the disc** and no rest/lit pair for Crops — exactly as on the main site. The disc's active state is a CSS gold glow over this one painting plus the label step.

**Format:** WebP with alpha, exported at exactly the canvas sizes above (no @1× or @2× variants; the build serves the 3× file into the CSS box, as the main site does).

**Weight budget** (measured against the main site's shipped files — plate 160 KB, disc 67 KB, medallions 9–11 KB):

- `tab-plate.webp` ≤ 180 KB
- `crops-disc.webp` ≤ 80 KB
- each medallion ≤ 20 KB
- **set total ≤ 420 KB**

If a file busts its budget, reduce palette/compression artefacts before touching dimensions — canvas sizes are locked.

## 2. The plate — `tab-plate.webp` (1170 × 336)

Coordinate origin: top-left of the canvas. CSS values × 3 = canvas values.

### 2.1 Panel

- **Flat panel top edge at y = 141 canvas px (47 CSS px)**, running the full canvas width, exactly as the main plate's edge measures (first opaque pixel at y = 140 @3×).
- Panel fills from y = 141 to the bottom edge (y = 336), full width, **fully opaque**.
- **Panel flat tone: paper-1, #f7f1de.** The flat field — and in particular the whole label band, y = 276–336 canvas px (92–112 CSS px) — must sample as #f7f1de. Painted shading, vignette, and texture are welcome at the panel's edges and around the socket, but the label band's flat field must **never go darker than paper-deep #F0E5CB** at any pixel a label glyph can touch (the contrast lock in the spec §7 was measured on both tones; darker than paper-deep breaks it).
- No text, no glyphs, no tab imagery anywhere in the plate. The plate carries panel, socket, seats, and seams only.

### 2.2 Transparency

- **Alpha = 0 everywhere above the panel top edge (y < 141) except inside the socket hump silhouette** (§2.3). Page content scrolls behind that zone; any stray painted pixel there will show as dirt over the page.
- Anti-aliased edges on the hump silhouette are expected; semi-transparent fringe pixels belong to the hump's edge only.

### 2.3 Socket hump (the disc's seat)

- **Centre: (585, 141) canvas px = (195, 47) CSS px.** This is the locked disc centre; the build centres the 74 px disc box on exactly this point.
- **Empty socket interior: Ø 222 canvas px (74 CSS px)** — the disc painting covers it exactly. Paint the socket floor as the main plate does (pale cream, empty, no emblem — the emblem lives in the disc painting, not the socket).
- **Dark ring around the socket: outer Ø 258 canvas px (86 CSS px)** — the painted dark ring the disc's gold rim sits inside (the main plate measures the same construction: cream interior to ≈ Ø 220, dark ring out to ≈ Ø 258).
- **Stitched gold-dash ring** on the hump, concentric, outside the dark ring — Ø ≈ 270 canvas px (90 CSS px), gold dashes in the main plate's manner.
- **Hump silhouette top at y ≈ 9 canvas px (3 CSS px)** — the hump's outer silhouette is ≈ Ø 264–276 canvas px around the centre; keep the silhouette a clean circle concentric with the socket, rising from the panel top edge. Nothing of the hump may extend below the panel top edge except where it merges into the panel, and nothing may break the panel's flat top edge line outside the hump's footprint.

### 2.4 Medallion seats (painted into the plate)

Four taupe seats, painted in the main plate's manner (flat taupe disc, thin dark outline), one under each flank medallion. **The build positions each medallion img exactly on these centres** — if a seat is off-centre, the medallion will sit off its seat and the bar fails its gate.

- **Seat diameter: Ø 132 canvas px (44 CSS px)** — a 6 CSS px taupe reveal around the 32 px medallion on every side.
- **Seat centres (canvas px @3×):**

| Seat | Canvas centre (x, y) | CSS centre (x, y) |
|---|---|---|
| Home | (117, 213) | (39, 71) |
| Varieties | (351, 213) | (117, 71) |
| Sellers | (819, 213) | (273, 71) |
| Search | (1053, 213) | (351, 71) |

- Seat centre y = 213 canvas px (71 CSS px) is the locked medallion centre line (medallion top 55 + 16).
- There is **no seat under the disc** — the socket (§2.3) is the disc's seat. There are exactly four seats.

### 2.5 Stitched seams

- **Upper seam:** a stitched dash seam parallel to the panel top edge, centreline at **y = 171 canvas px (57 CSS px)** — 10 CSS px below the panel top edge — running the panel's width, passing *behind* the socket hump's footprint (the hump covers it at centre, as on the main plate).
- **Lower seam:** a stitched dash seam parallel to the bottom edge, centreline at **y = 315 canvas px (105 CSS px)** — 7 CSS px above the bottom edge — running the panel's width. Keep the dashes in the main plate's light gold, low-contrast and decorative; they cross the label band's lower edge, so dashes stay at the main plate's weight or lighter — never dark enough to read as text or to fight a label glyph.
- Dash rhythm, stitch colour, and hand follow the main plate reference.

## 3. The disc — `crops-disc.webp` (222 × 222)

- **Full-bleed circular painting**: the painting's circle fills the canvas edge to edge (Ø 222 = the full canvas); **corners transparent** (alpha 0 outside the circle).
- **Painted gold rim inside the circle's edge**, in the main disc's manner (`../main-art-reference/seasons-disc.webp`) — the rim is painted metal in the art; there is no CSS ring anywhere in this construction.
- Emblem: the Crops emblem is yours to paint (subject brief comes with the art commission — this document locks geometry and construction only). Whatever the emblem, it must read at 74 CSS px and survive the press flourish (a full 360° spin — a rotationally busy emblem is fine; anything with baked-in text is not: **no words in the disc**).
- The disc painting is rotationally spun by the build, so paint nothing that assumes a fixed "up" outside the emblem itself (no drop shadow baked into the art — a baked shadow would spin with the disc; the build adds no resting shadow, and the active glow is a build-side filter).

## 4. Flank medallions (96 × 96 each, rest + lit)

- **Full-bleed circular paintings**, Ø 96 = the full canvas, **transparent corners**, **painted gold rim** inside the edge — same construction as the main site's medallions (`../main-art-reference/tab-home.webp`, `tab-visit.webp`, `tab-music.webp`).
- Glyphs are pictorial paintings, not line icons: Home, Varieties, Sellers, Search in the house painterly register, each readable at 32 CSS px.
- **Lit variants are separate paintings**, not filters: the lit version is the same composition painted warmer/brighter — the main site's lit treatment. Hard requirements across each rest/lit pair:
  - **Identical geometry**: same circle, same rim, same glyph position and scale. The build swaps the img src on active; any pixel shift between the pair reads as a jump and fails the gate.
  - The lit step must be visible at 32 CSS px in daylight — a brightness/warmth step the eye catches, not a 2% nudge.
  - No baked drop shadows in either variant.
- No words or letters in any medallion.

## 5. Colour notes for the painting

- Panel tone: paper-1 **#f7f1de** (§2.1 — a lock, not a suggestion).
- The build's active disc glow is Seeds gold-ink **#7d621c**; paint the disc's gold rim in a family that sits happily under a #7d621c glow — warm antique gold, as the main disc.
- Seat taupe, socket cream, dark ring, and stitch gold: match the main plate reference's values by eye against it — those are the reference, this document does not re-specify their hexes. The one exception is the panel tone above, which is token-locked because labels sit on it.

## 6. Masters, exports, hosting

- **Masters** (layered source files, full resolution): `~/workspace/tabbar-painted-2026-12-08/artwork/masters/`
- **Exports** (the 10 WebP files, exactly as specified): `~/workspace/tabbar-painted-2026-12-08/artwork/exports/`
- Save the verbatim generation/production prompt or process note alongside each master, per house rule.
- **Hosting:** the build serves these from **media.hues.flowers** at `media.hues.flowers/seeds/tabbar/<file>` — the main site's pattern (its bar art is media-hosted, never repo-local, never hotlinked from anywhere else). The exports folder above is the archive the hosted files are published from; the two must stay byte-identical.

## 7. Elena's self-check before handoff

- [ ] Every canvas at its exact locked size; alpha present in every file
- [ ] Plate: panel top edge at y = 141 (±1) across the full width; alpha 0 above it outside the hump
- [ ] Socket centre (585, 141); interior Ø 222; dark ring outer Ø 258
- [ ] Four seats only, at the §2.4 centres, Ø 132
- [ ] Label band (y 276–336) flat-samples #f7f1de, never darker than #F0E5CB
- [ ] Disc and medallions: circles fill their canvases, corners fully transparent, rims painted in
- [ ] Each rest/lit pair overlays with zero geometry shift (flip between them — nothing moves but the light)
- [ ] No text, no baked shadows, no favicon art anywhere in the set
- [ ] Weight budget met (§1); masters + exports filed (§6)

*— Mina, UI Design · 2026-12-08*
