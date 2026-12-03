/**
 * Crop A–Z derivation unit tests (acceptance 1): the pure sort + group + bar
 * derivation both modes render from. Hand-verified against the 16-crop
 * fixture — never computed by the module under test.
 */
import { describe, expect, it } from "vitest";
import {
  compareCropsLatin,
  cropCardHeading,
  cropIndexCountText,
  cropLetter,
  cropSortHref,
  groupCropsByLetter,
  latinFallbackCount,
  latinGenus,
  latinNoteText,
  liveBarLetters,
  parseCropSortMode,
  recordedLatinName,
} from "../../src/components/crop/cropIndexSort";
import { azFixtureCrops, crop } from "./crop-index-fixtures";

const commons = (slugs: string[]): string[] => slugs;

describe("parseCropSortMode", () => {
  it("selects Latin mode only for exactly ?sort=latin", () => {
    expect(parseCropSortMode("?sort=latin")).toBe("latin");
    expect(parseCropSortMode("?sort=latin&foo=1")).toBe("latin");
  });

  it("renders Common mode for anything else (absence, other values, casing)", () => {
    expect(parseCropSortMode("")).toBe("common");
    expect(parseCropSortMode("?sort=common")).toBe("common");
    expect(parseCropSortMode("?sort=LATIN")).toBe("common");
    expect(parseCropSortMode("?sort=latin "), "trailing space is not the exact value").toBe("common");
    expect(parseCropSortMode("?foo=1")).toBe("common");
  });

  it("maps modes to the canonical hrefs (Common has no ?sort=common)", () => {
    expect(cropSortHref("common")).toBe("/crop");
    expect(cropSortHref("latin")).toBe("/crop?sort=latin");
  });
});

describe("recordedLatinName / latinGenus / latinFallbackCount", () => {
  it("returns the trimmed Latin name, null when unrecorded or blank", () => {
    expect(recordedLatinName(crop("a", "A", "Antirrhinum majus"))).toBe("Antirrhinum majus");
    expect(recordedLatinName(crop("a", "A", "  Antirrhinum majus  "))).toBe("Antirrhinum majus");
    expect(recordedLatinName(crop("a", "A", null))).toBeNull();
    expect(recordedLatinName(crop("a", "A", ""))).toBeNull();
    expect(recordedLatinName(crop("a", "A", "   "))).toBeNull();
  });

  it("reads the genus as the Latin name's first word (null for fallbacks)", () => {
    expect(latinGenus(crop("pansy", "Pansy", "Viola × wittrockiana"))).toBe("Viola");
    expect(latinGenus(crop("anise", "Anise Hyssop", "Agastache foeniculum / A. rugosa hybrids"))).toBe("Agastache");
    expect(latinGenus(crop("cress", "Cress", null))).toBeNull();
  });

  it("counts the unrecorded crops (6 in the fixture, mirroring production)", () => {
    expect(latinFallbackCount(azFixtureCrops())).toBe(6);
  });
});

describe("Common-mode grouping", () => {
  it("groups by common-name initial with exact counts summing to the total", () => {
    const groups = groupCropsByLetter(azFixtureCrops(), "common");
    const letters = groups.map((g) => g.letter);
    expect(letters).toEqual(["C", "E", "L", "O", "P", "S", "V", "Y", "Z"]);
    const counts = Object.fromEntries(groups.map((g) => [g.letter, g.crops.length]));
    expect(counts).toEqual({ C: 6, E: 1, L: 1, O: 1, P: 1, S: 3, V: 1, Y: 1, Z: 1 });
    expect(groups.reduce((n, g) => n + g.crops.length, 0)).toBe(16);
  });

  it("keeps the common order identical to today's flat localeCompare list", () => {
    const crops = azFixtureCrops();
    const flat = [...crops].sort((a, b) => a.commonName.localeCompare(b.commonName)).map((c) => c.slug);
    const grouped = groupCropsByLetter(crops, "common").flatMap((g) => g.crops.map((c) => c.slug));
    expect(grouped).toEqual(flat);
  });

  it("orders the C group C-sorted (slash-form prose name in collation place)", () => {
    const groups = groupCropsByLetter(azFixtureCrops(), "common");
    const c = groups.find((g) => g.letter === "C")!;
    expect(c.crops.map((x) => x.commonName)).toEqual(
      commons(["Candytuft", "Celosia", "Clarkia", "Cornflower / Bachelor's Buttons", "Cosmos", "Cress"]),
    );
  });
});

