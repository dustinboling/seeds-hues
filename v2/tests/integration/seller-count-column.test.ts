/**
 * Denormalised sellers.visible_variety_count (migration 0022, O4, 2026-12-10): the column
 * must equal the live correlated count for EVERY seller in the fixture (including 0-listing
 * and removed sellers), the four sellers_vvc_* triggers must keep it current across every
 * listings/varieties write path, bulk import inside a transaction must not break it, and
 * the column-based sellerRow must read ~2 rows.
 *
 * The oracle is raw SQL spelling the correlated expression independently of the
 * implementation; every mutation step re-compares the WHOLE sellers table against it.
 *
 * Non-vacuity: fails on pre-build code — the column, backfill and triggers do not exist
 * there (migration 0022 is what createTestD1 applies; every oracle comparison fails).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestD1, type TestD1 } from "../helpers/d1";
import { atomic } from "@/lib/repositories/atomic";
import { sellerRow, sellerRowQuery } from "@/lib/repositories/catalog-read";
import { insertOps } from "@/lib/repositories/catalog-write";
import { listings } from "@/lib/db/schema";

/** The live correlated count for one seller (the oracle — independent raw SQL). */
async function liveCount(t: TestD1, sellerId: number): Promise<number> {
  const row = await t.env.DB.prepare(
    `SELECT count(DISTINCT l.variety_id) AS n FROM listings l
     INNER JOIN varieties v ON v.id = l.variety_id
     WHERE l.seller_id = ? AND l.status IN ('active','published') AND l.deleted_at IS NULL
       AND v.status = 'active' AND v.deleted_at IS NULL`,
  )
    .bind(sellerId)
    .first<{ n: number }>();
  return row?.n ?? -1;
}

/** The column must equal the oracle for EVERY seller (visible or not). */
async function expectColumnEqualsLiveEverywhere(t: TestD1): Promise<void> {
  const sellers = (await t.env.DB.prepare("SELECT id, slug, visible_variety_count AS c FROM sellers ORDER BY slug").all<{
    id: number;
    slug: string;
    c: number;
  }>()).results;
  expect(sellers.length).toBe(25);
  for (const s of sellers) {
    expect(s.c, `${s.slug}: column`).toBe(await liveCount(t, s.id));
  }
}

let t: TestD1;
let scratchSellerId = 0;
let otherSellerId = 0;
let sourceId = 0;
let varietyIds: number[] = [];

beforeAll(async () => {
  t = await createTestD1();
  scratchSellerId = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'american-meadows'").first<{ id: number }>())!.id;
  otherSellerId = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'floret'").first<{ id: number }>())!.id;
  sourceId = (await t.env.DB.prepare("SELECT id FROM sources LIMIT 1").first<{ id: number }>())!.id;
  varietyIds = (
    await t.env.DB.prepare("SELECT id FROM varieties WHERE status = 'active' AND deleted_at IS NULL ORDER BY id").all<{ id: number }>()
  ).results.map((r) => r.id);
  expect(varietyIds.length).toBeGreaterThanOrEqual(210);
}, 180_000);
afterAll(async () => {
  await t?.dispose();
});

const scratchUrl = (n: number | string) => `https://o4-scratch.example.test/${n}`;
async function insertListing(varietyId: number, sellerId: number, url: string, status = "active", deletedAt: string | null = null): Promise<number> {
  const res = await t.env.DB.prepare(
    `INSERT INTO listings (variety_id, seller_id, source_id, product_url, variant_key, status, availability, match_method, confidence, deleted_at,
      first_seen_at, last_checked_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, '', ?, 'in_stock', 'human', 1, ?, '2026-11-15', '2026-11-15', '2026-11-15T00:00:00Z', '2026-11-15T00:00:00Z')`,
  )
    .bind(varietyId, sellerId, sourceId, url, status, deletedAt)
    .run();
  if (!res.success) throw new Error("scratch INSERT failed");
  return Number(res.meta.last_row_id);
}

