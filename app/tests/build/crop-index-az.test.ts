/**
 * Crop A–Z surface contract (acceptance 2+3): drives the BUILT app (vike
 * build + the Node server entry, hermetic SEEDS_API_BASE stub serving the
 * parity catalog) over plain HTTP with no JavaScript — and reads the
 * prerendered /crop artifact itself. Every expectation is hardcoded from
 * the parity fixture's 4 crops (never computed by the app under test):
 *
 *   Common order: Cosmos, Sunflower, Sweet Pea, Testbloom
 *     groups C:[Cosmos] S:[Sunflower, Sweet Pea] T:[Testbloom]
 *   Latin order: Cosmos (fallback), Helianthus annuus, Lathyrus odoratus,
 *     Testbloomia fictitious
 *     groups C:[Cosmos] H:[Sunflower] L:[Sweet Pea] T:[Testbloom]
 *
 * S is live-in-Common/empty-in-Latin; H and L are live-in-Latin/
 * empty-in-Common; exactly one crop (Cosmos) lacks a Latin name.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SITE_URL } from "../../src/site";
import { parityCatalogState } from "../parity/parity-catalog";
import { startStubApi, type StubApi } from "../stub/api-server";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIST = `${APP_ROOT}/dist/client`;
const SECRET = "crop-az-revalidate-secret";

const decodeHtml = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

const meta = (html: string, attr: string, name: string): string | null => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? m[1]! : null;
};

const ldJsonBlocks = (html: string): unknown[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));

interface LdItemList {
  "@type": string;
  itemListElement?: { name?: string }[];
}

/** Card heading texts in document order (h3 inner text, tags stripped). */
const cardHeadingsInOrder = (html: string): string[] =>
  [...decodeHtml(html).matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) =>
    m[1]!.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim(),
  );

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