describe("Latin-mode sort + grouping", () => {
  it("keys Snapdragon under A by its genus (not S)", () => {
    const crops = azFixtureCrops();
    const snapdragon = crops.find((c) => c.slug === "snapdragon")!;
    expect(cropLetter(snapdragon, "latin")).toBe("A");
    expect(cropLetter(snapdragon, "common")).toBe("S");
    const a = groupCropsByLetter(crops, "latin").find((g) => g.letter === "A")!;
    expect(a.crops.map((c) => c.slug)).toEqual(["yarrow", "snapdragon"]);
  });

  it("files the 6 fallbacks under C/C/C/E/O/S by common-name string", () => {
    const crops = azFixtureCrops();
    const bySlug = new Map(crops.map((c) => [c.slug, c]));
    expect(cropLetter(bySlug.get("candytuft")!, "latin")).toBe("C");
    expect(cropLetter(bySlug.get("clarkia")!, "latin")).toBe("C");
    expect(cropLetter(bySlug.get("cress")!, "latin")).toBe("C");
    expect(cropLetter(bySlug.get("euphorbia")!, "latin")).toBe("E");
    expect(cropLetter(bySlug.get("ornamental-grass")!, "latin")).toBe("O");
    expect(cropLetter(bySlug.get("statice")!, "latin")).toBe("S");
  });

  it("interleaves fallbacks alphabetically among Latin names in shared sections", () => {
    const groups = groupCropsByLetter(azFixtureCrops(), "latin");
    const c = groups.find((g) => g.letter === "C")!;
    // Candytuft (fallback) < Celosia argentea < Centaurea cyanus < Clarkia
    // (fallback) < Cosmos bipinnatus < Cress (fallback) — by sort key string.
    expect(c.crops.map((x) => x.slug)).toEqual(["candytuft", "celosia", "cornflower", "clarkia", "cosmos", "cress"]);
  });

  it("sorts Viola × wittrockiana as Viola, then wittrockiana (× ignored)", () => {
    const groups = groupCropsByLetter(azFixtureCrops(), "latin");
    const v = groups.find((g) => g.letter === "V")!;
    expect(v.crops.map((c) => c.slug)).toEqual(["viola", "pansy"]);
    const pansy = v.crops.find((c) => c.slug === "pansy")!;
    const viola = v.crops.find((c) => c.slug === "viola")!;
    expect(compareCropsLatin(viola, pansy)).toBeLessThan(0);
    expect(compareCropsLatin(pansy, viola)).toBeGreaterThan(0);
  });

  it("breaks full Latin ties on the common name", () => {
    const beta = crop("beta-test", "Beta Test", "Testbloomia fictitious");
    const alpha = crop("alpha-test", "Alpha Test", "Testbloomia fictitious");
    expect(compareCropsLatin(alpha, beta)).toBeLessThan(0);
    expect(compareCropsLatin(beta, alpha)).toBeGreaterThan(0);
    const groups = groupCropsByLetter([beta, alpha], "latin");
    expect(groups).toHaveLength(1);
    expect(groups[0]!.crops.map((c) => c.slug)).toEqual(["alpha-test", "beta-test"]);
  });

  it("sorts case-insensitively (lowercase genus files and orders correctly)", () => {
    const crops = azFixtureCrops();
    const mist = crops.find((c) => c.slug === "love-in-a-mist")!;
    expect(cropLetter(mist, "latin")).toBe("N");
    const n = groupCropsByLetter(crops, "latin").find((g) => g.letter === "N")!;
    expect(n.crops.map((c) => c.slug)).toEqual(["love-in-a-mist"]);
  });

  it("groups every crop exactly once (124-rule: counts sum to the total)", () => {
    for (const mode of ["common", "latin"] as const) {
      const groups = groupCropsByLetter(azFixtureCrops(), mode);
      expect(groups.every((g) => g.crops.length > 0)).toBe(true);
      expect(groups.reduce((n, g) => n + g.crops.length, 0)).toBe(16);
      const slugs = groups.flatMap((g) => g.crops.map((c) => c.slug));
      expect(new Set(slugs).size).toBe(16);
    }
  });
});

