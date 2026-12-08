/**
 * Floral-design roles reach ApiCrop (crop-filter lane, run 1 — data only): the
 * real /crops client parses rolePrimary (required) + roleSecondary (value or
 * null) over the wire, and rejects an out-of-vocabulary role loudly.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiShapeError, createCatalogApi, type CatalogApi } from "../../src/data/api";
import { startStubApi, type StubApi } from "../stub/api-server";
import { fakeCatalogState } from "./fake-catalog";

let stub!: StubApi;
let api!: CatalogApi;

beforeAll(async () => {
  stub = await startStubApi(fakeCatalogState());
  api = createCatalogApi({ baseUrl: `${stub.url}/api/v1` });
}, 30_000);

afterAll(async () => {
  await stub.close();
});

describe("ApiCrop roles", () => {
  it("listCrops parses rolePrimary + roleSecondary (one crop with a secondary, one without)", async () => {
    const { items } = await api.listCrops();
    const bySlug = new Map(items.map((c) => [c.slug, c]));
    // Fixture values mirror the seeded research mapping.
    expect(bySlug.get("sweet-pea")).toMatchObject({ rolePrimary: "airy-trailing", roleSecondary: "focal" });
    expect(bySlug.get("cosmos")).toMatchObject({ rolePrimary: "supporting", roleSecondary: "airy-trailing" });
  });

  it("parses a null roleSecondary (a crop with no also-serves tag)", async () => {
    const state = fakeCatalogState();
    state.crops[1]!.roleSecondary = null;
    const nullStub = await startStubApi(state);
    try {
      const nullApi = createCatalogApi({ baseUrl: `${nullStub.url}/api/v1` });
      const { items } = await nullApi.listCrops();
      expect(items.find((c) => c.slug === "cosmos")).toMatchObject({ rolePrimary: "supporting", roleSecondary: null });
    } finally {
      await nullStub.close();
    }
  });

  it("tolerates a crop row with no role keys (production before the role publish)", async () => {
    const state = fakeCatalogState();
    for (const crop of state.crops) {
      delete (crop as unknown as Record<string, unknown>).rolePrimary;
      delete (crop as unknown as Record<string, unknown>).roleSecondary;
    }
    const legacyStub = await startStubApi(state);
    try {
      const legacyApi = createCatalogApi({ baseUrl: `${legacyStub.url}/api/v1` });
      const { items } = await legacyApi.listCrops();
      expect(items).toHaveLength(2);
      expect(items.every((c) => c.rolePrimary === null && c.roleSecondary === null)).toBe(true);
    } finally {
      await legacyStub.close();
    }
  });

  it("rejects an unknown role value instead of silently dropping it", async () => {
    const bad = fakeCatalogState();
    (bad.crops[0] as unknown as Record<string, unknown>).rolePrimary = "hero";
    const badStub = await startStubApi(bad);
    try {
      const badApi = createCatalogApi({ baseUrl: `${badStub.url}/api/v1` });
      await expect(badApi.listCrops()).rejects.toThrow(ApiShapeError);
      await expect(badApi.listCrops()).rejects.toThrow(/rolePrimary/);
    } finally {
      await badStub.close();
    }
  });
});
