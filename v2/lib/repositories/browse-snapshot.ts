/**
 * Browse snapshot reads (Performance Slice 1): the two aggregate queries the
 * snapshot builder needs beyond the paginated service lists — the
 * small-farm side table and the published-listing count. Both reuse the
 * catalog read predicates so they can never drift from the walked filters.
 */
import { and, asc, count, eq } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { listings, sellers, varieties } from "@/lib/db/schema";
import { activeVariety, visibleListing } from "./catalog-read";

/**
 * Slugs of active varieties with ≥1 visible listing from a Small-farm-badged
 * seller — the same predicate as the varieties smallFarmOnly filter
 * (catalog-read varietyWhere), as the side table the read-side filter needs.
 */
export async function smallFarmVarietySlugs(db: Db): Promise<string[]> {
  const rows = await db
    .selectDistinct({ slug: varieties.slug })
    .from(varieties)
    .innerJoin(listings, eq(listings.varietyId, varieties.id))
    .innerJoin(sellers, eq(sellers.id, listings.sellerId))
    .where(and(activeVariety, visibleListing, eq(sellers.isSmallFarm, true)))
    .orderBy(asc(varieties.slug));
  return rows.map((r) => r.slug);
}

/** Published listings over visible sellers and active varieties (the sync snapshot's listing set). */
export async function publicListingCount(db: Db): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(listings)
    .innerJoin(sellers, eq(sellers.id, listings.sellerId))
    .innerJoin(varieties, eq(varieties.id, listings.varietyId))
    .where(and(visibleListing, activeVariety));
  return row?.n ?? 0;
}
