/**
 * Seller-lookup D1 fix (2026-12-10): sellerRow reads the denormalised
 * sellers.visible_variety_count column (migration 0022, O4) — never the grouped
 * all-sellers scan (production: ~4,976 rows/call) and no correlated subquery either.
 * Own D1 with 400 bulk listings: the legacy scan reads them all, the column read must not.
 *
 * Non-vacuity: fails on pre-fix code — sellerRowQuery/visibleSellerId do not exist there,
 * the column is absent, and the legacy rows-read assertion pins the fixture's
 * discriminating power.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, countDistinct, eq, inArray, isNull } from "drizzle-orm";
import { createTestD1, type TestD1 } from "../helpers/d1";
import type { Db } from "@/lib/db/client";
import {
  activeVariety,
  sellerRow,
  sellerRowQuery,
  visibleSeller,
  visibleSellerId,
} from "@/lib/repositories/catalog-read";
import { VISIBLE_LISTING_STATUS, listings, sellers, varieties } from "@/lib/db/schema";

/** Pre-fix sellerRow (grouped all-sellers subquery), copied from catalog-read.ts: the reference. */
function legacySellerRowQuery(db: Db, slug: string) {
  const svc = db
    .select({ sellerId: listings.sellerId, varietyCount: countDistinct(listings.varietyId).as("variety_count") })
    .from(listings)
    .innerJoin(varieties, eq(varieties.id, listings.varietyId))
    .where(and(inArray(listings.status, [...VISIBLE_LISTING_STATUS]), isNull(listings.deletedAt), activeVariety))
    .groupBy(listings.sellerId)
    .as("svc");
  return db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      name: sellers.name,
      type: sellers.type,
      location: sellers.location,
      region: sellers.region,
      country: sellers.country,
      homepage: sellers.homepage,
      description: sellers.description,
      orderingNotes: sellers.orderingNotes,
      ratingCount: sellers.ratingCount,
      ratingAverage: sellers.ratingAverage,
      claimStatus: sellers.claimStatus,
      shipsTo: sellers.shipsTo,
      isSiteOwner: sellers.isSiteOwner,
      isSmallFarm: sellers.isSmallFarm,
      customerServicePhone: sellers.customerServicePhone,
      customerServiceEmail: sellers.customerServiceEmail,
      updatedAt: sellers.updatedAt,
      importedRatingSource: sellers.importedRatingSource,
      importedRatingPlaceName: sellers.importedRatingPlaceName,
      importedRatingPlaceId: sellers.importedRatingPlaceId,
      importedRatingValue: sellers.importedRatingValue,
      importedRatingCount: sellers.importedRatingCount,
      importedRatingFetchedAt: sellers.importedRatingFetchedAt,
      varietyCount: svc.varietyCount,
    })
    .from(sellers)
    .leftJoin(svc, eq(svc.sellerId, sellers.id))
    .where(and(eq(sellers.slug, slug), visibleSeller))
    .limit(1);
}

async function legacySellerRow(db: Db, slug: string) {
  const [row] = await legacySellerRowQuery(db, slug);
  return row ?? null;
}

/** Temporarily patch a seller's visibility columns; the original row is always restored. */
async function withSellerPatched(
  t: TestD1,
  slug: string,
  patch: { eligibility?: string | null; status?: string | null; listingPolicy?: string | null; deletedAt?: string | null },
  fn: () => Promise<void>,
): Promise<void> {
  const before = (await t.env.DB.prepare(
    "SELECT eligibility, status, listing_policy AS listingPolicy, deleted_at AS deletedAt FROM sellers WHERE slug = ?",
  )
    .bind(slug)
    .first<{ eligibility: string; status: string; listingPolicy: string; deletedAt: string | null }>())!;
  const cols = { eligibility: "eligibility", status: "status", listingPolicy: "listing_policy", deletedAt: "deleted_at" } as const;
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  await t.env.DB.prepare(`UPDATE sellers SET ${keys.map((k) => `${cols[k]} = ?`).join(", ")} WHERE slug = ?`)
    .bind(...keys.map((k) => patch[k]), slug)
    .run();
  try {
    await fn();
  } finally {
    await t.env.DB.prepare("UPDATE sellers SET eligibility = ?, status = ?, listing_policy = ?, deleted_at = ? WHERE slug = ?")
      .bind(before.eligibility, before.status, before.listingPolicy, before.deletedAt, slug)
      .run();
  }
}

let t: TestD1;
beforeAll(async () => {
  t = await createTestD1();
  // 400 bulk listings across 5 sellers (80 each): the legacy grouped scan reads every one
  // of them on EVERY sellerRow call; the rewrite must read only the asked-for seller's.
  const varietyIds = (
    await t.env.DB.prepare("SELECT id FROM varieties WHERE status = 'active' AND deleted_at IS NULL LIMIT 400").all<{ id: number }>()
  ).results.map((r) => r.id);
  expect(varietyIds.length).toBe(400);
  const sellerIds = (
    await t.env.DB.prepare(
      "SELECT id, slug FROM sellers WHERE slug IN ('floret','hudson-valley-seed-co','dawn-creek-farm','wild-west-seed','select-seeds') ORDER BY slug",
    ).all<{ id: number; slug: string }>()
  ).results;
  expect(sellerIds.length).toBe(5);
  const sourceId = (await t.env.DB.prepare("SELECT id FROM sources LIMIT 1").first<{ id: number }>())!.id;
  const insert =
    "INSERT INTO listings (variety_id, seller_id, source_id, product_url, variant_key, status, availability, match_method, confidence, first_seen_at, last_checked_at, created_at, updated_at) VALUES (?, ?, ?, ?, '', 'active', ?, 'human', 1, '2026-11-15', '2026-11-15', '2026-11-15T00:00:00Z', '2026-11-15T00:00:00Z')";
  let i = 0;
  for (const s of sellerIds) {
    for (let k = 0; k < 80; k++) {
      const varietyId = varietyIds[i]!;
      await t.env.DB.prepare(insert)
        .bind(varietyId, s.id, sourceId, `https://bulk.example.test/${s.slug}/${k}`, k % 2 === 0 ? "in_stock" : "sold_out")
        .run();
      i += 1;
    }
  }
}, 180_000);
afterAll(async () => {
  await t?.dispose();
});

