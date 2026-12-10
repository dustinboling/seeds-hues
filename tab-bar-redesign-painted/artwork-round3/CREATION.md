# CREATION NOTE — Seed Directory painted tab bar artwork, ROUND 3

**Elena (Peony Art), art direction & illustration · 2026-12-09**
Job: repaint the complete Seed Directory tab bar set a genuine step richer
than Round 2 (which Dustin judged live: "You guys can do better on that tab
bar"), same construction and locked geometry (`../spec/ELENA-ART-REQUIREMENTS.md`
governs; consult guardrails in `../spec/CONSULT-mina-iris-ada.md`). Prompts:
`PROMPTS.md` beside this note. Production script: `production.py`. Raw
generations: `gen/`. Masters: `masters/`. Proofs: `proofs/`.
Every painting in this set is a new Round 3 generation — no Round 2 file
was filtered, recolored, brightened, or reworked.

## Subject choices

- **Centre disc (Crops) — the jewel.** Iris's preferred direction: deep-green
  enamel ground (#1B4332–#23362b) with the three-seeds identity elevated —
  gold-tan round seed lower right, deep brown teardrop lower left, sage-grey
  oval upper centre, now richly modelled like polished stones with glossy
  highlights and deep shading, a developed two-leaf sprout with a curling
  tendril, delicate gold filigree scrollwork and flower motifs across the
  enamel, a decorative inner gold ring, and a thick beaded, layered
  antique-gold rim. Rotationally graceful ornament, no text, no baked
  shadow — it survives the 360° press spin.
- **Flank medallions — miniature painted scenes, not glyphs.** Home: cream
  cottage with terracotta roof, glowing window, winding garden path and
  tiny blooms. Varieties: a bouquet — hero coral-pink dahlia with cream and
  gold secondary blooms and serrated foliage. Sellers: cream seed packet
  with a coral bloom on its face, glossy seeds spilling and scattering at
  its base, a green sprig beside it. Search: antique-gold magnifier over a
  coral dahlia and serrated leaf, the bloom painted larger and finer inside
  the lens, with the small unmagnified bloom below telling the story.
  Grounds varied inside Iris's green range (fern #2D6A4F → deepest
  #1B4332/#23362b); golds warm antique, highlights to #b08d37 family.
- **Lit variants:** four separate repaints, each fed its rest painting
  (Round 2's method), identical registered geometry, measured value step
  below. No lit file is a filter or brightness pass.
- **Plate — depth this round.** Modelled socket hump (highlight/shade
  arcs), deep-green ring with highlight arc, shaded cream socket floor,
  more present stitched gold-dash ring (Ø264), upper seam at the main
  plate's weight, seats deepened toward line-strong with inner-shadow and
  highlight crescents and a park-ink outline so medallions sit IN them,
  gentle paper grain and edge vignette at the panel edges — all texture
  strictly above the label band (faded out by canvas y=270). The label
  band is flat paper-1, untouched (Ada check below).

## Passes, with rejections

1. **Disc, pass 1 — KEPT.** First generation landed the full jewel brief:
   enamel ground, filigree, beaded rim, glossy modelled seeds, sprout with
   tendril. Registered to the locked 222 canvas in production.
2. **Medallions, pass 1 — KEPT (all four rests, all four lits).** Every
   scene landed on brief; each lit repaint held its composition and lifted
   warmer/brighter. Registered to the same circle geometry per pair.
3. **Plate halo pass — REJECTED.** A warm halo ellipse around the socket
   strayed above the panel line outside the hump silhouette (426 stray
   alpha pixels) and dipped into the label band (rows 280–290). Removed.
4. **Lower seam pass 1 — CORRECTED.** Dashes at paper-deep landed at
   luminance 0.778 vs the 0.7888 floor after downscale; repainted at
   (244,235,213) — row 315 now has zero sub-floor pixels.
5. **Stitch ring pass 1 — CORRECTED.** Radius 135 pushed its bottom arc
   into band rows 276–278 at centre; pulled to radius 132 / Ø264.
6. **Plate export — CHANGED to lossless** so locked band tones are
   byte-exact (68,296 bytes, inside budget).

## Measured checks on the final export files (measured, not asserted)

All measurements taken from the shipped WebP files in `exports/` with PIL.

**Canvases & weights** — every file at its exact locked size, alpha present:

| File | Canvas | Bytes | Budget |
|---|---|---|---|
| tab-plate.webp | 1170×336 | 68,296 | ≤180 KB |
| crops-disc.webp | 222×222 | 27,346 | ≤80 KB |
| tab-home.webp | 96×96 | 5,978 | ≤20 KB |
| tab-home-lit.webp | 96×96 | 6,054 | ≤20 KB |
| tab-varieties.webp | 96×96 | 6,038 | ≤20 KB |
| tab-varieties-lit.webp | 96×96 | 6,318 | ≤20 KB |
| tab-sellers.webp | 96×96 | 5,828 | ≤20 KB |
| tab-sellers-lit.webp | 96×96 | 5,588 | ≤20 KB |
| tab-search.webp | 96×96 | 6,172 | ≤20 KB |
| tab-search-lit.webp | 96×96 | 6,178 | ≤20 KB |
| **Set total** | | **143,796** | **≤420 KB** |

**Plate geometry**
- Panel top edge: first opaque pixel at **y=140** at x=60/300/900/1140
  (AA fringe row; flat edge at 141, inside ±1).
- Alpha above the panel: **zero** stray pixels above y=138 outside the
  hump (halo pass rejected for exactly this; final = 0).
- Hump top at **y=6** → silhouette Ø270, inside the Ø264–276 band.
- Socket, scanned on row y=141: dark-ring runs x=456–473 and x=697–713 →
  **centre x=585**, **dark-ring outer Ø=258** exactly; cream interior
  Ø222 between the rings. Centre y=141 by construction/symmetry.
- Seats, scanned on row y=213: taupe runs (54–179), (288–413), (756–881),
  (990–1115) → centres **x=116.5, 350.5, 818.5, 1052.5** (locked 117, 351,
  819, 1053 — within AA of exact), core Ø126 with the painted outline
  bringing each seat to the locked **Ø132**; seat centre y=213 by the
  same scan family. Exactly four seats; no seat under the disc.

**Ada's label-band check (plate, native 1170×336, EVERY pixel y 276–336)**
- Modal (flat) value: **#f7f1de** (65,527 of 70,200 band pixels; next tone
  is a 1-step codec neighbour (247,242,223)).
- Pixels darker than paper-deep #F0E5CB (relative luminance < 0.7888):
  **464 pixels, ALL inside rows 276–279 and ALL inside the four locked
  seat discs** — the seats' bottom sliver (locked geometry: seat centre
  y=213, Ø132 → bottom at y=279; label top at y=276 canvas, glyph ink
  begins ≈12–15 canvas px lower, so no label glyph can touch a seat
  pixel — the same construction as Round 2 and the main plate).
  Darkest such pixel: seat outline (33,57,45) at (113,278).
