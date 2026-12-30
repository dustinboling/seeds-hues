/**
 * Crop-page garden-bed hero slot (Phase 1 pilots + Tranches 1–8): approved
 * paintings render at the top of their crop pages through the image
 * manifest's versioned keys; hero-less crops render nothing at all, so
 * their layout is byte-identical to before the slot existed.
 */
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CropHero } from "../../src/components/crop/CropHero";
import { CROP_HEROES, cropHeroFor } from "../../src/lib/crop-heroes";
import { KEY_OVERRIDES } from "../../src/lib/images-data";
import { originalKey } from "../../src/lib/images";

const PILOTS = [
  { slug: "snapdragon", width: 2400, height: 1600, varieties: ["Potomac Appleblossom", "Orange Wonder", "Madame Butterfly Bronze", "Black Prince"] },
  { slug: "sweet-pea", width: 2880, height: 1440, varieties: ["Jilly", "Nimbus", "Windsor"] },
  { slug: "zinnia", width: 2400, height: 1600, varieties: ["Benary's Giant Wine", "Benary's Giant Orange", "Benary's Giant Lime", "Oklahoma Salmon"] },
] as const;

const TRANCHE_1 = [
  { slug: "lisianthus", varieties: ["Viviana Pink", "Rosanne 2 Clear Green", "Arena III Red", "Voyage 2 Blue"] },
  { slug: "celosia", varieties: ["Vintage Rose", "Asuka Select Pink", "Xantippe", "Rose Gold"] },
  { slug: "stock", varieties: ["Katz Purple", "Pacific Crimson", "Antique Pink", "Vintage Brown"] },
  { slug: "delphinium", varieties: ["Candle Lavender Shades", "Bellamosum", "Guardian White", "Magic Fountains Sky Blue White Bee"] },
  { slug: "ornamental-squash", varieties: ["Rouge Vif d'Etampes", "Blue Doll", "Warty Goblin", "Speckled Hound"] },
  { slug: "cosmos", varieties: ["Double Click Cranberries", "Purity", "Apricot Lemonade", "Xanthos"] },
  { slug: "larkspur", varieties: ["Giant Imperial Blue Spire", "Earl Grey", "Fancy Pink", "White Cloud"] },
  { slug: "statice", varieties: ["QIS Dark Blue", "QIS Yellow", "QIS Rose", "Rat Tail"] },
  { slug: "gomphrena", varieties: ["Audray Pink", "Pink", "Rose", "White"] },
  { slug: "rudbeckia", varieties: ["Indian Summer", "Prairie Sun", "Denver Daisy", "Cherry Brandy"] },
] as const;

const TRANCHE_2 = [
  { slug: "ranunculus", varieties: ["Elegance Salmone 06", "Elegance Pastello 102-14", "Maché Vanilla Rose Bicolour", "Magic Mix"] },
  { slug: "marigold", varieties: ["Giant Orange", "Tangerine Gem", "Harlequin", "Fireball"] },
  { slug: "china-aster", varieties: ["Tower Chamois Apricot", "Harlekin Violet", "Lady Coral Lavender", "Valkyrie Yellow"] },
  { slug: "sunflower", varieties: ["Ruby Eclipse", "ProCut White Nite", "ProCut Red", "Sunrich Gold"] },
  { slug: "echinacea", varieties: ["Paradiso Super Duper", "Paradiso Yellow", "Cheyenne Spirit", "PowWow Wild Berry"] },
  { slug: "pansy", varieties: ["Nature Antique Shades", "Majestic Giants Sherry", "Frizzle Sizzle Raspberry", "Cool Wave Blueberry Swirl"] },
  { slug: "dahlia", varieties: ["Bee's Choice", "Petite Florets", "Shooting Stars", "Cancan Girls"] },
  { slug: "strawflower", varieties: ["Silvery Rose", "Copper Red", "Vintage White", "Pomegranate"] },
  { slug: "nigella", version: 2, varieties: ["African Bride", "Delft Blue", "Miss Jekyll Rose", "Transformer"] },
  { slug: "pea", varieties: ["Magnolia Blossom", "Golden Sweet", "Blue Podded Blauwschokkers", "Spring Blush"] },
] as const;

