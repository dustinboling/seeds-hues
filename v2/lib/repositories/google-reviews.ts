/**
 * Google reviews refresh data access (migration 0025): the sellers carrying a Google
 * place identity, the imported-aggregate write-back, and the review-text cache.
 * Written for lib/services/google-reviews.ts only — the public read path reads the
 * cache through repositories/catalog-read.ts.
 */
import { and, eq, isNotNull, isNull, lt } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { sellerGoogleReviewCache, sellers } from "@/lib/db/schema";

export interface GooglePlaceSeller {
  id: number;
  placeId: string;
  placeName: string;
  location: string | null;
}

/** Every live seller with a stored Google place identity (the refresh's work list). */
export async function sellersWithGooglePlace(db: Db): Promise<GooglePlaceSeller[]> {
  const rows = await db
    .select({
      id: sellers.id,
      placeId: sellers.importedRatingPlaceId,
      placeName: sellers.importedRatingPlaceName,
      location: sellers.location,
    })
    .from(sellers)
    .where(and(isNotNull(sellers.importedRatingPlaceId), isNotNull(sellers.importedRatingPlaceName), isNull(sellers.deletedAt)))
    .orderBy(sellers.id);
  return rows.filter((r): r is GooglePlaceSeller => r.placeId !== null && r.placeName !== null);
}

/**
 * Write a fresh Place Details aggregate back to the imported-rating columns (their
 * single store). `placeId` is the canonical Places id when the refresh resolved one;
 * pass the stored id unchanged otherwise.
 */
export async function updateImportedRating(
  db: Db,
  sellerId: number,
  v: { placeId: string; rating: number; reviewCount: number; fetchedDate: string },
): Promise<void> {
  await db
    .update(sellers)
    .set({
      importedRatingSource: "Google",
      importedRatingPlaceId: v.placeId,
      importedRatingValue: v.rating,
      importedRatingCount: v.reviewCount,
      importedRatingFetchedAt: v.fetchedDate,
    })
    .where(eq(sellers.id, sellerId));
}

export interface GoogleReviewCacheWrite {
  reviewName: string;
  authorName: string;
  authorPhotoUrl: string | null;
  rating: number;
  text: string;
  publishTime: string;
  googleMapsUri: string;
  fetchedAt: string;
}

/**
 * Replace one seller's cached review texts with the fresh set (Places returns the
 * current most-relevant ≤5; a review that drops out of the response leaves the cache —
 * it is a cache, not an archive).
 */
export async function replaceGoogleReviewCache(db: Db, sellerId: number, rows: GoogleReviewCacheWrite[]): Promise<void> {
  await db.delete(sellerGoogleReviewCache).where(eq(sellerGoogleReviewCache.sellerId, sellerId));
  if (rows.length === 0) return;
  await db.insert(sellerGoogleReviewCache).values(rows.map((r) => ({ sellerId, ...r })));
}

/** Prune cache rows older than the cutoff ISO timestamp (Google's no-warehousing rule). */
export async function pruneGoogleReviewCache(db: Db, cutoffIso: string): Promise<void> {
  await db.delete(sellerGoogleReviewCache).where(lt(sellerGoogleReviewCache.fetchedAt, cutoffIso));
}
