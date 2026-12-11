/**
 * Denormalised visible-variety count (migration 0022, O4 — Dustin 2026-12-10):
 * sellers.visible_variety_count is backfilled by the migration and kept current
 * by its four triggers with exactly the count the old correlated subquery
 * computed. sellerRow reads the column (~2 rows) with an identical shape.
 *
 * The oracle is the live correlated count, recomputed per seller from listings
 * + varieties: every test below asserts column == live for EVERY seller row,
 * including 0-listing sellers (american-meadows) and removed sellers.
 *
 * Migration 0022 is PREPARED ONLY: this suite runs it against throwaway local
 * D1s (the harness's db:setup path) — never against any remote database.
 *
 * Non-vacuity: fails on pre-amendment code — the column and triggers do not
 * exist there, so the migration-shape assertions and every column read fail.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestD1, type TestD1 } from "../helpers/d1";
import { listings } from "@/lib/db/schema";
import { atomic } from "@/lib/repositories/atomic";
import { sellerRow, sellerRowQuery } from "@/lib/repositories/catalog-read";

let t: TestD1;
beforeAll(async () => {
  t = await createTestD1();
}, 180_000);
afterAll(async () => {
  await t?.dispose();
});

const LIVE_COUNT = `SELECT count(DISTINCT l.variety_id) AS n
  FROM listings AS l
  INNER JOIN varieties AS v ON v.id = l.variety_id
  WHERE l.seller_id = ? AND l.status IN ('active', 'published') AND l.deleted_at IS NULL
    AND v.status = 'active' AND v.deleted_at IS NULL`;

/** The live correlated count for one seller (the oracle). */
async function liveCount(sellerId: number): Promise<number> {
  return (await t.env.DB.prepare(LIVE_COUNT).bind(sellerId).first<{ n: number }>())!.n;
}

/** Assert column == live correlated count for EVERY seller row. */
async function expectAllMatch(context: string): Promise<void> {
  const sellers = (await t.env.DB.prepare("SELECT id, slug, visible_variety_count AS c FROM sellers ORDER BY slug").all<{ id: number; slug: string; c: number }>()).results;
  expect(sellers.length, `${context}: fixture seller count`).toBe(25);
  for (const s of sellers) {
    expect(s.c, `${context}: column for ${s.slug}`).toBe(await liveCount(s.id));
  }
}

