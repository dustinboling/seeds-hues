/**
 * Homepage "Browse by crop" fixtures: 13 SYNTHESIZED crops (never
 * production claims) sized to discriminate the Season + Sowing method
 * filter layer. The set mirrors production's shape on a small scale — a
 * null season class, empty sowing-methods lists, and crops carrying both
 * methods (so option counts neither partition the total nor sum to it).
 *
 * Hand-computed matrix (the tests assert these exact numbers):
 *
 *   crop (slug)       season  methods         vws
 *   aster             cool    direct+trays      5
 *   bells             cool    trays             9
 *   calendula         cool    direct            3
 *   cosmos            warm    direct            7
 *   dahlia            warm    trays             1
 *   echinacea         warm    direct+trays      4
 *   feverfew          null    direct            2
 *   gaillardia        null    (none)            6
 *   helianthus        cool    (none)            0
 *   iris              null    trays             8
 *   jasmine           warm    direct           10
 *   kale              null    direct+trays     11
 *   larkspur          cool    trays            12
 *
 *   rest:            total 13; season all 13 / cool 5 / warm 4;
 *                    method all 13 / direct 7 / trays 7
 *   season=cool:     total 5 (aster, bells, calendula, helianthus,
 *                    larkspur); method all 5 / direct 2 / trays 3;
 *                    season counts still all 13 / cool 5 / warm 4
 *   method=direct:   total 7 (aster, calendula, cosmos, echinacea,
 *                    feverfew, jasmine, kale); season all 7 / cool 2 /
 *                    warm 3; method counts still all 13 / direct 7 / trays 7
 *   cool+direct:     total 2 (aster, calendula); season all 7 / cool 2 /
 *                    warm 3; method all 5 / direct 2 / trays 3
 *
 * Resting grid order (varieties-with-sellers desc, name asc): larkspur,
 * kale, jasmine, bells, iris, cosmos, gaillardia, aster, echinacea,
 * calendula, feverfew, dahlia, helianthus — 13 crops, so the HOME_CROP_CAP
 * (12) cuts helianthus at rest ("Showing 12 of 13 crops"). Filtered grids
 * keep the payload's A-Z order (lower(commonName), slug tiebreak).
 */
import type { ApiCoverageItem, ApiCrop, ApiRecentItem, CatalogCounts } from "../../src/data/types";

const crop = (
  slug: string,
  commonName: string,
  season_class: ApiCrop["season_class"],
  sowing_methods: ApiCrop["sowing_methods"],
  varietiesWithSellers: number,
): ApiCrop => ({
  slug,
  commonName,
  latinName: null,
  lifeCycle: "Annual",
  season_class,
  sowing_methods,
  varietyCount: varietiesWithSellers + 1,
  varietiesWithSellers,
  lastUpdated: "2026-11-20",
  media: [],
});

export const HOME_CROP_FIXTURE: ApiCrop[] = [
  crop("aster", "Aster", "cool_season_hardy_annual", ["direct_sow", "transplant"], 5),
  crop("bells", "Bells of Ireland", "cool_season_hardy_annual", ["transplant"], 9),
  crop("calendula", "Calendula", "cool_season_hardy_annual", ["direct_sow"], 3),
  crop("cosmos", "Cosmos", "warm_season_tender_annual", ["direct_sow"], 7),
  crop("dahlia", "Dahlia", "warm_season_tender_annual", ["transplant"], 1),
  crop("echinacea", "Echinacea", "warm_season_tender_annual", ["direct_sow", "transplant"], 4),
  crop("feverfew", "Feverfew", null, ["direct_sow"], 2),
  crop("gaillardia", "Gaillardia", null, [], 6),
  crop("helianthus", "Helianthus", "cool_season_hardy_annual", [], 0),
  crop("iris", "Iris", null, ["transplant"], 8),
  crop("jasmine", "Jasmine", "warm_season_tender_annual", ["direct_sow"], 10),
  crop("kale", "Kale", null, ["direct_sow", "transplant"], 11),
  crop("larkspur", "Larkspur", "cool_season_hardy_annual", ["transplant"], 12),
];

/** The resting grid order, by hand: vws desc over the fixture (no ties). */
export const HOME_RESTING_SLUGS = [
  "larkspur",
  "kale",
  "jasmine",
  "bells",
  "iris",
  "cosmos",
  "gaillardia",
  "aster",
  "echinacea",
  "calendula",
  "feverfew",
  "dahlia",
  "helianthus",
];

export const HOME_COVERAGE_FIXTURE: ApiCoverageItem[] = [];
export const HOME_RECENT_FIXTURE: ApiRecentItem[] = [];
export const HOME_COUNTS_FIXTURE: CatalogCounts = { varieties: 0, plants: 13, sellers: 0, listings: 0 };

/**
 * The in-memory fake for the home loader tests: the loadHomeData read
 * surface over fixture state. Every read clones (a real API returns fresh
 * JSON per fetch).
 */
export function createHomeFakeApi(crops: ApiCrop[] = HOME_CROP_FIXTURE) {
  return {
    listCrops: async () => ({ items: structuredClone(crops), total: crops.length }),
    coverage: async (): Promise<ApiCoverageItem[]> => structuredClone(HOME_COVERAGE_FIXTURE),
    recent: async (): Promise<ApiRecentItem[]> => structuredClone(HOME_RECENT_FIXTURE),
    counts: async (): Promise<CatalogCounts> => structuredClone(HOME_COUNTS_FIXTURE),
  };
}
