/**
 * Browse snapshot builder (Performance Slice 1): the shared, versioned,
 * precomputed read model behind the app's home/browse/seller/search
 * loaders. One bounded pass per list over the catalog — the full
 * paginated service reads (the same rows the walked /varieties, /crops,
 * /sellers, and /coverage endpoints serve), plus the small-farm side
 * table and the catalog counts the home and browse loaders surface.
 *
 * Storage is the existing SNAPSHOTS R2 bucket under
 * `browse/browse-{seq}.json`, immutable by key: a new catalog_seq writes
 * a new object; an existing seq's object is never overwritten. Builds
 * trigger lazily on first request after a seq change; concurrent
 * builders collapse to one build per seq (single-flight within the
 * isolate plus an R2 existence check before building).
 */
import type { Db } from "@/lib/db/client";
import { publicListingCount, smallFarmVarietySlugs } from "@/lib/repositories/browse-snapshot";
import type { Page } from "@/lib/repositories/catalog-read";
import { catalogSeq } from "@/lib/repositories/seq";
import { BrowseSnapshotSchema, type BrowseSnapshot, type CropListItem, type SellerListItem, type VarietyListItem } from "@/lib/validators";
import { parse, type CatalogService } from "./catalog";

export const BROWSE_SNAPSHOT_SCHEMA_VERSION = 1;
const BROWSE_SNAPSHOT_PAGE_SIZE = 500;

/** The immutable R2 key for one seq's snapshot (never overwritten). */
export const browseSnapshotKey = (seq: number): string => `browse/browse-${seq}.json`;

// Single-flight within the isolate: module state is shared by every
// request the isolate serves (service instances are per-request through
// React cache()), so concurrent first requests for a new seq join one
// build. Self-cleaning: settled flights delete themselves.
const inflight = new Map<number, Promise<string>>();

export interface BrowseSnapshotDeps {
  catalog: CatalogService;
  /** SNAPSHOTS R2 bucket; null builds fresh every request (never cached). */
  snapshots: R2Bucket | null;
  now?: () => Date;
}

export function createBrowseSnapshotService(db: Db, deps: BrowseSnapshotDeps) {
  const now = deps.now ?? (() => new Date());

  async function allVarieties(): Promise<VarietyListItem[]> {
    const out: VarietyListItem[] = [];
    for (let offset = 0; ; offset += BROWSE_SNAPSHOT_PAGE_SIZE) {
      const page: Page = { offset, limit: BROWSE_SNAPSHOT_PAGE_SIZE };
      const { items, total } = await deps.catalog.listVarieties({ sort: "name", page });
      out.push(...items);
      if (out.length >= total) return out;
    }
  }

  async function allSellers(): Promise<SellerListItem[]> {
    const out: SellerListItem[] = [];
    for (let offset = 0; ; offset += BROWSE_SNAPSHOT_PAGE_SIZE) {
      const { items, total } = await deps.catalog.listSellers({ offset, limit: BROWSE_SNAPSHOT_PAGE_SIZE });
      out.push(...items);
      if (out.length >= total) return out;
    }
  }

  async function allCrops(): Promise<CropListItem[]> {
    const out: CropListItem[] = [];
    for (let offset = 0; ; offset += BROWSE_SNAPSHOT_PAGE_SIZE) {
      const { items, total } = await deps.catalog.listCrops({ offset, limit: BROWSE_SNAPSHOT_PAGE_SIZE });
      out.push(...items);
      if (out.length >= total) return out;
    }
  }

  async function build(seq: number): Promise<BrowseSnapshot> {
    const [varietyItems, sellerItems, cropItems, coverageItems, smallFarmSlugs, listingCount] = await Promise.all([
      allVarieties(),
      allSellers(),
      allCrops(),
      deps.catalog.coverage(),
      smallFarmVarietySlugs(db),
      publicListingCount(db),
    ]);
    return parse(
      BrowseSnapshotSchema,
      {
        catalog_seq: seq,
        schema_version: BROWSE_SNAPSHOT_SCHEMA_VERSION,
        generated_at: now().toISOString(),
        counts: {
          varieties: varietyItems.length,
          plants: cropItems.length,
          sellers: sellerItems.length,
          listings: listingCount,
        },
        varieties: varietyItems,
        small_farm_variety_slugs: smallFarmSlugs,
        crops: cropItems,
        sellers: sellerItems,
        coverage: coverageItems,
      },
      "browse snapshot",
    );
  }

  async function readStored(key: string): Promise<string | null> {
    if (!deps.snapshots) return null;
    const obj = await deps.snapshots.get(key);
    return obj ? obj.text() : null;
  }

  return {
    catalogSeq: () => catalogSeq(db),

    /**
     * The seq's snapshot JSON: the stored object when it exists, otherwise
     * one collapsed build written to the seq's immutable key. Without an
     * R2 binding every call builds fresh.
     */
    async getOrBuild(seq: number): Promise<{ seq: number; json: string }> {
      const key = browseSnapshotKey(seq);
      const bucket = deps.snapshots;
      if (!bucket) return { seq, json: JSON.stringify(await build(seq)) };
      const stored = await readStored(key);
      if (stored !== null) return { seq, json: stored };
      let flight = inflight.get(seq);
      if (!flight) {
        flight = (async () => {
          // A concurrent builder may have finished while this flight queued.
          const recheck = await readStored(key);
          if (recheck !== null) return recheck;
          const json = JSON.stringify(await build(seq));
          await bucket.put(key, json, { httpMetadata: { contentType: "application/json; charset=utf-8" } });
          return json;
        })();
        inflight.set(seq, flight);
        const done = () => {
          if (inflight.get(seq) === flight) inflight.delete(seq);
        };
        void flight.then(done, done);
      }
      return { seq, json: await flight };
    },
  };
}

export type BrowseSnapshotService = ReturnType<typeof createBrowseSnapshotService>;
