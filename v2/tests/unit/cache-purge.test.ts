/**
 * Purge-by-URL for the og edge cache (O3, 2026-12-10): revalidating a seller also purges
 * the seller's page + API URLs via the purge_cache API (CF_CACHE_PURGE_TOKEN secret).
 *
 * Mock boundary (brief §6.3 TODO): the outbound fetch to api.cloudflare.com is mocked at
 * the module boundary (purgeSellerCache's injected fetchFn). The "next GET re-runs the
 * handler" leg then simulates what a successful Cloudflare purge does server-side —
 * deleting exactly the `files` the purge sent from the test cache — which is faithful
 * because the suite pins purge files === edgeCacheKey outputs for both URL shapes.
 *
 * Non-vacuity: fails on pre-build code — lib/api/cache-purge.ts does not exist there.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CF_PURGE_URL,
  purgeSellerCache,
  sellerPurgeUrls,
  sellerSlugsFromPaths,
  sellerSlugsFromTags,
  type PurgeFetchInit,
} from "@/lib/api/cache-purge";
import { edgeCacheKey, withEdgeCache, type EdgeCacheLike, type EdgeRequest } from "@/lib/edge-cache";

const TOKEN = "purge-token-not-a-secret";

class FakeCache implements EdgeCacheLike<Response> {
  readonly store = new Map<string, Response>();
  async match(key: string): Promise<Response | undefined> {
    const hit = this.store.get(key);
    return hit ? hit.clone() : undefined;
  }
  async put(key: string, res: Response): Promise<void> {
    this.store.set(key, res.clone());
  }
}

const get = (url: string) => new Request(url, { method: "GET" });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sellerPurgeUrls", () => {
  it("purges the seller page + the seller API URL on the og host", () => {
    expect(sellerPurgeUrls("songbird-seed-co")).toEqual([
      "https://og.seeds.hues.flowers/seller/songbird-seed-co",
      "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co",
    ]);
  });

  it("purge files are exactly the edge-cache keys (a purge provably evicts cached entries)", () => {
    for (const url of sellerPurgeUrls("songbird-seed-co")) {
      expect(edgeCacheKey(get(url))).toBe(url);
    }
  });

  it("targets the hues.flowers zone purge endpoint", () => {
    expect(CF_PURGE_URL).toBe("https://api.cloudflare.com/client/v4/zones/0e2fd06883e26d0de9308ed684443ebc/purge_cache");
  });
});

describe("seller slug extraction", () => {
  it("takes seller slugs from seller: tags, ignoring every other tag kind", () => {
    expect(sellerSlugsFromTags(["seller:floret", "variety:stock-katz-mix", "seller:floret", "list:home", "crop:sweet-pea", "evil tag"])).toEqual([
      "floret",
    ]);
    expect(sellerSlugsFromTags(["seller:Bad_Slug!", "seller:", "seller"])).toEqual([]);
  });

  it("takes seller slugs from seller page + API paths, ignoring everything else", () => {
    expect(
      sellerSlugsFromPaths([
        "/seller/floret",
        "/api/v1/sellers/floret",
        "/seller/floret",
        "/seller",
        "/seller/",
        "/seller/floret/listings",
        "/seller/Floret",
        "/seller/floret?page=2",
        "/api/v1/sellers",
        "/variety/stock-katz-mix",
        "/",
      ]),
    ).toEqual(["floret"]);
  });
});

describe("purgeSellerCache", () => {
  it("POSTs {files:[...]} with the bearer token and resolves the purged files", async () => {
    const seen: { url: string; init?: PurgeFetchInit }[] = [];
    const fetchFn = vi.fn(async (url: string, init?: PurgeFetchInit) => {
      seen.push({ url, init });
      return new Response('{"success":true}', { status: 200 });
    });
    const files = await purgeSellerCache({ token: TOKEN, slugs: ["floret", "songbird-seed-co", "floret"], fetchFn });
    expect(files).toEqual([...sellerPurgeUrls("floret"), ...sellerPurgeUrls("songbird-seed-co")]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(seen[0]!.url).toBe(CF_PURGE_URL);
    expect(seen[0]!.init?.method).toBe("POST");
    expect(seen[0]!.init?.headers?.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(seen[0]!.init?.body ?? "{}")).toEqual({ files });
  });

  it("quietly no-ops without a token or without slugs (local/preview/tests run tokenless)", async () => {
    const fetchFn = vi.fn(async (): Promise<{ ok: boolean; status: number }> => ({ ok: true, status: 200 }));
    for (const token of [null, undefined, "", "   "]) {
      expect(await purgeSellerCache({ token, slugs: ["floret"], fetchFn })).toEqual([]);
    }
    expect(await purgeSellerCache({ token: TOKEN, slugs: [], fetchFn })).toEqual([]);
    expect(await purgeSellerCache({ token: TOKEN, slugs: ["Bad_Slug!"], fetchFn })).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("a purge failure logs and resolves [] — it never throws, never fails revalidation", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await purgeSellerCache({ token: TOKEN, slugs: ["floret"], fetchFn: async () => {
      throw new Error("boom");
    } })).toEqual([]);
    expect(await purgeSellerCache({ token: TOKEN, slugs: ["floret"], fetchFn: async () => new Response("no", { status: 403 }) })).toEqual([]);
    expect(err).toHaveBeenCalledTimes(2);
  });
});

describe("purge round-trip (brief §6.3 TODO)", () => {
  it("entries written through the cache wrapper miss again after the purge path runs", async () => {
    const cfApi = vi.fn(async () => new Response('{"success":true}', { status: 200 }));
    for (const url of sellerPurgeUrls("songbird-seed-co")) {
      const cache = new FakeCache();
      let calls = 0;
      const origin = async (): Promise<Response> => {
        calls += 1;
        return new Response(`origin #${calls}`, { status: 200 });
      };
      const via = (req: EdgeRequest) => withEdgeCache(req, origin, { cache });
      // Write through the wrapper: first GET runs origin, second is served cached.
      expect(await (await via(get(url))).text()).toBe("origin #1");
      expect(await (await via(get(url))).text()).toBe("origin #1");
      expect(calls).toBe(1);
      // The purge path (mocked Cloudflare endpoint answers 200)…
      const purged = await purgeSellerCache({ token: TOKEN, slugs: ["songbird-seed-co"], fetchFn: cfApi });
      expect(purged).toContain(url);
      // …evicts, server-side, exactly the files it sent: simulate that eviction here…
      for (const f of purged) cache.store.delete(f);
      // …and the next GET re-runs the handler (cache miss).
      expect(await (await via(get(url))).text()).toBe("origin #2");
      expect(calls).toBe(2);
    }
    expect(cfApi).toHaveBeenCalledTimes(2);
  });
});