const TRANCHE_3 = [
  { slug: "balloon-flower", varieties: ["Astra Semi Double Blue", "Astra Blue", "Astra Pink", "Astra White"] },
  { slug: "breadseed-poppy", varieties: ["Black Beauty", "Rattle Poppy", "Frosted Salmon", "White Frills"] },
  { slug: "foxglove", varieties: ["Excelsior", "Pam's Choice", "Cafe Creme", "Dalmatian Peach"] },
  { slug: "phlox", varieties: ["Cherry Caramel", "Creme Brulee", "Sugar Stars", "Leopoldii"] },
  { slug: "coleus", varieties: ["Kong Red", "Kong Rose", "Wizard Golden", "Chocolate Covered Cherry"] },
  { slug: "columbine", varieties: ["Barlow Mix", "McKana Giants Mix", "Songbird Bluebird", "Songbird Cardinal"] },
  { slug: "flowering-tobacco", version: 2, varieties: ["Grandiflora", "Tinkerbell", "Starlight Dancer", "Bronze Queen"] },
  { slug: "nasturtium", varieties: ["Gleam Salmon", "Purple Emperor", "Ladybird Rose", "Cherry Rose Jewel"] },
  { slug: "pincushion-flower", varieties: ["Salmon Queen", "Black Knight", "Fata Morgana", "Snowmaiden"] },
  { slug: "tomato", varieties: ["Rapunzel", "Brad's Atomic Grape", "Red Currant", "Indigo Rose"] },
] as const;

const TRANCHE_4 = [
  { slug: "wallflower", varieties: ["Sunset Apricot", "Sunset Purple", "Sunset Primrose", "Sunset Red"] },
  { slug: "amaranth", varieties: ["Opopeo", "Green Tails", "Coral Fountain", "Hot Biscuits"] },
  { slug: "calendula", varieties: ["Ivory Princess", "Pacific Beauty Formula Mix", "Bronze Beauty", "Zeolights"] },
  { slug: "cleome", varieties: ["Violet Queen", "Rose Queen", "White Queen", "Cherry Queen"] },
  { slug: "flowering-kale", varieties: ["Crane Red", "Crane Pink", "Crane White", "Crane Rose"] },
  { slug: "hollyhock", varieties: ["Chater's Double White", "Chater's Double Pink", "Chater's Double Red", "Chater's Double Yellow"] },
  { slug: "iceland-poppy", varieties: ["Colibri Salmonato", "Pastel Meadows", "Champagne Bubbles Pink", "Champagne Bubbles White"] },
  { slug: "milkweed", varieties: ["Oscar", "Swamp Milkweed", "Soulmate", "Pleurisy Root"] },
  { slug: "carnation", varieties: ["Chabaud Jeanne Dionis", "Chabaud Benigna", "Chabaud La France", "Chabaud Orange Sherbet"] },
  { slug: "cress", varieties: ["Attraxa", "Green Dragon", "Emerald Beads", "Pennycress"] },
] as const;

const TRANCHE_5 = [
  { slug: "eucalyptus", varieties: ["Nichols Willow", "Small-Leaved Gum", "Silver Dollar", "Round-Leaved Mallee"] },
  { slug: "ornamental-grass", varieties: ["Broomcorn Millet", "Frosted Explosion", "Bunny Tails", "Quaking Grass"] },
  { slug: "shirley-poppy", varieties: ["Amazing Grey", "Angels Choir", "Pandora", "Supreme"] },
  { slug: "trachelium", varieties: ["Lake Forest Purple", "Lake Michigan Blue", "Lake Michigan Violet", "Lake Michigan White"] },
  { slug: "viola", varieties: ["Brush Strokes", "Gem Heavenly Blue", "Tiger Eye", "Gem Apricot Antique"] },
  { slug: "basil", varieties: ["Cinnamon", "Aromatto", "Mrs Burns Lemon", "Dark Opal"] },
  { slug: "california-poppy", version: 2, varieties: ["Thai Silk Appleblossom Chiffon", "Thai Silk Apricot Chiffon", "Thai Silk Pink Champagne", "Cream Swirl"] },
  { slug: "canterbury-bells", varieties: ["Champion Blue", "Champion Lavender", "Champion Pink Improved", "Champion White"] },
  { slug: "cornflower", varieties: ["Classic Magic", "Classic Romantic", "Classic Fantastic", "Frosty Mix"] },
  { slug: "eryngium", varieties: ["Blue Glitter", "White Glitter", "Blaukappe", "Blue Hobbit"] },
] as const;

