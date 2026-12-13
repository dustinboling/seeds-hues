/**
 * Performance Slice 1 (v2 side) — the versioned browse snapshot builder and
 * its read route. A real local D1 (seeded catalog) backs every test; R2 is
 * an in-memory fake where puts must be counted and the real Miniflare R2
 * where the route's lazy build must be proved end to end. Only the
 * request-context accessors are mocked (the contract suite's pattern).
 *
 * What this suite proves (the task's v2 groups):
 *  - builder parity: the snapshot's varieties/sellers/crops/coverage equal
 *    the full paginated service outputs (same order, same items), counts
 *    equal the list totals plus the sync listings length, and the
 *    small-farm slugs equal the small_farm-filtered variety set;
 *  - lazy single build: a second fetch at the same seq serves R2 without
 *    rebuilding (one put per seq ever);
 *  - invalidation: a seq bump writes a NEW immutable key; the previous
 *    seq's object bytes never change;
 *  - collapse: concurrent first requests for a new seq produce exactly one
 *    R2 put;
 *  - route discipline: ETag "seq-{seq}", If-None-Match → 304 before any
 *    build, the body identifies its catalog_seq, HEAD has no body;
 *  - the OpenAPI document covers the new path (the contract equality test
 *    keeps DOCUMENTED_PATHS honest).
 *
 * Starting-red: every test fails on the starting tree — the service is
 * absent (services.browseSnapshot undefined), the handler is absent, the
 * route module is absent (dynamic import rejects), and the OpenAPI path
 * is undocumented.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";
import type { RuntimeEnv } from "@/lib/api/runtime-env";

const ctx = vi.hoisted(() => ({ services: null as unknown, env: null as unknown }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));
vi.mock("@/lib/api/runtime-env", () => ({ getRuntimeEnv: async () => ctx.env }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { fakeServices } from "../helpers/services-context";
import { createServices } from "@/lib/services";
import * as handlers from "@/lib/api/handlers";
import { DOCUMENTED_PATHS, buildOpenApiDocument } from "@/lib/api/openapi";
import { resetTokenBuckets } from "@/lib/api/rate-limit";
import { nextSeq } from "@/lib/repositories/seq";
import { atomic } from "@/lib/repositories/atomic";
import { snapshotRows } from "@/lib/repositories/sync";
import * as V from "@/lib/validators";

let t: TestD1;
let services: Services;
const BASE = "https://seeds.hues.flowers/api/v1";

/** In-memory R2 stand-in that records every put (the collapse/immutability proof). */
class FakeR2Bucket {
  readonly objects = new Map<string, string>();
  readonly puts: string[] = [];
  gets = 0;

  async get(key: string) {
    this.gets += 1;
    const body = this.objects.get(key);
    if (body === undefined) return null;
    return { key, size: body.length, text: async () => body };
  }

  async put(key: string, value: string) {
    this.puts.push(key);
    this.objects.set(key, value);
    return { key };
  }
}

const asR2Bucket = (fake: FakeR2Bucket): R2Bucket => fake as unknown as R2Bucket;

beforeAll(async () => {
  t = await createTestD1();
  services = createServices(t.db, { snapshots: t.env.SNAPSHOTS });
  ctx.services = services;
  ctx.env = {
    siteUrl: "https://seeds.hues.flowers",
    corsOrigins: ["https://seeds.hues.flowers"],
    rateLimiter: null,
    limiters: { search: null, reports: null, ingest: null },
    snapshots: t.env.SNAPSHOTS,
    revalidateToken: null,
    turnstileSecret: null,
    clickSalt: "test",
  } satisfies RuntimeEnv;
});
afterAll(async () => {
  await t?.dispose();
});
beforeEach(() => resetTokenBuckets());

async function allPages<T>(fetchPage: (page: { offset: number; limit: number }) => Promise<{ items: T[]; total: number }>): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const { items, total } = await fetchPage({ offset, limit: 500 });
    out.push(...items);
    if (out.length >= total) return out;
  }
}

const keyFor = (seq: number): string => `browse/browse-${seq}.json`;

