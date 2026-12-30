/**
 * Filtered homepage requests must bypass the static prerender and render
 * the Cutting Garden homepage PLUS the moved-filters notice (Ruling 3).
 * Drives the BUILT app (vike build + the Node server entry, hermetic
 * SEEDS_API_BASE stub serving the browse catalog) over plain HTTP with
 * no JavaScript, Quinn-style.
 *
 * The homepage is prerendered, so dist/client carries a resting
 * index.html + index.pageContext.json — and serve.ts's static step
 * matches files ignoring the query string. A filtered homepage request
 * must reach renderPage instead of the resting static, or the notice is
 * inert end-to-end; the unparameterized homepage keeps serving its
 * prerender (Bea's contract stands).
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

/** The retired treasure-hunt framings: none may appear in served homepage copy. */
const BANNED_FRAMINGS = ["hard-to-find", "hard to find", "rare", "track down", "hunt"];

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

/** The notice strip's primary link href, when the strip renders (entities decoded). */
const primaryHrefOf = (html: string): string | null => {
  const m = /<a[^>]*href="([^"]*)"[^>]*>Browse varieties with this filter<\/a>/.exec(html);
  return m ? m[1]!.replace(/&amp;/g, "&") : null;
};

const hasStrip = (html: string): boolean => html.includes("This link came with a filter:");

/**
 * React escapes ' as &#x27; etc. and separates expressions with <!-- -->:
 * decode and strip before asserting on page TEXT (the slice2-surface
 * pattern). Routing/prerender byte-equality checks stay on the raw HTML.
 */
const decodeHtml = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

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
  it("no preload with a media query comes before the viewport tag (a phone would fetch the tablet hero too)", () => {
    const viewport = staticHtml.indexOf('<meta name="viewport"');
    expect(viewport).toBeGreaterThan(0);
    const early = staticHtml.slice(0, viewport).match(/<link[^>]*rel="preload"[^>]*media=[^>]*>/g) ?? [];
    expect(early).toEqual([]);
    expect(staticHtml.indexOf('class="home-hero-img"')).toBeGreaterThan(viewport);
  });

  it("serves GET /?season=cool from the renderer with the notice strip", async () => {
    const filtered = await get("/?season=cool");
    expect(filtered.status).toBe(200);
    // The renderer's answer, not the resting static's bytes...
    expect(filtered.text).not.toBe(staticHtml);
    // ...carrying the notice strip naming the arrived filter...
    expect(hasStrip(filtered.text)).toBe(true);
    expect(filtered.text).toContain("Cool season");
    expect(primaryHrefOf(filtered.text)).toBe("/variety?season=cool");
    // ...over the complete Cutting Garden homepage.
    expect(filtered.text).toContain("Start with the bouquet");
    expect(filtered.text).toContain('href="/role/focal"');
    expect(filtered.text).not.toContain("Browse the crops");
    expect(filtered.text).toContain("We don't sell seed.");
    expect(filtered.text).not.toContain("packet-grid");
    expect(filtered.text).not.toContain('data-testid="filter-result"');
    // /index.html carries the same prerendered file under its file path, so
    // filter intent bypasses the asset there too — and the renderer owns
    // that URL: Vike routes the homepage at `/`, so its answer is a 404
    // (no resting data served as a filtered answer). No UI links here —
    // the strip commits to `/variety?…` — so the 404 answers hand-crafted
    // URLs only; the unparameterized /index.html still serves its static.
    const filePath = await get("/index.html?season=cool");
    expect(filePath.status).toBe(404);
    expect(filePath.text).not.toBe(staticHtml);
  });

  it("serves GET /?method=trays with the notice naming Start indoors", async () => {
    const filtered = await get("/?method=trays");
    expect(filtered.status).toBe(200);
    expect(filtered.text).not.toBe(staticHtml);
    expect(hasStrip(filtered.text)).toBe(true);
    expect(filtered.text).toContain("Start indoors");
    expect(primaryHrefOf(filtered.text)).toBe("/variety?method=trays");
  });

  it("serves GET /?season=warm&method=direct with the notice naming both filters", async () => {
    const filtered = await get("/?season=warm&method=direct");
    expect(filtered.status).toBe(200);
    expect(hasStrip(filtered.text)).toBe(true);
    expect(filtered.text).toContain("Warm season and Direct sow");
    expect(primaryHrefOf(filtered.text)).toBe("/variety?season=warm&method=direct");
  });

  it("serves GET /?season=banana with 200, no strip, and no error", async () => {
    const res = await get("/?season=banana");
    expect(res.status).toBe(200);
    expect(hasStrip(res.text)).toBe(false);
    expect(res.text).toContain("Start with the bouquet");
  });

  it("serves GET /index.pageContext.json?season=cool from the renderer", async () => {
    const filtered = await get("/index.pageContext.json?season=cool");
    expect(filtered.status).toBe(200);
    // The renderer's data, not the static resting file's bytes...
    expect(filtered.text).not.toBe(staticJson);
    // ...carrying the notice (the client-side arrivals' data path).
    expect(filtered.text).toContain("legacyFilterNotice");
    expect(filtered.text).toContain("/variety?season=cool");
  });

  it("keeps serving the prerender for the unparameterized homepage and pageContext", async () => {
    const home = await get("/");
    expect(home.status).toBe(200);
    expect(home.text).toBe(staticHtml);
    expect(hasStrip(home.text)).toBe(false);
    // The no-JS prerender carries the whole Cutting Garden page hero to
    // closing line, with the settled string in the served bytes. The stub
    // catalog's crops (sweet-pea + testbloom cool, cosmos warm) pin the
    // season counts; the painting rides as img + preload, direct URL.
    // Copy assertions run on decoded text: React entity-escapes the
    // apostrophe in the wispy definition and comment-separates the
    // interpolated season counts in the raw SSR bytes.
    const homeText = decodeHtml(home.text);
    for (const text of [
      "Discover cut flowers, and where to get their seed",
      "hero-cutting-garden-panorama.webp",
      "Start with the bouquet",
      "The stars — the big, showy blooms the bouquet is built around.",
      "The wispy finish — and the spillers that drape over the vase's edge.",
      "Cool-season (2)",
      "Warm-season (1)",
      "Recently restocked and newly listed",
      "We don't sell seed.",
      "varieties have no seller yet",
    ]) {
      expect(homeText, `prerender contains: ${text}`).toContain(text);
    }
    expect(home.text).toContain('rel="preload"');
    expect(home.text).not.toContain("New to cut flowers? Start here");
    expect(home.text).not.toContain("Sell flower seed? Join the directory");
    expect(home.text).not.toContain("packet-grid");
    const data = await get("/index.pageContext.json");
    expect(data.status).toBe(200);
    expect(data.text).toBe(staticJson);
    const filePath = await get("/index.html");
    expect(filePath.status).toBe(200);
    expect(filePath.text).toBe(staticHtml);
  });

  it("serves no treasure-hunt framing on the homepage, resting or filtered", async () => {
    const bodies = [staticHtml, (await get("/?season=cool")).text];
    for (const body of bodies) {
      const lower = body.toLowerCase();
      for (const framing of BANNED_FRAMINGS) expect(lower, `banned framing: ${framing}`).not.toContain(framing);
    }
  });

  it("keeps serving a non-homepage asset carrying an unrelated query string", async () => {
    const res = await fetch(`${BASE}/fonts/fraunces-var.woff2?version=1`);
    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).equals(fontBytes)).toBe(true);
  });
});
