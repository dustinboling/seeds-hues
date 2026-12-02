# Crop Latin names — 2026-12-02

Dustin's ask (2026-12-02 ~07:42 PT): "All crops need latin names on the cards."

## State before / after

- Before: 124 crops in the directory; 50 had `plants.latin_name`, 74 were NULL.
- Applied: **68** Latin names (dill first as the write-path test at catalog_seq 4902;
  the remaining 67 as one reviewed batch at catalog_seq 4903).
- After: **118 of 124** crops carry a Latin name. The 6 still NULL are flagged
  below for Dustin's call — no guessed Latin was applied anywhere.
- Before/after dumps: `crop-latin-plants-before-2026-12-02.json` and
  `crop-latin-plants-after-2026-12-02.json` at the repo root. The batch SQL
  is appended to this file as an appendix.

## Write path

Direct D1 update on production `seeds-hues` (id dcc6098e-e48c-4906-ac79-72cc77e04042)
via wrangler from a neutral directory through the standard token wrapper
(`v2/tmp/cf-run.py`, token never printed) — the same path used for migrations
0016–0018. Each write bumped `catalog_meta.catalog_seq` and stamped the rows'
`updated_seq` with it, matching endpoint write behaviour.

## Verification (post-write, public API)

`GET https://seeds.hues.flowers/api/v1/crops` (cursor-paginated, both pages):
**124 total · 118 with latinName · 6 null** — the nulls are exactly the flagged
six below. Spot values read back from the API: Marigold = Tagetes spp.,
Pansy = Viola × wittrockiana, Foxglove = Digitalis spp., Ornamental Squash =
Cucurbita spp., Tomato = Solanum spp., Poor Man's Orchid =
Schizanthus × wisetonensis, Bee Balm = Monarda × hybrida, Salvia =
Salvia × superba, Tickseed = Coreopsis × hybrida.

## Method

