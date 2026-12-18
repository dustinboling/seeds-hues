/**
 * Homepage fixtures: SYNTHESIZED counts/coverage/crops (never production
 * claims), sized to discriminate the homepage's live numbers. Every
 * figure differs from production's snapshot (869 / 124 / 83), so a
 * hard-coded catalog total fails the tests that assert these exact
 * strings.
 *
 * Hand-computed derivations the tests assert:
 *
 *   withSellers  = 25 + 35 = 60        (SUM varieties_with_sellers)
 *   noSellerCount = 101 - 60 = 41      (varieties − withSellers)
 *   lastUpdated  = 2026-11-22          (MAX last_updated → "Nov 22, 2026")
 *
 * Crop derivations (HOME_CROPS_FIXTURE, 9 crops):
 *
 *   primary-role counts: focal 1 (dahlia) · spike 1 (snapdragon) ·
 *     supporting 2 (zinnia, cosmos) · filler 2 (feverfew, yarrow) ·
 *     foliage 2 (bupleurum, ornamental-kale) · airy-trailing 1 (sweet-pea)
 *   season counts: cool 5 (snapdragon, sweet-pea, bupleurum, feverfew,
 *     yarrow) · warm 3 (zinnia, dahlia, cosmos) · null 1 (ornamental-kale,
 *     counted in neither panel)
 *   resting top-6 (varietyCount desc, common name A–Z on ties): zinnia 40,
 *     dahlia 35, snapdragon 35 (the tie breaks Dahlia < Snapdragon),
 *     cosmos 30, sweet-pea 25, bupleurum 20
 *   focal matches (primary OR secondary): zinnia 40 (secondary), dahlia 35
 *     (primary), sweet-pea 25 (secondary) — 3 crops
 *   spike matches: snapdragon 35 (primary), yarrow 12 (secondary) — 2 crops
 */
import type { ApiCoverageItem, ApiCrop, ApiRecentItem, CatalogCounts } from "../../src/data/types";

export const HOME_COUNTS_FIXTURE: CatalogCounts = { varieties: 101, plants: 17, sellers: 29, listings: 211 };

export const HOME_COVERAGE_FIXTURE: ApiCoverageItem[] = [
  { crop: { slug: "aster", name: "Aster" }, varieties: 40, varieties_with_sellers: 25, last_updated: "2026-11-20" },
  { crop: { slug: "cosmos", name: "Cosmos" }, varieties: 61, varieties_with_sellers: 35, last_updated: "2026-11-22" },
];

export const HOME_RECENT_FIXTURE: ApiRecentItem[] = [];

const homeCrop = (crop: {
  slug: string;
  commonName: string;
  latinName: string | null;
  varietyCount: number;
  season_class: ApiCrop["season_class"];
  rolePrimary: ApiCrop["rolePrimary"];
  roleSecondary: ApiCrop["roleSecondary"];
}): ApiCrop => ({
  lifeCycle: "Annual",
  sowing_methods: ["direct_sow"],
  varietiesWithSellers: crop.varietyCount,
  lastUpdated: "2026-11-20",
  media: [{ url: `/crop/${crop.slug}.webp` }],
  ...crop,
});

export const HOME_CROPS_FIXTURE: ApiCrop[] = [
  homeCrop({ slug: "zinnia", commonName: "Zinnia", latinName: "Zinnia elegans", varietyCount: 40, season_class: "warm_season_tender_annual", rolePrimary: "supporting", roleSecondary: "focal" }),
  homeCrop({ slug: "dahlia", commonName: "Dahlia", latinName: "Dahlia pinnata", varietyCount: 35, season_class: "warm_season_tender_annual", rolePrimary: "focal", roleSecondary: null }),
  homeCrop({ slug: "snapdragon", commonName: "Snapdragon", latinName: "Antirrhinum majus", varietyCount: 35, season_class: "cool_season_hardy_annual", rolePrimary: "spike", roleSecondary: null }),
  homeCrop({ slug: "cosmos", commonName: "Cosmos", latinName: "Cosmos bipinnatus", varietyCount: 30, season_class: "warm_season_tender_annual", rolePrimary: "supporting", roleSecondary: "airy-trailing" }),
  homeCrop({ slug: "sweet-pea", commonName: "Sweet Pea", latinName: "Lathyrus odoratus", varietyCount: 25, season_class: "cool_season_hardy_annual", rolePrimary: "airy-trailing", roleSecondary: "focal" }),
  homeCrop({ slug: "bupleurum", commonName: "Bupleurum", latinName: "Bupleurum rotundifolium", varietyCount: 20, season_class: "cool_season_hardy_annual", rolePrimary: "foliage", roleSecondary: null }),
  homeCrop({ slug: "feverfew", commonName: "Feverfew", latinName: "Tanacetum parthenium", varietyCount: 15, season_class: "cool_season_hardy_annual", rolePrimary: "filler", roleSecondary: null }),
  homeCrop({ slug: "yarrow", commonName: "Yarrow", latinName: "Achillea millefolium", varietyCount: 12, season_class: "cool_season_hardy_annual", rolePrimary: "filler", roleSecondary: "spike" }),
  homeCrop({ slug: "ornamental-kale", commonName: "Ornamental Kale", latinName: "Brassica oleracea", varietyCount: 10, season_class: null, rolePrimary: "foliage", roleSecondary: null }),
];

/**
 * The in-memory fake for the home loader tests: the loadHomeData read
 * surface over fixture state. Every read clones (a real API returns fresh
 * JSON per fetch). listCrops serves the walked fallback behind the home
 * crops read (the snapshot path reads snap.crops instead; this fake has
 * no browseSnapshot, so the fallback is what the home tests exercise).
 */
export function createHomeFakeApi(opts?: {
  counts?: CatalogCounts;
  coverage?: ApiCoverageItem[];
  recent?: ApiRecentItem[];
  crops?: ApiCrop[];
}) {
  return {
    coverage: async (): Promise<ApiCoverageItem[]> => structuredClone(opts?.coverage ?? HOME_COVERAGE_FIXTURE),
    recent: async (): Promise<ApiRecentItem[]> => structuredClone(opts?.recent ?? HOME_RECENT_FIXTURE),
    counts: async (): Promise<CatalogCounts> => structuredClone(opts?.counts ?? HOME_COUNTS_FIXTURE),
    listCrops: async (): Promise<{ items: ApiCrop[]; total: number }> => {
      const items = structuredClone(opts?.crops ?? HOME_CROPS_FIXTURE);
      return { items, total: items.length };
    },
  };
}