describe("per-mode bar liveness", () => {
  it("derives empty treatment independently per mode (A/H/N vs L/P/Y)", () => {
    const crops = azFixtureCrops();
    const common = liveBarLetters(crops, "common");
    const latin = liveBarLetters(crops, "latin");
    // Live in Latin, empty in Common.
    for (const letter of ["A", "H", "N"]) {
      expect(latin.has(letter), `${letter} live in Latin`).toBe(true);
      expect(common.has(letter), `${letter} empty in Common`).toBe(false);
    }
    // Live in Common, empty in Latin.
    for (const letter of ["L", "P", "Y"]) {
      expect(common.has(letter), `${letter} live in Common`).toBe(true);
      expect(latin.has(letter), `${letter} empty in Latin`).toBe(false);
    }
    // Empty in both (the bar's span treatment).
    expect(common.has("U")).toBe(false);
    expect(latin.has("U")).toBe(false);
  });

  it("keeps bar letter set == group letter set in both modes", () => {
    for (const mode of ["common", "latin"] as const) {
      const groups = groupCropsByLetter(azFixtureCrops(), mode);
      expect(liveBarLetters(azFixtureCrops(), mode)).toEqual(new Set(groups.map((g) => g.letter)));
    }
  });
});

describe("card headings, count line, and note text", () => {
  it("shows the Latin name as the Latin heading (common name in Common mode)", () => {
    const crops = azFixtureCrops();
    const snapdragon = crops.find((c) => c.slug === "snapdragon")!;
    expect(cropCardHeading(snapdragon, "latin")).toBe("Antirrhinum majus");
    expect(cropCardHeading(snapdragon, "common")).toBe("Snapdragon");
  });

  it("keeps the prose common name as the fallback heading in both modes", () => {
    const crops = azFixtureCrops();
    const candytuft = crops.find((c) => c.slug === "candytuft")!;
    expect(cropCardHeading(candytuft, "latin")).toBe("Candytuft");
    expect(cropCardHeading(candytuft, "common")).toBe("Candytuft");
  });

  it("renders the slash-form common name in prose form", () => {
    const crops = azFixtureCrops();
    const cornflower = crops.find((c) => c.slug === "cornflower")!;
    expect(cropCardHeading(cornflower, "common")).toBe("Cornflower (Bachelor's Buttons)");
  });

  it("writes the exact count line per mode (live total, identical in both)", () => {
    expect(cropIndexCountText(124, "common")).toBe("124 crops in the directory, alphabetical by common name.");
    expect(cropIndexCountText(124, "latin")).toBe("124 crops in the directory, alphabetical by Latin name.");
    expect(cropIndexCountText(1, "common")).toBe("1 crop in the directory, alphabetical by common name.");
  });

  it("writes the exact Latin note for 6 unrecorded (never hard-coded)", () => {
    expect(latinNoteText(6)).toBe("6 crops have no Latin name recorded — they are filed by their common name.");
  });

  it("keeps the note grammatical for a single unrecorded crop", () => {
    expect(latinNoteText(1)).toBe("1 crop has no Latin name recorded — it is filed by its common name.");
  });
});
