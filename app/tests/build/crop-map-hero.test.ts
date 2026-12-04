/**
 * B-1…B-5 hero build suite (crop-map hero §10).
 *
 * ONE hermetic build (parity stub: 4 crops — Cosmos, Sunflower, Sweet Pea,
 * Testbloom) + the Node server entry. B-1 pins the prerendered hero floor
 * (51 controls, idle caption, closed disclosure, no ThemeArt, the Alaska
 * antimeridian tripwire, identical hero in ?sort=latin). B-2 pins the
 * 7-layer control completeness. B-3 pins the bundle boundary (no path data
 * or geometry module in client JS). B-4 enforces the §9 budgets (JS/CSS
 * gz, single 1200w asset ≤ 200 KB over the wire) — FAILING, not
 * reporting. B-5 audits hero links against the page's own crop slugs.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parityCatalogState } from "../parity/parity-catalog";
import { startStubApi, type StubApi } from "../stub/api-server";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIST = `${APP_ROOT}/dist/client`;
const SECRET = "crop-map-hero-secret";

const decodeHtml = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

let stub!: StubApi;
let server!: ChildProcess;
let BASE = "";

async function get(path: string): Promise<{ status: number; text: string }> {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, text: await res.text() };
}

async function getBytes(path: string): Promise<{ status: number; body: Buffer }> {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
}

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

function startServer(apiBase: string): Promise<ChildProcess> {
  return new Promise((resolve, reject) => {
    const child = spawn("node", ["dist-server/serve.mjs"], {
      cwd: APP_ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, PORT: "0", SEEDS_API_BASE: apiBase, SEEDS_REVALIDATE_SECRET: SECRET },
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
      if (!BASE) {
        clearTimeout(timer);
        reject(new Error(`server exited before listening (code ${code}). stderr:\n${stderr}`));
      }
    });
  });
}

beforeAll(async () => {
  stub = await startStubApi(parityCatalogState());
  const apiBase = `${stub.url}/api/v1`;
  await runBuildStep(apiBase, "build");
  await runBuildStep(apiBase, "build:server");
  server = await startServer(apiBase);
}, 290_000);

afterAll(async () => {
  server?.kill("SIGTERM");
  await stub?.close();
});

const readArtifact = (): string => {
  expect(existsSync(`${DIST}/crop/index.html`), "crop/index.html emitted").toBe(true);
  return readFileSync(`${DIST}/crop/index.html`, "utf8");
};

const heroOf = (html: string): string => {
  const m = html.match(/<section class="sfm-hero"[\s\S]*?<\/section>/);
  expect(m, "hero section present").not.toBeNull();
  return m![0]!;
};

const scriptSrcs = (html: string): string[] => [
  ...new Set([
    ...[...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]!),
    ...[...html.matchAll(/<link[^>]*\srel="modulepreload"[^>]*\shref="([^"]+)"/g)].map((m) => m[1]!),
  ]),
];

describe("B-1 prerendered hero floor", () => {
  it("carries the figure with 51 controls, the idle caption, and the closed 51-row disclosure", () => {
    const html = readArtifact();
    const hero = heroOf(html);
    expect(hero).toContain('aria-label="Map of the United States — select a state to see its state flower"');
    expect(hero.match(/data-code="[A-Z]{2}" aria-label="/g)).toHaveLength(51);
    expect(decodeHtml(hero)).toContain("STATE FLOWERS");
    expect(decodeHtml(hero)).toContain("Tap or hover a state to meet its flower.");
    expect(hero).toContain("<details");
    expect(hero.match(/<details[^>]*open/g)).toBeNull();
    expect(hero.match(/<li class="sfm-az-row"/g)).toHaveLength(51);
  });

  it("renders no ThemeArt anywhere on /crop", () => {
    expect(readArtifact()).not.toContain("theme-art");
  });

  it("keeps Alaska's path bbox inside its allotted box (antimeridian tripwire)", () => {
    const hero = heroOf(readArtifact());
    const m = hero.match(/<path id="sfm-p-AK" d="([^"]+)"/);
    expect(m, "Alaska def path present").not.toBeNull();
    const nums = m![1]!.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < nums.length; i += 2) {
      xs.push(nums[i]!);
      ys.push(nums[i + 1]!);
    }
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(16);
    expect(Math.max(...xs)).toBeLessThanOrEqual(272);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(472);
    expect(Math.max(...ys)).toBeLessThanOrEqual(592);
  });

  it("serves the identical hero figure in Common and ?sort=latin modes", async () => {
    const common = await get("/crop");
    const latin = await get("/crop?sort=latin");
    expect(common.status).toBe(200);
    expect(latin.status).toBe(200);
    const figureOf = (html: string): string => {
      const m = html.match(/<figure class="sfm-figure"[\s\S]*?<\/figure>/);
      expect(m, "hero figure present").not.toBeNull();
      return m![0]!;
    };
    expect(figureOf(latin.text)).toBe(figureOf(common.text));
  });
});

describe("B-2 layer completeness", () => {
  it("gives every control group all seven layers (base/art/veil/shade/line/ring/hit)", () => {
    const html = readArtifact();
    const figure = html.match(/<figure class="sfm-figure"[\s\S]*?<\/figure>/)![0];
    const marks = [...figure.matchAll(/data-code="([A-Z]{2})"/g)].map((m) => m.index!);
    // 51 semantic controls + 9 aria-hidden main-map duplicates.
    expect(marks.length).toBe(60);
    for (let i = 0; i < marks.length; i++) {
      const span = figure.slice(marks[i]!, i + 1 < marks.length ? marks[i + 1]! : marks[i]! + 12000);
      for (const layer of ["sfm-base", "sfm-art", "sfm-veil", "sfm-shade", "sfm-line", "sfm-ring", "sfm-hit"]) {
        expect(span, `control #${i} has ${layer}`).toContain(layer);
      }
    }
  });
});

describe("B-3 bundle boundary", () => {
  it("ships no path data and no geometry module in the /crop client JS", async () => {
    const geometry = JSON.parse(readFileSync(`${APP_ROOT}/src/lib/state-map-geometry.json`, "utf8")) as {
      states: Record<string, { d: string }>;
    };
    const sentinel = geometry.states["TX"]!.d.slice(20, 68);
    expect(sentinel.length).toBe(48);
    const page = await get("/crop");
    // Non-vacuous: the sentinel IS in the document (server payload), just never in JS assets.
    expect(page.text).toContain(sentinel);
    const srcs = scriptSrcs(page.text);
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) {
      expect(src, "same-origin script").toMatch(/^\/assets\//);
      const asset = await getBytes(src);
      expect(asset.status, src).toBe(200);
      const js = asset.body.toString("utf8");
      expect(js, `${src} carries no path data`).not.toContain(sentinel);
      expect(js, `${src} carries no geometry module`).not.toContain("state-map-geometry");
    }
  });
});

describe("B-4 budgets (§9 — failing, not reporting)", () => {
  it("holds hero CSS to ≤ 4 KB gz", () => {
    const css = readFileSync(`${APP_ROOT}/src/components/crop/crop-map.css`, "utf8");
    expect(gzipSync(css).length).toBeLessThanOrEqual(4096);
  });

  it("holds hero JS to ≤ 6 KB min+gz (StateFlowerMap module, platform imports external)", async () => {
    const esbuild = await import("esbuild");
    const out = esbuild.buildSync({
      entryPoints: [`${APP_ROOT}/src/components/crop/StateFlowerMap.tsx`],
      bundle: true,
      minify: true,
      write: false,
      jsx: "automatic",
      platform: "browser",
      external: ["react", "react-dom", "vike/client/router"],
    });
    const js = out.outputFiles[0]!.text;
    expect(js).not.toContain("state-map-geometry");
    expect(gzipSync(js).length).toBeLessThanOrEqual(6144);
  });

  it("serves the hero from ONE 1200w asset weighing ≤ 200 KB", async () => {
    const hero = heroOf(readArtifact());
    const urls = new Set(
      [...hero.matchAll(/https:\/\/images\.seeds\.hues\.flowers\/[a-z0-9\-/,._=]+/g)].map((m) => m[0]),
    );
    expect(urls.size, "exactly one hero artwork URL").toBe(1);
    const url = [...urls][0]!;
    expect(url).toContain("width=1200");
    expect(url).toContain("theme/state-flower-map.png");
    const res = await fetch(url, { headers: { Accept: "image/webp" } });
    expect(res.status).toBe(200);
    const bytes = Buffer.from(await res.arrayBuffer()).length;
    expect(bytes, "hero media ≤ 200 KB").toBeLessThanOrEqual(204800);
  });
});

describe("B-5 link audit", () => {
  it("links every hero href to a crop on the page — zero hero 404s, zero /state/ hrefs", () => {
    const html = readArtifact();
    const hero = heroOf(html);
    const rest = html.replace(hero, "");
    const pageSlugs = new Set([...rest.matchAll(/href="\/crop\/([a-z0-9-]+)"/g)].map((m) => m[1]!));
    expect(pageSlugs.size).toBeGreaterThan(0);
    const heroHrefs = [...hero.matchAll(/href="(\/crop\/[a-z0-9-]+)"/g)].map((m) => m[1]!);
    expect(heroHrefs.length).toBeGreaterThan(0);
    for (const href of heroHrefs) {
      expect(href).not.toContain("?");
      expect(pageSlugs.has(href.slice("/crop/".length)), `${href} resolves to a listed crop`).toBe(true);
    }
    expect(hero).not.toContain("/state/");
  });
});
