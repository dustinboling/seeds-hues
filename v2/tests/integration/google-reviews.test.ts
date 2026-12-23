/**
 * "What buyers say" panel, end to end on a real local D1 (migration 0025):
 *  - the Google refresh is inert without GOOGLE_PLACES_API_KEY (reports
 *    not_configured) but still prunes stale cache rows;
 *  - with a key, a stored numeric CID resolves via Text Search, the aggregate
 *    writes back to sellers.imported_rating_*, the review text lands in the
 *    ≤30-day cache, and getSeller serves it as a Google quote;
 *  - curated DavesGarden rows + quotes flow through getSeller under the
 *    threshold rule (a below-threshold source serves its row with no quotes).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";

let t: TestD1;
beforeAll(async () => {
  t = await createTestD1();
});
afterAll(async () => {
  await t?.dispose();
});

const raw = (sql: string, ...binds: unknown[]) => t.env.DB.prepare(sql).bind(...binds);
const NOW = new Date("2026-12-23T08:00:00.000Z");
const PLACE_ID = "ChIJTESTPLACE0001";

function placesFetch(url: string, init?: RequestInit): Promise<Response> {
  const u = String(url);
  const json = (body: unknown) =>
    Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
  if (u.includes("places:searchText")) return json({ places: [{ id: PLACE_ID }] });
  if (u.includes(`/places/${PLACE_ID}`)) {
    return json({
      rating: 4.8,
      userRatingCount: 51,
      googleMapsUri: "https://www.google.com/maps/place/?q=place_id:" + PLACE_ID,
      reviews: [
        {
          name: `places/${PLACE_ID}/reviews/r1`,
          rating: 5,
          text: { text: "Every packet germinated true to type." },
          authorAttribution: { displayName: "Robin Grower", photoUri: "https://lh3.googleusercontent.com/a/robin" },
          publishTime: "2026-12-01T10:00:00Z",
          googleMapsUri: "https://www.google.com/maps/reviews/data=!4m8!1m7!r1",
        },
      ],
    });
  }
  throw new Error(`unexpected Places call: ${u} ${init?.method ?? "GET"}`);
}

describe("google reviews refresh + buyerReviews", () => {
  it("seeds a Google place identity on one fixture seller only", async () => {
    await raw(
      "UPDATE sellers SET imported_rating_source = 'Google', imported_rating_place_name = 'Songbird Seed Co.', imported_rating_place_id = '1234567890123', imported_rating_value = 4.9, imported_rating_count = 40, imported_rating_fetched_at = '2026-11-16' WHERE slug = 'songbird-seed-co'",
    ).run();
    await raw(
      "UPDATE sellers SET imported_rating_source = NULL, imported_rating_place_name = NULL, imported_rating_place_id = NULL, imported_rating_value = NULL, imported_rating_count = NULL, imported_rating_fetched_at = NULL WHERE slug != 'songbird-seed-co'",
    ).run();
    const row = await raw("SELECT imported_rating_place_id FROM sellers WHERE slug = 'songbird-seed-co'").first<{ imported_rating_place_id: string }>();
    expect(row?.imported_rating_place_id).toBe("1234567890123");
  });

  it("without a key: reports not_configured and still prunes stale cache rows", async () => {
    const seller = await raw("SELECT id FROM sellers WHERE slug = 'songbird-seed-co'").first<{ id: number }>();
    await raw(
      "INSERT INTO seller_google_review_cache (seller_id, review_name, author_name, rating, text, publish_time, google_maps_uri, fetched_at) VALUES (?, 'places/x/reviews/old', 'Old', 5, 'stale', '2026-01-01T00:00:00Z', 'https://www.google.com/maps/reviews/old', '2026-01-01T00:00:00Z')",
      seller?.id,
    ).run();
    const report = await createServices(t.db, { now: () => NOW }).googleReviews.refresh();
    expect(report.status).toBe("not_configured");
    const left = await raw("SELECT COUNT(*) AS n FROM seller_google_review_cache").first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it("with a key: resolves the CID, writes the aggregate back, caches the review, serves the quote", async () => {
    const svc = createServices(t.db, {
      now: () => NOW,
      googlePlacesApiKey: "test-key",
      googlePlacesFetch: placesFetch as typeof fetch,
    });
    const report = await svc.googleReviews.refresh();
    expect(report).toMatchObject({ status: "ok", refreshed: 1, unresolved: 0, failed: 0 });

    const row = await raw(
      "SELECT imported_rating_place_id, imported_rating_value, imported_rating_count, imported_rating_fetched_at FROM sellers WHERE slug = 'songbird-seed-co'",
    ).first<{ imported_rating_place_id: string; imported_rating_value: number; imported_rating_count: number; imported_rating_fetched_at: string }>();
    expect(row).toEqual({
      imported_rating_place_id: PLACE_ID,
      imported_rating_value: 4.8,
      imported_rating_count: 51,
      imported_rating_fetched_at: "2026-12-23",
    });

    const detail = await svc.catalog.getSeller("songbird-seed-co");
    expect(detail?.buyerReviews?.sources[0]).toMatchObject({ source: "Google", score: 4.8, reviewCount: 51 });
    expect(detail?.buyerReviews?.quotes).toEqual([
      {
        source: "Google",
        text: "Every packet germinated true to type.",
        author: "Robin Grower",
        authorPhotoUrl: "https://lh3.googleusercontent.com/a/robin",
        rating: 5,
        ratingWord: null,
        reviewDate: "2026-12-01",
        linkUrl: "https://www.google.com/maps/reviews/data=!4m8!1m7!r1",
      },
    ]);
    // Our own rating is untouched by all of this.
    expect(detail?.rating.state).toBe("not_yet_rated");
  });

  it("serves curated DavesGarden rows + quotes, and withholds quotes below the threshold", async () => {
    const floret = await raw("SELECT id FROM sellers WHERE slug = 'floret'").first<{ id: number }>();
    await raw(
      "INSERT INTO seller_review_sources (seller_id, source, percent_positive, positive_count, neutral_count, negative_count, review_count, source_url, checked_date) VALUES (?, 'DavesGarden', 91, 40, 3, 1, 44, 'https://davesgarden.com/products/gwd/c/999/', '2026-12-23')",
      floret?.id,
    ).run();
    await raw(
      "INSERT INTO seller_review_quotes (seller_id, source, excerpt, author, rating_word, review_date, source_url, fetched_date) VALUES (?, 'DavesGarden', 'Seed arrived fresh and germinated evenly.', 'gardener_j', 'Positive', '2025-04-02', 'https://davesgarden.com/products/gwd/comments.php?compid=999', '2026-12-23')",
      floret?.id,
    ).run();
    const svc = createServices(t.db, { now: () => NOW });
    const detail = await svc.catalog.getSeller("floret");
    expect(detail?.buyerReviews?.sources).toEqual([
      {
        source: "DavesGarden",
        score: 91,
        scoreScale: "percentPositive",
        reviewCount: 44,
        positiveCount: 40,
        neutralCount: 3,
        negativeCount: 1,
        sourceUrl: "https://davesgarden.com/products/gwd/c/999/",
        checkedDate: "2026-12-23",
      },
    ]);
    expect(detail?.buyerReviews?.quotes).toHaveLength(1);

    await raw("UPDATE seller_review_sources SET percent_positive = 50 WHERE seller_id = ?", floret?.id).run();
    const below = await svc.catalog.getSeller("floret");
    expect(below?.buyerReviews?.sources).toHaveLength(1);
    expect(below?.buyerReviews?.quotes).toEqual([]);
  });

  it("a seller with no review data serves buyerReviews: null", async () => {
    const svc = createServices(t.db, { now: () => NOW });
    const detail = await svc.catalog.getSeller("select-seeds");
    expect(detail?.buyerReviews).toBeNull();
  });
});