describe("browse snapshot builder", () => {
  it("builds the snapshot the app's loaders walk: service-identical lists, coverage, counts, and small-farm slugs", async () => {
    const fake = new FakeR2Bucket();
    const svc = createServices(t.db, { snapshots: asR2Bucket(fake) });
    const seq = await svc.catalog.catalogSeq();
    const built = await svc.browseSnapshot.getOrBuild(seq);
    expect(built.seq).toBe(seq);
    expect(fake.puts).toEqual([keyFor(seq)]);
    const snap = JSON.parse(built.json) as Record<string, unknown>;

    // The published schema accepts the builder's output verbatim.
    expect(V.BrowseSnapshotSchema.safeParse(snap).success).toBe(true);
    expect(snap.catalog_seq).toBe(seq);
    expect(snap.schema_version).toBe(1);

    // Same items, same order as the full paginated service reads.
    const [varieties, sellers, crops, coverage] = await Promise.all([
      allPages((page) => svc.catalog.listVarieties({ sort: "name", page })),
      allPages((page) => svc.catalog.listSellers(page)),
      allPages((page) => svc.catalog.listCrops(page)),
      svc.catalog.coverage(),
    ]);
    expect(varieties.length).toBeGreaterThan(0);
    expect(snap.varieties).toEqual(varieties);
    expect(snap.sellers).toEqual(sellers);
    expect(snap.crops).toEqual(crops);
    expect(snap.coverage).toEqual(coverage);

    // Counts are the list totals plus the sync listings length (api.counts parity).
    const listings = (await snapshotRows(t.db)).listings.length;
    expect(snap.counts).toEqual({ varieties: varieties.length, plants: crops.length, sellers: sellers.length, listings });

    // The small-farm slugs are exactly the small_farm-filtered variety set.
    const smallFarm = await allPages((page) => svc.catalog.listVarieties({ filters: { smallFarmOnly: true }, sort: "name", page }));
    expect(smallFarm.length).toBeGreaterThan(0);
    expect(new Set(snap.small_farm_variety_slugs as string[])).toEqual(new Set(smallFarm.map((v) => v.slug)));
  }, 120_000);

  it("serves the same seq from R2 without rebuilding (one put per seq ever)", async () => {
    const fake = new FakeR2Bucket();
    const svc = createServices(t.db, { snapshots: asR2Bucket(fake) });
    const seq = await svc.catalog.catalogSeq();
    const first = await svc.browseSnapshot.getOrBuild(seq);
    const second = await svc.browseSnapshot.getOrBuild(seq);
    expect(second.json).toBe(first.json);
    expect(fake.puts).toEqual([keyFor(seq)]);
    expect(fake.gets).toBeGreaterThanOrEqual(2);
  }, 120_000);

  it("a seq bump writes a new immutable key; the previous seq's object never changes", async () => {
    const fake = new FakeR2Bucket();
    const svc = createServices(t.db, { snapshots: asR2Bucket(fake) });
    const before = await svc.catalog.catalogSeq();
    const first = await svc.browseSnapshot.getOrBuild(before);
    const firstBytes = fake.objects.get(keyFor(before));
    expect(firstBytes).toBe(first.json);

    await atomic(t.db, [...nextSeq(t.db)]);
    const after = await svc.catalog.catalogSeq();
    expect(after).toBe(before + 1);

    const second = await svc.browseSnapshot.getOrBuild(after);
    expect(second.seq).toBe(after);
    expect(JSON.parse(second.json).catalog_seq).toBe(after);
    expect(fake.puts).toEqual([keyFor(before), keyFor(after)]);
    // Immutability by key: the old object's bytes are untouched.
    expect(fake.objects.get(keyFor(before))).toBe(firstBytes);
  }, 120_000);

  it("concurrent first requests for a new seq collapse to exactly one build (one R2 put)", async () => {
    const fake = new FakeR2Bucket();
    const svc = createServices(t.db, { snapshots: asR2Bucket(fake) });
    const seq = await svc.catalog.catalogSeq();
    const results = await Promise.all(Array.from({ length: 10 }, () => svc.browseSnapshot.getOrBuild(seq)));
    for (const r of results) expect(r.json).toBe(results[0]!.json);
    expect(fake.puts).toEqual([keyFor(seq)]);
  }, 120_000);

  it("without an R2 binding, builds still serve (fresh every request, never cached)", async () => {
    const svc = createServices(t.db, { snapshots: null });
    const seq = await svc.catalog.catalogSeq();
    const first = await svc.browseSnapshot.getOrBuild(seq);
    const second = await svc.browseSnapshot.getOrBuild(seq);
    expect(JSON.parse(first.json).catalog_seq).toBe(seq);
    expect(JSON.parse(second.json).catalog_seq).toBe(seq);
  }, 120_000);
});

