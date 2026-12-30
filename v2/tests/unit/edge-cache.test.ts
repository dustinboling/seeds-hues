/**
 * Edge cache for seller lookups (D1 read-overage fix, 2026-12-10): the og Worker's fetch
 * wrapper caches GET /seller/{slug} and GET /api/v1/sellers/{slug} in caches.default for
 * 24h. Only 200 responses without set-cookie are stored; every other status, conditional
 * requests, non-GET methods and non-page query strings bypass.
 *
 * Non-vacuity: fails on pre-build code — lib/edge-cache.ts does not exist there.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EDGE_CACHE_CONTROL,
  EDGE_CACHE_TTL_SECONDS,
  edgeCacheKey,
  isCacheableResponse,
  toStorableResponse,
  withEdgeCache,
  type EdgeCacheLike,
  type EdgeRequest,
} from "@/lib/edge-cache";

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

const get = (url: string, headers: Record<string, string> = {}) => new Request(url, { method: "GET", headers });
const countingOrigin = (respond: (req: EdgeRequest) => Response | Promise<Response>) => {
  let calls = 0;
  const reqs: EdgeRequest[] = [];
  const origin = async (req: EdgeRequest) => {
    calls += 1;
    reqs.push(req);
    return respond(req);
  };
  return { origin, calls: () => calls, reqs };
};
const via = (req: Request, origin: (req: EdgeRequest) => Promise<Response>, cache: EdgeCacheLike<Response>) =>
  withEdgeCache(req, origin, { cache });

describe("edgeCacheKey", () => {
  it("keys seller pages and seller API paths by origin + pathname", () => {
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"))).toBe(
      "https://og.seeds.hues.flowers/seller/songbird-seed-co",
    );
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co"))).toBe(
      "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co",
    );
  });

  it("keeps ?page=N in the key (one page value only)", () => {
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/seller/songbird-seed-co?page=2"))).toBe(
      "https://og.seeds.hues.flowers/seller/songbird-seed-co?page=2",
    );
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/seller/songbird-seed-co?page=2&page=3"))).toBeNull();
  });

  it("bypasses any other query parameter, even beside page", () => {
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/seller/songbird-seed-co?crop=sweet-pea"))).toBeNull();
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/seller/songbird-seed-co?page=2&crop=sweet-pea"))).toBeNull();
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co?utm_source=x"))).toBeNull();
  });

  it("bypasses non-GET methods", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]) {
      expect(edgeCacheKey(new Request("https://og.seeds.hues.flowers/seller/songbird-seed-co", { method })), method).toBeNull();
    }
  });

  it("bypasses conditional requests (If-None-Match revalidates at origin, preserving ETag/304)", () => {
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co", { "If-None-Match": '"abc"' }))).toBeNull();
    expect(edgeCacheKey(get("https://og.seeds.hues.flowers/seller/songbird-seed-co", { "If-None-Match": "*" }))).toBeNull();
  });

  it("matches only exact seller slugs (no index, no children, no trailing slash, lowercase slugs)", () => {
    const no = [
      "https://og.seeds.hues.flowers/seller",
      "https://og.seeds.hues.flowers/seller/",
      "https://og.seeds.hues.flowers/seller/songbird-seed-co/",
      "https://og.seeds.hues.flowers/seller/songbird-seed-co/listings",
      "https://og.seeds.hues.flowers/seller/Songbird-Seed-Co",
      "https://og.seeds.hues.flowers/api/v1/sellers",
      "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co/listings",
      "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co/",
      "https://og.seeds.hues.flowers/variety/sweet-pea-kings-ransom",
    ];
    for (const url of no) expect(edgeCacheKey(get(url)), url).toBeNull();
  });
});

describe("isCacheableResponse / toStorableResponse", () => {
  it("caches 200s without set-cookie only (never 404/410/errors)", () => {
    expect(isCacheableResponse(new Response("ok", { status: 200 }))).toBe(true);
    for (const status of [201, 301, 304, 404, 410, 500]) {
      expect(isCacheableResponse(new Response(null, { status })), String(status)).toBe(false);
    }
    expect(isCacheableResponse(new Response("ok", { status: 200, headers: { "Set-Cookie": "a=b" } }))).toBe(false);
  });

  it("the stored copy carries Cache-Control: public, max-age=86400 and keeps every other header", () => {
    expect(EDGE_CACHE_TTL_SECONDS).toBe(86400);
    expect(EDGE_CACHE_CONTROL).toBe("public, max-age=86400");
    const stored = toStorableResponse(
      new Response("ok", {
        status: 200,
        headers: { "X-Robots-Tag": "noindex, nofollow", ETag: '"abc"', "Content-Type": "text/html; charset=utf-8" },
      }),
    );
    expect(stored.headers.get("Cache-Control")).toBe("public, max-age=86400");
    expect(stored.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(stored.headers.get("ETag")).toBe('"abc"');
  });
});

describe("withEdgeCache", () => {
  it("serves the second identical GET from cache (origin runs once)", async () => {
    const cache = new FakeCache();
    const { origin, calls } = countingOrigin(() => new Response("<h1>Songbird</h1>", { status: 200, headers: { "Content-Type": "text/html" } }));
    const first = await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, cache);
    const second = await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, cache);
    expect(calls()).toBe(1);
    expect(await first.text()).toBe("<h1>Songbird</h1>");
    expect(await second.text()).toBe("<h1>Songbird</h1>");
    expect(second.headers.get("Cache-Control")).toBe("public, max-age=86400");
  });

  it("a hit carries only the time it has left, so the caches in front cannot stack another 24h on it", async () => {
    const cache = new FakeCache();
    const { origin } = countingOrigin(() => new Response("ok", { status: 200, headers: { ETag: '"abc"' } }));
    const url = "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co";
    let now = 1_000_000;
    const first = await withEdgeCache(get(url), origin, { cache, now: () => now });
    expect(first.headers.get("Cache-Control")).toBe("public, max-age=86400");
    now += 23 * 3600 * 1000;
    const late = await withEdgeCache(get(url), origin, { cache, now: () => now });
    expect(late.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(late.headers.get("ETag")).toBe('"abc"');
    for (const res of [first, late]) expect(res.headers.has("X-Edge-Stored-At")).toBe(false);
    now += 2 * 3600 * 1000;
    const over = await withEdgeCache(get(url), origin, { cache, now: () => now });
    expect(over.headers.get("Cache-Control")).toBe("public, max-age=0");
  });

  it("keeps ?page=N entries apart from the unpaged entry", async () => {
    const cache = new FakeCache();
    const { origin, calls } = countingOrigin((req) => new Response(`page=${new URL(req.url).searchParams.get("page") ?? "none"}`, { status: 200 }));
    const a1 = await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, cache);
    const b1 = await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co?page=2"), origin, cache);
    const a2 = await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, cache);
    const b2 = await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co?page=2"), origin, cache);
    expect(calls()).toBe(2);
    expect(await a1.text()).toBe("page=none");
    expect(await b1.text()).toBe("page=2");
    expect(await a2.text()).toBe("page=none");
    expect(await b2.text()).toBe("page=2");
  });

  it("never stores 404/410/errors: every request reaches origin", async () => {
    for (const status of [404, 410, 500]) {
      const cache = new FakeCache();
      const { origin, calls } = countingOrigin(() => new Response("no", { status }));
      await via(get("https://og.seeds.hues.flowers/seller/old-farm"), origin, cache);
      await via(get("https://og.seeds.hues.flowers/seller/old-farm"), origin, cache);
      expect(calls(), String(status)).toBe(2);
      expect(cache.store.size, String(status)).toBe(0);
    }
  });

  it("never stores 200s with set-cookie", async () => {
    const cache = new FakeCache();
    const { origin, calls } = countingOrigin(() => new Response("ok", { status: 200, headers: { "Set-Cookie": "a=b" } }));
    await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, cache);
    await via(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, cache);
    expect(calls()).toBe(2);
    expect(cache.store.size).toBe(0);
  });

  it("bypassed requests (other params, other paths, POST) never read or fill the cache", async () => {
    const cache = new FakeCache();
    const { origin, calls } = countingOrigin(() => new Response("ok", { status: 200 }));
    const urls = [
      "https://og.seeds.hues.flowers/seller/songbird-seed-co?crop=sweet-pea",
      "https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co/listings",
    ];
    for (const url of urls) {
      await via(get(url), origin, cache);
      await via(get(url), origin, cache);
    }
    await withEdgeCache(new Request("https://og.seeds.hues.flowers/seller/songbird-seed-co", { method: "POST" }), origin, { cache });
    expect(calls()).toBe(5);
    expect(cache.store.size).toBe(0);
  });

  it("conditional API requests pass If-None-Match to origin untouched (304s pass through, never stored)", async () => {
    const cache = new FakeCache();
    const { origin, calls, reqs } = countingOrigin((req) =>
      req.headers.get("If-None-Match") === '"abc"'
        ? new Response(null, { status: 304, headers: { ETag: '"abc"' } })
        : new Response('{"data":{}}', { status: 200, headers: { ETag: '"abc"' } }),
    );
    const plain = await via(get("https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co"), origin, cache);
    expect(plain.status).toBe(200);
    const cond = await via(
      get("https://og.seeds.hues.flowers/api/v1/sellers/songbird-seed-co", { "If-None-Match": '"abc"' }),
      origin,
      cache,
    );
    expect(cond.status).toBe(304);
    expect(calls()).toBe(2);
    expect(reqs[1]!.headers.get("If-None-Match")).toBe('"abc"');
    expect(cache.store.size).toBe(1);
  });

  it("defers the cache put to waitUntil when provided", async () => {
    const cache = new FakeCache();
    const waited: Promise<unknown>[] = [];
    const { origin, calls } = countingOrigin(() => new Response("ok", { status: 200 }));
    await withEdgeCache(get("https://og.seeds.hues.flowers/seller/songbird-seed-co"), origin, {
      cache,
      waitUntil: (p) => void waited.push(p),
    });
    expect(calls()).toBe(1);
    await Promise.all(waited);
    expect(cache.store.size).toBe(1);
  });
});

describe("worker wiring", () => {
  it("v2/worker.ts wraps fetch with the edge cache (and keeps the scheduled handler)", () => {
    const code = readFileSync(join(process.cwd(), "worker.ts"), "utf8");
    expect(code).toContain("edge-cache");
    expect(code).toContain("withEdgeCache");
    expect(code).toContain("caches");
    expect(code).toContain("scheduled");
  });
});
