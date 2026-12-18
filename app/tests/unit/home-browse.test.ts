/**
 * Homepage data contract (the Cutting Garden redesign): the legacy-filter
 * notice derivation, the no-seller count, the crop list riding along with
 * the home read, and the home resolver's shape. Counts are asserted
 * against the hand-computed fixture derivations (see home-fixtures.ts) —
 * production's live numbers drift and are never pinned here.
 *
 * Notice semantics (settled): the forgiving season/method parse over the
 * raw query, exactly as readBrowseFiltersForGroups(sp, ["season",
 * "method"], "single") parses — unknown values never produce a notice,
 * never an error.
 */
import { describe, expect, it } from "vitest";
import { createDataCache } from "../../src/data/cache";
import { resolveHomeBrowse } from "../../src/server/browse-route";
import { createHomeFakeApi } from "./home-fixtures";

const homeData = (search: string) => resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), { search });

describe("resolveHomeBrowse legacyFilterNotice", () => {
  it("notices ?season=cool with its display label and canonical href", async () => {
    const data = await homeData("?season=cool");
    expect(data.legacyFilterNotice).toEqual({ filterNames: "Cool season", href: "/variety?season=cool" });
  });

  it("notices ?method=trays with its display label and canonical href", async () => {
    const data = await homeData("?method=trays");
    expect(data.legacyFilterNotice).toEqual({ filterNames: "Start indoors", href: "/variety?method=trays" });
  });

  it("names both filters joined with 'and', href carrying both in canonical order", async () => {
    const data = await homeData("?season=warm&method=direct");
    expect(data.legacyFilterNotice).toEqual({
      filterNames: "Warm season and Direct sow",
      href: "/variety?season=warm&method=direct",
    });
    // Canonical order holds regardless of the URL's parameter order.
    const reversed = await homeData("?method=direct&season=warm");
    expect(reversed.legacyFilterNotice).toEqual({
      filterNames: "Warm season and Direct sow",
      href: "/variety?season=warm&method=direct",
    });
  });

  it("returns null for unknown values, unlisted groups, and the bare homepage", async () => {
    expect((await homeData("?season=banana")).legacyFilterNotice).toBeNull();
    expect((await homeData("?method=")).legacyFilterNotice).toBeNull();
    expect((await homeData("?color_family=pink&sort=recent")).legacyFilterNotice).toBeNull();
    expect((await homeData("")).legacyFilterNotice).toBeNull();
  });

  it("parses forgivingly: a known value beside junk still notices the known one", async () => {
    const data = await homeData("?season=banana&method=trays");
    expect(data.legacyFilterNotice).toEqual({ filterNames: "Start indoors", href: "/variety?method=trays" });
  });
});

describe("resolveHomeBrowse noSellerCount", () => {
  it("derives counts.varieties − withSellers with no new fetch", async () => {
    // Fixture: 101 varieties, 25 + 35 with sellers.
    const data = await homeData("");
    expect(data.noSellerCount).toBe(41);
    expect(data.counts.varieties).toBe(101);
  });
});

describe("resolveHomeBrowse shape", () => {
  it("keeps counts/coverage/recent and carries the crop list (no browse snapshot)", async () => {
    const data = await homeData("?season=cool");
    expect(data.counts).toEqual({ varieties: 101, plants: 17, sellers: 29, listings: 211 });
    expect(data.coverage).toHaveLength(2);
    expect(data.recent).toEqual([]);
    expect("browse" in data).toBe(false);
    // The 9 fixture crops ride along for the garden sections: roles,
    // seasons, and the crop grid all derive from this list.
    expect(data.crops).toHaveLength(9);
    expect(data.crops.map((c) => c.slug)).toEqual([
      "zinnia",
      "dahlia",
      "snapdragon",
      "cosmos",
      "sweet-pea",
      "bupleurum",
      "feverfew",
      "yarrow",
      "ornamental-kale",
    ]);
    const sweetPea = data.crops.find((c) => c.slug === "sweet-pea")!;
    expect(sweetPea).toMatchObject({ rolePrimary: "airy-trailing", roleSecondary: "focal", season_class: "cool_season_hardy_annual" });
    // The null-season fixture crop travels unclassified (panels exclude it).
    expect(data.crops.find((c) => c.slug === "ornamental-kale")!.season_class).toBeNull();
  });
});
