/**
 * Google Places review refresh (migration 0025; "What buyers say" panel).
 *
 * Weekly cron leg (lib/jobs/scheduled.ts): for every seller carrying a Google place
 * identity, fetch Place Details (New) — aggregate + the current ≤5 most-relevant
 * reviews — write the aggregate back to sellers.imported_rating_* (its single store)
 * and REPLACE the seller's seller_google_review_cache rows with the fresh texts.
 * Google prohibits warehousing Places content: cache rows carry fetched_at, the read
 * path renders only rows ≤ 30 days old, and every run prunes older rows.
 *
 * ENV-GATED: without GOOGLE_PLACES_API_KEY the refresh is a no-op that reports
 * "not_configured". As of 2026-12-23 no key exists in the project's config or either
 * Worker's secrets — creating one needs Dustin's Google Cloud billing account, so
 * this leg ships inert and the panel renders Google score/count from the imported
 * snapshots with no Google quotes until the key lands.
 *
 * Stored place ids from the 2026-11-16 hand import are numeric CIDs, not Places ids.
 * A non-Places-format id is resolved once via Text Search (place name + location)
 * and the canonical place_id is written back; after that, Details calls are direct.
 */
import type { Db } from "@/lib/db/client";
import {
  pruneGoogleReviewCache,
  replaceGoogleReviewCache,
  sellersWithGooglePlace,
  updateImportedRating,
  type GooglePlaceSeller,
} from "@/lib/repositories/google-reviews";
import { GOOGLE_CACHE_MAX_AGE_MS } from "./catalog";

const PLACES_BASE = "https://places.googleapis.com/v1";
const DETAILS_FIELDS = "displayName,rating,userRatingCount,googleMapsUri,reviews";
const FETCH_TIMEOUT_MS = 10_000;

export interface GoogleRefreshReport {
  status: "ok" | "not_configured";
  refreshed: number;
  unresolved: number;
  failed: number;
  prunedBefore: string;
}

interface PlaceReview {
  name?: string;
  rating?: number;
  text?: { text?: string };
  authorAttribution?: { displayName?: string; photoUri?: string };
  publishTime?: string;
  googleMapsUri?: string;
}

interface PlaceDetails {
  rating?: number;
  userRatingCount?: number;
  reviews?: PlaceReview[];
}

interface TextSearchResult {
  places?: { id?: string }[];
}

/** Places ids are opaque tokens (ChIJ… and newer forms); the hand import stored CIDs. */
function looksLikePlaceId(id: string): boolean {
  return !/^\d+$/.test(id) && id.length >= 10;
}

export function createGoogleReviewsService(
  db: Db,
  deps: { apiKey: string | null; fetchFn?: typeof fetch; now?: () => Date },
) {
  const fetchFn = deps.fetchFn ?? fetch;
  const now = deps.now ?? (() => new Date());

  async function placesFetch(path: string, init: RequestInit): Promise<unknown> {
    const res = await fetchFn(`${PLACES_BASE}${path}`, {
      ...init,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": deps.apiKey as string,
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) throw new Error(`Places ${path} → HTTP ${res.status}`);
    return res.json();
  }

  /** Resolve a stored CID to the canonical place_id via one Text Search call. */
  async function resolvePlaceId(s: GooglePlaceSeller): Promise<string | null> {
    const query = [s.placeName, s.location].filter(Boolean).join(" ");
    const out = (await placesFetch("/places:searchText", {
      method: "POST",
      headers: { "X-Goog-FieldMask": "places.id" },
      body: JSON.stringify({ textQuery: query, maxResultCount: 1 }),
    })) as TextSearchResult;
    return out.places?.[0]?.id ?? null;
  }

  async function refreshSeller(s: GooglePlaceSeller, fetchedAt: Date): Promise<"refreshed" | "unresolved"> {
    let placeId = s.placeId;
    if (!looksLikePlaceId(placeId)) {
      const resolved = await resolvePlaceId(s);
      if (!resolved) return "unresolved";
      placeId = resolved;
    }
    const details = (await placesFetch(`/places/${encodeURIComponent(placeId)}`, {
      method: "GET",
      headers: { "X-Goog-FieldMask": DETAILS_FIELDS },
    })) as PlaceDetails;
    if (typeof details.rating !== "number" || typeof details.userRatingCount !== "number") return "unresolved";
    await updateImportedRating(db, s.id, {
      placeId,
      rating: details.rating,
      reviewCount: details.userRatingCount,
      fetchedDate: fetchedAt.toISOString().slice(0, 10),
    });
    const fetchedIso = fetchedAt.toISOString();
    await replaceGoogleReviewCache(
      db,
      s.id,
      (details.reviews ?? [])
        .filter((r) => r.name && r.text?.text && r.authorAttribution?.displayName && r.publishTime && r.googleMapsUri)
        .map((r) => ({
          reviewName: r.name as string,
          authorName: r.authorAttribution?.displayName as string,
          authorPhotoUrl: r.authorAttribution?.photoUri ?? null,
          rating: typeof r.rating === "number" ? Math.round(r.rating) : 5,
          text: r.text?.text as string,
          publishTime: r.publishTime as string,
          googleMapsUri: r.googleMapsUri as string,
          fetchedAt: fetchedIso,
        })),
    );
    return "refreshed";
  }

  return {
    /**
     * One refresh pass over every seller with a Google place identity. A seller's
     * failure never aborts the pass (counted, logged by the caller). Always prunes
     * stale cache rows, key or no key.
     */
    async refresh(): Promise<GoogleRefreshReport> {
      const started = now();
      const cutoff = new Date(started.getTime() - GOOGLE_CACHE_MAX_AGE_MS).toISOString();
      await pruneGoogleReviewCache(db, cutoff);
      if (!deps.apiKey) return { status: "not_configured", refreshed: 0, unresolved: 0, failed: 0, prunedBefore: cutoff };
      let refreshed = 0;
      let unresolved = 0;
      let failed = 0;
      for (const s of await sellersWithGooglePlace(db)) {
        try {
          const outcome = await refreshSeller(s, started);
          if (outcome === "refreshed") refreshed += 1;
          else unresolved += 1;
        } catch (err) {
          failed += 1;
          console.error("google reviews refresh failed for seller", s.id, err);
        }
      }
      return { status: "ok", refreshed, unresolved, failed, prunedBefore: cutoff };
    },
  };
}
