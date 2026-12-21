/**
 * Portability + policy guardrails (spec §3.4, FINAL X1/X3/X9/§1.1). Grep-level checks over the
 * source tree so a violation fails `npm run verify`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SELF = "tests/unit/guardrails.test.ts";

function walk(dir: string, exts = /\.(ts|tsx|js|mjs|css)$/): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const p = join(dir, name);
    const st = statSync(join(ROOT, p));
    if (st.isDirectory()) out.push(...walk(p, exts));
    else if (exts.test(name)) out.push(p);
  }
  return out;
}

const RUNTIME = ["app", "components", "lib"].flatMap((d) => walk(d));
const ALL = [...RUNTIME, ...walk("scripts"), ...walk("tests")].filter((f) => f !== SELF);
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

function offenders(files: string[], re: RegExp, allow: string[] = [], code = true): string[] {
  return files.filter((f) => !allow.includes(f) && re.test(code ? stripComments(read(f)) : read(f))).map((f) => relative(".", f));
}

describe("portability guardrails (§3.4)", () => {
  it("env.DB is read only in lib/db/client.ts", () => {
    expect(offenders(RUNTIME, /\benv\.DB\b/, ["lib/db/client.ts"])).toEqual([]);
  });

  it("db.batch() appears only inside atomic()", () => {
    expect(offenders(ALL, /\.batch\(/, ["lib/repositories/atomic.ts"])).toEqual([]);
  });

  it("FTS SQL (MATCH / bm25 / varieties_fts) lives only in lib/repositories/fts.ts", () => {
    expect(offenders(RUNTIME, /\bMATCH\b|bm25\(|varieties_fts/, ["lib/repositories/fts.ts"])).toEqual([]);
  });

  it("raw SQL execution (db.run / db.all / sql.raw / prepare) only in the FTS module or schema DDL", () => {
    expect(offenders(RUNTIME, /\bdb\.(run|all|get|values)\(|\.prepare\(/, ["lib/repositories/fts.ts"])).toEqual([]);
    expect(offenders(RUNTIME, /sql\.raw\(/, ["lib/db/schema.ts"])).toEqual([]);
  });

  it("only lib/db and lib/repositories import Drizzle", () => {
    const bad = RUNTIME.filter((f) => !f.startsWith("lib/db/") && !f.startsWith("lib/repositories/")).filter((f) =>
      /from "drizzle-orm/.test(read(f)),
    );
    expect(bad).toEqual([]);
  });

  it("pages and components never import repositories or the DB directly", () => {
    const ui = RUNTIME.filter((f) => f.startsWith("app/") || f.startsWith("components/"));
    expect(offenders(ui, /from "@\/lib\/(repositories|db)\//)).toEqual([]);
  });

  it("no hand-written AUTOINCREMENT and no PRAGMA in app code", () => {
    expect(offenders(RUNTIME, /AUTOINCREMENT|PRAGMA/i)).toEqual([]);
    const migrations = readdirSync(join(ROOT, "migrations")).filter((f) => f.endsWith(".sql"));
    for (const m of migrations) expect(read(join("migrations", m))).not.toMatch(/AUTOINCREMENT/i);
  });

  it("Worker code imports no Node built-ins", () => {
    expect(offenders(RUNTIME, /from "(node:[a-z_/]+|fs|path|net|child_process|os|crypto|zlib)"/)).toEqual([]);
  });

  it("prices are never floats (no parseFloat / toFixed on the money path)", () => {
    expect(offenders(RUNTIME, /parseFloat\(|\.toFixed\(/)).toEqual([]);
  });
});

describe("prices are stored, never shown (R1)", () => {
  // Storage, the importer, the snapshot allowlist and the DB schema may name price columns;
  // nothing on the path to a page, JSON-LD block or public API payload may.
  const STORAGE = ["lib/db/schema.ts", "lib/catalog/importer.ts", "lib/catalog/input.ts", "lib/catalog/assertions.ts", "lib/repositories/catalog-write.ts", "lib/repositories/snapshot-allowlist.ts", "lib/repositories/snapshot.ts"];
  // jsonld.ts names "price"/"lowPrice" only in its PROHIBITED list (checked by the R4 guard test).
  const PUBLIC_PATH = RUNTIME.filter((f) => !STORAGE.includes(f) && f !== "lib/seo/jsonld.ts");

  it("no page, component, serializer, validator, SEO builder or read repository references a price field", () => {
    expect(offenders(PUBLIC_PATH, /priceCents|priceSource|priceCheckDate|price_cents|price_source|price_check_date|formatPrice|fromPrice|lowPrice/)).toEqual([]);
  });

  it("the scanner is not vacuous (storage still has price columns)", () => {
    expect(offenders(["lib/db/schema.ts"], /priceCents/)).toHaveLength(1);
  });

  it("price sorts are gone from the API", () => {
    expect(offenders(RUNTIME, /price-asc|price-desc/)).toEqual([]);
  });

  it("no page links straight to a productUrl (shop buttons go through /go/{listing_id})", () => {
    const ui = RUNTIME.filter((f) => f.startsWith("app/") || f.startsWith("components/"));
    expect(offenders(ui, /href=\{[^}]*productUrl/)).toEqual([]);
  });
});

describe("policy guardrails", () => {
  it("scanners are not vacuous (they do see the allow-listed files)", () => {
    expect(offenders(["lib/catalog/small-farm-classification.ts"], /SMALL_FARM_BADGE_SLUGS/)).toHaveLength(1);
    expect(offenders(["lib/repositories/atomic.ts"], /\.batch\(/)).toHaveLength(1);
    expect(offenders(["lib/db/client.ts"], /\benv\.DB\b/)).toHaveLength(1);
  });
  it("the retired small-farms-only exclusion model never comes back (Open Directory, 2026-11-19)", () => {
    // The old model rejected sellers by size through exclusion constants in
    // lib/catalog/assertions.ts. Those constants are retired: they must not reappear in
    // runtime code, scripts or tests (this file is the scanner, so it is exempt via SELF).
    const RETIRED = /COMPANY_NAME_EXCLUSION_PATTERN|EXCLUDED_COMPANY_NAMES|EXCLUDED_SELLER_TOKENS|SELLER_EXCLUSION_PATTERN/;
    expect(offenders(RUNTIME, RETIRED)).toEqual([]);
    expect(offenders(ALL, RETIRED)).toEqual([]);
    // The scanner is not vacuous, and the replacement model is really there: assertions.ts
    // gates sellers on US-only + the recorded badge judgment instead.
    expect(RETIRED.test("EXCLUDED_SELLER_TOKENS")).toBe(true);
    const assertions = stripComments(read("lib/catalog/assertions.ts"));
    expect(assertions).toMatch(/US sellers only/);
    expect(assertions).toMatch(/SMALL_FARM_BADGE_SLUGS/);
    // GeoSeed — the standing formerly-excluded example — is recorded NO BADGE, not excluded.
    expect(stripComments(read("lib/catalog/small-farm-classification.ts"))).toMatch(/"geoseed"/);
  });

  // R4 (Slice 0): the structured-data prohibition guards PUBLIC pages. It once
  // allow-listed exactly one file — lib/seo/jsonld.ts, the prohibition-list holder;
  // that module retired with the v2 UI (2026-12-21), so the allow-list is now empty
  // and no runtime file may name those tokens. The admin tree is authenticated and
  // non-indexed, so its copy (e.g. the admin section literally called "Review") is out
  // of the R4 scan's scope. Every other guardrail keeps scanning the full runtime tree
  // including the admin files; this file itself holds the token literals and stays out of
  // the scan set, as before.
  const R4_TOKENS = /AggregateRating|AggregateOffer|FAQPage|priceValidUntil|"Review"|"Product"|"Offer"/;
  const R4_ALLOW: string[] = [];

  /** The admin tree: app/admin/…, lib/admin/…, and top-level lib/admin-*.ts(x). R4 only. */
  function isAdminTree(f: string): boolean {
    if (f.startsWith("app/admin/") || f.startsWith("lib/admin/")) return true;
    return /^lib\/admin-[^/]*\.tsx?$/.test(f);
  }

  it("no Product / Offer / AggregateRating / FAQPage / Review / priceValidUntil outside the prohibition list (R4)", () => {
    expect(offenders(RUNTIME.filter((f) => !isAdminTree(f)), R4_TOKENS, R4_ALLOW)).toEqual([]);
  });

  // Carried over from the retired hotlink guard (2026-12-21): the image-CDN origin
  // lives in exactly one runtime file — the lib/images helper — and the helper only
  // ever scale-downs (the Cloudflare Image Resizing bill guard). The rest of that
  // guard policed the v2 pages' own assets and retired with them.
  it("the image CDN origin lives only in lib/images, and the helper only scale-downs", () => {
    expect(offenders(RUNTIME, /images\.seeds\.hues\.flowers/)).toEqual(["lib/images.ts"]);
    const helper = read("lib/images.ts");
    expect(helper).toMatch(/format=jpeg,fit=scale-down/);
    expect(helper).not.toMatch(/format=auto/);
    expect(helper).not.toMatch(/fit=(cover|crop|pad|contain)/);
  });
  it("no wildcard CORS, no next-pwa", () => {
    expect(offenders(RUNTIME, /Allow-Origin["']?\s*[:,]\s*["']\*["']/)).toEqual([]);
    const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })).not.toContain("next-pwa");
  });

  it("dependency versions are exact pins", () => {
    const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
    for (const [name, v] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      expect(v, name).toMatch(/^\d+\.\d+\.\d+$/);
    }
    expect(pkg.dependencies.next).toMatch(/^16\.4\./);
    expect(pkg.dependencies.react).toMatch(/^19\.3\./);
  });

  it("no checkout / cart / payment code paths", () => {
    expect(RUNTIME.filter((f) => /(^|\/)(checkout|cart|payments?|orders?)(\/|$)/.test(f))).toEqual([]);
    expect(offenders(RUNTIME, /stripe|paypal|add to cart/i)).toEqual([]);
  });
});