Per the catalog/data standards: derive from the crop's own varieties first
(single shared species → that binomial; multiple species of one genus →
"Genus spp."; agreed hybrid/complex → the accepted hybrid form), then
cross-check against an authoritative reference (variety records, the
directory's own seller/breeder sources, RHS, seed-trade listings). Anything
unevidenced or multi-genus was flagged, not forced.

## Applied (68) — value + evidence note

| Crop | Latin applied | Evidence |
|---|---|---|
| Amaranth | Amaranthus spp. | Varieties span A. caudatus (Coral Fountain, Green Tails) and A. cruentus (Hot Biscuits, Mira, Opopeo, Autumn Touch) |
| Annual Baby's Breath | Gypsophila elegans | Sole variety 'Covent Garden', the standard annual baby's-breath cultivar across the seed trade |
| Apple of Peru | Nicandra physalodes | The only Nicandra in the seed trade |
| Argentine Forget-Me-Not | Iberodes linifolia | Directory seller Jig-Bee's own product page: "Iberodes linifolia syn. Omphalodes linifolia" |
| Basil | Ocimum basilicum | All varieties (Aromatto, Cinnamon, Dark Opal, Mrs. Burns Lemon) are O. basilicum |
| Bee Balm | Monarda × hybrida | GeoSeed lists 'Lambada' as "Monarda hybrida"; 'Bergamo' is likewise a hybrid bee balm |
| Bee's Friend | Phacelia tanacetifolia | The trade's bee's friend, single species |
| Bells of Ireland | Moluccella laevis | Single species in trade |
| Bupleurum | Bupleurum rotundifolium | 'Griffithii' is the cut-flower strain of B. rotundifolium (TGW/Floret standard) |
| California Poppy | Eschscholzia californica | Thai Silk series + Cream Swirl are all E. californica |
| Canterbury Bells | Campanula medium | Champion series is C. medium |
| Carnation | Dianthus caryophyllus | Chabaud series is D. caryophyllus |
| China Aster | Callistephus chinensis | All listed series are C. chinensis |
| Chinese Forget-Me-Not | Cynoglossum amabile | Single species in trade |
| Chocolate Lace Flower | Daucus carota | 'Dara' is a D. carota cultivar |
| Clary Sage | Salvia viridis | Eden Brothers gives 'Tricolor Mix' the botanical name Salvia horminum, a synonym of S. viridis |
| Corn Cockle | Agrostemma githago | Dawn Creek 'Blush' + 'Ocean Pearls' are A. githago |
| Cup and Saucer Vine | Cobaea scandens | Already directory-verified (Select Seeds 'Alba' listing check, season-filter work) |
| Dill | Anethum graveolens | 'Bouquet' is A. graveolens |
| Dusty Miller | Jacobaea maritima | New Look + Silver Dust; accepted name (syn. Senecio cineraria) |
| Eucalyptus | Eucalyptus spp. | Varieties span E. pulverulenta ('Baby Blue'), E. cinerea ('Silver Dollar'), E. nicholii and mallee/gum types |
| Feverfew | Tanacetum parthenium | Magic Lime Green, Tetra White, Vegmo series |
| Figwort | Scrophularia marilandica | The US seed trade's figwort: Fedco ('Late Figwort') and Everwilde both sell it as S. marilandica for cut-filler use; crop life cycle (Perennial) matches |
| Flax | Linum usitatissimum | Floret Library's 'Bubble Grass' entry describes common flax exactly: periwinkle-blue flowers, green bead-like pods, annual, 36–40 in |
| Flowering Tobacco | Nicotiana spp. | Varieties span N. alata, N. langsdorffii, N. rustica and hybrids |
| Formosa Lily | Lilium formosanum | Single species |
| Foxglove | Digitalis spp. | Majority D. purpurea; 'Café Crème' is D. lanata (Plant Good Seed's listing) |
| Godetia | Clarkia amoena | Godetia is C. amoena; Johnny's sells 'Grace Salmon' filed under Clarkia |
| Honeywort | Cerinthe major | 'Pride of Gibraltar' is C. major |
| Hyacinth Bean | Lablab purpureus | 'Ruby Moon' is L. purpureus |
| Jewels of Opar | Talinum paniculatum | Single species in trade |
| Kiss Me Over the Garden Gate | Persicaria orientalis | 'Cerise Pearls' (syn. Polygonum orientale) |
| Lace Flower | Trachymene coerulea | Lacy series (syn. Didiscus coeruleus) |
| Lavatera | Malva trimestris | 'Pink Regis'; POWO-accepted name (syn. Lavatera trimestris) |
| Linaria | Linaria maroccana | 'Northern Lights Mix' is L. maroccana |
| Love in a Puff | Cardiospermum halicacabum | Single species in trade |
| Lupine | Lupinus polyphyllus | Russell-type hybrids (Sunrise, Javelin White); US seed trade files Russell lupines under L. polyphyllus |
| Malope | Malope trifida | 'Queen Pink' is M. trifida |
| Marigold | Tagetes spp. | The 15 varieties span T. erecta, T. patula, T. tenuifolia |
| Mignonette | Reseda odorata | Single species in trade |
| Nasturtium | Tropaeolum majus | Gleam/Jewel series + Yeti are T. majus |
| Orach | Atriplex hortensis | 'Ruby Gold' is A. hortensis |
| Oregano | Origanum vulgare | 'Greek' is subsp. hirtum, sold at species rank across the trade |
| Orlaya | Orlaya grandiflora | 'White Finch Lace' is O. grandiflora |
| Ornamental Squash | Cucurbita spp. | The 54 varieties span C. pepo, C. maxima, C. moschata; no Lagenaria types present |
| Painted Tongue | Salpiglossis sinuata | 'Gloomy Rival' is S. sinuata |
| Pansy | Viola × wittrockiana | Cool Wave, Panola, Majestic Giants, Frizzle Sizzle — all pansy hybrids |
| Pea | Pisum sativum | Listings confirm Golden Sweet (snow), Magnolia Blossom + Spring Blush (snap), Blauwschokkers; the Floret flowering peas are P. sativum |
| Phlox | Phlox drummondii | All annual phlox (Cherry Caramel, Blushing Bride, Sugar Stars, Phlox of Sheep) |
| Pincushion Flower | Scabiosa spp. | Spans S. atropurpurea (majority), S. ochroleuca ('Ochroleuca'), S. stellata ('Starflower') |
| Poor Man's Orchid | Schizanthus × wisetonensis | RHS files 'Angel Wings' as Schizanthus × wisetonensis Angel Wings Group; directory seller Outsidepride concurs |
| Queen Anne's Lace | Ammi majus | 'Green Mist', 'Queen of Africa' are A. majus |
| Quinoa | Chenopodium quinoa | 'Red Head' is C. quinoa |
| Red Leaf Hibiscus | Hibiscus acetosella | 'Mahogany Splendor' is H. acetosella |
| Salvia | Salvia × superba | 'Rose Queen' seed is filed under S. × superba by the seed trade (Seedaholic; Hazzard's wholesale list); RHS files the cultivar under S. nemorosa with the name unresolved — a hybrid complex |
| Shiso | Perilla frutescens | 'Purple Frills' is P. frutescens |
| Silene | Silene spp. | 'Blushing Lanterns' = S. vulgaris (seller Jig-Bee's page); the 'Pink' variety's species is unevidenced, so genus level |
| Silver Lace | Tanacetum ptarmiciflorum | Identity established in the directory's own Batch 32 painting-gate records |
| Soapwort | Saponaria vaccaria | Directory-verified in the Batch 32 gate ('Graciella White' is white S. vaccaria) |
| Sweet Rocket | Hesperis matronalis | 'Pale Lavender' is H. matronalis |
| Sweet Sultan | Amberboa moschata | 'Imperial Bride White' (syn. Centaurea moschata) |
| Sweet William | Dianthus barbatus | 'Super Duplex Mix' is D. barbatus |
| Tickseed | Coreopsis × hybrida | Renee's Garden (via Gertens) states 'Incredible' is Coreopsis x hybrida; Baker Creek's Incredible mixes concur |
| Tomato | Solanum spp. | Majority S. lycopersicum; 'Red Currant' is S. pimpinellifolium (the directory's own verified candidate) |
| Viola | Viola cornuta | Gem series, Brush Strokes, Tiger Eye are V. cornuta |
| Winged Everlasting | Ammobium alatum | Single species in trade |
| Xeranthemum | Xeranthemum annuum | Single species in trade |
| Yarrow | Achillea millefolium | 'Summer Berries' is A. millefolium |

## Flagged for Dustin (6) — no Latin applied

| Crop | Reason |
|---|---|
| Candytuft | Two annual species compete (Iberis amara vs I. umbellata) and no seller/breeder source names 'Pinnacle White's' species. Floret Library's own description (hardy annual, 20–30 in cut stems, airy sprays, whorled green seedpods, unpleasant smell) leans I. amara — I. umbellata is a 20–30 cm bedding plant with flat umbels — but per the no-guessed-Latin rule it waits for Dustin's call. |
| Clarkia | Sole variety 'Tower Coral' (Floret Library). No source names its species: Floret's "member of the godetia family" line leans Clarkia amoena, while its tall-spire habit — and the directory's separate Godetia crop already holding C. amoena — lean C. unguiculata. |
| Cress | Genuinely multi-genus: Lepidium ('Wrinkled Crinkled' = L. sativum; 'Green Dragon' carries a variety-level override of L. ruderale) plus Thlaspi arvense ('Pennycress'). A 2026-11-23 catalog record already holds plant-level Latin correctly NULL for this mixed crop. |
| Euphorbia | The sole listing is American Meadows' potted Euphorbia polychroma perennial (plants, not seed) — it does not evidence the seed variety's species. Cut-flower euphorbia seed is usually E. marginata, but that is unconfirmed anywhere in the record. |
| Ornamental Grass | Multi-genus by design: Lagurus ovatus ('Bunny Tails'), Briza ('Quaking Grass'), Panicum ('Frosted Explosion'), Pennisetum/Cenchrus ('Feathertop'), broomcorn/millet types. |
| Statice | Two genera: Limonium sinuatum (QIS series and the mixes) plus Psylliostachys suworowii ('Rat Tail' — RHS lists "rat-tail" among its common names; Botanical Interests sells it under Psylliostachys). |

## Display verification (Part 2)

- **/crop index** — renders the Latin name on every crop card
  (`crop-card-latin` under the card title). Note: direct-D1 writes cannot
  call the app's revalidate hook (no endpoint exists for plant Latin), so
  the prerendered pages picked the new values up when the Part 2 deploy
  rebuilt them with live data. Live served HTML after that deploy:
  **118 `crop-card-latin` lines** — every crop that has a Latin name
  shows it.
- **Homepage "Browse by crop"** — packet cards did NOT render the Latin
  name (name zone held only the common name; the Latin string appeared
  only inside the page's embedded data payload). **Fixed and live:**
  bench run 46920563318 → PR #99, Quinn gate PASS (gate record in the PR
  body + QUINN-GATE-home-packet-card-latin.md), merged 908c312, deployed
  from merged main as seeds-hues-app version a9bc57a4. The name zone is
  now a fixed-height (7rem) centred column: common name over the Latin
  line (`.packet-card-latin`, italic, 0.875rem, muted — matching
  `.crop-card-latin`), wrapping in full, never truncated; crops without
  a Latin name render the same zone height. Live served HTML: all 12
  resting packet cards carry a visible Latin line (incl. newly applied
  Tagetes spp. and Cucurbita spp.). Real-render proof at 390px on the
  locally built + served PR tree (live data): 12/12 cards, no clipping,
  no horizontal overflow, equal row heights; synthetic worst case
  (2-line name + the 40-char Agastache hybrid Latin) fits with headroom.
  The same measurement against the live domain is environment-blocked
  from this VM (Chromium egress tunnel failure, the standing limitation)
  and is owed via Hue's cloud-browser route.
- **Search** — crop results are list rows, not cards; the row subtitle
  already carries the Latin name (live evidence: "Tagetes spp. · crop").
  No change needed.
- **Crop page header** (observation only, out of scope): it already
  renders the Latin name under the crop name (`crop-latin`) where present.

## Appendix — the batch as applied (batch.sql, catalog_seq 4903; dill was applied separately at 4902 with the identical statement shape)

```sql
-- Crop Latin names batch — 2026-12-02 (Dustin: "All crops need latin names on the cards.")
-- 67 crops (dill applied separately as the path test, seq 4902). Every UPDATE is guarded
-- by latin_name IS NULL so the batch can never overwrite an existing value.
-- Derivations + evidence: see CROP-LATIN-2026-12-02.md (values derived from each crop's own
-- varieties first, cross-checked against breeder/seller/extension sources).
-- Flagged, deliberately NOT in this batch: candytuft, clarkia, cress, euphorbia,
-- ornamental-grass, statice (see the record file for reasons).
UPDATE catalog_meta SET value='4903' WHERE key='catalog_seq';
UPDATE plants SET latin_name='Amaranthus spp.', updated_seq=4903 WHERE slug='amaranth' AND latin_name IS NULL;
UPDATE plants SET latin_name='Gypsophila elegans', updated_seq=4903 WHERE slug='annual-babys-breath' AND latin_name IS NULL;
UPDATE plants SET latin_name='Nicandra physalodes', updated_seq=4903 WHERE slug='apple-of-peru' AND latin_name IS NULL;
UPDATE plants SET latin_name='Iberodes linifolia', updated_seq=4903 WHERE slug='argentine-forget-me-not' AND latin_name IS NULL;
UPDATE plants SET latin_name='Ocimum basilicum', updated_seq=4903 WHERE slug='basil' AND latin_name IS NULL;
UPDATE plants SET latin_name='Monarda × hybrida', updated_seq=4903 WHERE slug='bee-balm' AND latin_name IS NULL;
UPDATE plants SET latin_name='Phacelia tanacetifolia', updated_seq=4903 WHERE slug='bees-friend' AND latin_name IS NULL;
UPDATE plants SET latin_name='Moluccella laevis', updated_seq=4903 WHERE slug='bells-of-ireland' AND latin_name IS NULL;
UPDATE plants SET latin_name='Bupleurum rotundifolium', updated_seq=4903 WHERE slug='bupleurum' AND latin_name IS NULL;
UPDATE plants SET latin_name='Eschscholzia californica', updated_seq=4903 WHERE slug='california-poppy' AND latin_name IS NULL;
UPDATE plants SET latin_name='Campanula medium', updated_seq=4903 WHERE slug='canterbury-bells' AND latin_name IS NULL;
UPDATE plants SET latin_name='Dianthus caryophyllus', updated_seq=4903 WHERE slug='carnation' AND latin_name IS NULL;
UPDATE plants SET latin_name='Callistephus chinensis', updated_seq=4903 WHERE slug='china-aster' AND latin_name IS NULL;
UPDATE plants SET latin_name='Cynoglossum amabile', updated_seq=4903 WHERE slug='chinese-forget-me-not' AND latin_name IS NULL;
UPDATE plants SET latin_name='Daucus carota', updated_seq=4903 WHERE slug='chocolate-lace-flower' AND latin_name IS NULL;
UPDATE plants SET latin_name='Salvia viridis', updated_seq=4903 WHERE slug='clary-sage' AND latin_name IS NULL;
UPDATE plants SET latin_name='Agrostemma githago', updated_seq=4903 WHERE slug='corn-cockle' AND latin_name IS NULL;
UPDATE plants SET latin_name='Cobaea scandens', updated_seq=4903 WHERE slug='cup-and-saucer-vine' AND latin_name IS NULL;
UPDATE plants SET latin_name='Jacobaea maritima', updated_seq=4903 WHERE slug='dusty-miller' AND latin_name IS NULL;
UPDATE plants SET latin_name='Eucalyptus spp.', updated_seq=4903 WHERE slug='eucalyptus' AND latin_name IS NULL;
UPDATE plants SET latin_name='Tanacetum parthenium', updated_seq=4903 WHERE slug='feverfew' AND latin_name IS NULL;
UPDATE plants SET latin_name='Scrophularia marilandica', updated_seq=4903 WHERE slug='figwort' AND latin_name IS NULL;
UPDATE plants SET latin_name='Linum usitatissimum', updated_seq=4903 WHERE slug='flax' AND latin_name IS NULL;
UPDATE plants SET latin_name='Nicotiana spp.', updated_seq=4903 WHERE slug='flowering-tobacco' AND latin_name IS NULL;
UPDATE plants SET latin_name='Lilium formosanum', updated_seq=4903 WHERE slug='formosa-lily' AND latin_name IS NULL;
UPDATE plants SET latin_name='Digitalis spp.', updated_seq=4903 WHERE slug='foxglove' AND latin_name IS NULL;
UPDATE plants SET latin_name='Clarkia amoena', updated_seq=4903 WHERE slug='godetia' AND latin_name IS NULL;
UPDATE plants SET latin_name='Cerinthe major', updated_seq=4903 WHERE slug='honeywort' AND latin_name IS NULL;
UPDATE plants SET latin_name='Lablab purpureus', updated_seq=4903 WHERE slug='hyacinth-bean' AND latin_name IS NULL;
UPDATE plants SET latin_name='Talinum paniculatum', updated_seq=4903 WHERE slug='jewels-of-opar' AND latin_name IS NULL;
UPDATE plants SET latin_name='Persicaria orientalis', updated_seq=4903 WHERE slug='kiss-me-over-the-garden-gate' AND latin_name IS NULL;
UPDATE plants SET latin_name='Trachymene coerulea', updated_seq=4903 WHERE slug='lace-flower' AND latin_name IS NULL;
UPDATE plants SET latin_name='Malva trimestris', updated_seq=4903 WHERE slug='lavatera' AND latin_name IS NULL;
UPDATE plants SET latin_name='Linaria maroccana', updated_seq=4903 WHERE slug='linaria' AND latin_name IS NULL;
UPDATE plants SET latin_name='Cardiospermum halicacabum', updated_seq=4903 WHERE slug='love-in-a-puff' AND latin_name IS NULL;
UPDATE plants SET latin_name='Lupinus polyphyllus', updated_seq=4903 WHERE slug='lupine' AND latin_name IS NULL;
UPDATE plants SET latin_name='Malope trifida', updated_seq=4903 WHERE slug='malope' AND latin_name IS NULL;
UPDATE plants SET latin_name='Tagetes spp.', updated_seq=4903 WHERE slug='marigold' AND latin_name IS NULL;
UPDATE plants SET latin_name='Reseda odorata', updated_seq=4903 WHERE slug='mignonette' AND latin_name IS NULL;
UPDATE plants SET latin_name='Tropaeolum majus', updated_seq=4903 WHERE slug='nasturtium' AND latin_name IS NULL;
UPDATE plants SET latin_name='Atriplex hortensis', updated_seq=4903 WHERE slug='orach' AND latin_name IS NULL;
UPDATE plants SET latin_name='Origanum vulgare', updated_seq=4903 WHERE slug='oregano' AND latin_name IS NULL;
UPDATE plants SET latin_name='Orlaya grandiflora', updated_seq=4903 WHERE slug='orlaya' AND latin_name IS NULL;
UPDATE plants SET latin_name='Cucurbita spp.', updated_seq=4903 WHERE slug='ornamental-squash' AND latin_name IS NULL;
UPDATE plants SET latin_name='Salpiglossis sinuata', updated_seq=4903 WHERE slug='painted-tongue' AND latin_name IS NULL;
UPDATE plants SET latin_name='Viola × wittrockiana', updated_seq=4903 WHERE slug='pansy' AND latin_name IS NULL;
UPDATE plants SET latin_name='Pisum sativum', updated_seq=4903 WHERE slug='pea' AND latin_name IS NULL;
UPDATE plants SET latin_name='Phlox drummondii', updated_seq=4903 WHERE slug='phlox' AND latin_name IS NULL;
UPDATE plants SET latin_name='Scabiosa spp.', updated_seq=4903 WHERE slug='pincushion-flower' AND latin_name IS NULL;
UPDATE plants SET latin_name='Schizanthus × wisetonensis', updated_seq=4903 WHERE slug='poor-mans-orchid' AND latin_name IS NULL;
UPDATE plants SET latin_name='Ammi majus', updated_seq=4903 WHERE slug='queen-annes-lace' AND latin_name IS NULL;
UPDATE plants SET latin_name='Chenopodium quinoa', updated_seq=4903 WHERE slug='quinoa' AND latin_name IS NULL;
UPDATE plants SET latin_name='Hibiscus acetosella', updated_seq=4903 WHERE slug='red-leaf-hibiscus' AND latin_name IS NULL;
UPDATE plants SET latin_name='Salvia × superba', updated_seq=4903 WHERE slug='salvia' AND latin_name IS NULL;
UPDATE plants SET latin_name='Perilla frutescens', updated_seq=4903 WHERE slug='shiso' AND latin_name IS NULL;
UPDATE plants SET latin_name='Silene spp.', updated_seq=4903 WHERE slug='silene' AND latin_name IS NULL;
UPDATE plants SET latin_name='Tanacetum ptarmiciflorum', updated_seq=4903 WHERE slug='silver-lace' AND latin_name IS NULL;
UPDATE plants SET latin_name='Saponaria vaccaria', updated_seq=4903 WHERE slug='soapwort' AND latin_name IS NULL;
UPDATE plants SET latin_name='Hesperis matronalis', updated_seq=4903 WHERE slug='sweet-rocket' AND latin_name IS NULL;
UPDATE plants SET latin_name='Amberboa moschata', updated_seq=4903 WHERE slug='sweet-sultan' AND latin_name IS NULL;
UPDATE plants SET latin_name='Dianthus barbatus', updated_seq=4903 WHERE slug='sweet-william' AND latin_name IS NULL;
UPDATE plants SET latin_name='Coreopsis × hybrida', updated_seq=4903 WHERE slug='tickseed' AND latin_name IS NULL;
UPDATE plants SET latin_name='Solanum spp.', updated_seq=4903 WHERE slug='tomato' AND latin_name IS NULL;
UPDATE plants SET latin_name='Viola cornuta', updated_seq=4903 WHERE slug='viola' AND latin_name IS NULL;
UPDATE plants SET latin_name='Ammobium alatum', updated_seq=4903 WHERE slug='winged-everlasting' AND latin_name IS NULL;
UPDATE plants SET latin_name='Xeranthemum annuum', updated_seq=4903 WHERE slug='xeranthemum' AND latin_name IS NULL;
UPDATE plants SET latin_name='Achillea millefolium', updated_seq=4903 WHERE slug='yarrow' AND latin_name IS NULL;
```
