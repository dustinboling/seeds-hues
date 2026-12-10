/**
 * Cheap seller lookups (D1 read-overage fix, 2026-12-10): sellerStatus decides from the
 * 1-row eligibility lookup and sellerListings from an id-only lookup — neither executes
 * the heavy sellerRow. Acceptance: at most one sellerRow execution per seller page/API
 * request (the page's own getSeller; the middleware status check costs 1 row, 0 sellerRows).
 *
 * Non-vacuity: the call-count tests fail on pre-build code, where sellerStatus and
 * sellerListings both execute sellerRow.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const counter = vi.hoisted(() => ({ sellerRowSlugs: [] as string[] }));
vi.mock("@/lib/repositories/catalog-read", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/repositories/catalog-read")>();
  return {
    ...orig,
    sellerRow: async (db: Parameters<typeof orig.sellerRow>[0], slug: string) => {
      counter.sellerRowSlugs.push(slug);
      return orig.sellerRow(db, slug);
    },
  };
});

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";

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
});
afterAll(async () => {
  await t?.dispose();
});

const svc = () => createServices(t.db).catalog;
const reset = () => {
  counter.sellerRowSlugs.length = 0;
};

describe("one lookup per request", () => {
  it("getSeller executes sellerRow exactly once", async () => {
    reset();
    expect(await svc().getSeller("songbird-seed-co")).not.toBeNull();
    expect(counter.sellerRowSlugs).toEqual(["songbird-seed-co"]);
  });

  it("a seller page request (middleware status check + page getSeller) executes sellerRow once", async () => {
    reset();
    expect(await svc().sellerStatus("songbird-seed-co")).toBe("ok");
    expect(await svc().getSeller("songbird-seed-co")).not.toBeNull();
    expect(counter.sellerRowSlugs).toEqual(["songbird-seed-co"]);
  });

  it("sellerStatus never executes sellerRow (ok / missing / gone)", async () => {
    reset();
    expect(await svc().sellerStatus("songbird-seed-co")).toBe("ok");
    expect(await svc().sellerStatus("does-not-exist")).toBe("missing");
    await withSellerPatched(t, "floret", { listingPolicy: "removed" }, async () => {
      expect(await svc().sellerStatus("floret")).toBe("gone");
    });
    expect(counter.sellerRowSlugs).toEqual([]);
  });

  it("sellerListings never executes sellerRow", async () => {
    reset();
    expect(await svc().sellerListings("songbird-seed-co")).not.toBeNull();
    expect(await svc().sellerListings("does-not-exist")).toBeNull();
    expect(counter.sellerRowSlugs).toEqual([]);
  });
});

describe("sellerStatus outcomes", () => {
  it("ok for a visible seller, missing for an unknown slug", async () => {
    expect(await svc().sellerStatus("songbird-seed-co")).toBe("ok");
    expect(await svc().sellerStatus("does-not-exist")).toBe("missing");
  });

  it("gone for removed_by_request eligibility or removed listing policy", async () => {
    await withSellerPatched(t, "floret", { eligibility: "removed_by_request" }, async () => {
      expect(await svc().sellerStatus("floret")).toBe("gone");
    });
    await withSellerPatched(t, "floret", { listingPolicy: "removed" }, async () => {
      expect(await svc().sellerStatus("floret")).toBe("gone");
    });
    expect(await svc().sellerStatus("floret")).toBe("ok");
  });

  it("missing for inactive status, unapproved eligibility, or a soft-deleted row", async () => {
    await withSellerPatched(t, "floret", { status: "inactive" }, async () => {
      expect(await svc().sellerStatus("floret")).toBe("missing");
    });
    await withSellerPatched(t, "floret", { eligibility: "candidate" }, async () => {
      expect(await svc().sellerStatus("floret")).toBe("missing");
    });
    await withSellerPatched(t, "floret", { deletedAt: "2026-12-10T00:00:00Z" }, async () => {
      expect(await svc().sellerStatus("floret")).toBe("missing");
    });
    expect(await svc().sellerStatus("floret")).toBe("ok");
  });
});

describe("sellerListings", () => {
  it("returns the seller's full listing set, null for unknown or removed sellers", async () => {
    const ls = await svc().sellerListings("songbird-seed-co");
    expect(ls!.length).toBeGreaterThan(0);
    expect(ls).toEqual((await svc().getSeller("songbird-seed-co"))!.listings);
    expect(await svc().sellerListings("does-not-exist")).toBeNull();
    await withSellerPatched(t, "songbird-seed-co", { listingPolicy: "removed" }, async () => {
      expect(await svc().sellerListings("songbird-seed-co")).toBeNull();
    });
  });

  it("honors the availability filter", async () => {
    const ls = (await svc().sellerListings("songbird-seed-co", { availability: ["in_stock"] }))!;
    expect(ls.length).toBeGreaterThan(0);
    expect(ls.every((l) => l.availability === "in_stock")).toBe(true);
  });
});
