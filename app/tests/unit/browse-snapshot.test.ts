/**
 * Performance Slice 1 — versioned browse snapshot consumed by the app's
 * home/browse/seller/search loaders.
 *
 * What this suite proves (the task's five test groups):
 *  1. Parity: snapshot-backed loaders return the same counts matrices,
 *     totals, and page windows as the walked loaders (deep-equal results,
 *     byte-identical counts JSON, identical page-window slug order).
 *  2. Call-count: a cold isolate rendering home + variety + seller browse
 *     issues exactly one snapshot GET and zero walked list calls; a second
 *     load at the same seq serves from the isolate cache, and a purged
 *     entry revalidates through the conditional request (304, no full fetch).
 *  3. Invalidation: after a catalog write bumps catalog_seq, the next load
 *     fetches the new seq's snapshot exactly once; the old seq is never
 *     served again.
 *  4. Degradation: a failing/unreachable/invalid snapshot (or a 304 with
 *     nothing cached) falls back to the walked path — every loader still
 *     returns correct data and the snapshot was attempted first.
 *  5. Builder collapse lives on the v2 side
 *     (v2/tests/integration/browse-snapshot.test.ts).
 *
 * Fixture discipline. The snapshot payload builder below mirrors the v2
 * builder's semantics over fixture state (name-ordered varieties via the
 * stub's own sort, the small-farm side table, list lengths for counts) and
 * every payload is parsed through the REAL client (createCatalogApi over a
 * fetch mock), so loader tests consume genuinely-parsed data. Two fixture
 * incoherences are reconciled explicitly, never silently:
 *  - the sync-snapshot rows undercount the list pool (53 vs 55 varieties),
 *    so the walked baseline serves list lengths for counts — exactly what
 *    production counts() returns (limit=1 totals over the same lists);
 *  - object key order differs between raw fixtures and parser output
 *    (production parses BOTH paths through the same functions, so both
 *    paths are byte-identical there); array order — the meaningful part —
 *    is asserted byte-identical via slug-sequence JSON.
 *
 * Starting-red: every group except the degradation fallbacks fails on the
 * starting tree (api.browseSnapshot absent → loaders walk; the
 * snapshot-only fake throws on any walked list call). The degradation
 * tests assert the snapshot was ATTEMPTED, so they fail red while the
 * loaders never attempt it.
 */
import { describe, expect, it } from "vitest";
import { ApiRequestError, createCatalogApi } from "../../src/data/api";
import { createDataCache } from "../../src/data/cache";
import {
  loadHomeData,
  loadSearchResults,
  loadSellerBrowse,
  loadSellerStates,
  loadVarietyBrowse,
} from "../../src/data/load";
import { pathsForTag } from "../../src/data/revalidate";
import type { BrowseSnapshotData, CatalogCounts } from "../../src/data/types";
import type { BrowseFilterState } from "../../src/lib/browse";
import type { SellerBrowseState } from "../../src/lib/seller-browse";
import { browseCatalogState, createBrowseFakeApi, testbloomVariety } from "./browse-catalog";
import { createFakeCatalogApi, fakeCatalogState, type FakeCatalogState } from "./fake-catalog";
import { stubSortSellers, stubSortVarieties } from "../stub/catalog-filter";

const REST: BrowseFilterState = { season: null, method: null, lifeCycle: null, hue: [], smallFarm: false, sort: "name" };

const seqEtag = (seq: number): string => `"seq-${seq}"`;

/**
 * The raw v2-shaped browse snapshot JSON over fixture state, mirroring the
 * v2 builder: varieties in name order, the small-farm side table, crops in
 * list order, sellers in live order, coverage rows, counts as list lengths
 * plus the sync snapshot's listing rows (the production listings source).
 */
function browseSnapshotJson(state: FakeCatalogState, seq: number): Record<string, unknown> {
  const varieties = stubSortVarieties([...state.listItems], "name");
  const sellers = stubSortSellers([...state.sellers]);
  return {
    catalog_seq: seq,
    schema_version: 1,
    generated_at: "2026-12-12T00:00:00.000Z",
    counts: {
      varieties: varieties.length,
      plants: state.crops.length,
      sellers: sellers.length,
      listings: state.snapshot.listings.length,
    },
    varieties: structuredClone(varieties),
    small_farm_variety_slugs: [...state.smallFarmVarieties],
    crops: structuredClone(state.crops),
    sellers: structuredClone(sellers),
    coverage: structuredClone(state.coverage),
  };
}