const TRANCHE_6 = [
  { slug: "feverfew", varieties: ["Magic Lime Green", "Tetra White", "Vegmo Single", "Vegmo Snowball"] },
  { slug: "honesty", varieties: ["Alba Variegata", "Albiflora", "Chedglow", "Honesty"] },
  { slug: "lavender", varieties: ["Ellagance Purple", "Ellagance White", "Munstead-Type", "Munstead-Type Organic"] },
  { slug: "paper-daisy", varieties: ["Acroclinium Double Mix", "Pierrot", "Pierrot White", "Pink & White Everlastings"] },
  { slug: "anise-hyssop", varieties: ["Alabaster", "Anise Hyssop", "Golden Jubilee"] },
  { slug: "chinese-forget-me-not", varieties: ["Blue Showers", "Ms. Marilyn", "Mystic Pink"] },
  { slug: "false-sunflower", varieties: ["Bleeding Hearts", "False Sunflower", "Summer Sun"] },
  { slug: "goldenrod", varieties: ["Canada Goldenrod", "Golden Baby", "Showy Goldenrod"] },
  { slug: "lace-flower", varieties: ["Lacy Blue", "Lacy Pink", "Lacy White"] },
  { slug: "mullein", varieties: ["Southern Charm", "Violetta", "Wedding Candles"] },
] as const;

const TRANCHE_7 = [
  { slug: "verbena", varieties: ["Finesse", "Vanity", "Verbena bonariensis"] },
  { slug: "ageratum", varieties: ["Tall Blue Planet", "Timeless Mix"] },
  { slug: "bee-balm", varieties: ["Bergamo", "Lambada"] },
  { slug: "corn-cockle", varieties: ["Dawn Creek Blush", "Ocean Pearls"] },
  { slug: "craspedia", varieties: ["Drumstick", "Sun Ball"] },
  { slug: "cup-and-saucer-vine", varieties: ["Alba", "Purple"] },
  { slug: "dusty-miller", varieties: ["New Look", "Silver Dust"] },
  { slug: "globe-thistle", varieties: ["Globe Thistle", "Veitch's Blue"] },
  { slug: "lupine", varieties: ["Javelin White", "Sunrise"] },
  { slug: "masterwort", varieties: ["Great Masterwort", "Rosensinfonie"] },
] as const;

const TRANCHE_8 = [
  { slug: "mignonette", varieties: ["Garden Mignonette", "White Mignonette"] },
  { slug: "perennial-babys-breath", varieties: ["Perennial Baby's Breath", "Snowflake"] },
  { slug: "queen-annes-lace", varieties: ["Green Mist", "Queen of Africa"] },
  { slug: "silene", varieties: ["Blushing Lanterns", "Pink"] },
  { slug: "soapwort", varieties: ["Beauty Pink", "Graciella White"] },
  { slug: "spike-speedwell", varieties: ["Blauteppich", "Sightseeing"] },
  { slug: "annual-babys-breath", varieties: ["Covent Garden"] },
  { slug: "apple-of-peru", varieties: ["Apple of Peru"] },
  { slug: "argentine-forget-me-not", varieties: ["Argentine Forget-Me-Not"], version: 3 },
  { slug: "bees-friend", varieties: ["Bee's Friend"] },
] as const;

const TRANCHE_9 = [
  { slug: "bells-of-ireland", varieties: ["Bells of Ireland"] },
  { slug: "bupleurum", varieties: ["Griffithi"] },
  { slug: "candytuft", varieties: ["Pinnacle White"], version: 2 },
  { slug: "chinese-lantern", varieties: ["Chinese Lantern"] },
  { slug: "chocolate-lace-flower", varieties: ["Dara"], version: 2 },
  { slug: "clarkia", varieties: ["Tower Coral"], version: 2 },
  { slug: "clary-sage", varieties: ["Tricolor Mix"] },
  { slug: "dill", varieties: ["Bouquet"], version: 2 },
  { slug: "euphorbia", varieties: ["Euphorbia"] },
  { slug: "false-indigo", varieties: ["Blue Wild Indigo"] },
] as const;

