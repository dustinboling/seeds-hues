# PROMPTS — Seed Directory painted tab bar (Elena, 2026-12-08)

Verbatim generation prompts for every painted image in this set, plus the
production fix passes. Raw generation files live in `../gen/`; registered
masters in `../masters/`; the production script is `../production.py`.

Reference fed to the disc generation (subject only — the disc is a new
painting, not a rework of this file):
`~/workspace/seeds-hues/icon-redo-2026-11-22/b-sown-seeds/master-b-sown-seeds.png`

---

## 1. crops-disc.webp — generation prompt

> Paint a NEW purpose-painted circular medallion emblem in gouache on cream paper, viewed straight on, the circle filling the entire square frame edge to edge with no margin and no background outside the circle. Subject: exactly three large seeds clustered tightly together in a triangular cluster at the centre, copied from the reference painting — one gold-tan round seed at lower right, one deep dark brown teardrop seed at lower left, one sage-grey oval seed at upper centre — with one tiny two-leaf green sprout rising from behind the sage seed. Around the edge of the circle paint a warm antique gold metal rim ring, hand-painted with subtle brush variation, about one twelfth of the diameter wide. The face inside the rim is warm cream. The seeds are large, bold and simple, painted in opaque gouache with visible brush texture and thin dark ink outlines, readable at very small size. No text, no letters, no words, no shadow outside the circle, no drop shadow, flat straight-on view.

(The reference painting was passed as an image input ahead of this text.)

## 2. tab-home.webp — generation prompt

> Paint a small circular medallion in gouache, viewed straight on, the circle filling the entire square frame edge to edge with no margin and nothing outside the circle. The field inside is deep park green, dark green. Around the edge paint a warm antique gold metal rim ring, hand-painted, about one tenth of the diameter wide. At the centre paint one simple bold pictorial house in cream and warm gold with a terracotta-red pitched roof, one small door and one small window, large and simple so it reads at tiny size. Opaque gouache, visible brush texture, storybook style. No text, no letters, no words, no drop shadow, flat straight-on view.

## 3. tab-varieties.webp — generation prompt

> Paint a small circular medallion in gouache, viewed straight on, the circle filling the entire square frame edge to edge with no margin and nothing outside the circle. The field inside is deep park green, dark green. Around the edge paint a warm antique gold metal rim ring, hand-painted, about one tenth of the diameter wide. At the centre paint one single bold flower bloom, a round dahlia-like flower in warm coral-pink and gold with layered petals and a small green leaf, large and simple so it reads at tiny size. Opaque gouache, visible brush texture, storybook style. No text, no letters, no words, no drop shadow, flat straight-on view.

## 4. tab-sellers.webp — generation prompt

> Paint a small circular medallion in gouache, viewed straight on, the circle filling the entire square frame edge to edge with no margin and nothing outside the circle. The field inside is deep park green, dark green. Around the edge paint a warm antique gold metal rim ring, hand-painted, about one tenth of the diameter wide. At the centre paint one simple bold seed packet, a cream paper packet standing upright with a folded top edge and a simple flower picture on its front, in cream, gold and sage green, large and simple so it reads at tiny size. Opaque gouache, visible brush texture, storybook style. No text, no letters, no words on the packet or anywhere, no drop shadow, flat straight-on view.

## 5. tab-search.webp — generation prompt

> Paint a small circular medallion in gouache, viewed straight on, the circle filling the entire square frame edge to edge with no margin and nothing outside the circle. The field inside is deep park green, dark green. Around the edge paint a warm antique gold metal rim ring, hand-painted, about one tenth of the diameter wide. At the centre paint one simple bold magnifying glass with a cream-gold circular lens ring and a short gold handle angled down to the right, the lens glass pale cream, large and simple so it reads at tiny size. Opaque gouache, visible brush texture, storybook style. No text, no letters, no words, no drop shadow, flat straight-on view.

## 6. tab-home-lit.webp — generation prompt (rest painting passed as image input)

> Repaint this exact same circular gouache medallion — same house glyph in the same position and same size, same composition, same gold rim ring — as its LIT active version, as if warm light is shining on it: the deep green field is lifted noticeably warmer and brighter, a warm sage-green glow, the gold rim is brighter shining gold, the cream house is warmer and brighter with a glowing warm window. Same opaque gouache brush texture, circle filling the frame. No text, no letters, no drop shadow.

## 7. tab-varieties-lit.webp — generation prompt (rest painting passed as image input)

> Repaint this exact same circular gouache medallion — same coral-pink dahlia bloom in the same position and same size, same composition, same gold rim ring — as its LIT active version, as if warm sunlight is shining on it: the deep green field is lifted noticeably warmer and brighter, the gold rim is brighter shining gold, the pink petals are warmer, brighter and more luminous. Same opaque gouache brush texture, circle filling the frame. No text, no letters, no drop shadow.

## 8. tab-sellers-lit.webp — generation prompt (rest painting passed as image input)

> Repaint this exact same circular gouache medallion — same cream seed packet with the green flower in the same position and same size, same composition, same gold rim ring — as its LIT active version, as if warm light is shining on it: the deep green field is lifted noticeably warmer and brighter, a warm sage-green glow, the gold rim is brighter shining gold, the cream packet is warmer and brighter. Same opaque gouache brush texture, circle filling the frame. No text, no letters, no words anywhere, no drop shadow.

## 9. tab-search-lit.webp — generation prompt (rest painting passed as image input)

> Repaint this exact same circular gouache medallion — same magnifying glass in the same position and same size and angle, same composition, same gold rim ring — as its LIT active version, as if warm light is shining on it: the deep green field is lifted noticeably warmer and brighter, a warm sage-green glow, the gold rim and the magnifying glass handle are brighter shining gold, the lens glass is bright warm cream. Same opaque gouache brush texture, circle filling the frame. No text, no letters, no drop shadow.

## 10. tab-plate.webp — production note (no generation prompt)

The plate was not generated as a single image: a generated plate cannot hold
Mina's locked socket/seat coordinates. It was produced in
`../production.py` from values sampled by measurement off the main site's
plate (`../../main-art-reference/tab-plate.webp`): panel paper-1 #f7f1de
(token lock), socket cream (249,243,224), seat taupe (207,198,177), dark ring
in the main plate's dark-green family, stitch/seam golds in its dash family —
drawn at 3× supersample onto the locked geometry (panel top y=141, socket
centre (585,141), interior Ø222, dark ring outer Ø258, stitched ring Ø265,
seats Ø132 at the four locked centres, seams at y=171 / y=315), then
downscaled and exported. Disc and medallions were registered in the same
script: each generation's painted gold rim/ring was located by colour
segmentation, the painting cropped to that circle, resized to the locked
canvas, and given a circular alpha mask — geometry normalised in production,
painting untouched.

## Fix passes

- **Plate pass 1 — REJECTED.** A soft gouache-mottling layer over the panel
  blurred above the panel top line and printed as grey cloud scallops in the
  transparent zone and along the top edge. Removed entirely; the final panel
  is flat paper-1, as the main plate reads.
- **Seam pass 1 — REJECTED.** Seam dashes at width 3 in (186,152,88) struck
  through the proof labels too heavily. Lightened to (198,168,104) at width 2,
  dash 15 / gap 12 — the main plate's weight or lighter, per §2.5.
- **Hump pass 1 — CORRECTED.** Silhouette radius 136 (top y=5) pulled to 134
  (top y=7, Ø268) to sit inside the spec's Ø264–276 band nearer its ≈y=9 top.
