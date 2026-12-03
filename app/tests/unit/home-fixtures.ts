/**
 * Homepage fixtures: SYNTHESIZED counts/coverage (never production
 * claims), sized to discriminate the walkthrough's live numbers. Every
 * figure differs from production's snapshot (869 / 124 / 83), so a
 * hard-coded catalog total fails the tests that assert these exact
 * strings.
 *
 * Hand-computed derivations the tests assert:
 *
 *   withSellers  = 25 + 35 = 60        (SUM varieties_with_sellers)
 *   noSellerCount = 101 - 60 = 41      (varieties − withSellers)
 *   lastUpdated  = 2026-11-22          (MAX last_updated → "Nov 22, 2026")
 */
import type { ApiCoverageItem, ApiRecentItem, CatalogCounts } from "../../src/data/types";

export const HOME_COUNTS_FIXTURE: CatalogCounts = { varieties: 101, plants: 17, sellers: 29, listings: 211 };

export const HOME_COVERAGE_FIXTURE: ApiCoverageItem[] = [
  { crop: { slug: "aster", name: "Aster" }, varieties: 40, varieties_with_sellers: 25, last_updated: "2026-11-20" },
  { crop: { slug: "cosmos", name: "Cosmos" }, varieties: 61, varieties_with_sellers: 35, last_updated: "2026-11-22" },
];

export const HOME_RECENT_FIXTURE: ApiRecentItem[] = [];

/**
 * The in-memory fake for the home loader tests: the loadHomeData read
 * surface over fixture state. Every read clones (a real API returns fresh
 * JSON per fetch). Deliberately NO listCrops: the homepage no longer reads
 * the crop list, so a fake offering it would hide a regression.
 */
export function createHomeFakeApi(opts?: {
  counts?: CatalogCounts;
  coverage?: ApiCoverageItem[];
  recent?: ApiRecentItem[];
}) {
  return {
    coverage: async (): Promise<ApiCoverageItem[]> => structuredClone(opts?.coverage ?? HOME_COVERAGE_FIXTURE),
    recent: async (): Promise<ApiRecentItem[]> => structuredClone(opts?.recent ?? HOME_RECENT_FIXTURE),
    counts: async (): Promise<CatalogCounts> => structuredClone(opts?.counts ?? HOME_COUNTS_FIXTURE),
  };
}
