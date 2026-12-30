/**
 * Slice 2 surface contract (the F5 cure's teeth): builds the real app once
 * and asserts the built output contains every deliverable — each route's
 * complete primary content markers, the generated machine files with Bea's
 * rules, robots byte parity, og separation on every template, and exactly
 * one head block per template (occurrence counts, not first-match). This test
 * fails on any tree where the surface does not exist (it failed on both
 * prior PRs' trees by construction: no routes, no files, no markers).
 */
import { TEXTURE_CROPS } from "../../src/lib/role-overrides";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import type { LastmodCache, SyncSnapshotData } from "../../src/data/types";
import {
  assessCatalogDrift,
  assessLiveSitemap,
  DERIVED_DRIFT_WINDOW,
  parseCatalogSeq,
  type CatalogDriftVerdict,
  type DriftTombstone,
  type LiveSitemapAssessment,
} from "./live-sitemap";
import { runProductionBuild } from "./run-build";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIST = `${APP_ROOT}/dist/client`;
const SITE = "https://seeds.hues.flowers";
const API = "https://seeds.hues.flowers/api/v1";

const read = (rel: string): string => {
  expect(existsSync(`${DIST}/${rel}`), `${rel} emitted`).toBe(true);
  return readFileSync(`${DIST}/${rel}`, "utf8");
};

/**
 * React escapes ' as &#x27; etc. and separates expressions with <!-- -->:
 * decode and strip before asserting on page TEXT.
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

const meta = (html: string, attr: string, name: string): string | null => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? m[1]! : null;
};

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": "seeds-hues-app-tests/0.1" } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function getText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": "seeds-hues-app-tests/0.1" } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.text();
}

// Live sitemap.xml is the seven-segment index (Bea 8.2); the detail URLs
// live in the segment files, so the live-equality assertions read those.
const LIVE_SITEMAP_SEGMENTS = [
  "sitemap-varieties-listed.xml",
  "sitemap-varieties-zero-seller.xml",
  "sitemap-sellers.xml",
  "sitemap-crops.xml",
  "sitemap-series.xml",
  "sitemap-states.xml",
] as const;

/**
 * The changes feed's tombstones after a seq threshold (deletes carry no
 * seq of their own, so the fetch window IS the seq evidence: everything
 * returned for since=T has seq > T). Paginated by next_seq; capped at 50
 * pages — a truncated pool undercounts tombstones, which fails safe
 * (drift reads unexplained, never excused).
 */
async function fetchDeletes(since: number): Promise<DriftTombstone[]> {
  const deletes: DriftTombstone[] = [];
  let cursor = since;
  for (let page = 0; page < 50; page++) {
    const res = await getJson<{ data: { deletes: DriftTombstone[]; next_seq: number; has_more: boolean } }>(
      `${API}/sync/changes?since=${cursor}&limit=1000`,
    );
    deletes.push(...res.data.deletes);
    if (!res.data.has_more) return deletes;
    cursor = res.data.next_seq;
  }
  return deletes;
}

/** Seq-drift evidence for the live comparison, computed in beforeAll. */
interface DriftContext {
  /** Per live segment file: the seq it was baked at (embedded comment, or the derived horizon floor). */
  bakeSeqByFile: Record<string, number>;
  /** Per segment file: the seq the dist build was generated at (its own embedded comment). */
  buildSeqByFile: Record<string, number>;
  /** Tombstone pools keyed by the seq threshold they were fetched after. */
  tombstonesAfter: Map<number, DriftTombstone[]>;
  /** Live-only variety slugs with no snapshot row, resolved via variety-status → survivor slug. */
  mergedSurvivor: Record<string, string | null>;
  survivorIdBySlug: Record<string, number>;
}

let drift: DriftContext;

// Live-data reads, fetched once and shared by the live-equality assertions.
let snapshot: SyncSnapshotData;
/** Per-file live segment bodies — the file name travels with each body. */
let liveSegments: { file: string; body: string }[] = [];
/** Combined live segment XML (the index itself carries no detail URLs). */
let liveSitemap: string;
/** Judgeability verdict for the live-vs-live comparison, computed in beforeAll. */
let liveAssessment: LiveSitemapAssessment;
let cropsTotal = 0;
let firstCrops: { slug: string; commonName: string }[] = [];
/** Live season/role counts over the FULL crop list (cursor-paginated below). */
let liveCoolCount = 0;
let liveWarmCount = 0;
let liveRoleCounts: number[] = [];
let openapiPaths: string[] = [];
let recentFirstVariety = "";
let varietiesTotal = 0;
let sellersTotal = 0;