const TRANCHE_10 = [
  { slug: "figwort", varieties: ["Figwort"], version: 2 },
  { slug: "flax", varieties: ["Bubble Grass"] },
  { slug: "formosa-lily", varieties: ["Formosa Lily"] },
  { slug: "godetia", varieties: ["Grace Salmon"] },
  { slug: "honeywort", varieties: ["Pride of Gibraltar"] },
  { slug: "hyacinth-bean", varieties: ["Ruby Moon"], version: 2 },
  { slug: "jewels-of-opar", varieties: ["Jewels of Opar"], version: 2 },
  { slug: "kiss-me-over-the-garden-gate", varieties: ["Cerise Pearls"], version: 5 },
  { slug: "lavatera", varieties: ["Pink Regis"] },
  { slug: "linaria", varieties: ["Northern Lights Mix"], version: 2 },
] as const;

const TRANCHE_11 = [
  { slug: "love-in-a-puff", varieties: ["Love-in-a-puff"], version: 2 },
  { slug: "malope", varieties: ["Queen Pink"] },
  { slug: "orach", varieties: ["Ruby Gold"] },
  { slug: "oregano", varieties: ["Greek Oregano"] },
  { slug: "orlaya", varieties: ["White Finch"] },
  { slug: "painted-tongue", varieties: ["Gloomy Rival"], version: 2 },
  { slug: "poor-mans-orchid", varieties: ["Angel's Wings Mix"], version: 4 },
  { slug: "quinoa", varieties: ["Red Head"], version: 4 },
  { slug: "red-leaf-hibiscus", varieties: ["Mahogany Splendor"] },
  { slug: "safflower", varieties: ["Zanzibar"] },
] as const;

const TRANCHE_12 = [
  { slug: "salvia", varieties: ["Rose Queen"], version: 3 },
  { slug: "shiso", varieties: ["Purple Frills"], version: 2 },
  { slug: "silver-lace", varieties: ["Silver Lace"], version: 2 },
  { slug: "sweet-rocket", varieties: ["Pale Lavender"], version: 2 },
  { slug: "sweet-sultan", varieties: ["Imperial Bride White"], version: 2 },
  { slug: "sweet-william", varieties: ["Super Duplex Mix"], version: 4 },
  { slug: "tickseed", varieties: ["Incredible"], version: 4 },
  { slug: "virginia-stock", varieties: ["Virginia Stock"], version: 5 },
  { slug: "winged-everlasting", varieties: ["Winged Everlasting"], version: 2 },
  { slug: "xeranthemum", varieties: ["Xeranthemum"] },
  { slug: "yarrow", varieties: ["Summer Berries"], version: 3 },
] as const;

