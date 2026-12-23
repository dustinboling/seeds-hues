/**
 * Machine-file store (the sitemap/deploy deadlock fix): the R2 store's
 * key namespacing + seq metadata, the in-memory store, and
 * regenerateMachineFiles end to end against the fake catalog — a write
 * to the catalog state, then a regeneration, must produce a stored
 * sellers segment carrying the new seller at the new seq, with
 * robots.txt never stored (it has no catalog input).
 */
import { describe, expect, it } from "vitest";
import { createDataCache } from "../../src/data/cache";
import {
  createMemoryMachineFileStore,
  createR2MachineFileStore,
  machineFileNameForPath,
  regenerateMachineFiles,
  type R2BucketLike,
} from "../../src/server/machine-file-store";
import { createFakeCatalogApi, fakeCatalogState, fakeLastmodCache } from "./fake-catalog";

const SITE = "https://seeds.hues.flowers";

interface FakeObject {
  body: string;
  contentType?: string;
  customMetadata?: Record<string, string>;
}

function fakeR2(): { bucket: R2BucketLike; objects: Map<string, FakeObject> } {
  const objects = new Map<string, FakeObject>();
  const bucket: R2BucketLike = {
    async get(key) {
      const found = objects.get(key);
      if (!found) return null;
      return {
        text: async () => found.body,
        etag: "fake-etag",
        httpEtag: '"fake-http-etag"',
        customMetadata: found.customMetadata,
      };
    },
    async put(key, value, options) {
      objects.set(key, { body: value, contentType: options?.httpMetadata?.contentType, customMetadata: options?.customMetadata });
    },
  };
  return { bucket, objects };
}

describe("machineFileNameForPath", () => {
  it("maps exactly the regenerated set — and never robots.txt", () => {
    expect(machineFileNameForPath("/sitemap.xml")).toBe("sitemap.xml");
    expect(machineFileNameForPath("/sitemap-sellers.xml")).toBe("sitemap-sellers.xml");
    expect(machineFileNameForPath("/sitemap-varieties-zero-seller.xml")).toBe("sitemap-varieties-zero-seller.xml");
    expect(machineFileNameForPath("/llms.txt")).toBe("llms.txt");
    expect(machineFileNameForPath("/robots.txt")).toBeNull();
    expect(machineFileNameForPath("/sitemap-other.xml")).toBeNull();
    expect(machineFileNameForPath("/seller/blue-ridge-seeds")).toBeNull();
  });
});

describe("the R2 machine-file store", () => {
  it("namespaces keys by host and round-trips body, seq, and etag", async () => {
    const { bucket, objects } = fakeR2();
    const store = createR2MachineFileStore(bucket, "seeds.hues.flowers");
    await store.put("sitemap-sellers.xml", "<urlset><!-- catalog-seq: 42 --></urlset>", 42);
    expect([...objects.keys()]).toEqual(["machine-files/seeds.hues.flowers/sitemap-sellers.xml"]);
    expect(objects.get("machine-files/seeds.hues.flowers/sitemap-sellers.xml")?.customMetadata).toEqual({ seq: "42" });
    expect(objects.get("machine-files/seeds.hues.flowers/sitemap-sellers.xml")?.contentType).toBe("application/xml");
    const got = await store.get("sitemap-sellers.xml");
    expect(got?.body).toContain("catalog-seq: 42");
    expect(got?.seq).toBe(42);
    expect(got?.etag).toBe('"fake-http-etag"');
    // A different host's store over the same bucket sees nothing.
    const preview = createR2MachineFileStore(bucket, "seeds-hues-preview.example.workers.dev");
    expect(await preview.get("sitemap-sellers.xml")).toBeNull();
  });

  it("falls back to the body's own seq comment when metadata is absent", async () => {
    const { bucket, objects } = fakeR2();
    objects.set("machine-files/h/sitemap.xml", { body: "<!-- catalog-seq: 7 -->" });
    const store = createR2MachineFileStore(bucket, "h");
    expect((await store.get("sitemap.xml"))?.seq).toBe(7);
    expect(await store.get("sitemap-crops.xml")).toBeNull();
  });
});

describe("regenerateMachineFiles", () => {
  it("stores the full catalog-dependent set at the catalog's seq — never robots.txt", async () => {
    const state = fakeCatalogState();
    const store = createMemoryMachineFileStore();
    const seq = await regenerateMachineFiles(store, {
      siteUrl: SITE,
      api: createFakeCatalogApi(state),
      cache: createDataCache(),
      lastmod: fakeLastmodCache(),
    });
    expect(seq).toBe(100);
    for (const name of [
      "llms.txt",
      "sitemap.xml",
      "sitemap-varieties-listed.xml",
      "sitemap-varieties-zero-seller.xml",
      "sitemap-sellers.xml",
      "sitemap-crops.xml",
      "sitemap-series.xml",
      "sitemap-states.xml",
      "sitemap-hubs.xml",
    ] as const) {
      const stored = await store.get(name);
      expect(stored, `${name} stored`).not.toBeNull();
      expect(stored?.seq, `${name} stored at the catalog seq`).toBe(100);
    }
    expect(await store.get("sitemap-sellers.xml")).toMatchObject({ seq: 100 });
    expect((await store.get("sitemap-sellers.xml"))?.body).toContain("/seller/blue-ridge-seeds");
  });

  it("a catalog write followed by regeneration serves the new seller at the new seq", async () => {
    const state = fakeCatalogState();
    const store = createMemoryMachineFileStore();
    const cache = createDataCache();
    const api = createFakeCatalogApi(state);
    await regenerateMachineFiles(store, { siteUrl: SITE, api, cache, lastmod: fakeLastmodCache() });
    // The write: a new seller lands at seq 101 (the approval flow's shape).
    state.snapshot.sellers.push({ id: 3, slug: "new-farm-seeds", region: "GA", country: "US", updated_seq: 101 });
    state.snapshot.catalog_seq = 101;
    // The purge half of revalidate empties the data cache; regeneration
    // then reads the fresh snapshot through it.
    cache.invalidatePaths(["/sitemap.xml", "/sitemap-sellers.xml", "/llms.txt"]);
    const seq = await regenerateMachineFiles(store, { siteUrl: SITE, api, cache, lastmod: fakeLastmodCache() });
    expect(seq).toBe(101);
    const sellers = await store.get("sitemap-sellers.xml");
    expect(sellers?.body).toContain("/seller/new-farm-seeds");
    expect(sellers?.body).toContain("<!-- catalog-seq: 101 -->");
    // The new seller's state (GA) joins the states segment in the same pass.
    expect((await store.get("sitemap-states.xml"))?.body).toContain("/state/georgia");
  });
});