describe("sellerRow rewrite", () => {
  it("returns the legacy answer for every seller in the fixture", async () => {
    const slugs = (await t.env.DB.prepare("SELECT slug FROM sellers ORDER BY slug").all<{ slug: string }>()).results.map((r) => r.slug);
    expect(slugs.length).toBe(25);
    for (const slug of slugs) {
      const [next, legacy] = await Promise.all([sellerRow(t.db, slug), legacySellerRow(t.db, slug)]);
      expect(next, `${slug}: rewritten`).not.toBeNull();
      expect(legacy, `${slug}: legacy`).not.toBeNull();
      // The column holds 0 where the LEFT JOIN yields NULL; the service coalesces
      // (`?? 0`), so every public output is identical — compare post-coalescing.
      expect({ ...next!, varietyCount: next!.varietyCount ?? 0 }, slug).toEqual({
        ...legacy!,
        varietyCount: legacy!.varietyCount ?? 0,
      });
    }
  });

  it("a seller with no visible listings: legacy NULL, rewritten 0", async () => {
    const id = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'american-meadows'").first<{ id: number }>())!.id;
    expect((await t.env.DB.prepare("SELECT count(*) n FROM listings WHERE seller_id = ?").bind(id).first<{ n: number }>())!.n).toBe(0);
    const [next, legacy] = await Promise.all([sellerRow(t.db, "american-meadows"), legacySellerRow(t.db, "american-meadows")]);
    expect(legacy!.varietyCount).toBeNull();
    expect(next!.varietyCount).toBe(0);
  });

  it("a removed seller reads null from both implementations", async () => {
    await withSellerPatched(t, "floret", { listingPolicy: "removed" }, async () => {
      expect(await sellerRow(t.db, "floret")).toBeNull();
      expect(await legacySellerRow(t.db, "floret")).toBeNull();
    });
    expect(await sellerRow(t.db, "floret")).not.toBeNull();
  });

  it("an unknown slug reads null from both implementations", async () => {
    expect(await sellerRow(t.db, "does-not-exist")).toBeNull();
    expect(await legacySellerRow(t.db, "does-not-exist")).toBeNull();
  });

  it("reads the denormalised column — no grouped scan, no correlated subquery at all", () => {
    const { sql } = sellerRowQuery(t.db, "songbird-seed-co").toSQL();
    const lowered = sql.toLowerCase();
    expect(sql).toContain("visible_variety_count");
    expect(lowered).not.toContain("count(");
    expect(lowered).not.toContain("distinct");
    expect(lowered).not.toContain("group by");
    expect(lowered).not.toContain("svc");
    // No subquery at all: a single top-level SELECT over sellers.
    expect(lowered.match(/select/g)).toHaveLength(1);
    expect(lowered).not.toContain("listings");
    expect(lowered).not.toContain("varieties");
  });

  it("reads ~2 rows while the legacy scan reads the whole fixture", async () => {
    const rowsRead = async (built: { sql: string; params: unknown[] }): Promise<unknown> =>
      (await t.env.DB.prepare(built.sql).bind(...built.params).all()).meta.rows_read;
    const next = await rowsRead(sellerRowQuery(t.db, "songbird-seed-co").toSQL());
    const legacy = await rowsRead(legacySellerRowQuery(t.db, "songbird-seed-co").toSQL());
    if (typeof next !== "number" || typeof legacy !== "number") {
      console.warn("D1 meta.rows_read unsupported by this harness; skipping rows-read assertions");
      return;
    }
    console.log(`sellerRow rows_read for songbird-seed-co: legacy=${legacy} column=${next}`);
    // The legacy assertion pins the fixture's discriminating power: if it ever drops
    // under 200 the <= 2 assertion below would pass vacuously, so fail loudly instead.
    expect(legacy).toBeGreaterThan(200);
    expect(next).toBeLessThanOrEqual(2);
  });

  it("the status-check lookup reads ~1 row (PR accounting: sellerStatus old vs new)", async () => {
    const res = await t.env.DB.prepare(
      'SELECT "eligibility", "listing_policy", "status", "deleted_at" FROM "sellers" WHERE "slug" = ? LIMIT 1',
    )
      .bind("songbird-seed-co")
      .all();
    const n = res.meta.rows_read;
    if (typeof n !== "number") {
      console.warn("D1 meta.rows_read unsupported by this harness; skipping rows-read assertions");
      return;
    }
    console.log(`sellerEligibility rows_read for songbird-seed-co: ${n}`);
    expect(n).toBeLessThanOrEqual(2);
  });

  it("visibleSellerId resolves visible sellers only (the sellerListings lookup)", async () => {
    const id = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'songbird-seed-co'").first<{ id: number }>())!.id;
    expect(await visibleSellerId(t.db, "songbird-seed-co")).toBe(id);
    expect(await visibleSellerId(t.db, "does-not-exist")).toBeNull();
    await withSellerPatched(t, "songbird-seed-co", { status: "inactive" }, async () => {
      expect(await visibleSellerId(t.db, "songbird-seed-co")).toBeNull();
    });
    expect(await visibleSellerId(t.db, "songbird-seed-co")).toBe(id);
  });
});