/** Production-coherent counts over fixture state (list lengths, like the v2 builder). */
function coherentCounts(state: FakeCatalogState): CatalogCounts {
  return {
    varieties: state.listItems.length,
    plants: state.crops.length,
    sellers: state.sellers.length,
    listings: state.snapshot.listings.length,
  };
}

/** The walked baseline: full fixture surface with production-coherent counts. */
function walkedBaselineApi(state: FakeCatalogState) {
  const full = createFakeCatalogApi(state);
  const browse = createBrowseFakeApi(state);
  return { ...full, ...browse, counts: async () => coherentCounts(state) } as never;
}

interface SnapshotCalls {
  browseSnapshot: (string | null)[];
}

/**
 * The snapshot-only fake: every walked list read throws (any walk is a loud
 * failure), while the reads the snapshot path legitimately keeps live
 * (recent, searchWide, seriesCrop) work. browseSnapshot serves parsed data.
 */
function snapshotOnlyApi(state: FakeCatalogState, data: BrowseSnapshotData, calls: SnapshotCalls) {
  const full = createFakeCatalogApi(state);
  const browse = createBrowseFakeApi(state);
  const boom = (name: string) => async (): Promise<never> => {
    throw new Error(`snapshot-only fake: ${name} must not be called on the snapshot path`);
  };
  return {
    coverage: boom("coverage"),
    counts: boom("counts"),
    snapshot: boom("snapshot"),
    listCrops: boom("listCrops"),
    listSellers: boom("listSellers"),
    walkVarieties: boom("walkVarieties"),
    countVarieties: boom("countVarieties"),
    walkSellers: boom("walkSellers"),
    recent: full.recent,
    searchWide: browse.searchWide,
    seriesCrop: browse.seriesCrop,
    browseSnapshot: async (ifNoneMatch?: string) => {
      calls.browseSnapshot.push(ifNoneMatch ?? null);
      return { data: structuredClone(data), etag: seqEtag(data.catalog_seq) };
    },
  } as never;
}

type SnapshotMode = "ok" | "notModified" | "error500" | "unreachable" | "garbage";

interface Drive {
  api: never;
  calls: SnapshotCalls;
  mode: SnapshotMode;
  data: BrowseSnapshotData | null;
  etag: string | null;
}

/**
 * The degraded-mode fake: a fully working walked surface plus a
 * scriptable browseSnapshot (ok / 304 / 500 / unreachable / garbage).
 */
function driveApi(state: FakeCatalogState): Drive {
  const full = createFakeCatalogApi(state);
  const browse = createBrowseFakeApi(state);
  const calls: SnapshotCalls = { browseSnapshot: [] };
  const drive: Drive = { api: null as never, calls, mode: "ok", data: null, etag: null };
  drive.api = {
    ...full,
    ...browse,
    counts: async () => coherentCounts(state),
    browseSnapshot: async (ifNoneMatch?: string) => {
      calls.browseSnapshot.push(ifNoneMatch ?? null);
      switch (drive.mode) {
        case "notModified":
          return { notModified: true as const };
        case "error500":
          throw new ApiRequestError("GET /browse-snapshot -> HTTP 500", 500);
        case "unreachable":
          throw new Error("fetch failed");
        case "garbage":
          return { data: null, etag: null } as never;
        default:
          return { data: structuredClone(drive.data), etag: drive.etag };
      }
    },
  } as never;
  return drive;
}

type FetchMock = (input: unknown, init?: { headers?: Record<string, string> }) => Promise<Response>;

function mockFetch(handler: (url: string, init?: { headers?: Record<string, string> }) => Response | Promise<Response>): FetchMock {
  return (async (input: unknown, init?: { headers?: Record<string, string> }) => handler(String(input), init)) as FetchMock;
}

