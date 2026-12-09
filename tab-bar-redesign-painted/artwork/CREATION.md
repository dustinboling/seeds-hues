# CREATION NOTE — Seed Directory painted tab bar artwork

**Elena (Peony Art), art direction & illustration · 2026-12-08**
Job: paint the complete artwork set for the Seed Directory tab bar redo, in
the main website's construction, to Mina's locked geometry
(`../spec/ELENA-ART-REQUIREMENTS.md`, which governs; mechanics in
`../spec/MINA-SPEC-painted-tabbar.md`). Prompts: `PROMPTS.md` beside this
note. Production script: `../production.py`. Raw generations: `../gen/`.
Masters: `../masters/`. Proofs: `../proofs/`.

## Subject choices

- **Centre disc (Crops):** a new purpose-painted medallion of the three sown
  seeds from the reference master — gold-tan round seed lower right, deep
  brown teardrop lower left, sage-grey oval upper centre, the two-leaf sprout
  rising behind the sage seed — on a warm cream face inside a hand-painted
  antique-gold rim. Painted fresh at full generation resolution from the
  reference; the favicon file was not resized, cropped, or reworked anywhere
  in this set.
- **Flank medallions:** deep park-green field, painted gold rim, one bold
  pictorial glyph each, in the main site's medallion language — Home a cream
  house with a terracotta roof; Varieties a coral-pink dahlia bloom;
  Sellers a cream seed packet with a green flower on its face; Search a
  cream-and-gold magnifying glass, handle down-right.
- **Lit variants:** four separately painted repaints of the rest medallions
  (each generation was fed its rest painting and asked for the same
  composition painted lit — warmer, brighter field, brighter gold). No lit
  file is a filter, recolor, or brightness pass over its rest file; the
  measured luminance step comes from the repaint (see checks).
- **Plate:** panel, socket hump, seats, and seams produced to the locked
  coordinates in the main plate's construction, with its values sampled off
  the main plate by measurement (seat taupe, socket cream, dark-green ring,
  stitch golds) and the panel tone at the token lock, paper-1 #f7f1de. A
  single generated plate cannot hold locked socket/seat geometry, so the
  plate is a production painting in the script — geometry exact, hand
  (dash rhythm, ring, seat modelling) in the reference's manner.

## Passes, with rejections

1. **Disc, pass 1 — KEPT.** First generation landed the cluster faithfully:
   three seeds in the reference's colours and arrangement, sprout, gold rim,
   cream face. Registered to the locked 222 canvas in production.
2. **Medallions, pass 1 — KEPT (all four).** Home and Search came back with
   the rim at the frame edge; Varieties, Sellers, and Search came back with
   the gold ring inset and green painted to the corners. All were registered
   the same way in production — cropped to the painted gold ring's circle,
   which becomes the medallion's edge — so every medallion is a full-bleed
   circle with its painted rim at the edge and transparent corners.
3. **Lit variants, pass 1 — KEPT (all four).** Each repaint held its glyph,
   position, and composition and lifted the field warmer/brighter. Registered
   to the same circle geometry as its rest file, so a rest/lit swap moves
   nothing but the light (check below).
4. **Plate pass 1 — REJECTED.** A gouache-mottling layer blurred into the
   transparent zone above the panel line and read as grey clouds. Removed;
   final panel is flat paper-1 like the main plate.
5. **Seam pass 1 — REJECTED.** Dashes too heavy against the proof labels;
   lightened and thinned to the main plate's weight or lighter.
6. **Hump pass 1 — CORRECTED.** Radius 136 → 134 (top y=7 measured, Ø268).

## Measured checks on the final export files (measured, not asserted)

All measurements taken from the shipped WebP files in this folder with PIL.

**Canvases & weights** — every file at its exact locked size, alpha present:

| File | Canvas | Bytes | Budget |
|---|---|---|---|
| tab-plate.webp | 1170×336 | 18,470 | ≤180 KB |
| crops-disc.webp | 222×222 | 15,832 | ≤80 KB |
| tab-home.webp | 96×96 | 4,726 | ≤20 KB |
| tab-home-lit.webp | 96×96 | 4,984 | ≤20 KB |
| tab-varieties.webp | 96×96 | 5,770 | ≤20 KB |
| tab-varieties-lit.webp | 96×96 | 5,962 | ≤20 KB |
| tab-sellers.webp | 96×96 | 4,320 | ≤20 KB |
| tab-sellers-lit.webp | 96×96 | 4,406 | ≤20 KB |
| tab-search.webp | 96×96 | 5,030 | ≤20 KB |
| tab-search-lit.webp | 96×96 | 4,870 | ≤20 KB |
| **Set total** | | **74,370 (72.6 KB)** | **≤420 KB** |

