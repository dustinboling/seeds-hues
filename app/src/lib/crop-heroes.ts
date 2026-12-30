/**
 * Crop-page garden-bed hero paintings: static slug → hero manifest.
 *
 * Zero runtime cost by design (Phase 1 spec): the mapping lives in code,
 * resolved with a plain object lookup at render — no D1, no API, no Worker
 * work per page view, at 3 heroes or all 124. The painting itself is one
 * edge-cached image request from our own image zone (lib/images.ts pins
 * format=jpeg + fit=scale-down, so it decodes on Safari 13.1.2 and always
 * shows WHOLE). Stored paths resolve through the image manifest to
 * versioned R2 keys (artwork/crop-heroes/<slug>-vN.webp), never overwritten
 * in place under the zone's 1-year TTL.
 *
 * Adding a tranche = upload versioned masters + manifest entries (v2 table
 * + scripts/sync-image-keys.mjs) + entries here. No component change.
 * Crops without an entry render exactly as before — no placeholder.
 */
export interface CropHero {
  /** Stored image path (lib/images.ts resolves it to the versioned R2 key). */
  path: string;
  /** Master width in px — with height, gives the aspect before load (no CLS). */
  width: number;
  /** Master height in px. */
  height: number;
  /** Alt text naming the crop and the varieties painted, at true relative heights. */
  alt: string;
}

