/**
 * Preview Worker routing table: drives handleWorkerRequest directly (the
 * web-standard fetch handler in server/worker-handler.ts; server/worker.ts
 * is the thin default-only entry workerd loads) with stubbed bindings
 * (ASSETS, D1, Vike render, OG render) and the hermetic catalog stub as
 * the backend origin — every serve.ts route class has its Worker
 * counterpart, and the SEEDS_PREVIEW shield holds over all of them.
 *
 * Each case builds fresh deps (own data cache + edge map), so cases stay
 * isolated; the stub backend is shared read-only except where a case
 * asserts a write arrived (relayed POSTs, floor POSTs, /go clicks).
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCatalogApi, type CatalogApi } from "../../src/data/api";
import { createDataCache, type DataCache } from "../../src/data/cache";
import type { EdgeEntry } from "../../src/server/edge-cache";
import type { VarietyStatusDb } from "../../src/server/variety-status";
import {
  handleWorkerRequest,
  normalizeApiBase,
  type WorkerAssetsBinding,
  type WorkerDeps,
  type WorkerOgRenderer,
  type WorkerVikeArgs,
  type WorkerVikeRenderer,
  type WorkerVikeResult,
} from "../../server/worker-handler";
import { createMemoryMachineFileStore, type MachineFileStore } from "../../src/server/machine-file-store";
import { startStubApi, type StubApi } from "../stub/api-server";
import { fakeCatalogState, fakeLastmodCache } from "./fake-catalog";

const SITE = "https://preview.test";
const SECRET = "worker-revalidate-secret";

const req = (path: string, init?: RequestInit): Request => new Request(`${SITE}${path}`, init);

const textOf = async (res: Response): Promise<string> => await res.text();
const jsonOf = async (res: Response): Promise<unknown> => JSON.parse(await res.text()) as unknown;

interface AssetFile {
  status: number;
  headers: Record<string, string>;
  body: string;
}

const stubAssets = (files: Record<string, AssetFile> = {}): WorkerAssetsBinding => ({
  fetch: async (input: Request): Promise<Response> => {
    const file = files[new URL(input.url).pathname];
    if (!file) return new Response("asset not found", { status: 404 });
    return new Response(file.body, { status: file.status, headers: file.headers });
  },
});

type VarietyRow = { status: string; merged_into_id: number | null; deleted_at: string | null };

const stubDb = (rows: Record<string, VarietyRow> = {}, targets: Record<number, string> = {}): VarietyStatusDb => ({
  prepare(query: string) {
    return {
      bind(...values: Array<string | number | null>) {
        return {
          first: async <R extends Record<string, unknown>>(): Promise<R | null> => {
            if (query.includes("slug =")) {
              const found = rows[String(values[0])];
              return (found ? ({ ...found }) : null) as unknown as R | null;
            }
            const slug = targets[Number(values[0])];
            return (slug ? ({ slug }) : null) as unknown as R | null;
          },
        };
      },
    };
  },
});

interface VikeStub {
  calls: WorkerVikeArgs[];
  renderVike: WorkerVikeRenderer;
}

const stubVike = (impl?: (args: WorkerVikeArgs) => WorkerVikeResult): VikeStub => {
  const calls: WorkerVikeArgs[] = [];
  const renderVike: WorkerVikeRenderer = async (args: WorkerVikeArgs): Promise<WorkerVikeResult> => {
    calls.push(args);
    return (
      impl?.(args) ?? {
        statusCode: 200,
        headers: [["content-type", "text/html; charset=utf-8"]],
        body: `<!doctype html><html><body>stub page for ${args.urlOriginal}</body></html>`,
      }
    );
  };
  return { calls, renderVike };
};

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const stubOg: WorkerOgRenderer = async () => ({
  status: 200,
  headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  body: PNG_BYTES,
});

let stub!: StubApi;
let api!: CatalogApi;
let apiBase = "";

const testDeps = (overrides: Partial<WorkerDeps> = {}): { deps: WorkerDeps; vike: VikeStub; cache: DataCache; edge: Map<string, EdgeEntry> } => {
  const vike = stubVike();
  const cache = createDataCache();
  const edge = new Map<string, EdgeEntry>();
  return {
    deps: {
      assets: stubAssets(),
      db: stubDb(),
      apiBase,
      revalidateSecret: SECRET,
      errorSinkUrl: "",
      siteKey: "test-site-key",
      preview: false,
      api,
      cache,
      edge,
      renderVike: vike.renderVike,
      renderOg: stubOg,
      machineFiles: null,
      lastmod: fakeLastmodCache(),
      ...overrides,
    },
    vike,
    cache,
    edge,
  };
};

/** A capturing error-sink server (the client-errors + 5xx delivery proof). */
async function startSink(): Promise<{ url: string; received: unknown[]; close: () => Promise<void> }> {
  const received: unknown[] = [];
  const server: Server = createServer((reqMsg: IncomingMessage, resMsg: ServerResponse) => {
    const chunks: Buffer[] = [];
    reqMsg.on("data", (chunk: Buffer) => chunks.push(chunk));
    reqMsg.on("end", () => {
      try {
        received.push(JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown);
      } catch {
        received.push(null);
      }
      resMsg.writeHead(200, { "Content-Type": "application/json" }).end("{}");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("sink: could not bind");
  return {
    url: `http://127.0.0.1:${address.port}`,
    received,
    close: () => new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

beforeAll(async () => {
  stub = await startStubApi(fakeCatalogState());
  apiBase = `${stub.url}/api/v1`;
  api = createCatalogApi({ baseUrl: apiBase });
}, 30_000);

afterAll(async () => {
  await stub.close();
});

describe("normalizeApiBase", () => {
  it("defaults to the live API and trims trailing slashes", () => {
    expect(normalizeApiBase(undefined)).toBe("https://seeds.hues.flowers/api/v1");
    expect(normalizeApiBase("")).toBe("https://seeds.hues.flowers/api/v1");
    expect(normalizeApiBase("https://example.test/api/v1///")).toBe("https://example.test/api/v1");
  });
});

describe("POST /internal/revalidate", () => {
  it("purges the data cache and the edge map for the tag's paths", async () => {
    const { deps, cache, edge } = testDeps();
    await cache.get("probe", async () => ({ value: 1, paths: ["/variety/sweet-pea-kings-ransom"] }));
    const entry: EdgeEntry = { status: 200, headers: [["content-type", "text/html"]], body: "stale" };
    edge.set("/variety/sweet-pea-kings-ransom", entry);
    edge.set("/variety/sweet-pea-kings-ransom?small_farm=true", entry);
    edge.set("/seller/blue-ridge-seeds", entry);
    const res = await handleWorkerRequest(
      req("/internal/revalidate", {
        method: "POST",
        headers: { authorization: `Bearer ${SECRET}`, "content-type": "application/json" },
        body: JSON.stringify({ tags: ["variety:sweet-pea-kings-ransom"] }),
      }),
      deps,
    );
    expect(res.status).toBe(200);
    const body = (await jsonOf(res)) as { revalidated: boolean; paths: string[] };
    expect(body.revalidated).toBe(true);
    expect(body.paths).toContain("/variety/sweet-pea-kings-ransom");
    expect(cache.peek("probe")).toBeNull();
    expect(edge.has("/variety/sweet-pea-kings-ransom")).toBe(false);
    expect(edge.has("/variety/sweet-pea-kings-ransom?small_farm=true")).toBe(false);
    // An unrelated page's entry survives.
    expect(edge.has("/seller/blue-ridge-seeds")).toBe(true);
  });

  it("refuses a bad secret (401), a bad tag (400), and answers not-configured without a secret (500)", async () => {
    const { deps } = testDeps();
    const badSecret = await handleWorkerRequest(
      req("/internal/revalidate", {
        method: "POST",
        headers: { authorization: "Bearer wrong", "content-type": "application/json" },
        body: JSON.stringify({ tags: ["variety:x"] }),
      }),
      deps,
    );
    expect(badSecret.status).toBe(401);
    const badTag = await handleWorkerRequest(
      req("/internal/revalidate", {
        method: "POST",
        headers: { authorization: `Bearer ${SECRET}`, "content-type": "application/json" },
        body: JSON.stringify({ tags: ["nope"] }),
      }),
      deps,
    );
    expect(badTag.status).toBe(400);
    const unconfigured = await handleWorkerRequest(
      req("/internal/revalidate", {
        method: "POST",
        headers: { authorization: "Bearer x", "content-type": "application/json" },
        body: JSON.stringify({ tags: ["variety:x"] }),
      }),
      { ...deps, revalidateSecret: "" },
    );
    expect(unconfigured.status).toBe(500);
    expect(await jsonOf(unconfigured)).toEqual({ error: "revalidate not configured: set SEEDS_REVALIDATE_SECRET" });
  });
});

describe("machine files: revalidate regeneration serves without a deploy", () => {
  const urlset = (seq: number | null, slugs: string[]): string =>
    `<?xml version="1.0" encoding="UTF-8"?>\n${seq === null ? "" : `<!-- catalog-seq: ${seq} -->\n`}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${slugs
      .map((s) => `<url>\n<loc>https://seeds.hues.flowers/seller/${s}</loc>\n</url>`)
      .join("\n")}\n</urlset>\n`;
  // The pre-fix production shape: a baked asset with NO seq comment (it
  // predates embedding) listing the two fixture sellers.
  const legacyAsset = {
    "/sitemap-sellers.xml": { status: 200, headers: { "Content-Type": "application/xml" }, body: urlset(null, ["blue-ridge-seeds", "prairie-seed-house"]) },
    "/llms.txt": { status: 200, headers: { "Content-Type": "text/plain" }, body: "stale llms body" },
  };
  const revalidateSeller = async (deps: WorkerDeps): Promise<Response> =>
    handleWorkerRequest(
      req("/internal/revalidate", {
        method: "POST",
        headers: { authorization: `Bearer ${SECRET}`, "content-type": "application/json" },
        body: JSON.stringify({ tags: ["seller:new-farm-seeds"] }),
      }),
      deps,
    );

  it("a catalog write + revalidate makes /sitemap-sellers.xml serve the new seller — no deploy, no rebuild", async () => {
    const store = createMemoryMachineFileStore();
    const { deps } = testDeps({ machineFiles: store, assets: stubAssets(legacyAsset) });
    // Before the write: the baked asset answers (the deadlock's stale 83).
    const before = await handleWorkerRequest(req("/sitemap-sellers.xml"), deps);
    expect(await textOf(before)).not.toContain("new-farm-seeds");
    // The catalog write: a new seller lands in the snapshot at seq 101.
    stub.state.snapshot.sellers.push({ id: 3, slug: "new-farm-seeds", region: "GA", country: "US", updated_seq: 101 });
    stub.state.snapshot.catalog_seq = 101;
    try {
      const res = await revalidateSeller(deps);
      expect(res.status).toBe(200);
      // After: the SAME worker, assets untouched, serves the regenerated
      // segment with the new seller, stamped at the new seq.
      const after = await handleWorkerRequest(req("/sitemap-sellers.xml"), deps);
      expect(after.status).toBe(200);
      expect(after.headers.get("content-type")).toContain("application/xml");
      const body = await textOf(after);
      expect(body).toContain("/seller/new-farm-seeds");
      expect(body).toContain("<!-- catalog-seq: 101 -->");
      // llms.txt regenerated in the same pass (the stale asset body is gone).
      const llms = await handleWorkerRequest(req("/llms.txt"), deps);
      const llmsBody = await textOf(llms);
      expect(llmsBody).toContain("# seeds.hues.flowers");
      expect(llmsBody).not.toBe("stale llms body");
      // The stored copy answers conditional requests with its ETag.
      const etag = llms.headers.get("etag");
      expect(etag).toBeTruthy();
      const conditional = await handleWorkerRequest(req("/llms.txt", { headers: { "if-none-match": etag! } }), deps);
      expect(conditional.status).toBe(304);
    } finally {
      stub.state.snapshot.sellers.pop();
      stub.state.snapshot.catalog_seq = 100;
    }
  });

  it("serves the baked asset when its embedded seq is newer than the stored copy", async () => {
    const store = createMemoryMachineFileStore();
    await store.put("sitemap-sellers.xml", urlset(100, ["blue-ridge-seeds"]), 100);
    const { deps } = testDeps({
      machineFiles: store,
      assets: stubAssets({
        "/sitemap-sellers.xml": { status: 200, headers: { "Content-Type": "application/xml" }, body: urlset(150, ["blue-ridge-seeds", "prairie-seed-house"]) },
      }),
    });
    const res = await handleWorkerRequest(req("/sitemap-sellers.xml"), deps);
    const body = await textOf(res);
    expect(body).toContain("<!-- catalog-seq: 150 -->");
    expect(body).toContain("prairie-seed-house");
  });

  it("a regeneration failure never fails the revalidate — the purge stands and the asset keeps serving", async () => {
    const failingStore: MachineFileStore = {
      get: async () => null,
      put: async () => {
        throw new Error("r2 unavailable");
      },
    };
    const { deps } = testDeps({ machineFiles: failingStore, assets: stubAssets(legacyAsset) });
    const res = await revalidateSeller(deps);
    expect(res.status).toBe(200);
    expect(((await jsonOf(res)) as { revalidated: boolean }).revalidated).toBe(true);
    const after = await handleWorkerRequest(req("/sitemap-sellers.xml"), deps);
    expect(await textOf(after)).toContain("blue-ridge-seeds");
  });

  it("without a store wired, revalidate answers as before and sitemaps serve from the assets alone", async () => {
    const { deps } = testDeps({ assets: stubAssets(legacyAsset) });
    const res = await revalidateSeller(deps);
    expect(res.status).toBe(200);
    const after = await handleWorkerRequest(req("/sitemap-sellers.xml"), deps);
    expect(await textOf(after)).not.toContain("new-farm-seeds");
  });
});

describe("the SSR floor POSTs", () => {
  it("POST /report forwards the JSON payload and re-renders with the outcome", async () => {
    const { deps, vike } = testDeps();
    const before = stub.state.forms.received.filter((e) => e.endpoint === "reports").length;
    const res = await handleWorkerRequest(
      req("/report", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          type: "claim",
          target_type: "seller",
          target_ref: "Blue-Ridge-Seeds",
          message: "I run this farm and want to manage its listing, please.",
          contact: "Willa@Example.com",
          turnstile_token: "test-token",
        }).toString(),
      }),
      deps,
    );
    expect(res.status).toBe(200);
    const bodies = stub.state.forms.received.filter((e) => e.endpoint === "reports");
    expect(bodies.length).toBe(before + 1);
    expect(bodies[bodies.length - 1]!.body).toEqual({
      type: "claim",
      target_type: "seller",
      target_ref: "blue-ridge-seeds",
      message: "I run this farm and want to manage its listing, please.",
      contact: "Willa@Example.com",
      turnstile_token: "test-token",
    });
    expect(vike.calls).toHaveLength(1);
    expect(vike.calls[0]!.urlOriginal).toBe("/report");
    expect(vike.calls[0]!.formOutcome).toBeDefined();
  });

  it("POST /add-your-farm forwards and re-renders the same way", async () => {
    const { deps, vike } = testDeps();
    const before = stub.state.forms.received.filter((e) => e.endpoint === "farm").length;
    const res = await handleWorkerRequest(
      req("/add-your-farm", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ farm_name: "Blue Ridge Seeds", website: "https://example.test", turnstile_token: "test-token" }).toString(),
      }),
      deps,
    );
    expect(res.status).toBe(200);
    expect(stub.state.forms.received.filter((e) => e.endpoint === "farm").length).toBe(before + 1);
    expect(vike.calls).toHaveLength(1);
    expect(vike.calls[0]!.urlOriginal).toBe("/add-your-farm");
    expect(vike.calls[0]!.formOutcome).toBeDefined();
  });
});

describe("GET /go/[id]", () => {
  it("relays numeric ids with the m-3 utm_source rename, always no-store", async () => {
    const { deps } = testDeps();
    const res = await handleWorkerRequest(req("/go/1"), deps);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://shop.example.com/blue-ridge/kings-ransom?utm_source=seed-directory&utm_medium=referral");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(res.headers.get("referrer-policy")).toBe("origin");
    expect(stub.state.forms.clicks.some((c) => c.listingId === 1)).toBe(true);
  });

  it("keeps the listing's own query and never renames a seller utm_source", async () => {
    const { deps } = testDeps();
    const withQuery = await handleWorkerRequest(req("/go/3"), deps);
    expect(withQuery.headers.get("location")).toContain("color=red");
    expect(withQuery.headers.get("location")).toContain("utm_source=seed-directory");
    const ownUtm = await handleWorkerRequest(req("/go/4"), deps);
    expect(ownUtm.headers.get("location")).toContain("utm_source=newsletter");
  });

  it("404s non-numeric ids without a backend call; 404/410 pass through", async () => {
    const { deps } = testDeps();
    const clicksBefore = stub.state.forms.clicks.length;
    const bad = await handleWorkerRequest(req("/go/abc"), deps);
    expect(bad.status).toBe(404);
    expect(await textOf(bad)).toBe("Listing not found");
    expect(stub.state.forms.clicks.length).toBe(clicksBefore);
    expect((await handleWorkerRequest(req("/go/2"), deps)).status).toBe(404);
    expect((await handleWorkerRequest(req("/go/999"), deps)).status).toBe(404);
    const gone = await handleWorkerRequest(req("/go/5"), deps);
    expect(gone.status).toBe(410);
    expect(gone.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});

describe("the admin POST actions", () => {
  it("refuses a cross-origin POST without touching the service", async () => {
    const { deps } = testDeps();
    const before = stub.state.admin.received.length;
    const res = await handleWorkerRequest(
      req("/admin/sign-in/request", {
        method: "POST",
        headers: { origin: "https://evil.test", "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ email: "nobody@example.com" }),
      }),
      deps,
    );
    expect(res.status).toBe(403);
    expect(stub.state.admin.received.length).toBe(before);
  });

  it("serves the SPA's JSON vocabulary and the native 303 floor", async () => {
    const { deps } = testDeps();
    const json = await handleWorkerRequest(
      req("/admin/sign-in/request", {
        method: "POST",
        headers: { origin: SITE, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ email: "nobody@example.com" }),
      }),
      deps,
    );
    expect(json.status).toBe(200);
    expect(json.headers.get("content-type")).toContain("application/json");
    expect(json.headers.get("cache-control")).toBe("no-store");
    const jsonBody = (await jsonOf(json)) as { ok: boolean; redirect: string };
    expect(jsonBody.ok).toBe(true);
    expect(jsonBody.redirect.startsWith("/admin/sign-in/code?")).toBe(true);
    const native = await handleWorkerRequest(
      req("/admin/sign-in/request", {
        method: "POST",
        headers: { origin: SITE, "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email: "nobody@example.com" }).toString(),
      }),
      deps,
    );
    expect(native.status).toBe(303);
    expect(native.headers.get("location")).toContain("/admin/sign-in/code?");
  });
});

describe("the admin GET gate", () => {
  it("refuses signed-out sessions with the 303 sign-in round trip", async () => {
    const { deps, vike } = testDeps();
    const res = await handleWorkerRequest(req("/admin"), deps);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/admin/sign-in?next=%2Fadmin");
    expect(vike.calls).toHaveLength(0);
  });

  it("shows the sign-in surface to signed-out visitors", async () => {
    const { deps, vike } = testDeps();
    const res = await handleWorkerRequest(req("/admin/sign-in"), deps);
    expect(res.status).toBe(200);
    expect(vike.calls).toHaveLength(1);
  });

  it("leaves the action paths ungated (they answer POSTs, never pages)", async () => {
    const { deps, vike } = testDeps();
    const res = await handleWorkerRequest(req("/admin/review/decide"), deps);
    expect(res.status).toBe(200);
    expect(vike.calls).toHaveLength(1);
  });
});

describe("GET /api/internal/variety-status/[slug]", () => {
  it("mounts the D1 lookup with the app contract + API headers", async () => {
    const { deps } = testDeps({
      db: stubDb({ "sweet-pea-kings-ransom": { status: "active", merged_into_id: null, deleted_at: null } }),
    });
    const res = await handleWorkerRequest(req("/api/internal/variety-status/sweet-pea-kings-ransom"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(await jsonOf(res)).toEqual({ status: "active", merged_into: null });
    const unknown = await handleWorkerRequest(req("/api/internal/variety-status/no-such-slug"), deps);
    expect(unknown.status).toBe(200);
    expect(await jsonOf(unknown)).toEqual({ status: "unknown", merged_into: null });
  });
});

describe("the backend relays", () => {
  it("proxies /api/v1 reads and writes verbatim", async () => {
    const { deps } = testDeps();
    const direct = await fetch(`${stub.url}/api/v1/crops?limit=1`);
    const relayed = await handleWorkerRequest(req("/api/v1/crops?limit=1"), deps);
    expect(relayed.status).toBe(direct.status);
    expect(await textOf(relayed)).toBe(await direct.text());
    const before = stub.state.forms.received.filter((e) => e.endpoint === "reports").length;
    const write = await handleWorkerRequest(
      req("/api/v1/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "correct", turnstile_token: "tok" }),
      }),
      deps,
    );
    expect(write.status).toBe(201);
    expect(stub.state.forms.received.filter((e) => e.endpoint === "reports").length).toBe(before + 1);
  });

  it("proxies the admin service reads verbatim", async () => {
    const { deps } = testDeps();
    const direct = await fetch(`${stub.url}/api/internal/admin/me`);
    const relayed = await handleWorkerRequest(req("/api/internal/admin/me"), deps);
    expect(relayed.status).toBe(direct.status);
    expect(await textOf(relayed)).toBe(await direct.text());
  });

  it("502s loudly when the backend is unreachable", async () => {
    const downBase = "http://127.0.0.1:9/api/v1";
    const { deps } = testDeps({ apiBase: downBase, api: createCatalogApi({ baseUrl: downBase }) });
    const res = await handleWorkerRequest(req("/api/v1/crops"), deps);
    expect(res.status).toBe(502);
    expect(await jsonOf(res)).toEqual({ error: "backend unreachable" });
  });
});

describe("/healthz, /api/track, /api/client-errors", () => {
  it("answers the uptime hook", async () => {
    const { deps } = testDeps();
    const res = await handleWorkerRequest(req("/healthz"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await textOf(res)).toBe('{"ok":true}');
    const head = await handleWorkerRequest(req("/healthz", { method: "HEAD" }), deps);
    expect(head.status).toBe(200);
    expect(await textOf(head)).toBe("");
  });

  it("beacons /api/track as an unfailable 204, POST only", async () => {
    const { deps } = testDeps();
    expect((await handleWorkerRequest(req("/api/track", { method: "POST", body: "{}" }), deps)).status).toBe(204);
    expect((await handleWorkerRequest(req("/api/track", { method: "POST", body: "not json" }), deps)).status).toBe(204);
    expect((await handleWorkerRequest(req("/api/track", { method: "POST", body: "x".repeat(5000) }), deps)).status).toBe(204);
    const get = await handleWorkerRequest(req("/api/track"), deps);
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST");
  });

  it("relays client errors redacted, always a 204, POST only", async () => {
    const sink = await startSink();
    try {
      const { deps } = testDeps({ errorSinkUrl: sink.url });
      const res = await handleWorkerRequest(
        req("/api/client-errors", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: "Error", message: "broke for willa@example.com", url: "/variety/x?token=abc" }),
        }),
        deps,
      );
      expect(res.status).toBe(204);
      expect(sink.received).toHaveLength(1);
      const report = sink.received[0] as { message: string; url: string };
      expect(report.message).toContain("[email]");
      expect(report.message).not.toContain("willa@example.com");
      expect(report.url).toBe("/variety/x");
      const oversize = await handleWorkerRequest(req("/api/client-errors", { method: "POST", body: "x".repeat(9000) }), deps);
      expect(oversize.status).toBe(204);
      expect(sink.received).toHaveLength(1);
      const get = await handleWorkerRequest(req("/api/client-errors"), deps);
      expect(get.status).toBe(405);
      expect(get.headers.get("allow")).toBe("POST");
    } finally {
      await sink.close();
    }
  });

  it("204s without a sink configured", async () => {
    const { deps } = testDeps();
    expect((await handleWorkerRequest(req("/api/client-errors", { method: "POST", body: "{}" }), deps)).status).toBe(204);
  });
});

describe("/og/[kind]/[slug]", () => {
  it("serves the rendered card, or 404 without one", async () => {
    const { deps } = testDeps();
    const res = await handleWorkerRequest(req("/og/site/default"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG_BYTES);
    const missing = testDeps({ renderOg: async () => ({ status: 404, headers: {}, body: null }) });
    const notFound = await handleWorkerRequest(req("/og/variety/no-such-slug"), missing.deps);
    expect(notFound.status).toBe(404);
  });
});

describe("static assets", () => {
  it("serves ASSETS files with the edge set merged under their own headers", async () => {
    const { deps } = testDeps({
      assets: stubAssets({
        "/manifest.webmanifest": { status: 200, headers: { "Content-Type": "application/manifest+json" }, body: '{"name":"x"}' },
        "/robots.txt": { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "custom" }, body: "robots" },
      }),
    });
    const manifest = await handleWorkerRequest(req("/manifest.webmanifest"), deps);
    expect(manifest.status).toBe(200);
    expect(manifest.headers.get("content-type")).toBe("application/manifest+json");
    // The static-asset default applies when the asset sets no lifetime...
    expect(manifest.headers.get("cache-control")).toBe("public, max-age=3600, stale-while-revalidate=86400");
    expect(await textOf(manifest)).toBe('{"name":"x"}');
    // ...and the asset's own headers survive over the edge set.
    const robots = await handleWorkerRequest(req("/robots.txt"), deps);
    expect(robots.headers.get("cache-control")).toBe("custom");
  });

  it("falls through to the renderer when the asset is missing, and for non-GET/HEAD", async () => {
    const { deps, vike } = testDeps();
    expect((await handleWorkerRequest(req("/about"), deps)).status).toBe(200);
    expect(vike.calls).toHaveLength(1);
    expect((await handleWorkerRequest(req("/manifest.webmanifest", { method: "POST" }), deps)).status).toBe(200);
    expect(vike.calls).toHaveLength(2);
  });
});

describe("the static-prerender bypass for filtered homepage requests", () => {
  // Quinn F1: the homepage is prerendered, so dist/client carries a
  // resting index.html + index.pageContext.json — and asset matching
  // ignores the query string. Filtered homepage requests must reach the
  // renderer instead of the resting static, or the filter layer is inert
  // end-to-end. The unparameterized homepage keeps serving its prerender.
  const RESTING_HTML = "<!doctype html><html><body>resting prerender: 3 crops</body></html>";
  const RESTING_JSON = '{"browse":{"state":{"season":null,"method":null},"total":3}}';
  const FONT_BYTES = "font-bytes";

  const prerenderDeps = (overrides: Partial<WorkerDeps> = {}) =>
    testDeps({
      assets: stubAssets({
        "/": { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: RESTING_HTML },
        "/index.html": { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: RESTING_HTML },
        "/index.pageContext.json": { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" }, body: RESTING_JSON },
        "/fonts/fraunces-var.woff2": { status: 200, headers: { "Content-Type": "font/woff2" }, body: FONT_BYTES },
      }),
      ...overrides,
    });

  it("routes GET /?season=cool to the renderer, not the prerendered asset", async () => {
    const { deps, vike } = prerenderDeps();
    const res = await handleWorkerRequest(req("/?season=cool"), deps);
    expect(res.status).toBe(200);
    expect(vike.calls).toHaveLength(1);
    expect(vike.calls[0]!.urlOriginal).toBe("/?season=cool");
    const body = await textOf(res);
    expect(body).toContain("stub page for /?season=cool");
    expect(body).not.toBe(RESTING_HTML);
  });

  it("routes /index.html and ?method= homepage requests to the renderer too", async () => {
    const { deps, vike } = prerenderDeps();
    expect(await textOf(await handleWorkerRequest(req("/?method=direct"), deps))).toContain("stub page for /?method=direct");
    expect(await textOf(await handleWorkerRequest(req("/index.html?season=cool"), deps))).toContain("stub page for /index.html?season=cool");
    expect(vike.calls).toHaveLength(2);
  });

  it("routes a parameterized .pageContext.json request to the renderer", async () => {
    const { deps, vike } = prerenderDeps();
    const res = await handleWorkerRequest(req("/index.pageContext.json?season=cool"), deps);
    expect(res.status).toBe(200);
    expect(vike.calls).toHaveLength(1);
    expect(vike.calls[0]!.urlOriginal).toBe("/index.pageContext.json?season=cool");
    expect(await textOf(res)).not.toBe(RESTING_JSON);
  });

  it("keeps serving the prerender for the unparameterized homepage and pageContext", async () => {
    const { deps, vike } = prerenderDeps();
    expect(await textOf(await handleWorkerRequest(req("/"), deps))).toBe(RESTING_HTML);
    expect(await textOf(await handleWorkerRequest(req("/index.pageContext.json"), deps))).toBe(RESTING_JSON);
    // A homepage query without filter intent keeps today's behavior too.
    expect(await textOf(await handleWorkerRequest(req("/?utm_source=x"), deps))).toBe(RESTING_HTML);
    expect(vike.calls).toHaveLength(0);
  });

  it("keeps serving a non-homepage asset carrying an unrelated query string", async () => {
    const { deps, vike } = prerenderDeps();
    const res = await handleWorkerRequest(req("/fonts/fraunces-var.woff2?version=1"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("font/woff2");
    expect(await textOf(res)).toBe(FONT_BYTES);
    expect(vike.calls).toHaveLength(0);
  });
});

describe("the static-prerender bypass for /crop?sort= requests", () => {
  // Crop A–Z: /crop is prerendered (Common), so the binding carries the
  // resting crop/index.html — and asset matching ignores the query string.
  // A parameterized crop request must reach the renderer instead, or the
  // sort floor is inert end-to-end (Latin URL serving Common HTML, then a
  // hydration mismatch). The unparameterized crop page keeps its prerender.
  const RESTING_CROP_HTML = "<!doctype html><html><body>resting prerender: common crops</body></html>";

  const cropPrerenderDeps = (overrides: Partial<WorkerDeps> = {}) =>
    testDeps({
      assets: stubAssets({
        "/crop": { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: RESTING_CROP_HTML },
        "/crop/index.html": { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: RESTING_CROP_HTML },
      }),
      ...overrides,
    });

  it("routes GET /crop?sort=latin to the renderer, not the resting prerender", async () => {
    const { deps, vike } = cropPrerenderDeps();
    const res = await handleWorkerRequest(req("/crop?sort=latin"), deps);
    expect(res.status).toBe(200);
    expect(vike.calls).toHaveLength(1);
    expect(vike.calls[0]!.urlOriginal).toBe("/crop?sort=latin");
    expect(await textOf(res)).toContain("stub page for /crop?sort=latin");
  });

  it("bypasses for any sort value (parsing stays forgiving downstream)", async () => {
    const { deps, vike } = cropPrerenderDeps();
    expect(await textOf(await handleWorkerRequest(req("/crop?sort=bogus"), deps))).toContain("stub page for /crop?sort=bogus");
    expect(await textOf(await handleWorkerRequest(req("/crop/index.html?sort=latin"), deps))).toContain(
      "stub page for /crop/index.html?sort=latin",
    );
    expect(vike.calls).toHaveLength(2);
  });

  it("keeps serving the prerender for the unparameterized crop page", async () => {
    const { deps, vike } = cropPrerenderDeps();
    expect(await textOf(await handleWorkerRequest(req("/crop"), deps))).toBe(RESTING_CROP_HTML);
    expect(await textOf(await handleWorkerRequest(req("/crop?utm_source=x"), deps))).toBe(RESTING_CROP_HTML);
    expect(vike.calls).toHaveLength(0);
  });
});

describe("the edge mock + Vike catch-all", () => {
  it("caches variety 200s per variant and bypasses floor states", async () => {
    const vike = stubVike((args) => ({
      statusCode: 200,
      headers: [["content-type", "text/html; charset=utf-8"]],
      body: `page:${args.urlOriginal}`,
    }));
    const { deps } = testDeps({ renderVike: vike.renderVike });
    expect(await textOf(await handleWorkerRequest(req("/variety/sweet-pea-kings-ransom"), deps))).toBe("page:/variety/sweet-pea-kings-ransom");
    expect(await textOf(await handleWorkerRequest(req("/variety/sweet-pea-kings-ransom"), deps))).toBe("page:/variety/sweet-pea-kings-ransom");
    expect(vike.calls).toHaveLength(1);
    // The small-farms variant keys separately from the clean page...
    expect(await textOf(await handleWorkerRequest(req("/variety/sweet-pea-kings-ransom?small_farm=true"), deps))).toBe(
      "page:/variety/sweet-pea-kings-ransom?small_farm=true",
    );
    expect(vike.calls).toHaveLength(2);
    // ...while other query strings render identically without their own entries.
    expect(await textOf(await handleWorkerRequest(req("/variety/sweet-pea-kings-ransom?utm_source=x"), deps))).toBe("page:/variety/sweet-pea-kings-ransom");
    expect(vike.calls).toHaveLength(2);
    // Floor states bypass entirely: never stored, never served.
    await handleWorkerRequest(req("/variety/sweet-pea-kings-ransom?waitlist=join"), deps);
    await handleWorkerRequest(req("/variety/sweet-pea-kings-ransom?waitlist=join"), deps);
    expect(vike.calls).toHaveLength(4);
  });

  it("keys every filtered shop/hub view separately and stores 200s only", async () => {
    const vike = stubVike((args) => ({
      statusCode: args.urlOriginal === "/seller/gone" ? 404 : 200,
      headers: [["content-type", "text/html; charset=utf-8"]],
      body: `page:${args.urlOriginal}`,
    }));
    const { deps } = testDeps({ renderVike: vike.renderVike });
    await handleWorkerRequest(req("/seller/blue-ridge-seeds"), deps);
    await handleWorkerRequest(req("/seller/blue-ridge-seeds"), deps);
    await handleWorkerRequest(req("/seller/blue-ridge-seeds?page=2"), deps);
    await handleWorkerRequest(req("/seller/blue-ridge-seeds?page=2"), deps);
    expect(vike.calls).toHaveLength(2);
    await handleWorkerRequest(req("/seller/gone"), deps);
    await handleWorkerRequest(req("/seller/gone"), deps);
    expect(vike.calls).toHaveLength(4);
    // The browse indexes stay uncached.
    await handleWorkerRequest(req("/seller"), deps);
    await handleWorkerRequest(req("/seller"), deps);
    expect(vike.calls).toHaveLength(6);
  });

  it("never serves or stores client-navigation data (.pageContext.json) from the edge mock", async () => {
    // Quinn F2's sequence: the unfiltered browse data warms first (the
    // tab-bar navigation to /variety), then the filtered tap must get its
    // own data — the variety detail key ignores every query but
    // ?small_farm=true, so a stored JSON entry would answer every later
    // filter with the first fetch's data.
    const vike = stubVike((args) => ({
      statusCode: 200,
      headers: [["content-type", "application/json; charset=utf-8"]],
      body: `json:${args.urlOriginal}`,
    }));
    const { deps, edge } = testDeps({ renderVike: vike.renderVike });
    expect(await textOf(await handleWorkerRequest(req("/variety/index.pageContext.json"), deps))).toBe("json:/variety/index.pageContext.json");
    expect(await textOf(await handleWorkerRequest(req("/variety/index.pageContext.json?color_family=white"), deps))).toBe(
      "json:/variety/index.pageContext.json?color_family=white",
    );
    expect(await textOf(await handleWorkerRequest(req("/variety/index.pageContext.json"), deps))).toBe("json:/variety/index.pageContext.json");
    expect(vike.calls).toHaveLength(3);
    expect(edge.size).toBe(0);
  });

  it("passes the isolate's shared client + cache + request context per render", async () => {
    const { deps, vike, cache } = testDeps();
    const res = await handleWorkerRequest(req("/about?x=1", { headers: { cookie: "sf_session=tok" } }), deps);
    expect(res.status).toBe(200);
    expect(vike.calls).toHaveLength(1);
    const args = vike.calls[0]!;
    expect(args.urlOriginal).toBe("/about?x=1");
    expect(args.catalogApi).toBe(api);
    expect(args.dataCache).toBe(cache);
    expect(args.formOutcome).toBeUndefined();
    expect(args.turnstileSiteKey).toBe("test-site-key");
    expect(args.adminApiBase).toBe(stub.url);
    expect(args.requestCookie).toBe("sf_session=tok");
    // Vike's own headers survive over the edge defaults.
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("strict-transport-security")).toContain("max-age=31536000");
  });

  it("scrubs the admin HTML false positives on admin pages only", async () => {
    const vike = stubVike(() => ({ statusCode: 200, headers: [["content-type", "text/html; charset=utf-8"]], body: "<p>Review review Product</p>" }));
    const { deps } = testDeps({ renderVike: vike.renderVike });
    // Sign in for real through the stub service, then pass the gate.
    await handleWorkerRequest(
      req("/admin/sign-in/request", {
        method: "POST",
        headers: { origin: SITE, "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email: "dustin@hues.flowers" }).toString(),
      }),
      deps,
    );
    const verified = await handleWorkerRequest(
      req("/admin/sign-in/verify", {
        method: "POST",
        headers: { origin: SITE, "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email: "dustin@hues.flowers", code: "111111" }).toString(),
      }),
      deps,
    );
    expect(verified.status).toBe(303);
    const set = verified.headers.getSetCookie();
    expect(set).toHaveLength(2);
    expect(set).toContain("sf_admin_session=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
    const session = set.find((h) => h.includes("Max-Age=604800"))!;
    expect(session).toMatch(/^sf_admin_session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/);
    const cookie = session.split(";")[0]!;
    const home = await handleWorkerRequest(req("/admin", { headers: { cookie } }), deps);
    expect(home.status).toBe(200);
    expect(await textOf(home)).toBe("<p>Rev&#105;ew rev&#105;ew Pro&#100;uct</p>");
    // The public path passes through verbatim.
    expect(await textOf(await handleWorkerRequest(req("/about"), deps))).toBe("<p>Review review Product</p>");
  });

  it("reports 5xx renders to the sink and forces no-store", async () => {
    const sink = await startSink();
    try {
      const failing = stubVike(() => ({
        statusCode: 500,
        headers: [["content-type", "text/html; charset=utf-8"]],
        body: "render broke",
        errorWhileRendering: new Error("boom for willa@example.com"),
      }));
      const { deps } = testDeps({ renderVike: failing.renderVike, errorSinkUrl: sink.url });
      const res = await handleWorkerRequest(req("/variety/x"), deps);
      expect(res.status).toBe(500);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(sink.received).toHaveLength(1);
      expect(JSON.stringify(sink.received[0])).toContain("[email]");
    } finally {
      await sink.close();
    }
  });

  it("serves the app's own 500 page when rendering throws catastrophically", async () => {
    const sink = await startSink();
    try {
      const throwing = stubVike(() => {
        throw new Error("vike exploded");
      });
      const { deps } = testDeps({ renderVike: throwing.renderVike, errorSinkUrl: sink.url });
      const res = await handleWorkerRequest(req("/"), deps);
      expect(res.status).toBe(500);
      expect(res.headers.get("content-type")).toContain("text/html");
      expect(await textOf(res)).toContain("could not be loaded");
      expect(sink.received).toHaveLength(1);
    } finally {
      await sink.close();
    }
  });

  it("shields the double-fault fallback when the failure breaks reporting too", async () => {
    // F-1: the catastrophic catch's own handling inspects the thrown
    // failure to build its report — a renderer failure hostile to that
    // inspection is a double fault, and it must still answer the
    // shielded app 500 (route-class edge headers, forced no-store, the
    // preview shield when set), never the bare plain-text last resort.
    const sink = await startSink();
    try {
      for (const preview of [false, true]) {
        const evil = new Error("x");
        evil.stack = "Error: x\n    at probe";
        Object.defineProperty(evil, "message", {
          get(): string {
            throw new Error("inspection failed");
          },
        });
        const throwing = stubVike(() => {
          throw evil;
        });
        const { deps } = testDeps({ renderVike: throwing.renderVike, errorSinkUrl: sink.url, preview });
        const res = await handleWorkerRequest(req("/about"), deps);
        expect(res.status).toBe(500);
        expect(res.headers.get("content-type")).toContain("text/html");
        expect(await textOf(res)).toContain("could not be loaded");
        expect(res.headers.get("cache-control")).toBe("no-store");
        expect(res.headers.get("strict-transport-security")).toContain("max-age=31536000");
        expect(res.headers.get("content-security-policy")).toContain("default-src");
        expect(res.headers.get("x-robots-tag")).toBe(preview ? "noindex, nofollow" : null);
      }
      // Nothing reached the sink: the report was unbuildable, and the
      // fallback answered anyway.
      expect(sink.received).toHaveLength(0);
    } finally {
      await sink.close();
    }
  });
});

describe("the preview shield", () => {
  it("forces noindex, nofollow over every response class when SEEDS_PREVIEW is set", async () => {
    const { deps } = testDeps({
      preview: true,
      assets: stubAssets({ "/manifest.webmanifest": { status: 200, headers: { "Content-Type": "application/manifest+json" }, body: "{}" } }),
    });
    const paths: Array<{ path: string; init?: RequestInit }> = [
      { path: "/" },
      { path: "/healthz" },
      { path: "/manifest.webmanifest" },
      { path: "/go/1" },
      { path: "/api/v1/crops?limit=1" },
      { path: "/api/internal/variety-status/x" },
    ];
    for (const { path, init } of paths) {
      const res = await handleWorkerRequest(req(path, init), deps);
      expect(`${path} -> ${res.headers.get("x-robots-tag")}`).toBe(`${path} -> noindex, nofollow`);
    }
    const beacon = await handleWorkerRequest(req("/api/track", { method: "POST", body: "{}" }), deps);
    expect(beacon.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const notFound = await handleWorkerRequest(
      req("/no-such-page"),
      {
        ...deps,
        renderVike: async () => ({ statusCode: 404, headers: [["content-type", "text/html; charset=utf-8"]], body: "missing" }),
      },
    );
    expect(notFound.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("serves a disallow-all robots.txt in preview, production bytes otherwise", async () => {
    const production = "User-agent: *\nAllow: /\n";
    const preview = testDeps({
      preview: true,
      assets: stubAssets({ "/robots.txt": { status: 200, headers: { "Content-Type": "text/plain" }, body: production } }),
    });
    const blocked = await handleWorkerRequest(req("/robots.txt"), preview.deps);
    expect(blocked.status).toBe(200);
    expect(blocked.headers.get("content-type")).toContain("text/plain");
    expect(await textOf(blocked)).toBe("User-agent: *\nDisallow: /\n");
    expect(blocked.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const prod = testDeps({ assets: stubAssets({ "/robots.txt": { status: 200, headers: { "Content-Type": "text/plain" }, body: production } }) });
    const served = await handleWorkerRequest(req("/robots.txt"), prod.deps);
    expect(await textOf(served)).toBe(production);
    expect(served.headers.get("x-robots-tag")).toBeNull();
  });

  it("leaves production headers byte-identical when the flag is unset", async () => {
    const { deps } = testDeps();
    expect((await handleWorkerRequest(req("/healthz"), deps)).headers.get("x-robots-tag")).toBe("noindex");
    expect((await handleWorkerRequest(req("/about"), deps)).headers.get("x-robots-tag")).toBeNull();
    expect((await handleWorkerRequest(req("/go/1"), deps)).headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});

describe("prerendered pages at their canonical slash-less URL (Slice 9 Phase C)", () => {
  // The real ASSETS binding's directory behavior: a slash-less request for
  // a prerendered directory 307s to the slash form, the slash form serves
  // the page's index.html (200), and anything else 404s. Production v2
  // serves every page 200 at its canonical slash-less URL and 308s the
  // slash form; the app answers the same shape with its uniform 301.
  const CROP_HTML = "<!doctype html><html><body>crop index</body></html>";
  const ABOUT_DATA_HTML = "<!doctype html><html><body>about data</body></html>";
  const ROOT_HTML = "<!doctype html><html><body>home</body></html>";
  const SW_BYTES = "service-worker-bytes";

  const stubDirectoryAssets = (
    pages: Record<string, string>,
    slashOnly: Record<string, string> = {},
    absoluteLocation = false,
  ): WorkerAssetsBinding => ({
    fetch: async (input: Request): Promise<Response> => {
      const url = new URL(input.url);
      const pathname = url.pathname;
      if (pathname === "/sw.js") {
        return new Response(SW_BYTES, { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8" } });
      }
      if (pathname === "/") {
        return new Response(ROOT_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      if (!pathname.endsWith("/")) {
        if (pages[pathname] !== undefined) {
          const location = absoluteLocation ? `${url.origin}${pathname}/` : `${pathname}/`;
          return new Response(null, { status: 307, headers: { Location: location } });
        }
        return new Response("asset not found", { status: 404 });
      }
      const slashless = pathname.replace(/\/+$/, "") || "/";
      const page = pages[slashless];
      if (page !== undefined) {
        return new Response(page, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      const only = slashOnly[pathname];
      if (only !== undefined) {
        return new Response(only, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      return new Response("asset not found", { status: 404 });
    },
  });

  const PAGES = { "/crop": CROP_HTML, "/about/data": ABOUT_DATA_HTML };

  const directoryDeps = (overrides: Partial<WorkerDeps> = {}) =>
    testDeps({ assets: stubDirectoryAssets(PAGES), ...overrides });

  it("serves a prerendered slash-less page 200 with its body and no Location (never the binding's 307)", async () => {
    const { deps, vike } = directoryDeps();
    const res = await handleWorkerRequest(req("/crop"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(await textOf(res)).toBe(CROP_HTML);
    expect(vike.calls).toHaveLength(0);
  });

  it("serves nested prerendered pages the same way (/about/data)", async () => {
    const { deps, vike } = directoryDeps();
    const res = await handleWorkerRequest(req("/about/data"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(await textOf(res)).toBe(ABOUT_DATA_HTML);
    expect(vike.calls).toHaveLength(0);
  });

  it("serves the slash-less page for HEAD and query-carrying requests too", async () => {
    const { deps, vike } = directoryDeps();
    const head = await handleWorkerRequest(req("/crop", { method: "HEAD" }), deps);
    expect(head.status).toBe(200);
    expect(head.headers.get("location")).toBeNull();
    expect(await textOf(head)).toBe("");
    const query = await handleWorkerRequest(req("/crop?utm_source=x"), deps);
    expect(query.status).toBe(200);
    expect(query.headers.get("location")).toBeNull();
    expect(await textOf(query)).toBe(CROP_HTML);
    expect(vike.calls).toHaveLength(0);
  });

  it("answers an absolute-form directory Location the same way", async () => {
    const { deps, vike } = testDeps({ assets: stubDirectoryAssets(PAGES, {}, true) });
    const res = await handleWorkerRequest(req("/crop"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(await textOf(res)).toBe(CROP_HTML);
    expect(vike.calls).toHaveLength(0);
  });

  it("301s the slash form of a prerendered page to its slash-less canonical, one hop", async () => {
    const { deps, vike } = directoryDeps();
    const res = await handleWorkerRequest(req("/crop/"), deps);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("/crop");
    const nested = await handleWorkerRequest(req("/about/data/"), deps);
    expect(nested.status).toBe(301);
    expect(nested.headers.get("location")).toBe("/about/data");
    // The query string survives (Vike's trailing-slash normalization does the same).
    const query = await handleWorkerRequest(req("/crop/?utm_source=x"), deps);
    expect(query.status).toBe(301);
    expect(query.headers.get("location")).toBe("/crop?utm_source=x");
    expect(vike.calls).toHaveLength(0);
  });

  it("keeps serving a slash-form asset whose slash-less probe 404s (no page there)", async () => {
    const { deps, vike } = testDeps({ assets: stubDirectoryAssets(PAGES, { "/docs/": "docs index" }) });
    const res = await handleWorkerRequest(req("/docs/"), deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(await textOf(res)).toBe("docs index");
    expect(vike.calls).toHaveLength(0);
  });

  it("leaves the root, real files, and unknown paths unchanged", async () => {
    const { deps, vike } = directoryDeps();
    expect(await textOf(await handleWorkerRequest(req("/"), deps))).toBe(ROOT_HTML);
    const sw = await handleWorkerRequest(req("/sw.js"), deps);
    expect(sw.status).toBe(200);
    expect(await textOf(sw)).toBe(SW_BYTES);
    // Unknown paths still fall through to the renderer.
    expect((await handleWorkerRequest(req("/no-such-page"), deps)).status).toBe(200);
    expect((await handleWorkerRequest(req("/no-such-page/"), deps)).status).toBe(200);
    expect(vike.calls).toHaveLength(2);
  });

  it("applies the preview shield to the internally-refetched answer", async () => {
    const { deps } = directoryDeps({ preview: true });
    const res = await handleWorkerRequest(req("/crop"), deps);
    expect(res.status).toBe(200);
    expect(await textOf(res)).toBe(CROP_HTML);
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const slash = await handleWorkerRequest(req("/crop/"), deps);
    expect(slash.status).toBe(301);
    expect(slash.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});