describe("visible_variety_count column (O4)", () => {
  it("migration backfill: the column equals the live correlated count for every seller", async () => {
    await expectColumnEqualsLiveEverywhere(t);
    // Discriminating power: the scratch seller sits at 0 with no listings, while at least
    // one seller has a positive count (an all-zero fixture would prove nothing).
    expect(await liveCount(t, scratchSellerId)).toBe(0);
    expect(
      (await t.env.DB.prepare("SELECT count(*) n FROM listings WHERE seller_id = ?").bind(scratchSellerId).first<{ n: number }>())!.n,
    ).toBe(0);
    const max = (await t.env.DB.prepare("SELECT max(visible_variety_count) m FROM sellers").first<{ m: number }>())!.m;
    expect(max).toBeGreaterThan(0);
    // The read path serves the column: every visible sellerRow agrees with the oracle.
    const slugs = (await t.env.DB.prepare("SELECT slug FROM sellers ORDER BY slug").all<{ slug: string }>()).results.map((r) => r.slug);
    let visible = 0;
    for (const slug of slugs) {
      const row = await sellerRow(t.db, slug);
      if (!row) continue;
      visible += 1;
      const id = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = ?").bind(slug).first<{ id: number }>())!.id;
      expect(row.varietyCount, slug).toBe(await liveCount(t, id));
    }
    expect(visible).toBeGreaterThan(0);
  });

  it("the count is seller-visibility-blind (removed/inactive sellers keep their counts)", async () => {
    // The correlated expression never referenced the seller's own visibility columns, and
    // neither does the column — patch visibility around an oracle comparison.
    const before = (await t.env.DB.prepare(
      "SELECT eligibility, status, listing_policy AS listingPolicy, deleted_at AS deletedAt FROM sellers WHERE slug = 'floret'",
    ).first<{ eligibility: string; status: string; listingPolicy: string; deletedAt: string | null }>())!;
    for (const patch of [
      "listing_policy = 'removed'",
      "status = 'inactive'",
      "eligibility = 'candidate'",
      "deleted_at = '2026-12-10T00:00:00Z'",
    ]) {
      await t.env.DB.prepare(`UPDATE sellers SET ${patch} WHERE slug = 'floret'`).run();
      try {
        await expectColumnEqualsLiveEverywhere(t);
      } finally {
        await t.env.DB.prepare("UPDATE sellers SET eligibility = ?, status = ?, listing_policy = ?, deleted_at = ? WHERE slug = 'floret'")
          .bind(before.eligibility, before.status, before.listingPolicy, before.deletedAt)
          .run();
      }
    }
    await expectColumnEqualsLiveEverywhere(t);
  });

  it("triggers keep the column current across every listings/varieties write path", async () => {
    const [v1, v2, v3, v4] = varietyIds;
    const column = async (id: number) =>
      (await t.env.DB.prepare("SELECT visible_variety_count c FROM sellers WHERE id = ?").bind(id).first<{ c: number }>())!.c;
    const otherBefore = await column(otherSellerId);

    // INSERT: visible listings count (distinct varieties), invisible ones do not.
    const l1 = await insertListing(v1!, scratchSellerId, scratchUrl(1));
    expect(await column(scratchSellerId)).toBe(1);
    await expectColumnEqualsLiveEverywhere(t);
    const l2 = await insertListing(v1!, scratchSellerId, scratchUrl(2));
    expect(await column(scratchSellerId)).toBe(1); // same variety twice: still 1
    const l3 = await insertListing(v2!, scratchSellerId, scratchUrl(3));
    expect(await column(scratchSellerId)).toBe(2);
    const l4 = await insertListing(v3!, scratchSellerId, scratchUrl(4), "inactive");
    const l5 = await insertListing(v4!, scratchSellerId, scratchUrl(5), "active", "2026-12-10T00:00:00Z");
    expect(await column(scratchSellerId)).toBe(2);
    await expectColumnEqualsLiveEverywhere(t);

    // UPDATE listings: status flips, seller moves, variety moves, deleted_at set/clear.
    await t.env.DB.prepare("UPDATE listings SET status = 'inactive' WHERE id IN (?, ?)").bind(l1, l2).run();
    expect(await column(scratchSellerId)).toBe(1); // v1 gone, v2 remains
    await expectColumnEqualsLiveEverywhere(t);
    await t.env.DB.prepare("UPDATE listings SET status = 'active' WHERE id = ?").bind(l1).run();
    expect(await column(scratchSellerId)).toBe(2);
    await t.env.DB.prepare("UPDATE listings SET seller_id = ? WHERE id = ?").bind(otherSellerId, l3).run();
    expect(await column(scratchSellerId)).toBe(1);
    await expectColumnEqualsLiveEverywhere(t); // other's side verified by the oracle
    await t.env.DB.prepare("UPDATE listings SET variety_id = ? WHERE id = ?").bind(v1, l3).run();
    await expectColumnEqualsLiveEverywhere(t);
    await t.env.DB.prepare("UPDATE listings SET deleted_at = '2026-12-10T00:00:00Z' WHERE id = ?").bind(l3).run();
    await expectColumnEqualsLiveEverywhere(t);
    await t.env.DB.prepare("UPDATE listings SET deleted_at = NULL WHERE id = ?").bind(l3).run();
    await expectColumnEqualsLiveEverywhere(t);
    // Same-value and off-expression updates: the recompute is idempotent and harmless.
    await t.env.DB.prepare("UPDATE listings SET status = 'active' WHERE id = ?").bind(l1).run();
    await t.env.DB.prepare("UPDATE listings SET availability = 'sold_out' WHERE id = ?").bind(l1).run();
    expect(await column(scratchSellerId)).toBe(1);
    await expectColumnEqualsLiveEverywhere(t);

    // DELETE: removing listings drops the count back.
    for (const id of [l1, l2, l4, l5]) await t.env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(id).run();
    expect(await column(scratchSellerId)).toBe(0);
    await t.env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(l3).run();
    expect(await column(otherSellerId)).toBe(otherBefore);
    await expectColumnEqualsLiveEverywhere(t);

    // UPDATE varieties: flipping a listed variety drops every seller holding it.
    const multi =
      (await t.env.DB.prepare(
        `SELECT l.variety_id id FROM listings l INNER JOIN varieties v ON v.id = l.variety_id
         WHERE l.status IN ('active','published') AND l.deleted_at IS NULL AND v.status = 'active' AND v.deleted_at IS NULL
         GROUP BY l.variety_id HAVING count(DISTINCT l.seller_id) > 1 LIMIT 1`,
      ).first<{ id: number }>()) ??
      (await t.env.DB.prepare(
        `SELECT l.variety_id id FROM listings l INNER JOIN varieties v ON v.id = l.variety_id
         WHERE l.status IN ('active','published') AND l.deleted_at IS NULL AND v.status = 'active' AND v.deleted_at IS NULL
         LIMIT 1`,
      ).first<{ id: number }>());
    const w = multi!.id;
    await t.env.DB.prepare("UPDATE varieties SET status = 'discontinued' WHERE id = ?").bind(w).run();
    await expectColumnEqualsLiveEverywhere(t);
    await t.env.DB.prepare("UPDATE varieties SET status = 'active' WHERE id = ?").bind(w).run();
    await expectColumnEqualsLiveEverywhere(t);
    await t.env.DB.prepare("UPDATE varieties SET deleted_at = '2026-12-10T00:00:00Z' WHERE id = ?").bind(w).run();
    await expectColumnEqualsLiveEverywhere(t);
    await t.env.DB.prepare("UPDATE varieties SET deleted_at = NULL WHERE id = ?").bind(w).run();
    await expectColumnEqualsLiveEverywhere(t);
  });

  it("bulk import in one transaction keeps every count correct (import path)", async () => {
    // The import path's own shape: chunked multi-row INSERTs through insertOps inside one
    // atomic() transaction (createTestD1's importCatalog already proved the full import —
    // this pins a 200-row bulk write on top of it with no trigger error).
    const sellerIds = (
      await t.env.DB.prepare("SELECT id FROM sellers WHERE slug IN ('floret','hudson-valley-seed-co','dawn-creek-farm','wild-west-seed','select-seeds')")
        .all<{ id: number }>()
    ).results.map((r) => r.id);
    expect(sellerIds).toHaveLength(5);
    const bulkVarieties = varietyIds.slice(4, 204);
    expect(bulkVarieties).toHaveLength(200);
    const rows = bulkVarieties.map((varietyId, i) => ({
      varietyId,
      sellerId: sellerIds[i % sellerIds.length]!,
      sourceId,
      productUrl: `https://o4-bulk.example.test/${i}`,
      status: "active" as const,
      availability: (i % 2 === 0 ? "in_stock" : "sold_out") as "in_stock" | "sold_out",
    }));
    await atomic(t.db, insertOps(t.db, listings, rows));
    await expectColumnEqualsLiveEverywhere(t);
  });

  it("the column-based sellerRow reads ~2 rows (the strict 2x bar)", async () => {
    const res = await t.env.DB.prepare(sellerRowQuery(t.db, "songbird-seed-co").toSQL().sql)
      .bind(...sellerRowQuery(t.db, "songbird-seed-co").toSQL().params)
      .all();
    const n = res.meta.rows_read;
    if (typeof n !== "number") {
      console.warn("D1 meta.rows_read unsupported by this harness; skipping rows-read assertions");
      return;
    }
    console.log(`column sellerRow rows_read for songbird-seed-co: ${n}`);
    expect(n).toBeLessThanOrEqual(2);
  });
});
