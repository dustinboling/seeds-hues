/**
 * Homepage "Browse by crop" filter logic: the Season + Sowing method
 * facet-count matrix over the crop set, the crop count line, the resting
 * and payload orders, and the home route resolver. Counts are asserted
 * against the hand-computed fixture matrix (see home-fixtures.ts) —
 * production's live numbers drift and are never pinned here.
 *
 * Facet-count semantics (settled, production v2 behavior): a group's
 * counts are computed EXCLUDING that group's own active filter but
 * INCLUDING the other group's.
 */
import { describe, expect, it } from "vitest";
import { createDataCache } from "../../src/data/cache";
import { cropBrowseCounts, cropBrowseOrder, cropMatchesGroups } from "../../src/data/browse";
import type { ApiCrop } from "../../src/data/types";
import { cropBrowseCountLine, type BrowseFilterState } from "../../src/lib/browse";
import { resolveHomeBrowse } from "../../src/server/browse-route";
import { HOME_CROP_FIXTURE, createHomeFakeApi } from "./home-fixtures";

const REST: BrowseFilterState = { season: null, method: null, lifeCycle: null, hue: [], smallFarm: false, sort: "name" };
const bySlug = (slug: string): ApiCrop => HOME_CROP_FIXTURE.find((c) => c.slug === slug)!;

describe("cropMatchesGroups", () => {
  it("matches All against every crop, including null seasons and empty method lists", () => {
    for (const crop of HOME_CROP_FIXTURE) expect(cropMatchesGroups(crop, REST)).toBe(true);
  });

  it("tests season by class and method by membership (AND across groups)", () => {
    expect(cropMatchesGroups(bySlug("aster"), { ...REST, season: "cool" })).toBe(true);
    expect(cropMatchesGroups(bySlug("aster"), { ...REST, season: "warm" })).toBe(false);
    expect(cropMatchesGroups(bySlug("aster"), { ...REST, method: "direct" })).toBe(true);
    expect(cropMatchesGroups(bySlug("aster"), { ...REST, method: "trays" })).toBe(true);
    expect(cropMatchesGroups(bySlug("bells"), { ...REST, method: "direct" })).toBe(false);
    expect(cropMatchesGroups(bySlug("aster"), { ...REST, season: "cool", method: "direct" })).toBe(true);
    expect(cropMatchesGroups(bySlug("aster"), { ...REST, season: "warm", method: "direct" })).toBe(false);
  });

  it("matches nothing optional: null season and empty methods only survive their group's All", () => {
    expect(cropMatchesGroups(bySlug("feverfew"), { ...REST, season: "cool" })).toBe(false);
    expect(cropMatchesGroups(bySlug("feverfew"), { ...REST, season: "warm" })).toBe(false);
    expect(cropMatchesGroups(bySlug("feverfew"), { ...REST, method: "direct" })).toBe(true);
    expect(cropMatchesGroups(bySlug("gaillardia"), { ...REST, method: "direct" })).toBe(false);
    expect(cropMatchesGroups(bySlug("gaillardia"), { ...REST, method: "trays" })).toBe(false);
    expect(cropMatchesGroups(bySlug("helianthus"), { ...REST, season: "cool" })).toBe(true);
    expect(cropMatchesGroups(bySlug("helianthus"), { ...REST, method: "trays" })).toBe(false);
  });
});

