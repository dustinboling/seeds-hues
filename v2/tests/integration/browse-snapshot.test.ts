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

import { createDb } from "@/lib/db/client";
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

/**
 * D1 rows_read meter. Drizzle's D1 driver reads SELECTs through
 * stmt.raw(), which returns bare rows with no meta, so for raw() the
 * meter re-executes the same bound statement once with all() purely to read
 * meta.rows_read (the result handed back to Drizzle is the untouched
 * raw() result). all()/run() record their own meta; batch() sums each
 * result's meta.
 */
interface RowsReadMeter {
  rowsRead: number;
  statements: number;
  supported: boolean;
  reset: () => void;
}

function meterD1(d1: D1Database): { d1: D1Database; meter: RowsReadMeter } {
  const meter: RowsReadMeter = { rowsRead: 0, statements: 0, supported: true, reset: () => {} };
  meter.reset = () => {
    meter.rowsRead = 0;
    meter.statements = 0;
  };
  const record = (meta: D1Meta | undefined) => {
    meter.statements += 1;
    if (typeof meta?.rows_read !== "number") meter.supported = false;
    else meter.rowsRead += meta.rows_read;
  };
  type Fn = (...args: unknown[]) => unknown;
  const wrapStmt = (stmt: D1PreparedStatement): D1PreparedStatement =>
    new Proxy(stmt, {
      get(target, prop) {
        if (prop === "bind") return (...args: unknown[]) => wrapStmt(target.bind(...args));
        if (prop === "raw") {
          return async (...args: unknown[]) => {
            const rows = await (target.raw as unknown as Fn)(...args);
            record((await target.all()).meta);
            return rows;
          };
        }
        if (prop === "all" || prop === "run") {
          return async (...args: unknown[]) => {
            const res = (await (target[prop] as unknown as Fn)(...args)) as D1Result;
            record(res.meta);
            return res;
          };
        }
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === "function" ? (v as Fn).bind(target) : v;
      },
    });
  const wrapped = new Proxy(d1, {
    get(target, prop) {
      if (prop === "prepare") return (sql: string) => wrapStmt(target.prepare(sql));
      if (prop === "batch") {
        return async (stmts: D1PreparedStatement[]) => {
          // Bracket access keeps the portability guardrail (db batch only in atomic()) happy.
          const res = await target["batch"](stmts);
          for (const r of res) record(r.meta);
          return res;
        };
      }
      const v = Reflect.get(target, prop) as unknown;
      return typeof v === "function" ? (v as Fn).bind(target) : v;
    },
  });
  return { d1: wrapped, meter };
}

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