beforeAll(async () => {
  runProductionBuild({ appRoot: APP_ROOT });
  const [snap, segments, crops, openapi, recent, varieties, sellers] = await Promise.all([
    getJson<SyncSnapshotData>(`${API}/sync/snapshot`),
    Promise.all(LIVE_SITEMAP_SEGMENTS.map(async (seg) => ({ file: seg, body: await getText(`${SITE}/${seg}`) }))),
    getJson<{ data: { slug: string; commonName: string; season_class: string | null; rolePrimary: string | null }[]; meta: { total?: number; nextCursor: string | null } }>(`${API}/crops?limit=100`),
    getJson<{ paths: Record<string, unknown> }>(`${API}/openapi.json`),
    getJson<{ data: { listing: { variety: { varietyName: string } } }[] }>(`${API}/recent?limit=6`),
    getJson<{ meta: { total?: number } }>(`${API}/varieties?limit=1`),
    getJson<{ meta: { total?: number } }>(`${API}/sellers?limit=1`),
  ]);
  snapshot = snap;
  liveSegments = segments;
  // Live /sitemap.xml is the segmented index since cutover (not the pre-cutover
  // single-file urlset): follow it so the per-segment comparisons below see the
  // live URLs. A single-file response still works unchanged.
  let combined = liveSegments.map((seg) => seg.body).join("\n");
  if (combined.includes("<sitemapindex")) {
    const files = [...combined.matchAll(new RegExp(`${SITE.replace(/\./g, "\\.")}/(sitemap-[a-z-]+\\.xml)`, "g"))].map(
      (m) => m[1]!,
    );
    const followed = await Promise.all(
      files.map(async (file) => {
        const r = await fetch(`${SITE}/${file}`);
        if (!r.ok) throw new Error(`GET /${file} -> HTTP ${r.status}`);
        return { file, body: await r.text() };
      }),
    );
    liveSegments = [...liveSegments, ...followed];
    combined = liveSegments.map((seg) => seg.body).join("\n");
  }
  // Forced cannot-judge demonstration (kept, documented): corrupts one live
  // segment read AFTER the real fetch so the skip path engages through the
  // real helper. Run: SLICE2_FORCE_LIVE_UNJUDGEABLE=1 npx vitest run tests/build/slice2-surface.test.ts
  if (process.env.SLICE2_FORCE_LIVE_UNJUDGEABLE === "1") {
    liveSegments = liveSegments.map((seg, i) =>
      i === 0 ? { file: seg.file, body: "<!DOCTYPE html><html><body>deploy window</body></html>" } : seg,
    );
    combined = liveSegments.map((seg) => seg.body).join("\n");
  }
  liveSitemap = combined;
  liveAssessment = assessLiveSitemap(
    liveSegments,
    snapshot.varieties.filter((v) => v.indexable).map((v) => v.slug),
  );
  // A skipped live comparison must be visible in the Verify log — warn here
  // AND skip with the reason in the test below.
  if (!liveAssessment.judgeable) {
    console.warn(`[slice2-surface] live comparison skips: ${liveAssessment.reason}`);
  }
  // Seq-drift evidence (tests/build/live-sitemap.ts carries the invariant):
  // each live segment's bake seq from its own embedded catalog-seq comment
  // — or, for legacy assets with no comment, the derived horizon floor —
  // the dist build's seq from its files' comments, the changes feed's
  // tombstones after each threshold in play, and variety-status merge
  // resolutions for live-only varieties the snapshot no longer knows.
  {
    const liveByFile = new Map(liveSegments.map((s) => [s.file, s.body] as const));
    const derivedFloor = Math.max(0, snapshot.catalog_seq - DERIVED_DRIFT_WINDOW);
    const embedded = LIVE_SITEMAP_SEGMENTS.every((f) => parseCatalogSeq(liveByFile.get(f) ?? "") !== null);
    const bakeSeqByFile: Record<string, number> = {};
    const buildSeqByFile: Record<string, number> = {};
    for (const f of LIVE_SITEMAP_SEGMENTS) {
      bakeSeqByFile[f] = embedded ? parseCatalogSeq(liveByFile.get(f)!)! : derivedFloor;
      buildSeqByFile[f] = parseCatalogSeq(readFileSync(`${DIST}/${f}`, "utf8")) ?? bakeSeqByFile[f];
    }
    const thresholds = new Set([...Object.values(bakeSeqByFile), ...Object.values(buildSeqByFile), snapshot.catalog_seq]);
    const tombstonesAfter = new Map<number, DriftTombstone[]>();
    for (const t of thresholds) {
      tombstonesAfter.set(t, await fetchDeletes(t));
    }
    const slugsOfXml = (xml: string, kind: string): string[] =>
      [...xml.matchAll(new RegExp(`<loc>${SITE}/${kind}/([^<]+)</loc>`, "g"))].map((m) => m[1]!);
    const generatedVarieties = new Set([
      ...slugsOfXml(readFileSync(`${DIST}/sitemap-varieties-listed.xml`, "utf8"), "variety"),
      ...slugsOfXml(readFileSync(`${DIST}/sitemap-varieties-zero-seller.xml`, "utf8"), "variety"),
    ]);
    const snapshotVarietySlugs = new Set(snapshot.varieties.map((v) => v.slug));
    const mergedSurvivor: Record<string, string | null> = {};
    const orphans = liveAssessment.liveVarietySlugs.filter((s) => !snapshotVarietySlugs.has(s) && !generatedVarieties.has(s));
    for (const slug of orphans.slice(0, 200)) {
      try {
        const st = await getJson<{ status: string; merged_into: string | null }>(
          `${SITE}/api/internal/variety-status/${encodeURIComponent(slug)}`,
        );
        mergedSurvivor[slug] = st.status === "merged" ? st.merged_into : null;
      } catch {
        mergedSurvivor[slug] = null;
      }
    }
    drift = {
      bakeSeqByFile,
      buildSeqByFile,
      tombstonesAfter,
      mergedSurvivor,
      survivorIdBySlug: Object.fromEntries(snapshot.varieties.map((v) => [v.slug, v.id] as const)),
    };
  }
  cropsTotal = crops.meta.total ?? crops.data.length;
  firstCrops = crops.data.slice(0, 3);
  // The homepage's season panels and role counts derive from the whole
  // crop list: page through /crops with the meta cursor to count live.
  {
    const all: { slug: string; season_class: string | null; rolePrimary: string | null }[] = [...crops.data];
    let cursor = crops.meta.nextCursor;
    while (cursor) {
      const page = await getJson<{ data: { slug: string; season_class: string | null; rolePrimary: string | null }[]; meta: { nextCursor: string | null } }>(
        `${API}/crops?limit=100&cursor=${encodeURIComponent(cursor)}`,
      );
      all.push(...page.data);
      cursor = page.meta.nextCursor;
    }
    liveCoolCount = all.filter((c) => c.season_class === "cool_season_hardy_annual").length;
    liveWarmCount = all.filter((c) => c.season_class === "warm_season_tender_annual").length;
    liveRoleCounts = ["focal", "spike", "supporting", "filler", "foliage", "texture", "airy-trailing"].map(
      (slug) => all.filter((c) => (TEXTURE_CROPS.has(c.slug) ? "texture" : c.rolePrimary) === slug).length,
    );
  }
  openapiPaths = Object.keys(openapi.paths);
  recentFirstVariety = recent.data[0]?.listing.variety.varietyName ?? "";
  varietiesTotal = varieties.meta.total ?? 0;
  sellersTotal = sellers.meta.total ?? 0;
  // Must clear the 480s build budget above plus the live reads.
}, 500_000);

