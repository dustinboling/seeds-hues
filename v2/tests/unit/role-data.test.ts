/**
 * Floral-design roles, data layer (crop-filter lane, run 1): the load file
 * (repo-root role-classification.json, Willa's FLORAL-ROLE-RESEARCH.md §4 table) against the
 * catalog, the Zod plant schema, and the importer's row planning. Pure checks — no D1; the
 * DB round-trip and the HTTP contract live in tests/integration/data.test.ts and
 * tests/contract/api.test.ts.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FLORAL_ROLES } from "@/lib/db/schema";
import { assertCatalog, CatalogAssertionError } from "@/lib/catalog/assertions";
import { parseCatalog, planRows } from "@/lib/catalog/importer";
import { CatalogPlantInput } from "@/lib/catalog/input";

const ROOT = join(process.cwd(), "..");
const catalogJson = (): unknown => JSON.parse(readFileSync(join(process.cwd(), "seed-data/catalog.json"), "utf8"));
const roleJson = (): { crops: Record<string, { name: string; rolePrimary: string; roleSecondary: string | null; basis: string }> } =>
  JSON.parse(readFileSync(join(ROOT, "role-classification.json"), "utf8"));

/** Filter order (Mina §2.1): focal, spike, supporting, filler, foliage, airy-trailing. */
const FILTER_ORDER = ["focal", "spike", "supporting", "filler", "foliage", "airy-trailing"] as const;

describe("role-classification.json (the §4 table as data)", () => {
  it("covers exactly the catalog's plant slug set (124)", () => {
    const slugs = new Set((catalogJson() as { plants: { slug: string }[] }).plants.map((p) => p.slug));
    const keys = new Set(Object.keys(roleJson().crops));
    expect(keys.size).toBe(124);
    expect(slugs.size).toBe(124);
    expect([...keys].filter((k) => !slugs.has(k))).toEqual([]);
    expect([...slugs].filter((k) => !keys.has(k))).toEqual([]);
  });

  it("uses only the six-slug vocabulary, and no secondary equals its primary", () => {
    const vocab = new Set<string>(FLORAL_ROLES);
    expect([...FLORAL_ROLES]).toEqual([...FILTER_ORDER]);
    for (const [slug, c] of Object.entries(roleJson().crops)) {
      expect(vocab.has(c.rolePrimary), `${slug}.rolePrimary`).toBe(true);
      if (c.roleSecondary !== null) expect(vocab.has(c.roleSecondary), `${slug}.roleSecondary`).toBe(true);
      expect(c.roleSecondary, `${slug}: secondary equals primary`).not.toBe(c.rolePrimary);
    }
  });

  it("primary counts equal the verified table counts 6/17/34/31/13/23, with 78 secondaries", () => {
    const primaries = Object.values(roleJson().crops).map((c) => c.rolePrimary);
    const count = (role: string) => primaries.filter((p) => p === role).length;
    expect([count("focal"), count("spike"), count("supporting"), count("filler"), count("foliage"), count("airy-trailing")]).toEqual([
      6, 17, 34, 31, 13, 23,
    ]);
    expect(Object.values(roleJson().crops).filter((c) => c.roleSecondary !== null)).toHaveLength(78);
  });
});

describe("catalog.json role keys", () => {
  it("every plant carries rolePrimary + roleSource, and roleSecondary exactly matches the load file", () => {
    const catalog = catalogJson() as { plants: Record<string, unknown>[] };
    const crops = roleJson().crops;
    expect(catalog.plants).toHaveLength(124);
    for (const p of catalog.plants) {
      const want = crops[p.slug as string]!;
      expect(p.rolePrimary, `${p.slug}.rolePrimary`).toBe(want.rolePrimary);
      expect(p.roleSecondary ?? null, `${p.slug}.roleSecondary`).toBe(want.roleSecondary);
      expect(p.roleSource, `${p.slug}.roleSource`).toBe("src-willa-floral-role-research");
    }
  });
});

describe("CatalogPlantInput role fields", () => {
  const base = {
    slug: "zinnia",
    commonName: "Zinnia",
    latinName: "Zinnia elegans",
    category: "annuals",
    description: null,
    sowingNotes: null,
  };

  it("accepts a classified plant (primary + secondary + source) and an unclassified one (keys absent)", () => {
    expect(
      CatalogPlantInput.safeParse({ ...base, rolePrimary: "supporting", roleSecondary: "focal", roleSource: "src-willa-floral-role-research" }).success,
    ).toBe(true);
    expect(CatalogPlantInput.safeParse({ ...base, rolePrimary: "filler", roleSecondary: null, roleSource: "src-willa-floral-role-research" }).success).toBe(
      true,
    );
    expect(CatalogPlantInput.safeParse(base).success).toBe(true);
  });

  it("rejects an out-of-vocabulary role value as an invalid enum (fail loudly, never dropped)", () => {
    const r = CatalogPlantInput.safeParse({ ...base, rolePrimary: "hero", roleSource: "src-willa-floral-role-research" });
    expect(r.success).toBe(false);
    if (r.success) return;
    const issue = r.error.issues.find((i) => i.path.join(".") === "rolePrimary");
    expect(issue?.code).toBe("invalid_value");
  });
});

describe("importer role planning", () => {
  it("planRows lands roles in the plant rows with role_source_id resolved from the source key", () => {
    const catalog = parseCatalog(catalogJson());
    const plan = planRows(catalog, 1, new Date().toISOString());
    const bySlug = new Map(plan.plantRows.map((p) => [p.slug, p]));
    const sourceId = new Map(catalog.sources.map((s, i) => [s.id, i + 1])).get("src-willa-floral-role-research");
    expect(sourceId).toBeDefined();
    // One crop with a secondary, one without.
    expect(bySlug.get("amaranth")).toMatchObject({ rolePrimary: "supporting", roleSecondary: "airy-trailing", roleSourceId: sourceId });
    expect(bySlug.get("ageratum")).toMatchObject({ rolePrimary: "filler", roleSecondary: null, roleSourceId: sourceId });
    expect(plan.plantRows.every((p) => p.rolePrimary !== null && p.roleSourceId === sourceId)).toBe(true);
  });

  it("assertCatalog rejects a secondary equal to its primary and a role without its source", () => {
    const catalog = parseCatalog(catalogJson());
    const clash = structuredClone(catalog);
    const zinnia = clash.plants.find((p) => p.slug === "zinnia")!;
    zinnia.roleSecondary = zinnia.rolePrimary;
    expect(() => assertCatalog(clash)).toThrow(CatalogAssertionError);
    expect(() => assertCatalog(clash)).toThrow(/secondary.*primary|primary.*secondary/i);
    const unsourced = structuredClone(catalog);
    delete (unsourced.plants.find((p) => p.slug === "zinnia") as { roleSource?: unknown }).roleSource;
    expect(() => assertCatalog(unsourced)).toThrow(/rolePrimary and roleSource must be set together/);
  });
});
