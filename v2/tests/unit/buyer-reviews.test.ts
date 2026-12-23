/**
 * The "What buyers say" honest rule (migration 0025; feasibility report 2026-12-23 §4),
 * tested at the assembly seam: buyerReviewsOf is the ONLY path from stored review data
 * to the seller-detail payload, so the rule is proven here —
 *  - no sources → null (the page renders no panel, no scaffolding);
 *  - a quote renders only from a source clearing the 0.68 normalized threshold
 *    (Google ≥ 3.4/5, Watchdog ≥ 68% positive); below it: score/count/link only;
 *  - at most 3 quotes per seller across all sources, Google first;
 *  - Google text renders only from the ≤30-day refresh cache;
 *  - scores are never blended: the payload has per-source rows and nothing else.
 */
import { describe, expect, it } from "vitest";
import { buyerReviewsOf, GOOGLE_CACHE_MAX_AGE_MS } from "@/lib/services/catalog";
import type { ImportedRating } from "@/lib/validators";

const NOW = new Date("2026-12-23T12:00:00.000Z");

type SourceRow = Parameters<typeof buyerReviewsOf>[1][number];
type QuoteRow = Parameters<typeof buyerReviewsOf>[2][number];
type CacheRow = Parameters<typeof buyerReviewsOf>[3][number];

const googleImported = (over: Partial<ImportedRating> = {}): ImportedRating => ({
  source: "Google",
  placeName: "Johnny's Selected Seeds",
  placeId: "1108259913094783",
  rating: 4.7,
  reviewCount: 313,
  fetchedDate: "2026-11-16",
  ...over,
});

const dgRow = (over: Partial<SourceRow> = {}): SourceRow => ({
  source: "DavesGarden",
  percentPositive: 82,
  positiveCount: 300,
  neutralCount: 33,
  negativeCount: 32,
  reviewCount: 365,
  sourceUrl: "https://davesgarden.com/products/gwd/c/84/",
  checkedDate: "2026-12-23",
  ...over,
});

const bbbRow = (): SourceRow => ({
  source: "BBB",
  percentPositive: null,
  positiveCount: null,
  neutralCount: null,
  negativeCount: null,
  reviewCount: null,
  sourceUrl: "https://www.bbb.org/us/me/winslow/profile/example",
  checkedDate: "2026-12-23",
});

const dgQuote = (over: Partial<QuoteRow> = {}): QuoteRow => ({
  source: "DavesGarden",
  excerpt: "Shipping was lightning fast and the seed packs were well protected.",
  author: "reeve1",
  ratingWord: "Positive",
  reviewDate: "2014-02-14",
  sourceUrl: "https://davesgarden.com/products/gwd/comments.php?compid=84",
  fetchedDate: "2026-12-23",
  ...over,
});

const googleCacheRow = (over: Partial<CacheRow> = {}): CacheRow => ({
  reviewName: "places/ChIJx/reviews/abc",
  authorName: "Pat Gardener",
  authorPhotoUrl: null,
  rating: 5,
  text: "Germination was excellent across every packet.",
  publishTime: "2026-11-02T15:04:05Z",
  googleMapsUri: "https://www.google.com/maps/reviews/data=!4m8!1m7",
  fetchedAt: "2026-12-20T08:00:00.000Z",
  ...over,
});

describe("buyerReviewsOf", () => {
  it("is null when the seller has no review sources at all", () => {
    expect(buyerReviewsOf(null, [], [], [], NOW)).toBeNull();
  });

  it("builds the Google row from the imported rating, CID link form for numeric ids", () => {
    const out = buyerReviewsOf(googleImported(), [], [], [], NOW);
    expect(out?.sources).toEqual([
      {
        source: "Google",
        score: 4.7,
        scoreScale: "stars5",
        reviewCount: 313,
        positiveCount: null,
        neutralCount: null,
        negativeCount: null,
        sourceUrl: "https://www.google.com/maps?cid=1108259913094783",
        checkedDate: "2026-11-16",
      },
    ]);
    expect(out?.quotes).toEqual([]);
  });

  it("uses the query_place_id link form for ChIJ place ids", () => {
    const out = buyerReviewsOf(googleImported({ placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4" }), [], [], [], NOW);
    expect(out?.sources[0]?.sourceUrl).toContain("query_place_id=ChIJN1t_tDeuEmsRUsoyG83frY4");
  });

  it("orders rows Google → DavesGarden → BBB and never blends scores", () => {
    const out = buyerReviewsOf(googleImported(), [bbbRow(), dgRow()], [], [], NOW);
    expect(out?.sources.map((s) => s.source)).toEqual(["Google", "DavesGarden", "BBB"]);
    expect(out?.sources[1]).toMatchObject({ score: 82, scoreScale: "percentPositive", reviewCount: 365 });
    expect(out?.sources[2]).toMatchObject({ score: null, reviewCount: null });
    expect(Object.keys(out ?? {})).toEqual(["sources", "quotes"]);
  });

  it("attaches Watchdog quotes at ≥68% positive and withholds them below it", () => {
    const at = buyerReviewsOf(null, [dgRow({ percentPositive: 68 })], [dgQuote()], [], NOW);
    expect(at?.quotes).toHaveLength(1);
    expect(at?.quotes[0]).toMatchObject({ source: "DavesGarden", author: "reeve1", ratingWord: "Positive" });
    const below = buyerReviewsOf(null, [dgRow({ percentPositive: 67 })], [dgQuote()], [], NOW);
    expect(below?.sources).toHaveLength(1); // the row still renders: score/count/link only
    expect(below?.quotes).toEqual([]);
  });

  it("attaches Google cache quotes at ≥3.4 and withholds them below it", () => {
    const at = buyerReviewsOf(googleImported({ rating: 3.4 }), [], [], [googleCacheRow()], NOW);
    expect(at?.quotes).toHaveLength(1);
    expect(at?.quotes[0]).toMatchObject({ source: "Google", author: "Pat Gardener", reviewDate: "2026-11-02" });
    const below = buyerReviewsOf(googleImported({ rating: 3.3 }), [], [], [googleCacheRow()], NOW);
    expect(below?.quotes).toEqual([]);
  });

  it("never renders Google text older than the 30-day cache window", () => {
    const stale = new Date(NOW.getTime() - GOOGLE_CACHE_MAX_AGE_MS - 1).toISOString();
    const out = buyerReviewsOf(googleImported(), [], [], [googleCacheRow({ fetchedAt: stale })], NOW);
    expect(out?.quotes).toEqual([]);
    const fresh = new Date(NOW.getTime() - GOOGLE_CACHE_MAX_AGE_MS + 60_000).toISOString();
    const ok = buyerReviewsOf(googleImported(), [], [], [googleCacheRow({ fetchedAt: fresh })], NOW);
    expect(ok?.quotes).toHaveLength(1);
  });

  it("caps quotes at 3 per seller across sources, Google first", () => {
    const cache = [1, 2].map((i) => googleCacheRow({ reviewName: `places/x/reviews/${i}`, text: `Google quote ${i}` }));
    const stored = [1, 2, 3].map((i) => dgQuote({ excerpt: `Watchdog quote ${i}` }));
    const out = buyerReviewsOf(googleImported(), [dgRow()], stored, cache, NOW);
    expect(out?.quotes).toHaveLength(3);
    expect(out?.quotes.map((q) => q.source)).toEqual(["Google", "Google", "DavesGarden"]);
  });
});