export const CROP_HEROES: Readonly<Record<string, CropHero>> = Object.freeze({
  snapdragon: {
    path: "/artwork/crop-heroes/snapdragon.webp",
    width: 2400,
    height: 1600,
    alt: "Snapdragon garden bed painting — Potomac Appleblossom, Orange Wonder, Madame Butterfly Bronze, and Black Prince snapdragons growing at their true relative heights",
  },
  "sweet-pea": {
    path: "/artwork/crop-heroes/sweet-pea.webp",
    width: 2880,
    height: 1440,
    alt: "Sweet pea garden bed painting — Jilly, Nimbus, and Windsor sweet peas climbing a trellis at their true relative heights",
  },
  zinnia: {
    path: "/artwork/crop-heroes/zinnia.webp",
    width: 2400,
    height: 1600,
    alt: "Zinnia garden bed painting — Benary's Giant Wine, Benary's Giant Orange, Benary's Giant Lime, and Oklahoma Salmon zinnias growing at their true relative heights",
  },
  lisianthus: {
    path: "/artwork/crop-heroes/lisianthus.webp",
    width: 2400,
    height: 1600,
    alt: "Lisianthus garden bed painting — Viviana Pink, Rosanne 2 Clear Green, Arena III Red, and Voyage 2 Blue lisianthus growing at their true relative heights",
  },
  celosia: {
    path: "/artwork/crop-heroes/celosia.webp",
    width: 2400,
    height: 1600,
    alt: "Celosia garden bed painting — Vintage Rose, Asuka Select Pink, Xantippe, and Rose Gold celosia growing at their true relative heights",
  },
  stock: {
    path: "/artwork/crop-heroes/stock.webp",
    width: 2400,
    height: 1600,
    alt: "Stock garden bed painting — Katz Purple, Pacific Crimson, Antique Pink, and Vintage Brown stock growing at their true relative heights",
  },
  delphinium: {
    path: "/artwork/crop-heroes/delphinium.webp",
    width: 2400,
    height: 1600,
    alt: "Delphinium garden bed painting — Candle Lavender Shades, Bellamosum, Guardian White, and Magic Fountains Sky Blue White Bee delphiniums growing at their true relative heights",
  },
  "ornamental-squash": {
    path: "/artwork/crop-heroes/ornamental-squash.webp",
    width: 2400,
    height: 1600,
    alt: "Ornamental squash garden bed painting — Rouge Vif d'Etampes, Blue Doll, Warty Goblin, and Speckled Hound ornamental squash vines and fruit at their true relative sizes",
  },
  cosmos: {
    path: "/artwork/crop-heroes/cosmos.webp",
    width: 2400,
    height: 1600,
    alt: "Cosmos garden bed painting — Double Click Cranberries, Purity, Apricot Lemonade, and Xanthos cosmos growing at their true relative heights",
  },
  larkspur: {
    path: "/artwork/crop-heroes/larkspur.webp",
    width: 2400,
    height: 1600,
    alt: "Larkspur garden bed painting — Giant Imperial Blue Spire, Earl Grey, Fancy Pink, and White Cloud larkspur growing at their true relative heights",
  },
  statice: {
    path: "/artwork/crop-heroes/statice.webp",
    width: 2400,
    height: 1600,
    alt: "Statice garden bed painting — QIS Dark Blue, QIS Yellow, QIS Rose, and Rat Tail statice growing at their true relative heights",
  },
  gomphrena: {
    path: "/artwork/crop-heroes/gomphrena.webp",
    width: 2400,
    height: 1600,
    alt: "Gomphrena garden bed painting — Audray Pink, Pink, Rose, and White gomphrena growing at their true relative heights",
  },
  rudbeckia: {
    path: "/artwork/crop-heroes/rudbeckia.webp",
    width: 2400,
    height: 1600,
    alt: "Rudbeckia garden bed painting — Indian Summer, Prairie Sun, Denver Daisy, and Cherry Brandy rudbeckia growing at their true relative heights",
  },

  ranunculus: {
    path: "/artwork/crop-heroes/ranunculus.webp",
    width: 2400,
    height: 1600,
    alt: "Ranunculus garden bed painting — Elegance Salmone 06, Elegance Pastello 102-14, Maché Vanilla Rose Bicolour, and Magic Mix ranunculus growing at their true relative heights",
  },
  marigold: {
    path: "/artwork/crop-heroes/marigold.webp",
    width: 2400,
    height: 1600,
    alt: "Marigold garden bed painting — Giant Orange, Tangerine Gem, Harlequin, and Fireball marigolds growing at their true relative heights",
  },
  "china-aster": {
    path: "/artwork/crop-heroes/china-aster.webp",
    width: 2400,
    height: 1600,
    alt: "China aster garden bed painting — Tower Chamois Apricot, Harlekin Violet, Lady Coral Lavender, and Valkyrie Yellow china asters growing at their true relative heights",
  },
  sunflower: {
    path: "/artwork/crop-heroes/sunflower.webp",
    width: 2400,
    height: 1600,
    alt: "Sunflower garden bed painting — Ruby Eclipse, ProCut White Nite, ProCut Red, and Sunrich Gold sunflowers growing at their true relative heights",
  },
  echinacea: {
    path: "/artwork/crop-heroes/echinacea.webp",
    width: 2400,
    height: 1600,
    alt: "Echinacea garden bed painting — Paradiso Super Duper, Paradiso Yellow, Cheyenne Spirit, and PowWow Wild Berry echinacea growing at their true relative heights",
  },
  pansy: {
    path: "/artwork/crop-heroes/pansy.webp",
    width: 2400,
    height: 1600,
    alt: "Pansy garden bed painting — Nature Antique Shades, Majestic Giants Sherry, Frizzle Sizzle Raspberry, and Cool Wave Blueberry Swirl pansies growing at their true relative heights",
  },
  dahlia: {
    path: "/artwork/crop-heroes/dahlia.webp",
    width: 2400,
    height: 1600,
    alt: "Dahlia garden bed painting — Bee's Choice, Petite Florets, Shooting Stars, and Cancan Girls dahlias growing at their true relative heights",
  },
  strawflower: {
    path: "/artwork/crop-heroes/strawflower.webp",
    width: 2400,
    height: 1600,
    alt: "Strawflower garden bed painting — Silvery Rose, Copper Red, Vintage White, and Pomegranate strawflowers growing at their true relative heights",
  },
  nigella: {
    path: "/artwork/crop-heroes/nigella.webp",
    width: 2400,
    height: 1600,
    alt: "Nigella garden bed painting — African Bride, Delft Blue, Miss Jekyll Rose, and Transformer nigella growing at their true relative heights",
  },
  pea: {
    path: "/artwork/crop-heroes/pea.webp",
    width: 2400,
    height: 1600,
    alt: "Pea garden bed painting — Magnolia Blossom, Golden Sweet, Blue Podded Blauwschokkers, and Spring Blush peas climbing a trellis at their true relative heights",
  },
  "balloon-flower": {
    path: "/artwork/crop-heroes/balloon-flower.webp",
    width: 2400,
    height: 1600,
    alt: "Balloon flower garden bed painting — Astra Semi Double Blue, Astra Blue, Astra Pink, and Astra White balloon flowers growing at their true relative heights",
  },
  "breadseed-poppy": {
    path: "/artwork/crop-heroes/breadseed-poppy.webp",
    width: 2400,
    height: 1600,
    alt: "Breadseed poppy garden bed painting — Black Beauty, Rattle Poppy, Frosted Salmon, and White Frills breadseed poppies growing at their true relative heights",
  },
  foxglove: {
    path: "/artwork/crop-heroes/foxglove.webp",
    width: 2400,
    height: 1600,
    alt: "Foxglove garden bed painting — Excelsior, Pam's Choice, Cafe Creme, and Dalmatian Peach foxgloves growing at their true relative heights",
  },
  phlox: {
    path: "/artwork/crop-heroes/phlox.webp",
    width: 2400,
    height: 1600,
    alt: "Phlox garden bed painting — Cherry Caramel, Creme Brulee, Sugar Stars, and Leopoldii phlox growing at their true relative heights",
  },
  coleus: {
    path: "/artwork/crop-heroes/coleus.webp",
    width: 2400,
    height: 1600,
    alt: "Coleus garden bed painting — Kong Red, Kong Rose, Wizard Golden, and Chocolate Covered Cherry coleus growing at their true relative heights",
  },
  columbine: {
    path: "/artwork/crop-heroes/columbine.webp",
    width: 2400,
    height: 1600,
    alt: "Columbine garden bed painting — Barlow Mix, McKana Giants Mix, Songbird Bluebird, and Songbird Cardinal columbines growing at their true relative heights",
  },
  "flowering-tobacco": {
    path: "/artwork/crop-heroes/flowering-tobacco.webp",
    width: 2400,
    height: 1600,
    alt: "Flowering tobacco garden bed painting — Grandiflora, Tinkerbell, Starlight Dancer, and Bronze Queen flowering tobacco growing at their true relative heights",
  },
  nasturtium: {
    path: "/artwork/crop-heroes/nasturtium.webp",
    width: 2400,
    height: 1600,
    alt: "Nasturtium garden bed painting — Gleam Salmon, Purple Emperor, Ladybird Rose, and Cherry Rose Jewel nasturtiums growing at their true relative heights",
  },
  "pincushion-flower": {
    path: "/artwork/crop-heroes/pincushion-flower.webp",
    width: 2400,
    height: 1600,
    alt: "Pincushion flower garden bed painting — Salmon Queen, Black Knight, Fata Morgana, and Snowmaiden pincushion flowers growing at their true relative heights",
  },
  tomato: {
    path: "/artwork/crop-heroes/tomato.webp",
    width: 2400,
    height: 1600,
    alt: "Tomato garden bed painting — Rapunzel, Brad's Atomic Grape, Red Currant, and Indigo Rose tomatoes growing staked at their true relative heights",
  },
  wallflower: {
    path: "/artwork/crop-heroes/wallflower.webp",
    width: 2400,
    height: 1600,
    alt: "Wallflower garden bed painting — Sunset Apricot, Sunset Purple, Sunset Primrose, and Sunset Red wallflowers growing at their true relative heights",
  },
  amaranth: {
    path: "/artwork/crop-heroes/amaranth.webp",
    width: 2400,
    height: 1600,
    alt: "Amaranth garden bed painting — Opopeo, Green Tails, Coral Fountain, and Hot Biscuits amaranths growing at their true relative heights",
  },
  calendula: {
    path: "/artwork/crop-heroes/calendula.webp",
    width: 2400,
    height: 1600,
    alt: "Calendula garden bed painting — Ivory Princess, Pacific Beauty Formula Mix, Bronze Beauty, and Zeolights calendulas growing at their true relative heights",
  },
  cleome: {
    path: "/artwork/crop-heroes/cleome.webp",
    width: 2400,
    height: 1600,
    alt: "Cleome garden bed painting — Violet Queen, Rose Queen, White Queen, and Cherry Queen cleomes growing at their true relative heights",
  },
  "flowering-kale": {
    path: "/artwork/crop-heroes/flowering-kale.webp",
    width: 2400,
    height: 1600,
    alt: "Flowering kale garden bed painting — Crane Red, Crane Pink, Crane White, and Crane Rose flowering kales growing at their true relative heights",
  },
  hollyhock: {
    path: "/artwork/crop-heroes/hollyhock.webp",
    width: 2400,
    height: 1600,
    alt: "Hollyhock garden bed painting — Chater's Double White, Chater's Double Pink, Chater's Double Red, and Chater's Double Yellow hollyhocks growing at their true relative heights",
  },
  "iceland-poppy": {
    path: "/artwork/crop-heroes/iceland-poppy.webp",
    width: 2400,
    height: 1600,
    alt: "Iceland poppy garden bed painting — Colibri Salmonato, Pastel Meadows, Champagne Bubbles Pink, and Champagne Bubbles White Iceland poppies growing at their true relative heights",
  },
  milkweed: {
    path: "/artwork/crop-heroes/milkweed.webp",
    width: 2400,
    height: 1600,
    alt: "Milkweed garden bed painting — Oscar, Swamp Milkweed, Soulmate, and Pleurisy Root milkweeds growing at their true relative heights",
  },
  carnation: {
    path: "/artwork/crop-heroes/carnation.webp",
    width: 2400,
    height: 1600,
    alt: "Carnation garden bed painting — Chabaud Jeanne Dionis, Chabaud Benigna, Chabaud La France, and Chabaud Orange Sherbet carnations growing at their true relative heights",
  },
  cress: {
    path: "/artwork/crop-heroes/cress.webp",
    width: 2400,
    height: 1600,
    alt: "Cress garden bed painting — Attraxa, Green Dragon, Emerald Beads, and Pennycress cresses growing at their true relative heights",
  },
  eucalyptus: {
    path: "/artwork/crop-heroes/eucalyptus.webp",
    width: 2400,
    height: 1600,
    alt: "Eucalyptus garden bed painting — Nichols Willow, Small-Leaved Gum, Silver Dollar, and Round-Leaved Mallee eucalyptus growing at their true relative heights",
  },
  "ornamental-grass": {
    path: "/artwork/crop-heroes/ornamental-grass.webp",
    width: 2400,
    height: 1600,
    alt: "Ornamental grass garden bed painting — Broomcorn Millet, Frosted Explosion, Bunny Tails, and Quaking Grass ornamental grasses growing at their true relative heights",
  },
  "shirley-poppy": {
    path: "/artwork/crop-heroes/shirley-poppy.webp",
    width: 2400,
    height: 1600,
    alt: "Shirley poppy garden bed painting — Amazing Grey, Angels Choir, Pandora, and Supreme Shirley poppies growing at their true relative heights",
  },
  trachelium: {
    path: "/artwork/crop-heroes/trachelium.webp",
    width: 2400,
    height: 1600,
    alt: "Trachelium garden bed painting — Lake Forest Purple, Lake Michigan Blue, Lake Michigan Violet, and Lake Michigan White trachelium growing at their true relative heights",
  },
  viola: {
    path: "/artwork/crop-heroes/viola.webp",
    width: 2400,
    height: 1600,
    alt: "Viola garden bed painting — Brush Strokes, Gem Heavenly Blue, Tiger Eye, and Gem Apricot Antique violas growing at their true relative heights",
  },
  basil: {
    path: "/artwork/crop-heroes/basil.webp",
    width: 2400,
    height: 1600,
    alt: "Basil garden bed painting — Cinnamon, Aromatto, Mrs Burns Lemon, and Dark Opal basils growing at their true relative heights",
  },
  "california-poppy": {
    path: "/artwork/crop-heroes/california-poppy.webp",
    width: 2400,
    height: 1600,
    alt: "California poppy garden bed painting — Thai Silk Appleblossom Chiffon, Thai Silk Apricot Chiffon, Thai Silk Pink Champagne, and Cream Swirl California poppies growing at their true relative heights",
  },
  "canterbury-bells": {
    path: "/artwork/crop-heroes/canterbury-bells.webp",
    width: 2400,
    height: 1600,
    alt: "Canterbury bells garden bed painting — Champion Blue, Champion Lavender, Champion Pink Improved, and Champion White Canterbury bells growing at their true relative heights",
  },
  cornflower: {
    path: "/artwork/crop-heroes/cornflower.webp",
    width: 2400,
    height: 1600,
    alt: "Cornflower garden bed painting — Classic Magic, Classic Romantic, Classic Fantastic, and Frosty Mix cornflowers growing at their true relative heights",
  },
  eryngium: {
    path: "/artwork/crop-heroes/eryngium.webp",
    width: 2400,
    height: 1600,
    alt: "Eryngium garden bed painting — Blue Glitter, White Glitter, Blaukappe, and Blue Hobbit eryngium growing at their true relative heights",
  },
  feverfew: {
    path: "/artwork/crop-heroes/feverfew.webp",
    width: 2400,
    height: 1600,
    alt: "Feverfew garden bed painting — Magic Lime Green, Tetra White, Vegmo Single, and Vegmo Snowball feverfew growing at their true relative heights",
  },
  honesty: {
    path: "/artwork/crop-heroes/honesty.webp",
    width: 2400,
    height: 1600,
    alt: "Honesty garden bed painting — Alba Variegata, Albiflora, Chedglow, and Honesty honesty growing at their true relative heights",
  },
  lavender: {
    path: "/artwork/crop-heroes/lavender.webp",
    width: 2400,
    height: 1600,
    alt: "Lavender garden bed painting — Ellagance Purple, Ellagance White, Munstead-Type, and Munstead-Type Organic lavender growing at their true relative heights",
  },
  "paper-daisy": {
    path: "/artwork/crop-heroes/paper-daisy.webp",
    width: 2400,
    height: 1600,
    alt: "Paper daisy garden bed painting — Acroclinium Double Mix, Pierrot, Pierrot White, and Pink & White Everlastings paper daisies growing at their true relative heights",
  },
  "anise-hyssop": {
    path: "/artwork/crop-heroes/anise-hyssop.webp",
    width: 2400,
    height: 1600,
    alt: "Anise hyssop garden bed painting — Alabaster, Anise Hyssop, and Golden Jubilee anise hyssop growing at their true relative heights",
  },
  "chinese-forget-me-not": {
    path: "/artwork/crop-heroes/chinese-forget-me-not.webp",
    width: 2400,
    height: 1600,
    alt: "Chinese forget-me-not garden bed painting — Blue Showers, Ms. Marilyn, and Mystic Pink Chinese forget-me-nots growing at their true relative heights",
  },
  "false-sunflower": {
    path: "/artwork/crop-heroes/false-sunflower.webp",
    width: 2400,
    height: 1600,
    alt: "False sunflower garden bed painting — Bleeding Hearts, False Sunflower, and Summer Sun false sunflowers growing at their true relative heights",
  },
  goldenrod: {
    path: "/artwork/crop-heroes/goldenrod.webp",
    width: 2400,
    height: 1600,
    alt: "Goldenrod garden bed painting — Canada Goldenrod, Golden Baby, and Showy Goldenrod goldenrods growing at their true relative heights",
  },
  "lace-flower": {
    path: "/artwork/crop-heroes/lace-flower.webp",
    width: 2400,
    height: 1600,
    alt: "Lace flower garden bed painting — Lacy Blue, Lacy Pink, and Lacy White lace flowers growing at their true relative heights",
  },
  mullein: {
    path: "/artwork/crop-heroes/mullein.webp",
    width: 2400,
    height: 1600,
    alt: "Mullein garden bed painting — Southern Charm, Violetta, and Wedding Candles mullein growing at their true relative heights",
  },
  verbena: {
    path: "/artwork/crop-heroes/verbena.webp",
    width: 2400,
    height: 1600,
    alt: "Verbena garden bed painting — Finesse, Vanity, and Verbena bonariensis verbena growing at their true relative heights",
  },
  ageratum: {
    path: "/artwork/crop-heroes/ageratum.webp",
    width: 2400,
    height: 1600,
    alt: "Ageratum garden bed painting — Tall Blue Planet and Timeless Mix ageratum growing at their true relative heights",
  },
  "bee-balm": {
    path: "/artwork/crop-heroes/bee-balm.webp",
    width: 2400,
    height: 1600,
    alt: "Bee balm garden bed painting — Bergamo and Lambada bee balm growing at their true relative heights",
  },
  "corn-cockle": {
    path: "/artwork/crop-heroes/corn-cockle.webp",
    width: 2400,
    height: 1600,
    alt: "Corn cockle garden bed painting — Dawn Creek Blush and Ocean Pearls corn cockles growing at their true relative heights",
  },
  craspedia: {
    path: "/artwork/crop-heroes/craspedia.webp",
    width: 2400,
    height: 1600,
    alt: "Craspedia garden bed painting — Drumstick and Sun Ball craspedia growing at their true relative heights",
  },
  "cup-and-saucer-vine": {
    path: "/artwork/crop-heroes/cup-and-saucer-vine.webp",
    width: 2400,
    height: 1600,
    alt: "Cup and saucer vine garden bed painting — Alba and Purple cup and saucer vines climbing at their true relative heights",
  },
  "dusty-miller": {
    path: "/artwork/crop-heroes/dusty-miller.webp",
    width: 2400,
    height: 1600,
    alt: "Dusty miller garden bed painting — New Look and Silver Dust dusty miller growing at their true relative heights",
  },
  "globe-thistle": {
    path: "/artwork/crop-heroes/globe-thistle.webp",
    width: 2400,
    height: 1600,
    alt: "Globe thistle garden bed painting — Globe Thistle and Veitch's Blue globe thistles growing at their true relative heights",
  },
  lupine: {
    path: "/artwork/crop-heroes/lupine.webp",
    width: 2400,
    height: 1600,
    alt: "Lupine garden bed painting — Javelin White and Sunrise lupines growing at their true relative heights",
  },
  masterwort: {
    path: "/artwork/crop-heroes/masterwort.webp",
    width: 2400,
    height: 1600,
    alt: "Masterwort garden bed painting — Great Masterwort and Rosensinfonie masterwort growing at their true relative heights",
  },
  mignonette: {
    path: "/artwork/crop-heroes/mignonette.webp",
    width: 2400,
    height: 1600,
    alt: "Mignonette garden bed painting — Garden Mignonette and White Mignonette mignonette growing at their true relative heights",
  },
  "perennial-babys-breath": {
    path: "/artwork/crop-heroes/perennial-babys-breath.webp",
    width: 2400,
    height: 1600,
    alt: "Perennial baby's breath garden bed painting — Perennial Baby's Breath and Snowflake perennial baby's breath growing at their true relative heights",
  },
  "queen-annes-lace": {
    path: "/artwork/crop-heroes/queen-annes-lace.webp",
    width: 2400,
    height: 1600,
    alt: "Queen Anne's lace garden bed painting — Green Mist and Queen of Africa queen anne's lace growing at their true relative heights",
  },
  silene: {
    path: "/artwork/crop-heroes/silene.webp",
    width: 2400,
    height: 1600,
    alt: "Silene garden bed painting — Blushing Lanterns and Pink silene growing at their true relative heights",
  },
  soapwort: {
    path: "/artwork/crop-heroes/soapwort.webp",
    width: 2400,
    height: 1600,
    alt: "Soapwort garden bed painting — Beauty Pink and Graciella White soapwort growing at their true relative heights",
  },
  "spike-speedwell": {
    path: "/artwork/crop-heroes/spike-speedwell.webp",
    width: 2400,
    height: 1600,
    alt: "Spike speedwell garden bed painting — Blauteppich and Sightseeing spike speedwell growing at their true relative heights",
  },
  "annual-babys-breath": {
    path: "/artwork/crop-heroes/annual-babys-breath.webp",
    width: 2400,
    height: 1600,
    alt: "Annual baby's breath garden bed painting — Covent Garden annual baby's breath growing at their true relative heights",
  },
  "apple-of-peru": {
    path: "/artwork/crop-heroes/apple-of-peru.webp",
    width: 2400,
    height: 1600,
    alt: "Apple of Peru garden bed painting — Apple of Peru growing at their true relative heights",
  },
  "argentine-forget-me-not": {
    path: "/artwork/crop-heroes/argentine-forget-me-not.webp",
    width: 2400,
    height: 1600,
    alt: "Argentine forget-me-not garden bed painting — Argentine Forget-Me-Not argentine forget-me-not growing at their true relative heights",
  },
  "bees-friend": {
    path: "/artwork/crop-heroes/bees-friend.webp",
    width: 2400,
    height: 1600,
    alt: "Bee's friend garden bed painting — Bee's Friend bee's friend growing at their true relative heights",
  },
  "bells-of-ireland": {
    path: "/artwork/crop-heroes/bells-of-ireland.webp",
    width: 2400,
    height: 1600,
    alt: "Bells of Ireland garden bed painting — Bells of Ireland bells of ireland growing at their true relative heights",
  },
  bupleurum: {
    path: "/artwork/crop-heroes/bupleurum.webp",
    width: 2400,
    height: 1600,
    alt: "Bupleurum garden bed painting — Griffithi bupleurum growing at their true relative heights",
  },
  candytuft: {
    path: "/artwork/crop-heroes/candytuft.webp",
    width: 2400,
    height: 1600,
    alt: "Candytuft garden bed painting — Pinnacle White candytuft growing at their true relative heights",
  },
  "chinese-lantern": {
    path: "/artwork/crop-heroes/chinese-lantern.webp",
    width: 2400,
    height: 1600,
    alt: "Chinese lantern garden bed painting — Chinese Lantern chinese lantern growing at their true relative heights",
  },
  "chocolate-lace-flower": {
    path: "/artwork/crop-heroes/chocolate-lace-flower.webp",
    width: 2400,
    height: 1600,
    alt: "Chocolate lace flower garden bed painting — Dara chocolate lace flower growing at their true relative heights",
  },
  clarkia: {
    path: "/artwork/crop-heroes/clarkia.webp",
    width: 2400,
    height: 1600,
    alt: "Clarkia garden bed painting — Tower Coral clarkia growing at their true relative heights",
  },
  "clary-sage": {
    path: "/artwork/crop-heroes/clary-sage.webp",
    width: 2400,
    height: 1600,
    alt: "Clary sage garden bed painting — Tricolor Mix clary sage growing at their true relative heights",
  },
  dill: {
    path: "/artwork/crop-heroes/dill.webp",
    width: 2400,
    height: 1600,
    alt: "Dill garden bed painting — Bouquet dill growing at their true relative heights",
  },
  euphorbia: {
    path: "/artwork/crop-heroes/euphorbia.webp",
    width: 2400,
    height: 1600,
    alt: "Euphorbia garden bed painting — Euphorbia euphorbia growing at their true relative heights",
  },
  "false-indigo": {
    path: "/artwork/crop-heroes/false-indigo.webp",
    width: 2400,
    height: 1600,
    alt: "False indigo garden bed painting — Blue Wild Indigo false indigo growing at their true relative heights",
  },
  figwort: {
    path: "/artwork/crop-heroes/figwort.webp",
    width: 2400,
    height: 1600,
    alt: "Figwort garden bed painting — Figwort figwort growing at their true relative heights",
  },
  flax: {
    path: "/artwork/crop-heroes/flax.webp",
    width: 2400,
    height: 1600,
    alt: "Flax garden bed painting — Bubble Grass flax growing at their true relative heights",
  },
  "formosa-lily": {
    path: "/artwork/crop-heroes/formosa-lily.webp",
    width: 2400,
    height: 1600,
    alt: "Formosa lily garden bed painting — Formosa Lily formosa lily growing at their true relative heights",
  },
  godetia: {
    path: "/artwork/crop-heroes/godetia.webp",
    width: 2400,
    height: 1600,
    alt: "Godetia garden bed painting — Grace Salmon godetia growing at their true relative heights",
  },
  honeywort: {
    path: "/artwork/crop-heroes/honeywort.webp",
    width: 2400,
    height: 1600,
    alt: "Honeywort garden bed painting — Pride of Gibraltar honeywort growing at their true relative heights",
  },
  "hyacinth-bean": {
    path: "/artwork/crop-heroes/hyacinth-bean.webp",
    width: 2400,
    height: 1600,
    alt: "Hyacinth bean garden bed painting — Ruby Moon hyacinth bean growing at their true relative heights",
  },
  "jewels-of-opar": {
    path: "/artwork/crop-heroes/jewels-of-opar.webp",
    width: 2400,
    height: 1600,
    alt: "Jewels of opar garden bed painting — Jewels of Opar jewels of opar growing at their true relative heights",
  },
  "kiss-me-over-the-garden-gate": {
    path: "/artwork/crop-heroes/kiss-me-over-the-garden-gate.webp",
    width: 2400,
    height: 1600,
    alt: "Kiss-me-over-the-garden-gate garden bed painting — Cerise Pearls kiss-me-over-the-garden-gate growing at their true relative heights",
  },
  lavatera: {
    path: "/artwork/crop-heroes/lavatera.webp",
    width: 2400,
    height: 1600,
    alt: "Lavatera garden bed painting — Pink Regis lavatera growing at their true relative heights",
  },
  linaria: {
    path: "/artwork/crop-heroes/linaria.webp",
    width: 2400,
    height: 1600,
    alt: "Linaria garden bed painting — Northern Lights Mix linaria growing at their true relative heights",
  },
  "love-in-a-puff": {
    path: "/artwork/crop-heroes/love-in-a-puff.webp",
    width: 2400,
    height: 1600,
    alt: "Love-in-a-puff garden bed painting — Love-in-a-puff love-in-a-puff growing at their true relative heights",
  },
  malope: {
    path: "/artwork/crop-heroes/malope.webp",
    width: 2400,
    height: 1600,
    alt: "Malope garden bed painting — Queen Pink malope growing at their true relative heights",
  },
  orach: {
    path: "/artwork/crop-heroes/orach.webp",
    width: 2400,
    height: 1600,
    alt: "Orach garden bed painting — Ruby Gold orach growing at their true relative heights",
  },
  oregano: {
    path: "/artwork/crop-heroes/oregano.webp",
    width: 2400,
    height: 1600,
    alt: "Oregano garden bed painting — Greek Oregano oregano growing at their true relative heights",
  },
  orlaya: {
    path: "/artwork/crop-heroes/orlaya.webp",
    width: 2400,
    height: 1600,
    alt: "Orlaya garden bed painting — White Finch orlaya growing at their true relative heights",
  },
  "painted-tongue": {
    path: "/artwork/crop-heroes/painted-tongue.webp",
    width: 2400,
    height: 1600,
    alt: "Painted tongue garden bed painting — Gloomy Rival painted tongue growing at their true relative heights",
  },
  "poor-mans-orchid": {
    path: "/artwork/crop-heroes/poor-mans-orchid.webp",
    width: 2400,
    height: 1600,
    alt: "Poor man's orchid garden bed painting — Angel's Wings Mix poor man's orchid growing at their true relative heights",
  },
  quinoa: {
    path: "/artwork/crop-heroes/quinoa.webp",
    width: 2400,
    height: 1600,
    alt: "Quinoa garden bed painting — Red Head quinoa growing at their true relative heights",
  },
  "red-leaf-hibiscus": {
    path: "/artwork/crop-heroes/red-leaf-hibiscus.webp",
    width: 2400,
    height: 1600,
    alt: "Red-leaf hibiscus garden bed painting — Mahogany Splendor red-leaf hibiscus growing at their true relative heights",
  },
  safflower: {
    path: "/artwork/crop-heroes/safflower.webp",
    width: 2400,
    height: 1600,
    alt: "Safflower garden bed painting — Zanzibar safflower growing at their true relative heights",
  },
  salvia: {
    path: "/artwork/crop-heroes/salvia.webp",
    width: 2400,
    height: 1600,
    alt: "Salvia garden bed painting — Rose Queen salvia growing at their true relative heights",
  },
  shiso: {
    path: "/artwork/crop-heroes/shiso.webp",
    width: 2400,
    height: 1600,
    alt: "Shiso garden bed painting — Purple Frills shiso growing at their true relative heights",
  },
  "silver-lace": {
    path: "/artwork/crop-heroes/silver-lace.webp",
    width: 2400,
    height: 1600,
    alt: "Silver lace garden bed painting — Silver Lace silver lace growing at their true relative heights",
  },
  "sweet-rocket": {
    path: "/artwork/crop-heroes/sweet-rocket.webp",
    width: 2400,
    height: 1600,
    alt: "Sweet rocket garden bed painting — Pale Lavender sweet rocket growing at their true relative heights",
  },
  "sweet-sultan": {
    path: "/artwork/crop-heroes/sweet-sultan.webp",
    width: 2400,
    height: 1600,
    alt: "Sweet sultan garden bed painting — Imperial Bride White sweet sultan growing at their true relative heights",
  },
  "sweet-william": {
    path: "/artwork/crop-heroes/sweet-william.webp",
    width: 2400,
    height: 1600,
    alt: "Sweet william garden bed painting — Super Duplex Mix sweet william growing at their true relative heights",
  },
  tickseed: {
    path: "/artwork/crop-heroes/tickseed.webp",
    width: 2400,
    height: 1600,
    alt: "Tickseed garden bed painting — Incredible tickseed growing at their true relative heights",
  },
  "virginia-stock": {
    path: "/artwork/crop-heroes/virginia-stock.webp",
    width: 2400,
    height: 1600,
    alt: "Virginia stock garden bed painting — Virginia Stock virginia stock growing at their true relative heights",
  },
  "winged-everlasting": {
    path: "/artwork/crop-heroes/winged-everlasting.webp",
    width: 2400,
    height: 1600,
    alt: "Winged everlasting garden bed painting — Winged Everlasting winged everlasting growing at their true relative heights",
  },
  xeranthemum: {
    path: "/artwork/crop-heroes/xeranthemum.webp",
    width: 2400,
    height: 1600,
    alt: "Xeranthemum garden bed painting — Xeranthemum xeranthemum growing at their true relative heights",
  },
  yarrow: {
    path: "/artwork/crop-heroes/yarrow.webp",
    width: 2400,
    height: 1600,
    alt: "Yarrow garden bed painting — Summer Berries yarrow growing at their true relative heights",
  },
});

/** The hero for a crop slug, or undefined when the crop has none yet. */
export function cropHeroFor(slug: string): CropHero | undefined {
  // hasOwnProperty.call, not Object.hasOwn: Object.hasOwn is missing in Safari 13.
  return Object.prototype.hasOwnProperty.call(CROP_HEROES, slug) ? CROP_HEROES[slug] : undefined;
}
