/**
 * match-context on a crop with more than 100 varieties (D1's 100-bound-parameter cap).
 *
 * Regression test: matchContextRows used to fetch aliases with
 * inArray(varietyAliases.varietyId, <one param per variety>), which throws
 * "D1_ERROR: too many SQL variables" for any crop past 100 varieties. The fixture
 * builds its own 105-variety crop (primary + synonym alias each) and asserts the
 * full context comes back. Fixture inserts stay small (<=5 variety / <=20 alias
 * rows) so the fixture itself never trips the cap.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices, type Services } from "@/lib/services";
import { plants, varieties, varietyAliases } from "@/lib/db/schema";
import { normalizeName } from "@/lib/names";

let t: TestD1;
let s: Services;

const CROP_SLUG = "match-context-big-crop";
const CROP_NAME = "Big Test Crop";
const COUNT = 105;

const varietyName = (i: number) => `Big Crop Variety ${String(i).padStart(3, "0")}`;
const varietySlug = (i: number) => `big-crop-variety-${String(i).padStart(3, "0")}`;

beforeAll(async () => {
  t = await createTestD1();
  s = createServices(t.db, { snapshots: t.env.SNAPSHOTS });

  const categoryId = (await t.env.DB.prepare("SELECT id FROM categories ORDER BY id LIMIT 1").first<{ id: number }>())!.id;
  const sourceId = (await t.env.DB.prepare("SELECT id FROM sources ORDER BY id LIMIT 1").first<{ id: number }>())!.id;
  const [plant] = await t.db
    .insert(plants)
    .values({ slug: CROP_SLUG, commonName: CROP_NAME, categoryId })
    .returning({ id: plants.id });

  // <=5 variety rows per insert: D1's parameter cap applies to inserts too.
  const ids: number[] = [];
  for (let start = 1; start <= COUNT; start += 5) {
    const chunk: (typeof varieties.$inferInsert)[] = [];
    for (let i = start; i < Math.min(start + 5, COUNT + 1); i++) {
      chunk.push({ plantId: plant!.id, slug: varietySlug(i), varietyName: varietyName(i), categoryId, sourceId });
    }
    const rows = await t.db.insert(varieties).values(chunk).returning({ id: varieties.id });
    ids.push(...rows.map((r) => r.id));
  }

  // <=20 alias rows per insert (10 varieties x primary + synonym).
  for (let start = 0; start < ids.length; start += 10) {
    const chunk: (typeof varietyAliases.$inferInsert)[] = [];
    for (let k = start; k < Math.min(start + 10, ids.length); k++) {
      const name = varietyName(k + 1);
      chunk.push({ varietyId: ids[k]!, alias: name, nameNormalized: normalizeName(name, CROP_NAME), kind: "primary" });
      chunk.push({ varietyId: ids[k]!, alias: `${name} Alt`, nameNormalized: normalizeName(`${name} Alt`, CROP_NAME), kind: "synonym" });
    }
    await t.db.insert(varietyAliases).values(chunk);
  }
}, 120_000);

afterAll(async () => {
  await t?.dispose();
});

describe("match-context on a 105-variety crop", () => {
  it("returns all 105 varieties, each with exactly its one synonym alias", async () => {
    const m = (await s.ingest.matchContext(CROP_SLUG))!;
    expect(m.crop).toEqual({ slug: CROP_SLUG, name: CROP_NAME });
    expect(m.varieties).toHaveLength(COUNT);
    // Ordered by variety name ascending, with the full identity payload.
    expect(m.varieties.map((v) => v.name)).toEqual([...m.varieties.map((v) => v.name)].sort());
    for (const v of m.varieties) {
      expect(v.aliases).toHaveLength(1);
      expect(v.aliases[0]).toEqual({ name: `${v.name} Alt`, normalized: normalizeName(`${v.name} Alt`, CROP_NAME), kind: "synonym" });
    }
    // Spot-check one variety end to end.
    const spot = m.varieties.find((v) => v.slug === varietySlug(42))!;
    expect(spot).toMatchObject({ name: varietyName(42), name_normalized: normalizeName(varietyName(42), CROP_NAME) });
    expect(spot.aliases).toEqual([
      { name: `${varietyName(42)} Alt`, normalized: normalizeName(`${varietyName(42)} Alt`, CROP_NAME), kind: "synonym" },
    ]);
  });
});
