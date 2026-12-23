/**
 * Admin sign-in cookie jar: the app server must forward the backend's
 * Set-Cookie headers as DISTINCT headers, never a joined string.
 *
 * Production v2's verify response carries TWO Set-Cookie headers (the
 * Path=/ session plus the legacy Path=/admin clear) and its sign-out
 * carries TWO clears. The app's admin-handler path collapsed them via
 * Headers.get("set-cookie") (Fetch joins with ", ") and re-emitted one
 * header — a browser parses that as ONE cookie with duplicate attributes
 * resolving last-wins, so the session arrived as Path=/admin; Max-Age=0
 * (a dead clear) and sign-in never stuck. Sign-out collapsed in reverse,
 * leaving the live Path=/ session behind.
 *
 * This suite drives the REAL browser path through handleWorkerRequest
 * (the code form posts to /admin/sign-in/verify on the app origin) and
 * applies the response headers to an RFC 6265 jar: path-keyed storage,
 * duplicate attributes last-wins, Max-Age=0 deletes. The jar semantics
 * are the load-bearing part — a split(";")[0] shortcut is the exact
 * weakness that let this ship while every suite stayed green.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCatalogApi, type CatalogApi } from "../../src/data/api";
import { createDataCache, type DataCache } from "../../src/data/cache";
import type { EdgeEntry } from "../../src/server/edge-cache";
import type { VarietyStatusDb } from "../../src/server/variety-status";
import {
  handleWorkerRequest,
  type WorkerAssetsBinding,
  type WorkerDeps,
  type WorkerOgRenderer,
  type WorkerVikeArgs,
  type WorkerVikeRenderer,
  type WorkerVikeResult,
} from "../../server/worker-handler";
import { startStubApi, type StubApi } from "../stub/api-server";
import { fakeCatalogState, fakeLastmodCache } from "./fake-catalog";

const SITE = "https://preview.test";
const SECRET = "jar-revalidate-secret";

const LEGACY_CLEAR = "sf_admin_session=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
const PATH_CLEAR = "sf_admin_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
const SESSION_SHAPE = /^sf_admin_session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/;

/** Browser-faithful cookie jar (RFC 6265 §5.1.4 path-match, §5.3 storage). */
class Rfc6265Jar {
  private cookies: { name: string; value: string; path: string }[] = [];

  store(lines: string[]): void {
    for (const line of lines) {
      const parts = line.split(";");
      const pair = parts[0] ?? "";
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (!name) continue;
      // Duplicate attributes resolve last-wins — a collapsed single
      // header therefore lands at Path=/admin with Max-Age=0.
      let path = "/";
      let maxAge: string | null = null;
      for (const attr of parts.slice(1)) {
        const trimmed = attr.trim();
        const aeq = trimmed.indexOf("=");
        const attrName = (aeq < 0 ? trimmed : trimmed.slice(0, aeq)).trim().toLowerCase();
        const attrValue = aeq < 0 ? "" : trimmed.slice(aeq + 1).trim();
        if (attrName === "path") path = attrValue || "/";
        else if (attrName === "max-age") maxAge = attrValue;
      }
      this.cookies = this.cookies.filter((c) => !(c.name === name && c.path === path));
      if (maxAge !== null && maxAge !== "" && Number(maxAge) <= 0) continue;
      this.cookies.push({ name, value, path });
    }
  }

  storeResponse(res: Response): void {
    this.store(res.headers.getSetCookie());
  }

  /** The Cookie header a browser would present for this request path. */
  headerFor(pathname: string): string | undefined {
    const match = this.cookies.filter(
      (c) => pathname === c.path || (pathname.startsWith(c.path) && (c.path.endsWith("/") || pathname[c.path.length] === "/")),
    );
    return match.length > 0 ? match.map((c) => `${c.name}=${c.value}`).join("; ") : undefined;
  }

  count(name?: string): number {
    return name ? this.cookies.filter((c) => c.name === name).length : this.cookies.length;
  }
}

const req = (path: string, init?: RequestInit): Request => new Request(`${SITE}${path}`, init);

const stubAssets = (): WorkerAssetsBinding => ({
  fetch: async (): Promise<Response> => new Response("asset not found", { status: 404 }),
});

const stubDb = (): VarietyStatusDb => ({
  prepare() {
    return {
      bind() {
        return { first: async <R extends Record<string, unknown>>(): Promise<R | null> => null };
      },
    };
  },
});

