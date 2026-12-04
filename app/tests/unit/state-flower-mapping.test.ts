/**
 * U-1 mapping validation + U-3 label composition (crop-map hero §10).
 *
 * U-1 pins the §4 build-time validation contract: every rule fails on a
 * fixture violating it (the thrown Error names the code AND the rule) and
 * passes on the valid table. U-3 pins the §7 composed strings for a Tier-1
 * row, a Tier-2 row with differing names (Texas → Lupine), a non-linked
 * row, DC, and Maine — plus the no-counts digit scan over all 51 rows.
 */
import { describe, expect, it } from "vitest";
import {
  accessibleName,
  buildStateFlowerMapData,
  captionAction,
  captionEyebrow,
  listRowText,
  STATE_FLOWERS,
  stateFlowerStateName,
  validateStateFlowers,
  type StateFlowerEntry,
  type StateMapGeometry,
} from "../../src/data/state-flowers";

const cloneRows = (): StateFlowerEntry[] => STATE_FLOWERS.map((r) => ({ ...r }));

const rowOf = (rows: StateFlowerEntry[], code: string): StateFlowerEntry => {
  const found = rows.find((r) => r.code === code);
  if (!found) throw new Error(`test fixture has no ${code}`);
  return found;
};

/** The valid context for the shipped table: all 9 slugs, all 51 codes. */
const validCtx = () => ({
  cropSlugs: new Set(
    STATE_FLOWERS.map((r) => r.cropSlug).filter((s): s is string => s !== null),
  ) as ReadonlySet<string>,
  geometryCodes: new Set(STATE_FLOWERS.map((r) => r.code)) as ReadonlySet<string>,
});

describe("U-1 mapping validation (§4 rules)", () => {
  it("passes on the shipped 51-row table", () => {
    expect(STATE_FLOWERS).toHaveLength(51);
    expect(() => validateStateFlowers(STATE_FLOWERS, validCtx())).not.toThrow();
  });

  it("keeps STATE_FLOWERS alphabetical by state name (DC as District of Columbia)", () => {
    const names = STATE_FLOWERS.map((r) => stateFlowerStateName(r.code));
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(names.indexOf("District of Columbia")).toBeGreaterThan(names.indexOf("Delaware"));
  });

  it("rule 1: rejects 50 or 52 rows", () => {
    const fifty = cloneRows().filter((r) => r.code !== "WY");
    expect(() => validateStateFlowers(fifty, validCtx())).toThrow(/rule 1/);
    const fiftyTwo = [...cloneRows(), { ...rowOf(cloneRows(), "AL") }];
    expect(() => validateStateFlowers(fiftyTwo, validCtx())).toThrow(/rule 1/);
  });

  it("rule 1: rejects duplicate codes, naming the code", () => {
    const rows = cloneRows();
    rowOf(rows, "CA").code = "TX";
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/TX/);
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/rule 1/);
  });

  it("rule 1: rejects a PR row, naming PR", () => {
    const rows = cloneRows();
    rowOf(rows, "WY").code = "PR";
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/PR/);
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/rule 1/);
  });

  it("rule 1: rejects codes outside lib/states.ts (+DC), naming the code", () => {
    const rows = cloneRows();
    rowOf(rows, "WY").code = "XX";
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/XX/);
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/rule 1/);
  });

  it("rule 2: tier ∈ {1,2} ⇔ cropSlug non-null", () => {
    const tierWithoutSlug = cloneRows();
    rowOf(tierWithoutSlug, "CA").cropSlug = null;
    expect(() => validateStateFlowers(tierWithoutSlug, validCtx())).toThrow(/CA/);
    expect(() => validateStateFlowers(tierWithoutSlug, validCtx())).toThrow(/rule 2/);

    const slugWithoutTier = cloneRows();
    rowOf(slugWithoutTier, "CA").tier = null;
    expect(() => validateStateFlowers(slugWithoutTier, validCtx())).toThrow(/rule 2/);

    const nullTierWithCropLatin = cloneRows();
    rowOf(nullTierWithCropLatin, "WA").cropLatin = "Rosa arkansana";
    expect(() => validateStateFlowers(nullTierWithCropLatin, validCtx())).toThrow(/rule 2/);
  });

  it("rule 2: tier 2 requires a non-empty justification", () => {
    const rows = cloneRows();
    rowOf(rows, "TX").tier2Justification = null;
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/TX/);
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/rule 2/);

    const empty = cloneRows();
    rowOf(empty, "TX").tier2Justification = "  ";
    expect(() => validateStateFlowers(empty, validCtx())).toThrow(/rule 2/);
  });

  it("rule 3: rejects a cropSlug outside the live list, naming code and rule", () => {
    const rows = cloneRows();
    rowOf(rows, "CA").cropSlug = "no-such-crop";
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/CA/);
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/rule 3/);
  });

  it("rule 4: tier-1 flower/crop genera must match", () => {
    const rows = cloneRows();
    rowOf(rows, "CA").cropLatin = "Tagetes erecta";
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/CA/);
    expect(() => validateStateFlowers(rows, validCtx())).toThrow(/rule 4/);
  });

  it("rule 5: geometry join misses fail in both directions", () => {
    const ctx = validCtx();
    const missingRow = new Set(ctx.geometryCodes);
    missingRow.delete("CA");
    expect(() => validateStateFlowers(STATE_FLOWERS, { ...ctx, geometryCodes: missingRow })).toThrow(/CA/);
    expect(() => validateStateFlowers(STATE_FLOWERS, { ...ctx, geometryCodes: missingRow })).toThrow(/rule 5/);

    const extraGeo = new Set(ctx.geometryCodes);
    extraGeo.add("XX");
    expect(() => validateStateFlowers(STATE_FLOWERS, { ...ctx, geometryCodes: extraGeo })).toThrow(/XX/);
    expect(() => validateStateFlowers(STATE_FLOWERS, { ...ctx, geometryCodes: extraGeo })).toThrow(/rule 5/);
  });

  it("accepts DC (the states.ts exception) and pins its full name", () => {
    expect(stateFlowerStateName("DC")).toBe("District of Columbia");
    expect(rowOf(cloneRows(), "DC").flowerCommonName).toBe("American Beauty rose");
  });
});

