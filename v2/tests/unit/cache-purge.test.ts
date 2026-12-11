/**
 * Purge-by-URL for the seller edge cache (O3, 2026-12-10): seller revalidation
 * ALSO purges the seller's page + API URLs from the edge cache via the
 * Cloudflare purge_cache API, using the CF_CACHE_PURGE_TOKEN Worker secret.
 * Absent secret = quiet no-op; purge failure never fails revalidation.
 *
 * Mocked boundary: the outbound fetch to api.cloudflare.com (the `fetchImpl`
 * parameter of purgeCacheByUrls) — the harness cannot reach Cloudflare, so the
 * end-to-end test below stands in a fake purge endpoint that evicts the purged
 * URLs from the Cache-API fake, exactly what Cloudflare does to the real edge
 * cache. What the test REALLY proves: our code sends the right purge request
 * (URL, method, Bearer token, files body) and the purged URLs ARE the cache
 * keys the edge-cache wrapper stores under (so a real purge evicts them).
 *
 * Non-vacuity: fails on pre-amendment code — lib/api/cache-purge.ts has no
 * purgeSellerCaches there, and the wiring assertions find no purge call.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CF_PURGE_ZONE_ID,
  purgeCacheByUrls,
  purgeSellerCaches,
  sellerPurgeUrls,
  sellerSlugsForPurge,
  type PurgeFetch,
} from "@/lib/api/cache-purge";
import { edgeCacheKey, withEdgeCache, type EdgeCacheLike, type EdgeRequest } from "@/lib/edge-cache";
import { runtimeEnvFrom } from "@/lib/api/env-config";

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
const PURGE_URL = `https://api.cloudflare.com/client/v4/zones/${CF_PURGE_ZONE_ID}/purge_cache`;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sellerPurgeUrls / sellerSlugsForPurge", () => {
  it("purges the seller page and the seller API read", () => {
    expect(sellerPurgeUrls("songbird-seed-co")).toEqual([
      "https://og.seeds.hues.flowers/seller/songbird-seed-co",
      "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co",
    ]);
  });

  it("every purged URL is its own edge-cache key (a real purge evicts the stored entry)", () => {
    for (const url of sellerPurgeUrls("songbird-seed-co")) {
      expect(edgeCacheKey(get(url))).toBe(url);
    }
  });

  it("collects seller slugs from revalidation tags and paths, ignoring everything else", () => {
    expect(
      sellerSlugsForPurge(
        ["seller:songbird-seed-co", "variety:sweet-pea-kings-ransom", "list:seller", "seller:Songbird", "bogus"],
        ["/seller/floret", "/seller", "/seller/songbird-seed-co", "/seller/floret/listings", "/variety/x", "/seller/UPPER"],
      ).sort(),
    ).toEqual(["floret", "songbird-seed-co"]);
    expect(sellerSlugsForPurge([], [])).toEqual([]);
  });
});

describe("purgeCacheByUrls", () => {
  it("POSTs {files} with the Bearer token to the zone purge_cache endpoint", async () => {
    const calls: { url: string; init: { method: string; headers: Record<string, string>; body: string } }[] = [];
    const fetchImpl: PurgeFetch = async (url, init) => {
      calls.push({ url, init });
      return { ok: true, status: 200 };
    };
    const files = sellerPurgeUrls("songbird-seed-co");
    await expect(purgeCacheByUrls(files, "test-token", fetchImpl)).resolves.toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(PURGE_URL);
    expect(calls[0]!.init.method).toBe("POST");
    expect(calls[0]!.init.headers.Authorization).toBe("Bearer test-token");
    expect(JSON.parse(calls[0]!.init.body)).toEqual({ files });
  });

  it("absent secret (or empty files) is a quiet no-op: no fetch, no log", async () => {
    const fetchImpl: PurgeFetch = async () => ({ ok: true, status: 200 });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.fn(fetchImpl);
    await expect(purgeCacheByUrls(sellerPurgeUrls("x"), null, fetchSpy)).resolves.toBe(false);
    await expect(purgeCacheByUrls(sellerPurgeUrls("x"), undefined, fetchSpy)).resolves.toBe(false);
    await expect(purgeCacheByUrls(sellerPurgeUrls("x"), "", fetchSpy)).resolves.toBe(false);
    await expect(purgeCacheByUrls([], "test-token", fetchSpy)).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();
  });

  it("a purge failure logs and returns false — never throws", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(purgeCacheByUrls(["https://og.seeds.hues.flowers/seller/x"], "t", async () => ({ ok: false, status: 403 }))).resolves.toBe(
      false,
    );
    await expect(
      purgeCacheByUrls(["https://og.seeds.hues.flowers/seller/x"], "t", async () => {
        throw new Error("network down");
      }),
    ).resolves.toBe(false);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe("purgeSellerCaches (fire-and-forget entry)", () => {
  it("dedupes sellers and issues one purge without the caller awaiting", async () => {
    const calls: { url: string; init: { body: string } }[] = [];
    const fetchImpl: PurgeFetch = async (url, init) => {
      calls.push({ url, init });
      return { ok: true, status: 200 };
    };
    purgeSellerCaches(["songbird-seed-co", "songbird-seed-co", "floret"], "test-token", fetchImpl);
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    expect(JSON.parse(calls[0]!.init.body)).toEqual({
      files: [...sellerPurgeUrls("songbird-seed-co"), ...sellerPurgeUrls("floret")],
    });
  });

  it("no-ops without a token or without sellers (never touches fetch)", () => {
    const fetchImpl = vi.fn<PurgeFetch>(async () => ({ ok: true, status: 200 }));
    purgeSellerCaches(["songbird-seed-co"], null, fetchImpl);
    purgeSellerCaches([], "test-token", fetchImpl);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("purge-by-URL end to end (mocked Cloudflare endpoint)", () => {
  it("entries written through the cache wrapper miss again after the purge path runs", async () => {
    const cache = new FakeCache();
    let calls = 0;
    const origin = async (req: EdgeRequest): Promise<Response> => {
      calls += 1;
      return new Response(`body for ${new URL(req.url).pathname}`, { status: 200 });
    };
    const page = "https://og.seeds.hues.flowers/seller/songbird-seed-co";
    const api = "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co";

    // Fill the cache through the real wrapper (page + API), then prove both hit.
    for (const url of [page, api]) {
      await withEdgeCache(get(url), origin, { cache });
      await withEdgeCache(get(url), origin, { cache });
    }
    expect(calls).toBe(2);
    expect(cache.store.size).toBe(2);

    // The mocked Cloudflare API endpoint: evicts the purged URLs from the
    // Cache-API fake — exactly what Cloudflare does to the real edge cache.
    const cloudflareApi: PurgeFetch = async (_url, init) => {
      const { files } = JSON.parse(init.body) as { files: string[] };
      expect(files).toEqual([page, api]);
      for (const f of files) cache.store.delete(f);
      return { ok: true, status: 200 };
    };
    purgeSellerCaches(sellerSlugsForPurge(["seller:songbird-seed-co"], []), "test-token", cloudflareApi);
    await vi.waitFor(() => expect(cache.store.size).toBe(0));

    // Both URLs miss now: the next GET re-runs the handler.
    for (const url of [page, api]) {
      const res = await withEdgeCache(get(url), origin, { cache });
      expect(await res.text()).toBe(`body for ${new URL(url).pathname}`);
    }
    expect(calls).toBe(4);
  });
});

describe("revalidation wiring", () => {
  it("runtimeEnvFrom reads CF_CACHE_PURGE_TOKEN (absent = null)", () => {
    expect(runtimeEnvFrom({ CF_CACHE_PURGE_TOKEN: "  tok  " }).cachePurgeToken).toBe("tok");
    expect(runtimeEnvFrom({}).cachePurgeToken).toBeNull();
  });

  it("/api/revalidate purges revalidated sellers (fire-and-forget, secret from env)", () => {
    const code = readFileSync(join(process.cwd(), "app/api/revalidate/route.ts"), "utf8");
    expect(code).toContain("purgeSellerCaches");
    expect(code).toContain("sellerSlugsForPurge");
    expect(code).toContain("env.cachePurgeToken");
    expect(code).not.toContain("CF_CACHE_PURGE_TOKEN");
  });

  it("write-route revalidation purges revalidated sellers too (admin writes)", () => {
    const code = readFileSync(join(process.cwd(), "lib/api/write-route.ts"), "utf8");
    expect(code).toContain("purgeSellerCaches");
    expect(code).toContain("env.cachePurgeToken");
  });

  it("no token value in code: the purge module names only the env var", () => {
    const code = readFileSync(join(process.cwd(), "lib/api/cache-purge.ts"), "utf8");
    expect(code).toContain("CF_CACHE_PURGE_TOKEN");
    // The zone id is a public routing identifier; the secret itself is 40+ chars
    // and must never appear — no Bearer literal besides the header template.
    expect(code).not.toMatch(/Bearer [A-Za-z0-9_-]{10,}/);
  });
});