describe("cropBrowseCounts", () => {
  it("rests on the hand-computed matrix", () => {
    const counts = cropBrowseCounts(HOME_CROP_FIXTURE, REST);
    expect(counts.season).toEqual({ all: 13, options: { cool: 5, warm: 4 } });
    expect(counts.method).toEqual({ all: 13, options: { direct: 7, trays: 7 } });
  });

  it("excludes the group's own filter but includes the other's (season active)", () => {
    const counts = cropBrowseCounts(HOME_CROP_FIXTURE, { ...REST, season: "cool" });
    // Season still reflects the unfiltered-by-season set (own group cleared) …
    expect(counts.season).toEqual({ all: 13, options: { cool: 5, warm: 4 } });
    // … while Method reflects the cool-filtered set.
    expect(counts.method).toEqual({ all: 5, options: { direct: 2, trays: 3 } });
  });

  it("excludes the group's own filter but includes the other's (method active)", () => {
    const counts = cropBrowseCounts(HOME_CROP_FIXTURE, { ...REST, method: "direct" });
    expect(counts.method).toEqual({ all: 13, options: { direct: 7, trays: 7 } });
    expect(counts.season).toEqual({ all: 7, options: { cool: 2, warm: 3 } });
  });

  it("holds both directions with both groups active", () => {
    const counts = cropBrowseCounts(HOME_CROP_FIXTURE, { ...REST, season: "cool", method: "trays" });
    expect(counts.season).toEqual({ all: 7, options: { cool: 3, warm: 2 } });
    expect(counts.method).toEqual({ all: 5, options: { direct: 2, trays: 3 } });
  });

  it("carries the honest All and fail-closed 0 options on unrendered groups", () => {
    const counts = cropBrowseCounts(HOME_CROP_FIXTURE, { ...REST, season: "cool" });
    expect(counts.lifeCycle.all).toBe(5);
    expect(counts.lifeCycle.options).toEqual({ annual: 0, biennial: 0, perennial: 0 });
    expect(counts.hue.all).toBe(5);
    expect(Object.values(counts.hue.options).every((n) => n === 0)).toBe(true);
    expect(counts.smallFarm).toEqual({ all: 5, on: 0 });
  });
});

describe("cropBrowseCountLine", () => {
  it("reads the bare total at rest and labels each active filter in group order", () => {
    expect(cropBrowseCountLine(REST, 13)).toBe("13 crops");
    expect(cropBrowseCountLine({ ...REST, season: "cool" }, 5)).toBe("5 crops · Cool Season Hardy Annuals");
    expect(cropBrowseCountLine({ ...REST, method: "direct" }, 7)).toBe("7 crops · Direct Sow");
    expect(cropBrowseCountLine({ ...REST, season: "cool", method: "trays" }, 3)).toBe(
      "3 crops · Cool Season Hardy Annuals · Start indoors",
    );
  });
});

describe("cropBrowseOrder", () => {
  it("orders the payload A-Z by lowercased name with slug tiebreak", () => {
    expect(cropBrowseOrder(HOME_CROP_FIXTURE).map((c) => c.slug)).toEqual([
      "aster",
      "bells",
      "calendula",
      "cosmos",
      "dahlia",
      "echinacea",
      "feverfew",
      "gaillardia",
      "helianthus",
      "iris",
      "jasmine",
      "kale",
      "larkspur",
    ]);
    const dupe = (slug: string): ApiCrop => ({ ...bySlug("aster"), slug, commonName: "ASTER" });
    expect(cropBrowseOrder([dupe("b"), dupe("a")]).map((c) => c.slug)).toEqual(["a", "b"]);
  });
});

describe("resolveHomeBrowse", () => {
  it("honors the raw search string: filtered items, total, state, and counts agree", async () => {
    const data = await resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), { search: "?season=cool&method=trays" });
    expect(data.browse.state.season).toBe("cool");
    expect(data.browse.state.method).toBe("trays");
    expect(data.browse.total).toBe(3);
    expect(data.browse.items.map((c) => c.slug)).toEqual(["aster", "bells", "larkspur"]);
    expect(data.browse.counts.season).toEqual({ all: 7, options: { cool: 3, warm: 2 } });
    expect(data.browse.counts.method).toEqual({ all: 5, options: { direct: 2, trays: 3 } });
  });

  it("rests on the bare catalog for the empty search", async () => {
    const data = await resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), { search: "" });
    expect(data.browse.state).toEqual(REST);
    expect(data.browse.total).toBe(13);
    expect(data.browse.items.map((c) => c.slug)[0]).toBe("aster");
  });

  it("parses forgivingly: unknown values and unlisted groups never filter", async () => {
    const data = await resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), {
      search: "?season=autumn&method=direct&color_family=pink&sort=recent",
    });
    expect(data.browse.state).toEqual({ ...REST, method: "direct" });
    expect(data.browse.total).toBe(7);
  });
});