const jsonResponse = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(status === 304 ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

/** Parse raw snapshot JSON through the real client (the shape loaders consume). */
async function parseSnapshot(json: unknown, etagSeq: number): Promise<BrowseSnapshotData> {
  const client = createCatalogApi({
    baseUrl: "https://api.test/api/v1",
    paceMs: 0,
    fetchImpl: mockFetch(() => jsonResponse(json, 200, { etag: seqEtag(etagSeq) })) as typeof fetch,
  });
  const res = await client.browseSnapshot();
  if ("notModified" in res) throw new Error("fixture: unexpected 304 while parsing");
  return res.data;
}

const slugs = (items: { slug: string }[]): string => JSON.stringify(items.map((i) => i.slug));

const VARIETY_PARITY_CASES: [string, BrowseFilterState, number][] = [
  ["resting page 1", REST, 1],
  ["resting page 2", REST, 2],
  ["resting page 3", REST, 3],
  ["season cool", { ...REST, season: "cool" }, 1],
  ["season warm", { ...REST, season: "warm" }, 1],
  ["method direct", { ...REST, method: "direct" }, 1],
  ["method trays", { ...REST, method: "trays" }, 1],
  ["life-cycle annual", { ...REST, lifeCycle: "annual" }, 1],
  ["life-cycle perennial", { ...REST, lifeCycle: "perennial" }, 1],
  ["hue yellow", { ...REST, hue: ["yellow"] }, 1],
  ["hue multi", { ...REST, hue: ["pink", "white"] }, 1],
  ["small-farm only", { ...REST, smallFarm: true }, 1],
  ["small-farm + cool + direct + annual + pink, recent", { ...REST, season: "cool", method: "direct", lifeCycle: "annual", hue: ["pink"], smallFarm: true, sort: "recent" }, 1],
  ["sort availability", { ...REST, sort: "availability" }, 1],
  ["sort recent", { ...REST, sort: "recent" }, 1],
  ["small-farm + sort recent", { ...REST, smallFarm: true, sort: "recent" }, 1],
];

const SELLER_PARITY_CASES: [string, SellerBrowseState, number][] = [
  ["all page 1", { state: null }, 1],
  ["all page 2", { state: null }, 2],
  ["OR", { state: "OR" }, 1],
  ["KS", { state: "KS" }, 1],
  ["CA", { state: "CA" }, 1],
];

const SEARCH_PARITY_CASES: [string, string, BrowseFilterState][] = [
  ["testbloom at rest", "testbloom", REST],
  ["testbloom cool-held", "testbloom", { ...REST, season: "cool" }],
  ["testbloom yellow-held", "testbloom", { ...REST, hue: ["yellow"] }],
  ["testbloom small-farm + perennial", "testbloom", { ...REST, smallFarm: true, lifeCycle: "perennial" }],
  ["typo (suggestion)", "testbloomx", REST],
  ["no match (no suggestion)", "zxqv", REST],
];

/* ── Group 1: parity ── */

describe("browse snapshot parity (walked vs snapshot-backed loaders)", () => {
  const setup = async (seq = 100) => {
    const state = browseCatalogState();
    const data = await parseSnapshot(browseSnapshotJson(state, seq), seq);
    return { state, data };
  };

  it("home: identical counts, coverage, and recent strip", async () => {
    const { state, data } = await setup();
    const walked = await loadHomeData(walkedBaselineApi(state), createDataCache());
    const calls: SnapshotCalls = { browseSnapshot: [] };
    const snapped = await loadHomeData(snapshotOnlyApi(state, data, calls), createDataCache());
    expect(snapped).toEqual(walked);
    expect(JSON.stringify(snapped.counts)).toBe(JSON.stringify(walked.counts));
    expect(calls.browseSnapshot).toHaveLength(1);
  });

  it.each(VARIETY_PARITY_CASES)("variety browse %s: identical matrix, total, and window", async (_label, filters, page) => {
    const { state, data } = await setup();
    const walked = await loadVarietyBrowse(filters, page, walkedBaselineApi(state), createDataCache());
    const snapped = await loadVarietyBrowse(filters, page, snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache());
    expect(snapped).toEqual(walked);
    expect(JSON.stringify(snapped.counts)).toBe(JSON.stringify(walked.counts));
    expect(slugs(snapped.items)).toBe(slugs(walked.items));
    expect(snapped.total).toBe(walked.total);
    expect(snapped.pages).toBe(walked.pages);
  });

  it.each(SELLER_PARITY_CASES)("seller browse %s: identical counts, total, and window", async (_label, filters, page) => {
    const { state, data } = await setup();
    const walked = await loadSellerBrowse(filters, page, walkedBaselineApi(state), createDataCache());
    const snapped = await loadSellerBrowse(filters, page, snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache());
    expect(snapped).toEqual(walked);
    expect(JSON.stringify(snapped.counts)).toBe(JSON.stringify(walked.counts));
    expect(slugs(snapped.items)).toBe(slugs(walked.items));
    expect(snapped.total).toBe(walked.total);
  });

  it("seller states: identical cloud options", async () => {
    const { state, data } = await setup();
    const walked = await loadSellerStates(walkedBaselineApi(state), createDataCache());
    const snapped = await loadSellerStates(snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache());
    expect(snapped).toEqual(walked);
    expect(JSON.stringify(snapped)).toBe(JSON.stringify(walked));
  });

  it.each(SEARCH_PARITY_CASES)("search %s: identical groups, total, counts, and suggestion", async (_label, q, filters) => {
    const { state, data } = await setup();
    const walked = await loadSearchResults(q, filters, walkedBaselineApi(state), createDataCache());
    const snapped = await loadSearchResults(q, filters, snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache());
    expect(snapped).toEqual(walked);
    expect(JSON.stringify(snapped.counts)).toBe(JSON.stringify(walked.counts));
  });

  it("holds over the small base catalog too", async () => {
    const state = fakeCatalogState();
    const data = await parseSnapshot(browseSnapshotJson(state, 7), 7);
    const pairs = [
      [await loadHomeData(walkedBaselineApi(state), createDataCache()), await loadHomeData(snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache())],
      [await loadVarietyBrowse(REST, 1, walkedBaselineApi(state), createDataCache()), await loadVarietyBrowse(REST, 1, snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache())],
      [await loadSellerBrowse({ state: null }, 1, walkedBaselineApi(state), createDataCache()), await loadSellerBrowse({ state: null }, 1, snapshotOnlyApi(state, data, { browseSnapshot: [] }), createDataCache())],
    ] as const;
    for (const [walked, snapped] of pairs) expect(snapped).toEqual(walked);
  });
});

/* ── Group 2: call-count ── */

describe("browse snapshot call-count (one fetch per isolate per version)", () => {
  const setup = async (seq = 100) => {
    const state = browseCatalogState();
    const data = await parseSnapshot(browseSnapshotJson(state, seq), seq);
    return { state, data };
  };

  it("cold isolate: home + variety + seller = exactly one snapshot GET, zero walked list calls", async () => {
    const { state, data } = await setup();
    const calls: SnapshotCalls = { browseSnapshot: [] };
    const api = snapshotOnlyApi(state, data, calls);
    const cache = createDataCache();
    await loadHomeData(api, cache);
    await loadVarietyBrowse(REST, 1, api, cache);
    await loadSellerBrowse({ state: null }, 1, api, cache);
    // Zero walked calls is proved by the snapshot-only fake: any walk throws.
    expect(calls.browseSnapshot).toEqual([null]);
  });

  it("second load at the same seq: no second fetch (isolate cache)", async () => {
    const { state, data } = await setup();
    const calls: SnapshotCalls = { browseSnapshot: [] };
    const api = snapshotOnlyApi(state, data, calls);
    const cache = createDataCache();
    await loadHomeData(api, cache);
    await loadVarietyBrowse(REST, 1, api, cache);
    await loadSellerBrowse({ state: null }, 1, api, cache);
    await loadHomeData(api, cache);
    await loadVarietyBrowse({ ...REST, season: "cool" }, 1, api, cache);
    await loadSellerBrowse({ state: "OR" }, 1, api, cache);
    await loadSearchResults("testbloom", REST, api, cache);
    expect(calls.browseSnapshot).toEqual([null]);
  });

  it("purged entry revalidates conditionally (304, no full fetch)", async () => {
    const { state, data } = await setup();
    const drive = driveApi(state);
    drive.data = data;
    drive.etag = seqEtag(100);
    const cache = createDataCache();
    const before = await loadHomeData(drive.api, cache);
    expect(drive.calls.browseSnapshot).toEqual([null]);
    const purged = cache.invalidatePaths(["/", "/variety", "/seller"]);
    expect(purged).toContain("browse:snapshot");
    drive.mode = "notModified";
    const after = await loadHomeData(drive.api, cache);
    expect(after).toEqual(before);
    expect(drive.calls.browseSnapshot).toEqual([null, seqEtag(100)]);
  });

  it("snapshot-backed browse + search share the variety-walk cache key", async () => {
    const { state, data } = await setup();
    const api = snapshotOnlyApi(state, data, { browseSnapshot: [] });
    const cache = createDataCache();
    await loadVarietyBrowse(REST, 1, api, cache);
    await loadSearchResults("testbloom", REST, api, cache);
    const keys = cache.invalidatePaths(["/variety", "/search"]);
    expect(keys.filter((k) => k === "browse:variety:walk:0:name")).toHaveLength(1);
  });
});

/* ── Group 3: invalidation ── */

describe("browse snapshot invalidation (seq bump)", () => {
  it("after a catalog write, the next load fetches the new seq exactly once; the old seq is never served", async () => {
    const state = browseCatalogState();
    const drive = driveApi(state);
    drive.data = await parseSnapshot(browseSnapshotJson(state, 100), 100);
    drive.etag = seqEtag(100);
    const cache = createDataCache();
    const home100 = await loadHomeData(drive.api, cache);
    expect(home100.counts.varieties).toBe(55);
    expect(drive.calls.browseSnapshot).toEqual([null]);

    // The catalog write: one more variety, seq 101.
    state.listItems.push(testbloomVariety(51));
    drive.data = await parseSnapshot(browseSnapshotJson(state, 101), 101);
    drive.etag = seqEtag(101);
    const purged = cache.invalidatePaths(pathsForTag("variety:testbloom-51"));
    expect(purged).toContain("browse:snapshot");

    const home101 = await loadHomeData(drive.api, cache);
    const browse101 = await loadVarietyBrowse(REST, 1, drive.api, cache);
    expect(drive.calls.browseSnapshot).toEqual([null, seqEtag(100)]);
    expect(home101.counts.varieties).toBe(56);
    expect(browse101.total).toBe(56);
    // Testbloom 51 sorts after Testbloom 50 (page 3 of the 56-variety set).
    const page3 = await loadVarietyBrowse(REST, 3, drive.api, cache);
    expect(page3.items.map((v) => v.slug)).toContain("testbloom-51");
    expect(drive.calls.browseSnapshot).toEqual([null, seqEtag(100)]);
    expect(cache.peek<BrowseSnapshotData>("browse:snapshot")?.catalogSeq).toBe(101);
  });
});

/* ── Group 4: degradation ── */

describe("browse snapshot degradation (walked fallback)", () => {
  const MODES: SnapshotMode[] = ["error500", "unreachable", "garbage", "notModified"];

  it.each(MODES)("mode %s: every loader falls back and returns correct data", async (mode) => {
    const state = browseCatalogState();
    const walkedApi = walkedBaselineApi(state);
    const [homeW, varietyW, sellerW, searchW] = [
      await loadHomeData(walkedApi, createDataCache()),
      await loadVarietyBrowse(REST, 1, walkedApi, createDataCache()),
      await loadSellerBrowse({ state: null }, 1, walkedApi, createDataCache()),
      await loadSearchResults("testbloom", REST, walkedApi, createDataCache()),
    ];
    const drive = driveApi(state);
    drive.data = await parseSnapshot(browseSnapshotJson(state, 100), 100);
    drive.etag = seqEtag(100);
    drive.mode = mode;
    const cache = createDataCache();
    // None of these may throw: a snapshot outage must never take a page down.
    const [homeF, varietyF, sellerF, searchF] = [
      await loadHomeData(drive.api, cache),
      await loadVarietyBrowse(REST, 1, drive.api, cache),
      await loadSellerBrowse({ state: null }, 1, drive.api, cache),
      await loadSearchResults("testbloom", REST, drive.api, cache),
    ];
    expect(homeF).toEqual(homeW);
    expect(varietyF).toEqual(varietyW);
    expect(sellerF).toEqual(sellerW);
    expect(searchF).toEqual(searchW);
    // The snapshot was attempted (this is what fails red pre-swap).
    expect(drive.calls.browseSnapshot.length).toBeGreaterThan(0);
  });
});

/* ── Snapshot entry purge routing ── */

describe("browse snapshot purge routing", () => {
  it.each(["variety:testbloom-05", "seller:testbloom-farm-01", "crop:testbloom", "series:testbloom-cascade", "list:home", "list:variety", "list:seller"])(
    "tag %s purges the snapshot entry",
    async (tag) => {
      const state = browseCatalogState();
      const data = await parseSnapshot(browseSnapshotJson(state, 100), 100);
      const api = snapshotOnlyApi(state, data, { browseSnapshot: [] });
      const cache = createDataCache();
      await loadHomeData(api, cache);
      await loadVarietyBrowse(REST, 1, api, cache);
      await loadSellerBrowse({ state: null }, 1, api, cache);
      expect(cache.invalidatePaths(pathsForTag(tag))).toContain("browse:snapshot");
    },
  );
});

/* ── Snapshot client (api.browseSnapshot) ── */

describe("browse snapshot client", () => {
  const setup = () => {
    const state = browseCatalogState();
    return { state, json: browseSnapshotJson(state, 100) };
  };

  const clientWith = (handler: (url: string, init?: { headers?: Record<string, string> }) => Response | Promise<Response>) => {
    const seen: { url: string; headers?: Record<string, string> }[] = [];
    const client = createCatalogApi({
      baseUrl: "https://api.test/api/v1",
      paceMs: 0,
      fetchImpl: mockFetch((url, init) => {
        seen.push({ url, headers: init?.headers });
        return handler(url, init);
      }) as typeof fetch,
    });
    return { client, seen };
  };

  it("fetches and parses the snapshot, reporting the ETag", async () => {
    const { json } = setup();
    const { client, seen } = clientWith(() => jsonResponse(json, 200, { etag: seqEtag(100) }));
    const res = await client.browseSnapshot();
    if ("notModified" in res) throw new Error("expected a parsed snapshot");
    expect(res.data).toEqual(json);
    expect(res.etag).toBe(seqEtag(100));
    expect(seen).toHaveLength(1);
    expect(seen[0]!.url).toBe("https://api.test/api/v1/browse-snapshot");
  });

  it("sends If-None-Match when given and maps 304 to notModified", async () => {
    const { client, seen } = clientWith(() => jsonResponse(null, 304));
    const res = await client.browseSnapshot(seqEtag(100));
    expect(res).toEqual({ notModified: true });
    expect(seen[0]!.headers?.["If-None-Match"]).toBe(seqEtag(100));
  });

  it("maps a 500 to ApiRequestError (the loaders' fallback trigger)", async () => {
    const { client } = clientWith(() => jsonResponse({ error: "boom" }, 500));
    await expect(client.browseSnapshot()).rejects.toMatchObject({ name: "ApiRequestError", status: 500 });
  });

  it("lets a network failure propagate (the loaders' fallback trigger)", async () => {
    const { client } = clientWith(() => {
      throw new Error("fetch failed");
    });
    await expect(client.browseSnapshot()).rejects.toThrow("fetch failed");
  });

  it.each([
    ["non-object body", 42, seqEtag(100)],
    ["missing catalog_seq", { schema_version: 1 }, seqEtag(100)],
    ["non-integer catalog_seq", { catalog_seq: "100", schema_version: 1 }, seqEtag(100)],
    ["varieties not an array", { catalog_seq: 100, schema_version: 1, generated_at: "x", counts: { varieties: 1, plants: 1, sellers: 1, listings: 0 }, varieties: {} }, seqEtag(100)],
    ["unsupported schema_version", { catalog_seq: 100, schema_version: 99, generated_at: "x", counts: { varieties: 0, plants: 0, sellers: 0, listings: 0 }, varieties: [], small_farm_variety_slugs: [], crops: [], sellers: [], coverage: [] }, seqEtag(100)],
  ])("malformed payload (%s) throws ApiShapeError", async (_label, body, etag) => {
    const { client } = clientWith(() => jsonResponse(body, 200, { etag }));
    await expect(client.browseSnapshot()).rejects.toMatchObject({ name: "ApiShapeError" });
  });

  it("a corrupt variety item throws ApiShapeError", async () => {
    const { json } = setup();
    (json.varieties as Record<string, unknown>[])[0] = { slug: 42 };
    const { client } = clientWith(() => jsonResponse(json, 200, { etag: seqEtag(100) }));
    await expect(client.browseSnapshot()).rejects.toMatchObject({ name: "ApiShapeError" });
  });

  it("an ETag disagreeing with the body's catalog_seq throws ApiShapeError", async () => {
    const { json } = setup();
    const { client } = clientWith(() => jsonResponse(json, 200, { etag: seqEtag(101) }));
    await expect(client.browseSnapshot()).rejects.toMatchObject({ name: "ApiShapeError" });
  });

  it("a small-farm slug naming no snapshotted variety throws ApiShapeError", async () => {
    const { json } = setup();
    (json.small_farm_variety_slugs as string[]).push("no-such-variety");
    const { client } = clientWith(() => jsonResponse(json, 200, { etag: seqEtag(100) }));
    await expect(client.browseSnapshot()).rejects.toMatchObject({ name: "ApiShapeError" });
  });
});
