/**
 * Quinn F1 repair: filtered homepage requests must bypass the static
 * prerender. Drives the BUILT app (vike build + the Node server entry,
 * hermetic SEEDS_API_BASE stub serving the browse catalog) over plain
 * HTTP with no JavaScript, Quinn-style.
 *
 * The homepage is prerendered, so dist/client carries a resting
 * index.html + index.pageContext.json — and serve.ts's static step
 * matches files ignoring the query string. A filtered homepage request
 * must reach renderPage instead of the resting static, or the filter
 * layer is inert end-to-end; the unparameterized homepage keeps serving
 * its prerender (Bea's contract stands).
 *
 * Expectations come from the fixture catalog (sweet-pea + testbloom
 * cool, cosmos warm), never from the app under test.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startStubApi, type StubApi } from "../stub/api-server";
import { browseCatalogState } from "../unit/browse-catalog";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIST = `${APP_ROOT}/dist/client`;

const STATIC_HTML_PATH = `${DIST}/index.html`;
const STATIC_JSON_PATH = `${DIST}/index.pageContext.json`;
const FONT_PATH = `${DIST}/fonts/fraunces-var.woff2`;

/** Fixture-derived totals (sweet-pea + testbloom cool, cosmos warm). */
const CROPS = browseCatalogState().crops;
const RESTING_TOTAL = CROPS.length;
const COOL_TOTAL = CROPS.filter((c) => c.season_class === "cool_season_hardy_annual").length;
const pluralCrop = (n: number): string => `${n} crop${n === 1 ? "" : "s"}`;

let stub!: StubApi;
let server!: ChildProcess;
let BASE = "";
let staticHtml = "";
let staticJson = "";
let fontBytes: Buffer = Buffer.of();

async function get(path: string): Promise<{ status: number; text: string; buf: Buffer }> {
  const res = await fetch(`${BASE}${path}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, text: buf.toString("utf8"), buf };
}

/** The home count line's text (data-testid="filter-result"), entities decoded. */
const countLineOf = (html: string): string | null => {
  const m = /data-testid="filter-result"[^>]*>([^<]*)</.exec(html);
  return m ? m[1]!.replace(/&amp;/g, "&") : null;
};

/**
 * The build reads its catalog data from the in-process stub, so it must run
 * WITHOUT blocking the event loop (execFileSync would deadlock the stub:
 * the build waits for API reads the blocked loop can never serve).
 */
function runBuildStep(apiBase: string, script: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("npm", ["run", script], {
      cwd: APP_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production", FORCE_COLOR: "0", SEEDS_API_BASE: apiBase },
    });
    let output = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      output += chunk.toString();
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`npm run ${script} timed out:\n${output}`));
    }, 280_000);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`npm run ${script} failed (code ${code}):\n${output}`));
    });
  });
}

beforeAll(async () => {
  stub = await startStubApi(browseCatalogState());
  const apiBase = `${stub.url}/api/v1`;
  await runBuildStep(apiBase, "build");
  await runBuildStep(apiBase, "build:server");
  // The prerender contract: the resting static must exist, or the bypass
  // below proves nothing (every request would render for want of a file).
  if (!existsSync(STATIC_HTML_PATH)) throw new Error("prerendered index.html missing from dist/client");
  if (!existsSync(STATIC_JSON_PATH)) throw new Error("prerendered index.pageContext.json missing from dist/client");
  if (!existsSync(FONT_PATH)) throw new Error("font asset missing from dist/client");
  staticHtml = readFileSync(STATIC_HTML_PATH, "utf8");
  staticJson = readFileSync(STATIC_JSON_PATH, "utf8");
  fontBytes = readFileSync(FONT_PATH);
  server = await new Promise<ChildProcess>((resolve, reject) => {
    const child = spawn("node", ["dist-server/serve.mjs"], {
      cwd: APP_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, PORT: "0", SEEDS_API_BASE: apiBase },
    });
    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`server did not print its listening line in time. stderr:\n${stderr}`));
    }, 30_000);
    child.stdout?.on("data", (chunk: Buffer) => {
      const match = /listening on (http:\/\/\S+)/.exec(chunk.toString());
      if (match) {
        clearTimeout(timer);
        BASE = match[1]!;
        resolve(child);
      }
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited before listening (code ${code}). stderr:\n${stderr}`));
    });
  });
}, 290_000);

afterAll(async () => {
  server?.kill("SIGTERM");
  await stub?.close();
});

describe("filtered homepage requests bypass the static prerender", () => {
  it("serves GET /?season=cool from the renderer, not the resting prerender", async () => {
    const filtered = await get("/?season=cool");
    expect(filtered.status).toBe(200);
    // The renderer's answer, not the resting static's bytes...
    expect(filtered.text).not.toBe(staticHtml);
    // ...carrying the filtered count line with its label suffix...
    expect(countLineOf(filtered.text)).toBe(`${pluralCrop(COOL_TOTAL)} · Cool Season Hardy Annuals`);
    // ...and the resting cap line lifted.
    expect(filtered.text).not.toContain('data-testid="home-crop-cap"');
    // /index.html carries the same prerendered file under its file path, so
    // filter intent bypasses the asset there too — and the renderer owns
    // that URL: Vike routes the homepage at `/`, so its answer is a 404
    // (no resting data served as a filtered answer). No UI links here —
    // every chip commits to `/?…` — so the 404 answers hand-crafted URLs
    // only; the unparameterized /index.html still serves its static.
    const filePath = await get("/index.html?season=cool");
    expect(filePath.status).toBe(404);
    expect(filePath.text).not.toBe(staticHtml);
  });

  it("serves GET /index.pageContext.json?season=cool from the renderer", async () => {
    const filtered = await get("/index.pageContext.json?season=cool");
    expect(filtered.status).toBe(200);
    // The renderer's data, not the static resting file's bytes...
    expect(filtered.text).not.toBe(staticJson);
    // ...carrying the filtered state.
    expect(filtered.text).toContain('"season":"cool"');
  });

  it("keeps serving the prerender for the unparameterized homepage and pageContext", async () => {
    const home = await get("/");
    expect(home.status).toBe(200);
    expect(home.text).toBe(staticHtml);
    expect(countLineOf(home.text)).toBe(pluralCrop(RESTING_TOTAL));
    expect(home.text).toContain('data-testid="home-crop-cap"');
    const data = await get("/index.pageContext.json");
    expect(data.status).toBe(200);
    expect(data.text).toBe(staticJson);
    const filePath = await get("/index.html");
    expect(filePath.status).toBe(200);
    expect(filePath.text).toBe(staticHtml);
  });

  it("keeps serving a non-homepage asset carrying an unrelated query string", async () => {
    const res = await fetch(`${BASE}/fonts/fraunces-var.woff2?version=1`);
    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).equals(fontBytes)).toBe(true);
  });
});