describe("browse snapshot handler", () => {
  const handlerCtx = (services: Services, headers: Record<string, string> = {}, method = "GET") => ({
    req: new Request(`${BASE}/browse-snapshot`, { method, headers }),
    url: new URL(`${BASE}/browse-snapshot`),
    params: {},
    services,
    env: ctx.env as RuntimeEnv,
  });

  const scripted = (seq: number, builds: { count: number }) =>
    fakeServices({
      sync: { catalogSeq: async () => seq },
      browseSnapshot: {
        getOrBuild: async (wanted: number) => {
          builds.count += 1;
          return { seq: wanted, json: JSON.stringify({ catalog_seq: wanted }) };
        },
      },
    });

  it("serves the current seq with ETag seq-{seq} and the seq in the body", async () => {
    const builds = { count: 0 };
    const res = (await handlers.browseSnapshot(handlerCtx(scripted(42, builds)))) as Response;
    expect(res.status).toBe(200);
    expect(res.headers.get("ETag")).toBe('"seq-42"');
    expect(((await res.json()) as { catalog_seq: number }).catalog_seq).toBe(42);
    expect(builds.count).toBe(1);
  });

  it("honours If-None-Match with a 304 before building", async () => {
    const builds = { count: 0 };
    const res = (await handlers.browseSnapshot(handlerCtx(scripted(42, builds), { "if-none-match": '"seq-42"' }))) as Response;
    expect(res.status).toBe(304);
    expect(res.headers.get("ETag")).toBe('"seq-42"');
    expect(builds.count).toBe(0);
  });

  it("a stale If-None-Match builds and serves 200", async () => {
    const builds = { count: 0 };
    const res = (await handlers.browseSnapshot(handlerCtx(scripted(43, builds), { "if-none-match": '"seq-42"' }))) as Response;
    expect(res.status).toBe(200);
    expect(builds.count).toBe(1);
  });

  it("HEAD answers headers with no body", async () => {
    const builds = { count: 0 };
    const res = (await handlers.browseSnapshot(handlerCtx(scripted(42, builds), {}, "HEAD"))) as Response;
    expect(res.status).toBe(200);
    expect(res.headers.get("ETag")).toBe('"seq-42"');
    expect(await res.text()).toBe("");
  });
});

describe("browse snapshot route", () => {
  it("GET /browse-snapshot lazily builds, caches in R2, and serves conditionally", async () => {
    const route = await import("@/app/api/v1/browse-snapshot/route");
    const seq = await services.catalog.catalogSeq();
    const params = { params: Promise.resolve({}) };
    const res = await route.GET(new Request(`${BASE}/browse-snapshot`), params);
    expect(res.status).toBe(200);
    expect(res.headers.get("ETag")).toBe(`"seq-${seq}"`);
    expect(((await res.json()) as { catalog_seq: number }).catalog_seq).toBe(seq);
    // The lazy build wrote the immutable object.
    expect(await t.env.SNAPSHOTS.get(keyFor(seq))).not.toBeNull();
    const cached = await route.GET(new Request(`${BASE}/browse-snapshot`, { headers: { "if-none-match": `"seq-${seq}"` } }), params);
    expect(cached.status).toBe(304);
    try {
      await t.env.SNAPSHOTS.delete(keyFor(seq));
    } catch {
      // Best-effort cleanup; the suite's D1 is throwaway either way.
    }
  }, 120_000);
});

describe("browse snapshot OpenAPI", () => {
  it("documents GET /browse-snapshot", () => {
    expect(DOCUMENTED_PATHS).toContain("/browse-snapshot");
    const doc = buildOpenApiDocument("https://seeds.hues.flowers") as {
      paths: Record<string, { get?: { operationId?: string; responses?: Record<string, unknown> } }>;
    };
    expect(doc.paths["/browse-snapshot"]?.get?.operationId).toBe("getBrowseSnapshot");
    expect(doc.paths["/browse-snapshot"]?.get?.responses).toHaveProperty("304");
  });
});