describe("Slice 2 built surface", () => {
  describe("static set (deliverable 1)", () => {
    it("/about keeps its gated content", () => {
      const text = decodeHtml(read("about/index.html"));
      expect(text).toContain("About seeds.hues.flowers");
      expect(text).toContain("honored within 48 hours");
    });

    it("/about/data ships complete primary content", () => {
      const html = read("about/data/index.html");
      const text = decodeHtml(html);
      expect(text).toContain("About the data");
      expect(text).toContain("How data is collected");
      expect(text).toContain("We honor removal requests within 48 hours");
      expect(text).toContain("Small farm badge");
      expect(text).toContain("HuesSeedFinderBot/1.0 (+https://seeds.hues.flowers/about/bot)");
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers/about/data"');
      expect(html).toContain("<title>About the data | seeds.hues.flowers</title>");
    });

    it("/about/bot ships complete primary content", () => {
      const html = read("about/bot/index.html");
      const text = decodeHtml(html);
      expect(text).toContain("Our crawler");
      expect(text).toContain("honoring any Crawl-delay");
      expect(text).toContain("Removal requests are honored within 48 hours");
      expect(text).toContain("Rate limits");
      expect(text).toContain("HuesSeedFinderBot/1.0 (+https://seeds.hues.flowers/about/bot)");
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers/about/bot"');
      expect(html).toContain("<title>Our crawler (HuesSeedFinderBot) | seeds.hues.flowers</title>");
    });

    it("/api-docs renders the contract facts plus the live endpoint inventory", () => {
      const html = read("api-docs/index.html");
      const text = decodeHtml(html);
      expect(text).toContain("Public API v1");
      expect(text).toContain("Base URL");
      expect(text).toContain("https://seeds.hues.flowers/api/v1");
      expect(text).toContain("OpenAPI 3.1 document (openapi.json)");
      expect(text).toContain("120 requests per minute per IP; 429 with Retry-After when exceeded.");
      expect(text).toContain("ETag on every GET (send If-None-Match for 304). Catalog version is never cached.");
      expect(text).toContain("Opaque cursors: pass meta.nextCursor back as ?cursor=. limit 1–100 (default 24).");
      expect(text).toContain("next_cursor");
      expect(text).toContain("resync_required");
      expect(text).toContain("curl https://seeds.hues.flowers/api/v1/varieties?crop=sweet-pea");
      expect(text).toContain("No prices are published.");
      expect(openapiPaths.length).toBeGreaterThan(0);
      for (const path of openapiPaths) {
        expect(text, `endpoint /api/v1${path} rendered`).toContain(`/api/v1${path}`);
      }
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers/api-docs"');
    });

    it("/privacy ships complete primary content", () => {
      const html = read("privacy/index.html");
      const text = decodeHtml(html);
      expect(text).toContain("Privacy");
      expect(text).toContain("sf_session");
      expect(text).toContain("Cloudflare Turnstile");
      expect(text).toContain("reply STOP to end them");
      expect(text).toContain("no tracking pixels");
      expect(text).toContain("Last updated Dec 13, 2026.");
      // The test build sets no analytics vars: the page says nothing loads.
      expect(text).toContain("No analytics script is currently loaded.");
      expect(text).not.toContain("Google Analytics");
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers/privacy"');
      expect(html).toContain("<title>Privacy | seeds.hues.flowers</title>");
    });

    it("/terms ships complete primary content", () => {
      const html = read("terms/index.html");
      const text = decodeHtml(html);
      expect(text).toContain("Terms of use");
      expect(text).toContain("free, read-only directory run by Hues Floral Park");
      expect(text).toContain("with attribution to seeds.hues.flowers");
      expect(text).toContain("Last updated Nov 16, 2026.");
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers/terms"');
      expect(html).toContain("<title>Terms of use | seeds.hues.flowers</title>");
    });
  });

  describe("/crop index (deliverable 2)", () => {
    it("lists every crop with live variety counts", () => {
      const html = read("crop/index.html");
      const text = decodeHtml(html);
      expect(text).toContain("Crops");
      const m = text.match(/(\d+) crops in the directory, alphabetical by common name\./);
      expect(m, "count line present").not.toBeNull();
      expect(Number(m?.[1]), "rendered crop total equals the live total").toBe(cropsTotal);
      for (const c of firstCrops) {
        expect(text).toContain(c.commonName);
        expect(html).toContain(`/crop/${c.slug}`);
      }
      expect(html).toContain('aria-label="Breadcrumb"');
      expect(html).toContain("Flower seed crops");
      expect(html).toContain('"@type":"ItemList"');
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers/crop"');
      expect(html).toContain("<title>Flower seed crops | seeds.hues.flowers</title>");
    });
  });

  describe("home (deliverable 3)", () => {
    it("replaces the proof page with the real home template", () => {
      const html = read("index.html");
      const text = decodeHtml(html);
      expect(text).not.toContain("Color tokens");
      expect(text).not.toContain("Font stacks");
      expect(text).toContain("Discover cut flowers, and where to get their seed");
      expect(text).toContain("We don't sell seed.");
      expect(text).toContain("especially for people starting out");
      expect(html).toContain("https://media.hues.flowers/seeds/homepage/hero-cutting-garden-panorama.webp");
      expect(html).toContain('rel="preload"');
      expect(text).not.toContain("Hard-to-find flower seed");
      expect(text).not.toContain("Some flower seed is hard to track down");
      expect(html).toContain('role="search"');
      expect(html).toContain('action="/search"');
      // The standalone under-hero coverage line and the vine motif divider
      // were removed (Dustin, 2026-12-20); the hero stat chips carry the
      // counts on their own.
      expect(html).not.toContain('data-testid="coverage-line"');
      expect(html).not.toContain('data-testid="home-motif"');
      expect(html).not.toContain("divider-home");
      expect(html).toContain("images.seeds.hues.flowers");
      // Cutting Garden sections (live-data counts computed in beforeAll):
      // seven roles with verbatim definitions + primary counts in display order.
      expect(text).toContain("Start with the bouquet");
      for (const def of [
        "The stars — the big, showy blooms the bouquet is built around.",
        "The tall spires that give a bouquet its height and outline.",
        "The round, friendly faces that fill out the middle.",
        "The small clustered blooms that tuck into every gap.",
        "The greenery — the base every bouquet is built on.",
        "The pods, berries, seed heads and thistles that make people look twice.",
        "The wispy finish — and the spillers that drape over the vase's edge.",
      ]) {
        expect(text, `role definition: ${def}`).toContain(def);
      }
      const roleCounts = [...html.matchAll(/home-role-count">([^<]+)</g)].map((m) => m[1]);
      expect(roleCounts).toEqual([...liveRoleCounts.map((n) => (n === 1 ? "1 crop" : `${n} crops`)), "The basics"]);
      expect(text).toContain(`Cool-season (${liveCoolCount})`);
      expect(text).toContain(`Warm-season (${liveWarmCount})`);
      // The role tiles link to the role hubs, and the "Browse the crops"
      // section is gone from the homepage entirely (Dustin, 2026-12-20).
      for (const slug of ["focal", "spike", "supporting", "filler", "foliage", "texture", "airy-trailing"]) {
        expect(html).toContain(`href="/role/${slug}"`);
      }
      expect(text).not.toContain("Browse the crops");
      expect(html).not.toContain("crop-grid");
      expect(text).toContain("Recently restocked and newly listed");
      // The shell header's Add Your Farm link rides every page (unchanged
      // by the homepage rebuild — it is nav, not a homepage section).
      expect(text).toContain("Add Your Farm");
      expect(html).toContain('href="/add-your-farm"');
      // The replaced walkthrough/invitation sections are gone.
      expect(text).not.toContain("New to cut flowers? Start here");
      expect(text).not.toContain("Sell flower seed? Join the directory");
      expect(text).not.toContain("Browse by crop");
      expect(text).not.toContain("How this directory works");
      expect(text).not.toContain("see all crops");
      expect(html).not.toContain("packet-grid");
      expect(html).toContain("SearchAction");
      expect(html).toContain("query-input");
      expect(html).toContain("Hues Floral Park");
      expect(html).toContain("<title>seeds.hues.flowers — Discover Cut Flower Seed, and Where to Buy It</title>");
      expect(html).toContain('<link rel="canonical" href="https://seeds.hues.flowers"');
    });

    it("renders the hero stat chips and recent strip from live data", () => {
      const text = decodeHtml(read("index.html"));
      expect(text).toContain(`${varietiesTotal}`);
      expect(text).toContain(`${sellersTotal}`);
      // The duplicated under-hero coverage line is gone: its "with a
      // seller" figure no longer renders anywhere on the homepage.
      expect(text).not.toContain("with a seller");
      if (recentFirstVariety) expect(text).toContain(recentFirstVariety);
    });
  });

  describe("machine files (deliverables 4–6)", () => {
    it("/llms.txt is served with live counts", () => {
      const text = read("llms.txt");
      expect(text.startsWith("# seeds.hues.flowers")).toBe(true);
      expect(text).toContain(
        `${varietiesTotal} flower seed varieties across ${cropsTotal} crops, sold by ${sellersTotal} US sellers (${snapshot.listings.length} listings)`,
      );
      for (const section of ["## Seller policy", "## Data model", "## Key pages", "## Crops", "## Sellers", "## API", "## Legal"]) {
        expect(text).toContain(section);
      }
      expect(text).toContain("/api/v1/openapi.json");
      expect(text).not.toContain('"price"');
    });

    it("/robots.txt is served byte-identical to live + the three additions", () => {
      const expected = readFileSync(fileURLToPath(new URL("../fixtures/robots-expected.txt", import.meta.url)));
      const actual = readFileSync(`${DIST}/robots.txt`);
      expect(actual.equals(expected)).toBe(true);
    });

    it("/sitemap.xml is the index over all seven segments", () => {
      const index = read("sitemap.xml");
      for (const seg of [
        "sitemap-varieties-listed.xml",
        "sitemap-varieties-zero-seller.xml",
        "sitemap-sellers.xml",
        "sitemap-crops.xml",
        "sitemap-series.xml",
        "sitemap-states.xml",
        "sitemap-hubs.xml",
      ]) {
        expect(index).toContain(`${SITE}/${seg}`);
        expect(read(seg).length).toBeGreaterThan(0);
      }
      expect(index.match(/<sitemap>/g)).toHaveLength(7);
    });

    it("keeps pagination URLs out of every generated segment", () => {
      for (const seg of [
        "sitemap.xml",
        "sitemap-varieties-listed.xml",
        "sitemap-varieties-zero-seller.xml",
        "sitemap-sellers.xml",
        "sitemap-crops.xml",
        "sitemap-series.xml",
        "sitemap-states.xml",
        "sitemap-hubs.xml",
      ]) {
        const body = read(seg);
        expect(body, seg).not.toContain("page=");
        expect(body, seg).not.toMatch(/<loc>[^<]*[?&]/);
      }
    });

    it("holds the zero-seller cohort in its own segment (membership vs the live snapshot)", () => {
      const listedIds = new Set(snapshot.listings.map((l) => l.variety_id));
      const listed = snapshot.varieties.filter((v) => v.indexable && listedIds.has(v.id)).slice(0, 5);
      const zero = snapshot.varieties.filter((v) => v.indexable && !listedIds.has(v.id)).slice(0, 5);
      expect(listed.length).toBeGreaterThan(0);
      expect(zero.length).toBeGreaterThan(0);
      const listedFile = read("sitemap-varieties-listed.xml");
      const zeroFile = read("sitemap-varieties-zero-seller.xml");
      for (const v of listed) {
        expect(listedFile).toContain(`${SITE}/variety/${v.slug}`);
        expect(zeroFile).not.toContain(v.slug);
      }
      for (const v of zero) {
        expect(zeroFile).toContain(`${SITE}/variety/${v.slug}`);
        expect(listedFile).not.toContain(v.slug);
      }
    });

    it("lists no removed seller: every seller URL resolves in the live snapshot", () => {
      const sellersFile = read("sitemap-sellers.xml");
      const liveSlugs = new Set(snapshot.sellers.map((s) => s.slug));
      const emitted = [...sellersFile.matchAll(/<loc>https:\/\/seeds\.hues\.flowers\/seller\/([^<]+)<\/loc>/g)].map((m) => m[1]!);
      expect(emitted.length).toBeGreaterThan(0);
      for (const slug of emitted) {
        expect(liveSlugs.has(slug), `generated seller ${slug} is live`).toBe(true);
      }
      expect(sellersFile).not.toContain("angletok");
    });

    it("emits lastmod from the verified cache only (real-or-omitted)", () => {
      const cache = JSON.parse(readFileSync(`${APP_ROOT}/src/data/sitemap-lastmod.json`, "utf8")) as LastmodCache;
      const liveSeq = new Map(snapshot.varieties.map((v) => [v.slug, v.updated_seq] as const));
      const varietyFiles = read("sitemap-varieties-listed.xml") + read("sitemap-varieties-zero-seller.xml");
      let verified = 0;
      for (const [slug, entry] of Object.entries(cache.varieties).slice(0, 50)) {
        if (liveSeq.get(slug) === entry.updated_seq) {
          expect(varietyFiles).toContain(`<lastmod>${entry.updated_at}</lastmod>`);
          verified++;
        }
      }
      expect(verified, "at least one verified lastmod emits").toBeGreaterThan(0);
      for (const [, entry] of Object.entries(cache.varieties)) {
        expect(entry.updated_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      }
      for (const seg of ["sitemap-crops.xml", "sitemap-states.xml", "sitemap-hubs.xml"]) {
        expect(read(seg), seg).not.toContain("<lastmod>");
      }
    });

    it("matches the live URL set per segment (equal, or the drift is fully seq-explained)", async ({ skip }) => {
      // A live read that cannot judge skips LOUDLY — the reason lands in the
      // report and in beforeAll's console.warn. Production's transient state
      // must not fail the gate, and must not silently pass either.
      skip(!liveAssessment.judgeable, liveAssessment.reason);
      const slugsOf = (xml: string, kind: string): string[] =>
        [...xml.matchAll(new RegExp(`<loc>${SITE}/${kind}/([^<]+)</loc>`, "g"))].map((m) => m[1]!).sort();
      // The gate's invariant (tests/build/live-sitemap.ts): divergence
      // between the build and production passes ONLY when catalog sequence
      // fully accounts for every differing slug; anything unexplained
      // fails. Explained drift warns loudly — visible, never silent.
      const spent = new Set<string>();
      const failures: string[] = [];
      const judge = (label: string, verdict: CatalogDriftVerdict): void => {
        if (verdict.status === "explained") console.warn(`[slice2-surface] ${label}: drift explained by catalog seq — ${verdict.reason}`);
        if (verdict.status === "unexplained") failures.push(`${label}: ${verdict.reason}`);
      };
      const pools = (bake: number, build: number) => ({
        tombstonesAfterBake: drift.tombstonesAfter.get(bake) ?? [],
        tombstonesAfterBuild: drift.tombstonesAfter.get(build) ?? [],
        spentTombstones: spent,
      });
      const bakeOf = (file: string): number => drift.bakeSeqByFile[file]!;
      const buildOf = (file: string): number => drift.buildSeqByFile[file]!;
      // (a) Sanity, in drift form: the live asset against the live
      // snapshot's own membership — the asset may lag the catalog, but
      // only by changes that postdate its bake.
      judge(
        "(a) live sitemap vs live snapshot (varieties)",
        assessCatalogDrift({
          kind: "variety",
          generated: snapshot.varieties.filter((v) => v.indexable).map((v) => v.slug),
          live: liveAssessment.liveVarietySlugs,
          rows: snapshot.varieties,
          bakeSeq: bakeOf("sitemap-varieties-listed.xml"),
          buildSeq: snapshot.catalog_seq,
          ...pools(bakeOf("sitemap-varieties-listed.xml"), snapshot.catalog_seq),
          mergedSurvivor: drift.mergedSurvivor,
          survivorIdBySlug: drift.survivorIdBySlug,
        }),
      );
      // (b) The generated set against the live set, per kind.
      const generatedListed = slugsOf(read("sitemap-varieties-listed.xml"), "variety");
      const generatedZero = slugsOf(read("sitemap-varieties-zero-seller.xml"), "variety");
      judge(
        "(b) generated vs live (varieties)",
        assessCatalogDrift({
          kind: "variety",
          generated: [...generatedListed, ...generatedZero],
          live: liveAssessment.liveVarietySlugs,
          rows: snapshot.varieties,
          bakeSeq: bakeOf("sitemap-varieties-listed.xml"),
          buildSeq: buildOf("sitemap-varieties-listed.xml"),
          ...pools(bakeOf("sitemap-varieties-listed.xml"), buildOf("sitemap-varieties-listed.xml")),
          mergedSurvivor: drift.mergedSurvivor,
          survivorIdBySlug: drift.survivorIdBySlug,
        }),
      );
      judge(
        "(b) generated vs live (sellers)",
        assessCatalogDrift({
          kind: "seller",
          generated: slugsOf(read("sitemap-sellers.xml"), "seller"),
          live: slugsOf(liveSitemap, "seller"),
          rows: snapshot.sellers,
          bakeSeq: bakeOf("sitemap-sellers.xml"),
          buildSeq: buildOf("sitemap-sellers.xml"),
          ...pools(bakeOf("sitemap-sellers.xml"), buildOf("sitemap-sellers.xml")),
        }),
      );
      judge(
        "(b) generated vs live (crops)",
        assessCatalogDrift({
          kind: "crop",
          generated: slugsOf(read("sitemap-crops.xml"), "crop"),
          live: slugsOf(liveSitemap, "crop"),
          rows: snapshot.crops,
          bakeSeq: bakeOf("sitemap-crops.xml"),
          buildSeq: buildOf("sitemap-crops.xml"),
          ...pools(bakeOf("sitemap-crops.xml"), buildOf("sitemap-crops.xml")),
        }),
      );
      judge(
        "(b) generated vs live (series)",
        assessCatalogDrift({
          kind: "series",
          generated: slugsOf(read("sitemap-series.xml"), "series"),
          live: slugsOf(liveSitemap, "series"),
          rows: snapshot.series,
          bakeSeq: bakeOf("sitemap-series.xml"),
          buildSeq: buildOf("sitemap-series.xml"),
          ...pools(bakeOf("sitemap-series.xml"), buildOf("sitemap-series.xml")),
        }),
      );
      judge(
        "(b) generated vs live (states)",
        assessCatalogDrift({
          kind: "state",
          generated: slugsOf(read("sitemap-states.xml"), "state"),
          live: slugsOf(liveSitemap, "state"),
          rows: [],
          sellerRows: snapshot.sellers,
          bakeSeq: bakeOf("sitemap-states.xml"),
          buildSeq: buildOf("sitemap-states.xml"),
          ...pools(bakeOf("sitemap-states.xml"), buildOf("sitemap-states.xml")),
        }),
      );
      expect(failures, "every divergence between the build and production must be explained by catalog sequence").toEqual([]);
    });

    it("generates every segment from the API snapshot (hermetic: dist == snapshot, never skips)", () => {
      // The tree's own sitemap generation, judged on EVERY run — including
      // runs where the live comparison above cannot judge. States are not in
      // the snapshot; they stay in the live test only.
      const slugsOf = (xml: string, kind: string): string[] =>
        [...xml.matchAll(new RegExp(`<loc>${SITE}/${kind}/([^<]+)</loc>`, "g"))].map((m) => m[1]!).sort();
      const generatedVarieties = [
        ...slugsOf(read("sitemap-varieties-listed.xml"), "variety"),
        ...slugsOf(read("sitemap-varieties-zero-seller.xml"), "variety"),
      ].sort();
      expect(generatedVarieties, "generated varieties == snapshot indexable varieties").toEqual(
        snapshot.varieties.filter((v) => v.indexable).map((v) => v.slug).sort(),
      );
      expect(slugsOf(read("sitemap-sellers.xml"), "seller"), "generated sellers == snapshot sellers").toEqual(
        snapshot.sellers.map((s) => s.slug).sort(),
      );
      expect(slugsOf(read("sitemap-crops.xml"), "crop"), "generated crops == snapshot crops").toEqual(
        snapshot.crops.map((c) => c.slug).sort(),
      );
      expect(slugsOf(read("sitemap-series.xml"), "series"), "generated series == snapshot series").toEqual(
        snapshot.series.map((s) => s.slug).sort(),
      );
    });
  });

  describe("head contract on every template", () => {
    const TEMPLATES: [rel: string, canonical: string][] = [
      ["index.html", SITE],
      ["about/index.html", `${SITE}/about`],
      ["about/data/index.html", `${SITE}/about/data`],
      ["about/bot/index.html", `${SITE}/about/bot`],
      ["api-docs/index.html", `${SITE}/api-docs`],
      ["privacy/index.html", `${SITE}/privacy`],
      ["terms/index.html", `${SITE}/terms`],
      ["crop/index.html", `${SITE}/crop`],
    ];

    it.each(TEMPLATES)("og:image is the share image, never the canonical (%s)", (rel, canonical) => {
      const html = read(rel);
      const image = meta(html, "property", "og:image");
      const url = meta(html, "property", "og:url");
      expect(image).toBe(`${SITE}/og/site/default`);
      expect(url).toBe(canonical);
      expect(image).not.toBe(url);
      expect(meta(html, "name", "twitter:image")).toBe(image);
      expect(html).toContain(`<link rel="canonical" href="${canonical}"`);
      expect(html).not.toContain('"price"');
    });

    it.each(TEMPLATES)("emits exactly one head block (%s)", (rel, canonical) => {
      // F6 cure: Vike cumulates +Head down the route tree, so presence and
      // first-match reads cannot see a duplicate block — count occurrences.
      const html = read(rel);
      expect(html.match(/<link rel="canonical"/g) ?? [], "canonical count").toHaveLength(1);
      expect(html.match(/<meta name="description"/g) ?? [], "description count").toHaveLength(1);
      expect(html.match(/<meta property="og:url"/g) ?? [], "og:url count").toHaveLength(1);
      expect(html.match(/<meta property="og:image"/g) ?? [], "og:image count").toHaveLength(1);
      expect(html).toContain(`<link rel="canonical" href="${canonical}"`);
    });
  });
});