const stubVike = (): { calls: WorkerVikeArgs[]; renderVike: WorkerVikeRenderer } => {
  const calls: WorkerVikeArgs[] = [];
  const renderVike: WorkerVikeRenderer = async (args: WorkerVikeArgs): Promise<WorkerVikeResult> => {
    calls.push(args);
    return { statusCode: 200, headers: [["content-type", "text/html; charset=utf-8"]], body: `<!doctype html><html><body>stub page for ${args.urlOriginal}</body></html>` };
  };
  return { calls, renderVike };
};

const stubOg: WorkerOgRenderer = async () => ({ status: 404, headers: {}, body: null });

let stub!: StubApi;
let api!: CatalogApi;
let apiBase = "";

const testDeps = (): { deps: WorkerDeps; cache: DataCache; edge: Map<string, EdgeEntry> } => {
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
    },
    cache,
    edge,
  };
};

const postForm = (path: string, fields: Record<string, string>, cookie?: string): Request =>
  req(path, {
    method: "POST",
    headers: { origin: SITE, "content-type": "application/x-www-form-urlencoded", ...(cookie ? { cookie } : {}) },
    body: new URLSearchParams(fields).toString(),
  });

beforeAll(async () => {
  stub = await startStubApi(fakeCatalogState());
  apiBase = `${stub.url}/api/v1`;
  api = createCatalogApi({ baseUrl: apiBase });
}, 30_000);

afterAll(async () => {
  await stub.close();
});

describe("admin sign-in verify: two Set-Cookie headers survive the app server", () => {
  it("POST /admin/sign-in/verify carries the session AND the legacy clear distinctly; the jar keeps the Path=/ session", async () => {
    const { deps } = testDeps();
    const jar = new Rfc6265Jar();
    await handleWorkerRequest(postForm("/admin/sign-in/request", { email: "ruth@example.com", next: "/admin" }), deps);

    const verified = await handleWorkerRequest(postForm("/admin/sign-in/verify", { email: "ruth@example.com", code: "222222", next: "/admin" }), deps);
    expect(verified.status).toBe(303);
    expect(verified.headers.get("location")).toBe("/admin");

    const set = verified.headers.getSetCookie();
    expect(set).toHaveLength(2);
    expect(set).toContain(LEGACY_CLEAR);
    expect(set.filter((h) => SESSION_SHAPE.test(h))).toHaveLength(1);

    jar.storeResponse(verified);
    expect(jar.count("sf_admin_session")).toBe(1);
    expect(jar.headerFor("/admin")).toMatch(/^sf_admin_session=[^;]+/);
    expect(jar.headerFor("/api/internal/admin/home")).toMatch(/^sf_admin_session=[^;]+/);

    const home = await handleWorkerRequest(req("/admin", { headers: jar.headerFor("/admin") ? { cookie: jar.headerFor("/admin")! } : {} }), deps);
    expect(home.status).toBe(200);
  });
});

describe("admin sign-out: both clears arrive distinctly", () => {
  it("POST /admin/sign-in/sign-out clears the jar at BOTH paths", async () => {
    const { deps } = testDeps();
    const jar = new Rfc6265Jar();
    await handleWorkerRequest(postForm("/admin/sign-in/request", { email: "dustin@hues.flowers", next: "/admin" }), deps);
    const verified = await handleWorkerRequest(postForm("/admin/sign-in/verify", { email: "dustin@hues.flowers", code: "111111", next: "/admin" }), deps);
    expect(verified.status).toBe(303);
    jar.storeResponse(verified);
    expect(jar.count("sf_admin_session")).toBe(1);

    const cookie = jar.headerFor("/admin");
    const out = await handleWorkerRequest(postForm("/admin/sign-in/sign-out", {}, cookie), deps);
    expect(out.status).toBe(303);
    expect(out.headers.get("location")).toBe("/admin/sign-in?signedout=1");

    const set = out.headers.getSetCookie();
    expect(set).toHaveLength(2);
    expect(set).toContain(PATH_CLEAR);
    expect(set).toContain(LEGACY_CLEAR);

    jar.storeResponse(out);
    expect(jar.count("sf_admin_session")).toBe(0);

    const home = await handleWorkerRequest(req("/admin", { headers: jar.headerFor("/admin") ? { cookie: jar.headerFor("/admin")! } : {} }), deps);
    expect(home.status).toBe(303);
    expect(home.headers.get("location")).toBe("/admin/sign-in?next=%2Fadmin");
  });
});
