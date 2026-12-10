/**
 * /crop without the state-flower map hero (removal acceptance 1+2).
 *
 * ONE hermetic build (parity stub: 4 crops — Cosmos, Sunflower, Sweet Pea,
 * Testbloom) + the Node server entry, following the crop-index-az build
 * pattern. The map hero (shipped as PR #133) is gone: the prerendered
 * artifact and both served modes carry no StateFlowerMap markup, no
 * state-flower-map asset reference, and no hero/intro copy — while the
 * A–Z index itself (bar, letter groups, count line, sort pills) renders
 * exactly as before.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parityCatalogState } from "../parity/parity-catalog";
import { startStubApi, type StubApi } from "../stub/api-server";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIST = `${APP_ROOT}/dist/client`;
const SECRET = "crop-no-map-hero-secret";

const decodeHtml = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

/** The A–Z bar's inner HTML (assertions on keys scope here, never the pills). */
const barInner = (html: string): string => {
  const m = html.match(/<nav aria-label="Browse crops by letter">([\s\S]*?)<\/nav>/);
  expect(m, "A–Z bar present").not.toBeNull();
  return m![1]!;
};

let stub!: StubApi;
let server!: ChildProcess;
let BASE = "";

async function get(path: string): Promise<{ status: number; text: string }> {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, text: await res.text() };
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

/** No map hero anywhere in the document: markup, asset, and copy. */
const expectNoHero = (html: string): void => {
  const text = decodeHtml(html);
  expect(html, "no hero section").not.toContain("sfm-hero");
  expect(html, "no hero figure").not.toContain("sfm-figure");
  expect(html, "no state-flower-map asset reference").not.toContain("state-flower-map");
  expect(html, "no intro paragraph").not.toContain("crop-index-intro");
  expect(text, "no intro copy").not.toContain("Every state flower");
  expect(text, "no tap-a-state copy").not.toContain("Tap a state");
};

/** The A–Z index itself still renders: bar, groups, count, pills. */
const expectIndexIntact = (html: string, mode: "common" | "latin"): void => {
  const text = decodeHtml(html);
  const bar = barInner(html);
  expect(bar.match(/class="az-key/g)).toHaveLength(26);
  expect(html, "letter groups present").toContain('class="crop-letter-heading"');
  expect(html, "count line present").toContain('class="crop-index-count"');
  expect(
    text,
    "count line text",
  ).toContain(
    mode === "latin"
      ? "4 crops in the directory, alphabetical by Latin name."
      : "4 crops in the directory, alphabetical by common name.",
  );
  expect(html, "Common pill").toContain('href="/crop"');
  expect(html, "Latin pill").toContain('href="/crop?sort=latin"');
  expect(html, "selector label").toContain("Alphabetize by");
};

describe("prerendered /crop artifact (Common mode)", () => {
  it("carries no map hero and the intact A–Z index", () => {
    const html = readArtifact();
    expectNoHero(html);
    expectIndexIntact(html, "common");
  });
});

describe("served /crop (both modes, no JavaScript)", () => {
  it("serves Common mode with no hero and the intact index", async () => {
    const res = await get("/crop");
    expect(res.status).toBe(200);
    expectNoHero(res.text);
    expectIndexIntact(res.text, "common");
  });

  it("serves ?sort=latin with no hero and the intact index", async () => {
    const res = await get("/crop?sort=latin");
    expect(res.status).toBe(200);
    expectNoHero(res.text);
    expectIndexIntact(res.text, "latin");
  });
});