describe("prerendered /crop artifact (Common mode)", () => {
  const read = (): string => {
    expect(existsSync(`${DIST}/crop/index.html`), "crop/index.html emitted").toBe(true);
    return readFileSync(`${DIST}/crop/index.html`, "utf8");
  };

  it("carries the Common selector, bar, groups, and h3 cards with no indicator", () => {
    const html = read();
    const text = decodeHtml(html);
    // Selector pills, Common active.
    expect(html).toContain('href="/crop"');
    expect(html).toContain('href="/crop?sort=latin"');
    expect(html).toContain("Alphabetize by");
    expect(text).toContain("4 crops in the directory, alphabetical by common name.");
    // Bar: 26 keys, live letters as fragment links, empties as spans.
    const bar = barInner(html);
    expect(bar.match(/class="az-key/g)).toHaveLength(26);
    expect(bar).toContain('href="#crop-letter-c"');
    expect(bar).toContain('href="#crop-letter-s"');
    expect(bar).not.toContain('href="#crop-letter-h"');
    expect(bar).toContain("no crops");
    expect(bar).not.toContain("aria-current");
    // Grouped sections with focusable headings; cards as h3.
    expect(html).toContain('id="crop-letter-c"');
    expect(html).toContain('id="crop-letter-s"');
    expect(html).toContain('id="crop-letter-t"');
    expect(html).toContain('tabindex="-1"');
    expect(cardHeadingsInOrder(html)).toEqual(["Cosmos", "Sunflower", "Sweet Pea", "Testbloom"]);
    expect(html).not.toContain("no Latin name recorded");
  });

  it("keeps the Common head exactly indexable (canonical /crop, index robots)", () => {
    const html = read();
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/crop"`);
    expect(meta(html, "name", "robots")).toBe("index, follow");
    expect(html).toContain("<title>Flower seed crops | seeds.hues.flowers</title>");
  });
});

describe("served /crop (Common floor, no JavaScript)", () => {
  it("serves complete Common-mode HTML with the live-region count line", async () => {
    const res = await get("/crop");
    expect(res.status).toBe(200);
    expect(res.text).toContain('class="crop-index-count"');
    expect(res.text).toContain('aria-live="polite"');
    expect(res.text).toContain('aria-atomic="true"');
    expect(decodeHtml(res.text)).toContain("4 crops in the directory, alphabetical by common name.");
    expect(cardHeadingsInOrder(res.text)).toEqual(["Cosmos", "Sunflower", "Sweet Pea", "Testbloom"]);
    for (const slug of ["cosmos", "sunflower", "sweet-pea", "testbloom"]) {
      expect(res.text).toContain(`/crop/${slug}`);
    }
  });
});

describe("served /crop?sort=latin (Latin floor, no JavaScript)", () => {
  it("serves complete Latin-mode HTML: order, re-keyed bar, note, Latin headings", async () => {
    const res = await get("/crop?sort=latin");
    expect(res.status).toBe(200);
    const html = res.text;
    const text = decodeHtml(html);
    // Count line flips; the derived-count note renders exactly once.
    expect(text).toContain("4 crops in the directory, alphabetical by Latin name.");
    expect(text).toContain("1 crop has no Latin name recorded — it is filed by its common name.");
    expect(text.match(/no Latin name recorded/g)).toHaveLength(1);
    // Latin pill active, Common pill plain.
    expect(html).toContain('href="/crop?sort=latin"');
    // Cards in Latin order with Latin headings; the fallback keeps Cosmos, no secondary line.
    expect(cardHeadingsInOrder(html)).toEqual(["Cosmos", "Helianthus annuus", "Lathyrus odoratus", "Testbloomia fictitious"]);
    expect(html).toContain("crop-card-common");
    for (const slug of ["cosmos", "sunflower", "sweet-pea", "testbloom"]) {
      expect(html, `no crop dropped: ${slug}`).toContain(`/crop/${slug}`);
    }
    // Bar re-keyed: H/L live, S empty; groups match the bar.
    const bar = barInner(html);
    expect(bar).toContain('href="#crop-letter-h"');
    expect(bar).toContain('href="#crop-letter-l"');
    expect(bar).not.toContain('href="#crop-letter-s"');
    expect(bar).not.toContain("aria-current");
    expect(html).toContain('id="crop-letter-h"');
    expect(html).toContain('id="crop-letter-l"');
    expect(html).not.toContain('id="crop-letter-s"');
  });

  it("lists Latin order and card-heading names in JSON-LD", async () => {
    const res = await get("/crop?sort=latin");
    const lists = (ldJsonBlocks(res.text) as LdItemList[]).filter((b) => b["@type"] === "ItemList");
    expect(lists).toHaveLength(1);
    expect(lists[0]!.itemListElement!.map((it) => it.name)).toEqual([
      "Cosmos",
      "Helianthus annuus",
      "Lathyrus odoratus",
      "Testbloomia fictitious",
    ]);
  });

  it("marks Latin a filtered view: same title, canonical /crop, noindex", async () => {
    const res = await get("/crop?sort=latin");
    expect(res.text).toContain("<title>Flower seed crops | seeds.hues.flowers</title>");
    expect(res.text).toContain(`<link rel="canonical" href="${SITE_URL}/crop"`);
    expect(res.text, "og:url canonical too").toContain(`<meta property="og:url" content="${SITE_URL}/crop"`);
    expect(meta(res.text, "name", "robots")).toBe("noindex, follow");
  });
});

describe("forgiving sort parsing over the wire", () => {
  it.each(["/crop?sort=common", "/crop?sort=bogus", "/crop?sort=LATIN"])("renders Common mode for %s", async (path) => {
    const res = await get(path);
    expect(res.status).toBe(200);
    expect(decodeHtml(res.text)).toContain("4 crops in the directory, alphabetical by common name.");
    expect(res.text).not.toContain("no Latin name recorded");
    expect(meta(res.text, "name", "robots")).toBe("index, follow");
  });
});