const tinyGeometry = (codes: readonly string[]): StateMapGeometry => ({
  viewBox: "0 0 960 600",
  states: Object.fromEntries(
    codes.map((code, i) => [
      code,
      {
        d: `M${i},0L${i + 1},0L${i + 1},1L${i},1Z`,
        cx: i + 0.5,
        cy: 0.5,
        bbox: [i, 0, 1, 1] as [number, number, number, number],
        area: 1,
        hitW: 2,
        col: i % 20,
        nb: {},
      },
    ]),
  ),
  inset: {
    frame: { x: 748, y: 96, w: 208, h: 308 },
    viewBox: "800 100 126.8 187.8",
    leaders: "M0,0L1,1",
    dots: [],
    members: ["VT", "NH", "MA", "RI", "CT", "NJ", "DE", "MD", "DC"],
  },
});

const LIVE_NINE = [
  { slug: "california-poppy", commonName: "California Poppy" },
  { slug: "sunflower", commonName: "Sunflower" },
  { slug: "rudbeckia", commonName: "Rudbeckia" },
  { slug: "carnation", commonName: "Carnation" },
  { slug: "columbine", commonName: "Columbine" },
  { slug: "lupine", commonName: "Lupine" },
  { slug: "viola", commonName: "Viola" },
  { slug: "goldenrod", commonName: "Goldenrod" },
  { slug: "red-leaf-hibiscus", commonName: "Red-Leaf Hibiscus" },
];