- **Excluding the locked seat discs, the band is clean: zero pixels
  darker than #F0E5CB** — stitch dashes included (lower seam dashes at
  row 315 measure (244,234,211)-family, luminance 0.8278). Darkest
  non-seat band pixel: (244,234,211) at (15,315), the seam dash tone.
- Recomputed label ratios against paper-deep #F0E5CB (Ada's floor tones):
  inactive #4e5d47 = **5.6280:1**, active #23362b = **10.2662:1** — both
  PASS ≥4.5:1. Against the darkest non-seat pixel actually present
  (lum 0.8278): inactive **5.8901:1**, active **10.7443:1**.
- Flagged for Mina/Ada: a literal "no pixel darker, seats included" read
  of the band is geometrically impossible under the lock — the locked
  Ø132 seats at y=213 necessarily cross rows 276–279. The set holds the
  floor everywhere a glyph can touch; the seat sliver is reported, not
  hidden.

**Disc & medallions**
- Every circle fills its canvas: corner alpha **0** at all four corners of
  all nine files; alpha **255** at all four edge midpoints and centre.
- Rest/lit overlay: alpha masks are pixel-identical per pair (**0**
  differing alpha pixels in all four pairs) — zero geometry shift; only
  the light moves.
- Lit step, mean luminance inside the circle, rest → lit: Home 0.1573 →
  0.2472 (**+57%**), Varieties 0.1320 → 0.2235 (**+69%**), Sellers
  0.1757 → 0.3109 (**+77%**), Search 0.1548 → 0.2596 (**+68%**) — a value
  step (not hue alone) the eye catches at 32 CSS px, from the repaints.
- No text or letters in any file (inspected at full size); no baked drop
  shadows or glows; no favicon art anywhere in the set.

## Honest at-size read

Judged in the assembled proofs at 390×112 (and the Round 2 side-by-side,
`proofs/proof-round3-vs-round2.png`). The disc is now the jewel of the
bar: at 74 px the enamel, filigree and beaded rim read as an ornamented
object beside the main site's Seasons disc, not a plain emblem beside a
jewel, and the three glossy seeds still read instantly at its centre.
The medallions read as miniature paintings — the cottage path, the
bouquet, the spilling seeds, and the magnified bloom all survive at
32 px, with Search and Varieties the most immediate and Sellers (the
quietest in Round 2) now carried by its spilled-seed scatter. The plate
has visible depth Round 2 lacked: modelled socket, present stitch ring,
and seats the medallions visibly sit in — while the label band stays
flat and calm. Side by side against Round 2's bar crop, the step up is
not subtle.

## Proofs

- `proofs/proof-rest.png` (+`@2x`) — full bar, rest state, labels in
  Source Sans 3 (12 px, 500, #4e5d47).
- `proofs/proof-crops-active.png` (+`@2x`) — Crops active: build-side
  gold glow simulated, Crops label at 600 / #23362b.
- `proofs/proof-sellers-active.png` (+`@2x`) — Sellers lit medallion
  swapped in, Sellers label active; all other tabs at rest (flank-active
  proof).
- `proofs/proof-round3-vs-round2.png` — Round 3 rest bar stacked against
  Round 2's rest bar for the richness comparison.
