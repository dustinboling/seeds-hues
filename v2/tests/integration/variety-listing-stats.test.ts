/**
 * Migration 0023 (performance Slice 3): the trigger-maintained
 * variety_listing_stats table behind catalog-read's "ls" alias. The rest of
 * the suite proves read parity on the seeded catalog (every summary/count
 * query now reads the table); this suite proves the MAINTENANCE: listing
 * soft-deletes, availability flips, and seller-visibility flips move the
 * aggregates exactly as the old grouped subquery would have computed them,
 * with no read-path recompute involved.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, isNull } from "drizzle-orm";
import { createTestD1, type TestD1 } from "../helpers/d1";
import { listVarietySummaryRows } from "@/lib/repositories/catalog-read";
import { listings, sellers } from "@/lib/db/schema";

let t: TestD1;

beforeAll(async () => {
  t = await createTestD1();
});

afterAll(async () => {
  await t.dispose();
});

async function statsFor(varietyId: number) {
  const { rows } = await listVarietySummaryRows(t.db, { ids: [varietyId] }, "name", { offset: 0, limit: 1 });
  const row = rows[0];
  return {
    listingCount: row?.listingCount ?? 0,
    sellerCount: row?.sellerCount ?? 0,
    inStockCount: row?.inStockCount ?? 0,
  };
}

describe("variety_listing_stats trigger maintenance", () => {
  it("tracks listing soft-delete/restore, availability flips, and seller visibility flips", async () => {
    // A visible listing on an active variety from a visible seller.
    const [listing] = await t.db
      .select({ id: listings.id, varietyId: listings.varietyId, sellerId: listings.sellerId, availability: listings.availability })
      .from(listings)
      .innerJoin(sellers, eq(sellers.id, listings.sellerId))
      .where(
        and(
          eq(listings.status, "active"),
          isNull(listings.deletedAt),
          eq(sellers.status, "active"),
          eq(sellers.eligibility, "approved"),
          isNull(sellers.deletedAt),
        ),
      )
      .limit(1);
    expect(listing, "seed catalog has a visible listing").toBeDefined();
    const { varietyId, sellerId } = listing!;

    const before = await statsFor(varietyId);
    expect(before.listingCount).toBeGreaterThan(0);
    expect(before.sellerCount).toBeGreaterThan(0);

    // Soft-delete the listing: the variety loses exactly one listing.
    await t.db.update(listings).set({ deletedAt: "2026-12-20T00:00:00.000Z" }).where(eq(listings.id, listing!.id));
    const afterDelete = await statsFor(varietyId);
    expect(afterDelete.listingCount).toBe(before.listingCount - 1);

    // Restore it, and flip availability: in-stock count follows.
    const wasInStock = listing!.availability === "in_stock";
    await t.db
      .update(listings)
      .set({ deletedAt: null, availability: wasInStock ? "sold_out" : "in_stock" })
      .where(eq(listings.id, listing!.id));
    const afterFlip = await statsFor(varietyId);
    expect(afterFlip.listingCount).toBe(before.listingCount);
    expect(afterFlip.inStockCount).toBe(before.inStockCount + (wasInStock ? -1 : 1));

    // Seller loses eligibility: every one of its listings leaves the stats.
    await t.db.update(sellers).set({ eligibility: "candidate" }).where(eq(sellers.id, sellerId));
    const afterSellerFlip = await statsFor(varietyId);
    expect(afterSellerFlip.listingCount).toBeLessThan(afterFlip.listingCount);
    expect(afterSellerFlip.sellerCount).toBe(afterFlip.sellerCount - 1);

    // Restore: the aggregates return to the flipped-availability state.
    await t.db.update(sellers).set({ eligibility: "approved" }).where(eq(sellers.id, sellerId));
    const restored = await statsFor(varietyId);
    expect(restored).toEqual(afterFlip);
  });
});