describe("browse snapshot D1 rows_read caps", () => {
  // Measured on the seeded test fixture (seed-data/catalog.json: 778 active
  // varieties, 124 plants, 25 sellers, 17 listings) with the meter above.
  //
  // Warm read: the handler's catalog_seq lookup is one indexed point read of
  // the single catalog_meta row -> meta.rows_read = 1. The snapshot itself
  // comes from R2 (0 D1 rows), and a matching If-None-Match returns 304
  // after the same single lookup.
  const WARM_ROWS_READ_CAP = 1;
  //
  // Cold build: one full snapshot build for a new catalog_seq runs 38 D1
  // statements (paginated varieties/sellers/crops lists + counts, coverage,
  // small-farm slugs, listing count, media lookups). Originally measured at
  // 23,038 rows_read with the grouped listingStatsSq subquery: on THIS
  // fixture (17 listings) the subquery materialized almost for free and its
  // per-variety probes hit an uncounted temp b-tree. Since migration 0023
  // (performance Slice 3) the same statements LEFT JOIN the maintained
  // variety_listing_stats table — real PK probes, ~1 counted row per
  // variety per statement — re-measuring at exactly 29,035 rows_read
  // (~37 rows per active variety). The inversion is a fixture-density
  // artifact: at production density (1,851 visible listings / 1,174
  // varieties) the subquery's materialization costs ~3,700+ rows per
  // statement while the table join stays at one probe per variety — the
  // production count shape measured 9,471 rows_read with the subquery;
  // the same shape against the maintained table is the Slice 3 gate
  // record's after-measurement (2026-12-20 audit follow-up). The ceiling is the
  // measured value: any added scan, unindexed join, or per-row query
  // pushes it over and fails CI. If the seeded fixture itself changes
  // size, re-measure and update this ceiling deliberately.
  const COLD_BUILD_ROWS_READ_MEASURED = 29_035;
  const COLD_BUILD_ROWS_READ_CAP = COLD_BUILD_ROWS_READ_MEASURED;

  const hctx = (services: Services, headers: Record<string, string> = {}) => ({
    req: new Request(BASE + "/browse-snapshot", { headers }),
    url: new URL(BASE + "/browse-snapshot"),
    params: {},
    services,
    env: ctx.env as RuntimeEnv,
  });

  it("warm R2 hit and 304 read only the catalog_seq row (rows_read <= 1)", async () => {
    const fake = new FakeR2Bucket();
    const m = meterD1(t.env.DB);
    const isolated = createServices(createDb(m.d1), { snapshots: asR2Bucket(fake) });
    const seq = await isolated.catalog.catalogSeq();
    await isolated.browseSnapshot.getOrBuild(seq); // cold build stores the object
    expect(fake.puts).toEqual([keyFor(seq)]);
    if (!m.meter.supported) {
      console.warn("D1 meta.rows_read unsupported by this harness; skipping rows-read assertions");
      return;
    }

    // Service-level warm hit: R2 only, zero D1 statements.
    m.meter.reset();
    await isolated.browseSnapshot.getOrBuild(seq);
    expect(fake.puts).toEqual([keyFor(seq)]);
    console.log("browse snapshot service warm hit rows_read: " + m.meter.rowsRead + " (" + m.meter.statements + " statements)");
    expect(m.meter.statements).toBe(0);
    expect(m.meter.rowsRead).toBe(0);

    // Handler warm 200: catalog_seq lookup + R2 hit.
    m.meter.reset();
    const ok = (await handlers.browseSnapshot(hctx(isolated))) as Response;
    expect(ok.status).toBe(200);
    console.log("browse snapshot warm 200 rows_read: " + m.meter.rowsRead + " (" + m.meter.statements + " statements)");
    expect(m.meter.statements).toBe(1);
    expect(m.meter.rowsRead).toBeLessThanOrEqual(WARM_ROWS_READ_CAP);

    // Handler 304: catalog_seq lookup only, no build.
    m.meter.reset();
    const notModified = (await handlers.browseSnapshot(hctx(isolated, { "if-none-match": '"seq-' + seq + '"' }))) as Response;
    expect(notModified.status).toBe(304);
    console.log("browse snapshot 304 rows_read: " + m.meter.rowsRead + " (" + m.meter.statements + " statements)");
    expect(m.meter.statements).toBe(1);
    expect(m.meter.rowsRead).toBeLessThanOrEqual(WARM_ROWS_READ_CAP);
    expect(fake.puts).toEqual([keyFor(seq)]);
  }, 120_000);

  it("cold build for a new catalog_seq stays within the measured rows_read ceiling", async () => {
    const fake = new FakeR2Bucket();
    const m = meterD1(t.env.DB);
    const cold = createServices(createDb(m.d1), { snapshots: asR2Bucket(fake) });
    await atomic(t.db, [...nextSeq(t.db)]);
    const seq = await cold.catalog.catalogSeq();

    m.meter.reset();
    const built = await cold.browseSnapshot.getOrBuild(seq);
    expect(built.seq).toBe(seq);
    expect(fake.puts).toEqual([keyFor(seq)]);
    if (!m.meter.supported) {
      console.warn("D1 meta.rows_read unsupported by this harness; skipping rows-read assertions");
      return;
    }
    const varieties = (await t.env.DB.prepare("SELECT count(*) AS n FROM varieties WHERE status = 'active' AND deleted_at IS NULL").first<{ n: number }>())!.n;
    console.log(
      "browse snapshot cold build rows_read: " + m.meter.rowsRead + " (" + m.meter.statements + " statements, " + varieties + " active varieties, cap " + COLD_BUILD_ROWS_READ_CAP + ")",
    );
    expect(m.meter.rowsRead).toBeGreaterThan(0);
    expect(m.meter.rowsRead).toBeLessThanOrEqual(COLD_BUILD_ROWS_READ_CAP);
    // Proportionality guard: the build is a bounded number of passes over the
    // catalog, so rows_read stays within a small multiple of fixture size.
    // (×40 since 0023: the maintained-table probes are counted per variety
    // per statement — see the ceiling note above.)
    expect(m.meter.rowsRead).toBeLessThanOrEqual(varieties * 40);

    // The handler's cold path adds only the catalog_seq lookup on top.
    const fake2 = new FakeR2Bucket();
    const cold2 = createServices(createDb(m.d1), { snapshots: asR2Bucket(fake2) });
    await atomic(t.db, [...nextSeq(t.db)]);
    m.meter.reset();
    const res = (await handlers.browseSnapshot(hctx(cold2))) as Response;
    expect(res.status).toBe(200);
    expect(fake2.puts.length).toBe(1);
    console.log("browse snapshot handler cold miss rows_read: " + m.meter.rowsRead + " (" + m.meter.statements + " statements)");
    expect(m.meter.rowsRead).toBeLessThanOrEqual(COLD_BUILD_ROWS_READ_CAP + WARM_ROWS_READ_CAP);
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
