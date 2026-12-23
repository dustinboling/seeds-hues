/**
 * Seller-detail parsing for the "What buyers say" field (buyerReviews):
 *  - a payload WITHOUT the key — an edge-cached response written before the
 *    field existed (the 2026-12-23 panel rollout) — parses as null, never a
 *    shape error: a cached payload must not fail the seller page;
 *  - a present-but-malformed value still fails loud;
 *  - a well-formed panel payload round-trips.
 */
import { describe, expect, it } from "vitest";
import { createCatalogApi } from "../../src/data/api";

function detailPayload(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    slug: "example-seeds",
    name: "Example Seeds",
    type: "retail",
    location: "Salem, OR",
    region: "OR",
    country: "US",
    homepage: null,
    ratingCount: 0,
    ratingAverage: null,
    rating: { state: "not_yet_rated", average: null, review_count: 0 },
    importedRating: null,
    isSmallFarm: false,
    description: null,
    orderingNotes: null,
    varietyCount: 0,
    updatedAt: "2026-12-20T00:00:00.000Z",
    claimStatus: "unclaimed",
    shipsTo: ["US"],
    isSiteOwner: false,
    listings: [],
    customerServicePhone: null,
    customerServiceEmail: null,
    locations: [],
    ...over,
  };
}

function clientReturning(payload: unknown) {
  return createCatalogApi({
    baseUrl: "https://api.example.test/api/v1",
    paceMs: 0,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ data: payload }), { status: 200, headers: { "Content-Type": "application/json" } })) as typeof fetch,
  });
}

describe("buyerReviews parsing", () => {
  it("treats a missing buyerReviews key (pre-panel cached payload) as null", async () => {
    const detail = await clientReturning(detailPayload()).getSellerDetail("example-seeds");
    expect(detail?.buyerReviews).toBeNull();
    expect(detail?.rating.state).toBe("not_yet_rated");
  });

  it("still fails loud on a present-but-malformed buyerReviews", async () => {
    await expect(clientReturning(detailPayload({ buyerReviews: "lots" })).getSellerDetail("example-seeds")).rejects.toThrow(
      /buyerReviews/,
    );
  });

  it("round-trips a well-formed panel payload", async () => {
    const panel = {
      sources: [
        {
          source: "DavesGarden",
          score: 54,
          scoreScale: "percentPositive",
          reviewCount: 114,
          positiveCount: 61,
          neutralCount: 9,
          negativeCount: 44,
          sourceUrl: "https://davesgarden.com/products/gwd/c/7147/",
          checkedDate: "2026-12-23",
        },
      ],
      quotes: [],
    };
    const detail = await clientReturning(detailPayload({ buyerReviews: panel })).getSellerDetail("example-seeds");
    expect(detail?.buyerReviews).toEqual(panel);
  });
});