describe("U-3 label composition (§7)", () => {
  const entry = (code: string) => {
    const data = buildStateFlowerMapData(
      STATE_FLOWERS,
      LIVE_NINE,
      tinyGeometry(STATE_FLOWERS.map((r) => r.code)),
      "https://images.seeds.hues.flowers/x",
    );
    const found = data.entries.find((e) => e.code === code);
    if (!found) throw new Error(`no ${code} in map data`);
    return found;
  };

  it("composes a Tier-1 row (California) exactly", () => {
    const ca = entry("CA");
    expect(captionEyebrow(ca)).toBe("CALIFORNIA");
    expect(ca.flower).toBe("California poppy");
    expect(captionAction(ca)).toBe("View the California Poppy crop →");
    expect(accessibleName(ca)).toBe("California, California poppy, view California Poppy crop");
    // Crop name differs from the flower only by case: no suffix.
    expect(listRowText(ca)).toBe("California — California poppy");
  });

  it("composes a Tier-2 row with differing names (Texas → Lupine) exactly", () => {
    const tx = entry("TX");
    expect(captionEyebrow(tx)).toBe("TEXAS");
    expect(captionAction(tx)).toBe("View the Lupine crop →");
    expect(accessibleName(tx)).toBe("Texas, Bluebonnet, view Lupine crop");
    expect(listRowText(tx)).toBe("Texas — Bluebonnet · Lupine crop");
  });

  it("composes a non-linked row (Washington) exactly", () => {
    const wa = entry("WA");
    expect(captionEyebrow(wa)).toBe("WASHINGTON");
    expect(captionAction(wa)).toBe("Not grown as a seed crop in this directory.");
    expect(accessibleName(wa)).toBe("Washington, Coast rhododendron, not a seed crop in the directory");
    expect(listRowText(wa)).toBe("Washington — Coast rhododendron");
  });

  it("uses the full District of Columbia name in the accessible name", () => {
    const dc = entry("DC");
    expect(accessibleName(dc)).toBe("District of Columbia, American Beauty rose, not a seed crop in the directory");
    expect(listRowText(dc)).toBe("District of Columbia — American Beauty rose");
  });

  it("shows Maine's qualifier in the eyebrow only", () => {
    const me = entry("ME");
    expect(captionEyebrow(me)).toBe("MAINE · STATE FLORAL EMBLEM");
    expect(accessibleName(me)).toBe("Maine, White pine cone and tassel, not a seed crop in the directory");
    expect(listRowText(me)).toBe("Maine — White pine cone and tassel");
  });

  it("suffixes list rows exactly where the crop name differs (case-insensitive)", () => {
    expect(listRowText(entry("KS"))).toBe("Kansas — Sunflower");
    expect(listRowText(entry("KY"))).toBe("Kentucky — Goldenrod");
    expect(listRowText(entry("MD"))).toBe("Maryland — Black-eyed Susan · Rudbeckia crop");
    expect(listRowText(entry("OH"))).toBe("Ohio — Scarlet carnation · Carnation crop");
    expect(listRowText(entry("IL"))).toBe("Illinois — Violet · Viola crop");
  });

  it("digit-scans every composed string: no counts anywhere (U-3)", () => {
    const data = buildStateFlowerMapData(
      STATE_FLOWERS,
      LIVE_NINE,
      tinyGeometry(STATE_FLOWERS.map((r) => r.code)),
      "https://images.seeds.hues.flowers/x",
    );
    for (const e of data.entries) {
      for (const s of [captionEyebrow(e), e.flower, captionAction(e), accessibleName(e), listRowText(e)]) {
        expect(s, `${e.code}: ${JSON.stringify(s)}`).not.toMatch(/\d/);
      }
    }
  });

  it("demotes entries whose slug is missing from the served crop list (never a shipped bad link)", () => {
    const data = buildStateFlowerMapData(
      STATE_FLOWERS,
      [{ slug: "sunflower", commonName: "Sunflower" }],
      tinyGeometry(STATE_FLOWERS.map((r) => r.code)),
      "https://images.seeds.hues.flowers/x",
    );
    const byCode = new Map(data.entries.map((e) => [e.code, e]));
    // Present: still linked. Absent: non-linked, with the non-crop sentence.
    expect(byCode.get("KS")!.link).toEqual({ slug: "sunflower", commonName: "Sunflower" });
    expect(byCode.get("CA")!.link).toBeNull();
    expect(captionAction(byCode.get("CA")!)).toBe("Not grown as a seed crop in this directory.");
    expect(accessibleName(byCode.get("TX")!)).toBe("Texas, Bluebonnet, not a seed crop in the directory");
  });
});