describe("crop hero manifest data", () => {
  it("holds exactly the three Phase 1 pilots plus Tranches 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, and 12 (final; all 124 crops)", () => {
    expect(Object.keys(CROP_HEROES).sort()).toEqual(
      [...PILOTS.map((p) => p.slug), ...TRANCHE_1.map((t) => t.slug), ...TRANCHE_2.map((t) => t.slug), ...TRANCHE_3.map((t) => t.slug), ...TRANCHE_4.map((t) => t.slug), ...TRANCHE_5.map((t) => t.slug), ...TRANCHE_6.map((t) => t.slug), ...TRANCHE_7.map((t) => t.slug), ...TRANCHE_8.map((t) => t.slug), ...TRANCHE_9.map((t) => t.slug), ...TRANCHE_10.map((t) => t.slug), ...TRANCHE_11.map((t) => t.slug), ...TRANCHE_12.map((t) => t.slug)].sort(),
    );
  });

  it("maps each Tranche 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, and 12 crop to its versioned key, 2400x1600, variety-naming alt", () => {
    for (const t of [...TRANCHE_1, ...TRANCHE_2, ...TRANCHE_3, ...TRANCHE_4, ...TRANCHE_5, ...TRANCHE_6, ...TRANCHE_7, ...TRANCHE_8, ...TRANCHE_9, ...TRANCHE_10, ...TRANCHE_11, ...TRANCHE_12]) {
      // Nigella/flowering-tobacco/california-poppy v2: repainted after checker FAILed v1.
      // Argentine-forget-me-not v3: v1 sent back by Daisy (border/sky), v2 repaint bust byte budget, v3 re-encode ships.
      // Tranche 9 v2s (candytuft/chocolate-lace-flower/clarkia/dill): byte-budget re-encodes.
      // Tranche 10 v2s + kiss-me-over-the-garden-gate v5: byte-budget re-encodes.
      // Tranche 11 v2/v4s (love-in-a-puff/painted-tongue v2, poor-mans-orchid/quinoa v4): byte-budget re-encodes.
      // Tranche 12 (final): sweet-sultan v2 estimated byte-budget re-encode (real CDN tiers pass);
      // salvia v3, shiso/silver-lace/sweet-rocket/winged-everlasting v2, sweet-william/tickseed v4,
      // virginia-stock v5, yarrow v3: further SMOOTH re-encodes after real CDN tiers bust the byte budget.
      const version = "version" in t ? t.version : 1;
      const hero = cropHeroFor(t.slug);
      expect(hero, t.slug).toBeDefined();
      expect(hero!.path).toBe(`/artwork/crop-heroes/${t.slug}.webp`);
      expect(originalKey(hero!.path)).toBe(`artwork/crop-heroes/${t.slug}-v${version}.webp`);
      expect(KEY_OVERRIDES[hero!.path]).toBe(`artwork/crop-heroes/${t.slug}-v${version}.webp`);
      expect(hero!.width).toBe(2400);
      expect(hero!.height).toBe(1600);
      for (const variety of t.varieties) expect(hero!.alt).toContain(variety);
      const html = renderToString(<CropHero slug={t.slug} />);
      expect(html).toContain('data-testid="crop-hero"');
      for (const w of [768, 1200, 1600]) {
        expect(html).toContain(`width=${w},quality=80,format=jpeg,fit=scale-down/artwork/crop-heroes/${t.slug}-v${version}.webp ${w}w`);
      }
    }
  });

  it("maps each pilot to its versioned R2 key with master dimensions and variety-naming alt", () => {
    for (const pilot of PILOTS) {
      const hero = cropHeroFor(pilot.slug);
      expect(hero, pilot.slug).toBeDefined();
      expect(hero!.path).toBe(`/artwork/crop-heroes/${pilot.slug}.webp`);
      expect(originalKey(hero!.path)).toBe(`artwork/crop-heroes/${pilot.slug}-v2.webp`);
      expect(KEY_OVERRIDES[hero!.path]).toBe(`artwork/crop-heroes/${pilot.slug}-v2.webp`);
      expect(hero!.width).toBe(pilot.width);
      expect(hero!.height).toBe(pilot.height);
      for (const variety of pilot.varieties) expect(hero!.alt).toContain(variety);
    }
  });

  it("has no hero for hero-less or unknown crops", () => {
    // Final tranche (12) completes all 124 crops: no real hero-less crop
    // remains, so the hero-less case is synthetic/unknown slugs only.
    expect(cropHeroFor("no-such-crop")).toBeUndefined();
    expect(cropHeroFor("synthetic-hero-less-crop")).toBeUndefined();
    expect(cropHeroFor("")).toBeUndefined();
    expect(cropHeroFor("constructor")).toBeUndefined();
  });
});

describe("CropHero rendering", () => {
  it("renders the painting whole, eager, with aspect attributes and responsive tiers", () => {
    for (const pilot of PILOTS) {
      const html = renderToString(<CropHero slug={pilot.slug} />);
      expect(html).toContain('data-testid="crop-hero"');
      expect(html).toContain(`width="${pilot.width}"`);
      expect(html).toContain(`height="${pilot.height}"`);
      expect(html).toContain('loading="eager"');
      expect(html.toLowerCase()).toContain('fetchpriority="high"');
      for (const w of [768, 1200, 1600]) {
        expect(html).toContain(`width=${w},quality=80,format=jpeg,fit=scale-down/artwork/crop-heroes/${pilot.slug}-v2.webp ${w}w`);
      }
      for (const variety of pilot.varieties) expect(html).toContain(variety.replace(/'/g, "&#x27;"));
    }
  });

  it("renders nothing for a hero-less crop (no placeholder, no hole)", () => {
    expect(renderToString(<CropHero slug="synthetic-hero-less-crop" />)).toBe("");
  });
});