**Plate geometry**
- Panel top edge: first opaque pixel at **y=140** at x=60/300/900/1140
  (anti-aliased fringe row; flat edge at 141, inside the ±1 tolerance).
- Alpha above the panel: zero everywhere above y=138 outside the hump; the
  only stray pixels are 43 hump-silhouette AA pixels at x=448–450 / 720–721,
  max alpha 17/255; row 138 is the panel edge's own AA fringe (the main
  plate shows the same fringe at its edge).
- Hump top at **y=7** (silhouette Ø268, inside the Ø264–276 band).
- Socket, scanned on row y=141: dark-ring runs x=456–474 and x=697–714 →
  **centre x=585**, **dark-ring outer Ø=258** exactly; cream interior spans
  the Ø222 between the rings (223 px including both AA edges). Vertical
  centre y=141 by construction and symmetry of the same scan family.
- Seats, scanned on row y=213: taupe runs centred at **x=117.5, 351.5,
  819.5, 1053.5** (locked: 117, 351, 819, 1053 — within AA of exact);
  vertical scan at x=117 centres the seat at **y=213.5** (locked 213).
  Taupe core Ø127 px with the painted outline bringing the seat to the
  locked **Ø132**. Exactly four seats; no seat under the disc.
- Label band (y=276–336), excluding seat circles and the seam row: mean
  colour **(247, 241, 223)** = paper-1 #f7f1de within codec noise; darkest
  sampled pixel (246,241,218); **zero** pixels darker than paper-deep
  #F0E5CB in any channel. The seat circles' bottoms reach y=279 — 1 CSS px
  into the band's top, which is Mina's locked geometry (seat centre 71,
  Ø44 → bottom 93; label top 92); label glyph ink at 12 px / 1.45 begins
  ≈4–5 CSS px below the label top, so no glyph can touch a seat pixel.
- Seams at y=171 and y=315 as locked; the lower seam crosses the label
  band's lower edge by design (§2.5) and is kept at the main plate's weight
  or lighter.

**Disc & medallions**
- Every circle fills its canvas: corner alpha **0** at all four corners of
  all nine files; alpha **255** at all four edge midpoints and at centre.
- Rest/lit pairs share identical circle geometry by registration (same
  mask, same canvas); overlaying a pair moves nothing but the light.
- Lit step, mean luminance inside the circle, rest → lit: Home 62.8 →
  115.1 (**+83%**), Varieties 83.9 → 125.0 (**+49%**), Sellers 76.1 →
  137.2 (**+80%**), Search 92.3 → 139.3 (**+51%**) — a step the eye catches
  at 32 CSS px, from the repaints themselves.
- No text or letters in any file (inspected at full size); no baked drop
  shadows or glows; no favicon art anywhere in the set.

## Honest at-size read

Judged in the assembled proofs at 390×112 and on the 390×844 phone mock.
The disc reads as a painting, not clip art: brush texture, ink outlines, and
the gold rim survive at 74 px, the three seeds and the sprout read instantly,
and it sits in the plate's socket like the main site's Seasons disc sits in
its own. The medallions read as little paintings next to the main site's —
same deep-green field, same gold-rim language, visible gouache texture at
32 px. Glyph legibility at 32 CSS px: Search and Varieties are immediate;
Home's red roof carries it; Sellers is the quietest of the four — the cream
packet and its green flower read as a packet, but with the least margin, and
it is the first one I would repaint larger if Dustin wants a tweak. The
plate is the plainest piece by design (it is furniture, as on the main
site): flat paper, taupe seats, the dark socket ring, and light stitching —
next to the main plate it holds up as the same object in Seeds' tones.

## Proofs

- `../proofs/proof-rest.png` (+`@2x`) — full bar, rest state, labels set in
  Source Sans 3 (12 px, 500, #4e5d47; from the house variable font).
- `../proofs/proof-crops-active.png` (+`@2x`) — Crops active: disc with the
  build-side gold glow simulated, Crops label at 600 / #23362b.
- `../proofs/proof-home-active.png` (+`@2x`) — Home lit medallion swapped
  in, Home label active; all other tabs at rest.
- `../proofs/proof-phone-mock.png` — 390×844, rest bar over a plain paper
  page of variety cards.