async function sellerId(slug: string): Promise<number> {
  return (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = ?").bind(slug).first<{ id: number }>())!.id;
}

async function columnOf(slug: string): Promise<number> {
  return (await t.env.DB.prepare("SELECT visible_variety_count AS c FROM sellers WHERE slug = ?").bind(slug).first<{ c: number }>())!.c;
}

const INSERT_LISTING =
  "INSERT INTO listings (variety_id, seller_id, source_id, product_url, variant_key, status, availability, match_method, confidence, first_seen_at, last_checked_at, created_at, updated_at) VALUES (?, ?, ?, ?, '', 'active', 'in_stock', 'human', 1, '2026-11-15', '2026-11-15', '2026-11-15T00:00:00Z', '2026-11-15T00:00:00Z')";

async function sourceId(): Promise<number> {
  return (await t.env.DB.prepare("SELECT id FROM sources LIMIT 1").first<{ id: number }>())!.id;
}

/** An active variety with no listing by the given seller (inserting one bumps the count). */
async function unlistedVarietyId(sid: number): Promise<number> {
  return (
    await t.env.DB.prepare(
      "SELECT v.id FROM varieties v WHERE v.status = 'active' AND v.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM listings l WHERE l.variety_id = v.id AND l.seller_id = ?) LIMIT 1",
    )
      .bind(sid)
      .first<{ id: number }>()
  )!.id;
}

/** A seller holding at least one visible listing, with one such (listing, variety) pair. */
async function listedPair(): Promise<{ sellerId: number; listingId: number; varietyId: number }> {
  return (
    await t.env.DB.prepare(
      `SELECT l.seller_id AS sellerId, l.id AS listingId, l.variety_id AS varietyId FROM listings l
       INNER JOIN varieties v ON v.id = l.variety_id
       WHERE l.status IN ('active', 'published') AND l.deleted_at IS NULL AND v.status = 'active' AND v.deleted_at IS NULL LIMIT 1`,
    ).first<{ sellerId: number; listingId: number; varietyId: number }>()
  )!;
}

describe("migration 0022 shape", () => {
  it("applies cleanly from scratch: column present, backfilled, four triggers installed", async () => {
    const col = await t.env.DB.prepare("SELECT visible_variety_count AS c FROM sellers LIMIT 1").first<{ c: number }>();
    expect(col).not.toBeNull();
    const triggers = (
      await t.env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'sellers_visible_count%' ORDER BY name").all<{ name: string }>()
    ).results.map((r) => r.name);
    expect(triggers).toEqual([
      "sellers_visible_count_listings_ad",
      "sellers_visible_count_listings_ai",
      "sellers_visible_count_listings_au",
      "sellers_visible_count_varieties_au",
    ]);
  });

  it("column matches the live correlated count for every fixture seller (incl. 0-listing sellers)", async () => {
    const meadows = await sellerId("american-meadows");
    expect((await t.env.DB.prepare("SELECT count(*) n FROM listings WHERE seller_id = ?").bind(meadows).first<{ n: number }>())!.n).toBe(0);
    expect(await columnOf("american-meadows")).toBe(0);
    await expectAllMatch("seed");
  });

  it("removed sellers: sellerRow reads null but the column still tracks their listings", async () => {
    const before = (await t.env.DB.prepare("SELECT listing_policy AS p FROM sellers WHERE slug = 'floret'").first<{ p: string }>())!.p;
    await t.env.DB.prepare("UPDATE sellers SET listing_policy = 'removed' WHERE slug = 'floret'").run();
    try {
      expect(await sellerRow(t.db, "floret")).toBeNull();
      await expectAllMatch("removed");
    } finally {
      await t.env.DB.prepare("UPDATE sellers SET listing_policy = ? WHERE slug = 'floret'").bind(before).run();
    }
    expect(await sellerRow(t.db, "floret")).not.toBeNull();
  });
});

describe("listings triggers", () => {
  it("AFTER INSERT: a new variety bumps the seller (0-listing seller 0 -> 1)", async () => {
    const sid = await sellerId("american-meadows");
    const vid = await unlistedVarietyId(sid);
    const src = await sourceId();
    const res = await t.env.DB.prepare(INSERT_LISTING).bind(vid, sid, src, "https://o4.example.test/meadows-1").run();
    const listingId = Number(res.meta.last_row_id);
    try {
      expect(await columnOf("american-meadows")).toBe(1);
      await expectAllMatch("insert");
    } finally {
      await t.env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(listingId).run();
    }
    expect(await columnOf("american-meadows")).toBe(0);
    await expectAllMatch("insert-cleanup");
  });

  it("AFTER INSERT counts DISTINCT varieties: a second listing of the same variety changes nothing", async () => {
    const { sellerId: sid, varietyId: vid } = await listedPair();
    const slug = (await t.env.DB.prepare("SELECT slug FROM sellers WHERE id = ?").bind(sid).first<{ slug: string }>())!.slug;
    const before = await columnOf(slug);
    const src = await sourceId();
    const res = await t.env.DB.prepare(INSERT_LISTING).bind(vid, sid, src, "https://o4.example.test/dup-1").run();
    const listingId = Number(res.meta.last_row_id);
    try {
      expect(await columnOf(slug)).toBe(before);
      await expectAllMatch("insert-duplicate");
    } finally {
      await t.env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(listingId).run();
    }
    expect(await columnOf(slug)).toBe(before);
  });

  it("AFTER INSERT ignores non-visible listings (inactive status, soft-deleted)", async () => {
    const sid = await sellerId("american-meadows");
    const vid = await unlistedVarietyId(sid);
    const src = await sourceId();
    const quiet =
      "INSERT INTO listings (variety_id, seller_id, source_id, product_url, variant_key, status, availability, match_method, confidence, deleted_at, first_seen_at, last_checked_at, created_at, updated_at) VALUES (?, ?, ?, ?, '', ?, 'in_stock', 'human', 1, ?, '2026-11-15', '2026-11-15', '2026-11-15T00:00:00Z', '2026-11-15T00:00:00Z')";
    const a = await t.env.DB.prepare(quiet).bind(vid, sid, src, "https://o4.example.test/inactive-1", "inactive", null).run();
    const b = await t.env.DB.prepare(quiet).bind(vid, sid, src, "https://o4.example.test/deleted-1", "active", "2026-12-01T00:00:00Z").run();
    try {
      expect(await columnOf("american-meadows")).toBe(0);
      await expectAllMatch("insert-invisible");
    } finally {
      await t.env.DB.prepare("DELETE FROM listings WHERE id IN (?, ?)").bind(Number(a.meta.last_row_id), Number(b.meta.last_row_id)).run();
    }
  });

  it("AFTER UPDATE OF status: active -> inactive drops the count, restoring brings it back", async () => {
    const { sellerId: sid, listingId } = await listedPair();
    const slug = (await t.env.DB.prepare("SELECT slug FROM sellers WHERE id = ?").bind(sid).first<{ slug: string }>())!.slug;
    const status = (await t.env.DB.prepare("SELECT status AS s FROM listings WHERE id = ?").bind(listingId).first<{ s: string }>())!.s;
    const vid = (await t.env.DB.prepare("SELECT variety_id AS v FROM listings WHERE id = ?").bind(listingId).first<{ v: number }>())!.v;
    const holders = (await t.env.DB.prepare("SELECT count(*) n FROM listings WHERE seller_id = ? AND variety_id = ? AND status IN ('active','published') AND deleted_at IS NULL").bind(sid, vid).first<{ n: number }>())!.n;
    const beforeFlip = await columnOf(slug);
    await t.env.DB.prepare("UPDATE listings SET status = 'inactive' WHERE id = ?").bind(listingId).run();
    try {
      expect(await columnOf(slug)).toBe(await liveCount(sid));
      await expectAllMatch("update-status");
      // When the flipped row was the seller's only visible listing of its
      // variety, the count must drop by exactly one (discriminating power).
      if (holders === 1) expect(await columnOf(slug)).toBe(beforeFlip - 1);
    } finally {
      await t.env.DB.prepare("UPDATE listings SET status = ? WHERE id = ?").bind(status, listingId).run();
    }
    await expectAllMatch("update-status-restore");
  });

  it("AFTER UPDATE OF seller_id: moving a listing recomputes BOTH the old and the new seller", async () => {
    const from = await sellerId("american-meadows");
    const { sellerId: other } = await listedPair();
    const toSlug = (await t.env.DB.prepare("SELECT slug FROM sellers WHERE id = ?").bind(other).first<{ slug: string }>())!.slug;
    // A variety neither seller holds, so the move is +1/-1 on both sides.
    const free = (
      await t.env.DB.prepare(
        "SELECT v.id FROM varieties v WHERE v.status = 'active' AND v.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM listings l WHERE l.variety_id = v.id AND l.seller_id IN (?, ?)) LIMIT 1",
      )
        .bind(from, other)
        .first<{ id: number }>()
    )!.id;
    const src = await sourceId();
    const res = await t.env.DB.prepare(INSERT_LISTING).bind(free, from, src, "https://o4.example.test/move-1").run();
    const listingId = Number(res.meta.last_row_id);
    expect(await columnOf("american-meadows")).toBe(1);
    const toBefore = await columnOf(toSlug);
    await t.env.DB.prepare("UPDATE listings SET seller_id = ? WHERE id = ?").bind(other, listingId).run();
    try {
      expect(await columnOf("american-meadows")).toBe(0);
      expect(await columnOf(toSlug)).toBe(toBefore + 1);
      await expectAllMatch("update-seller-id");
    } finally {
      await t.env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(listingId).run();
    }
    expect(await columnOf(toSlug)).toBe(toBefore);
    await expectAllMatch("update-seller-id-cleanup");
  });

  it("AFTER UPDATE OF deleted_at + AFTER DELETE: soft-delete then hard-delete drop the count", async () => {
    const sid = await sellerId("american-meadows");
    const vid = await unlistedVarietyId(sid);
    const src = await sourceId();
    const res = await t.env.DB.prepare(INSERT_LISTING).bind(vid, sid, src, "https://o4.example.test/del-1").run();
    const listingId = Number(res.meta.last_row_id);
    expect(await columnOf("american-meadows")).toBe(1);
    await t.env.DB.prepare("UPDATE listings SET deleted_at = '2026-12-01T00:00:00Z' WHERE id = ?").bind(listingId).run();
    expect(await columnOf("american-meadows")).toBe(0);
    await expectAllMatch("soft-delete");
    await t.env.DB.prepare("UPDATE listings SET deleted_at = NULL WHERE id = ?").bind(listingId).run();
    expect(await columnOf("american-meadows")).toBe(1);
    await t.env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(listingId).run();
    expect(await columnOf("american-meadows")).toBe(0);
    await expectAllMatch("hard-delete");
  });
});

describe("varieties trigger", () => {
  it("AFTER UPDATE OF status, deleted_at ON varieties: every holding seller recomputes", async () => {
    const { varietyId: vid } = await listedPair();
    const holders = (
      await t.env.DB.prepare("SELECT DISTINCT seller_id AS sid FROM listings WHERE variety_id = ?").bind(vid).all<{ sid: number }>()
    ).results.map((r) => r.sid);
    expect(holders.length).toBeGreaterThan(0);
    const before = new Map<number, number>();
    for (const sid of holders) before.set(sid, (await t.env.DB.prepare("SELECT visible_variety_count AS c FROM sellers WHERE id = ?").bind(sid).first<{ c: number }>())!.c);
    await t.env.DB.prepare("UPDATE varieties SET status = 'draft' WHERE id = ?").bind(vid).run();
    try {
      await expectAllMatch("variety-draft");
      // At least one holding seller must have dropped (its only visible listing of vid).
      const dropped = (await Promise.all(holders.map(async (sid) => ((await t.env.DB.prepare("SELECT visible_variety_count AS c FROM sellers WHERE id = ?").bind(sid).first<{ c: number }>())!.c < before.get(sid)!)))).some(Boolean);
      expect(dropped).toBe(true);
    } finally {
      await t.env.DB.prepare("UPDATE varieties SET status = 'active' WHERE id = ?").bind(vid).run();
    }
    await expectAllMatch("variety-restore");
    await t.env.DB.prepare("UPDATE varieties SET deleted_at = '2026-12-01T00:00:00Z' WHERE id = ?").bind(vid).run();
    try {
      await expectAllMatch("variety-soft-delete");
    } finally {
      await t.env.DB.prepare("UPDATE varieties SET deleted_at = NULL WHERE id = ?").bind(vid).run();
    }
    await expectAllMatch("variety-soft-delete-restore");
  });
});

describe("bulk import", () => {
  it("a 200-listing atomic() batch applies cleanly: no trigger error, counts stay exact", async () => {
    // Same path the importer takes (importCatalog funnels every write through
    // atomic(), one implicit transaction): triggers must not break bulk import.
    const varietyIds = (
      await t.env.DB.prepare("SELECT id FROM varieties WHERE status = 'active' AND deleted_at IS NULL LIMIT 200").all<{ id: number }>()
    ).results.map((r) => r.id);
    expect(varietyIds.length).toBe(200);
    const sellerIds = (
      await t.env.DB.prepare("SELECT id FROM sellers WHERE slug IN ('floret', 'hudson-valley-seed-co', 'dawn-creek-farm', 'wild-west-seed', 'select-seeds')").all<{ id: number }>()
    ).results.map((r) => r.id);
    expect(sellerIds.length).toBe(5);
    const src = await sourceId();
    let i = 0;
    const ops = [];
    for (const sid of sellerIds) {
      for (let k = 0; k < 40; k++) {
        ops.push(
          t.db.insert(listings).values({ varietyId: varietyIds[i]!, sellerId: sid, sourceId: src, productUrl: `https://o4.example.test/bulk-${i}` }),
        );
        i += 1;
      }
    }
    await atomic(t.db, ops);
    await expectAllMatch("bulk-insert");
    await t.env.DB.prepare("DELETE FROM listings WHERE product_url LIKE 'https://o4.example.test/bulk-%'").run();
    await expectAllMatch("bulk-cleanup");
  });
});

describe("sellerRow on the column", () => {
  it("reads ~2 rows (PR accounting: column-based lookup vs the 4,971-row baseline)", async () => {
    const built = sellerRowQuery(t.db, "songbird-seed-co").toSQL();
    const res = await t.env.DB.prepare(built.sql).bind(...built.params).all();
    const n = res.meta.rows_read;
    if (typeof n !== "number") {
      console.warn("D1 meta.rows_read unsupported by this harness; skipping rows-read assertions");
      return;
    }
    console.log(`column-based sellerRow rows_read for songbird-seed-co: ${n}`);
    expect(n).toBeLessThanOrEqual(2);
  });
});
