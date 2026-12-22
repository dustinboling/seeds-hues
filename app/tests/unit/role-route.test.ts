/**
 * Role hub resolver (Dustin, 2026-12-20; membership rule revised
 * 2026-12-21): the six role slugs resolve to their full matched crop set
 * from the floral-roles data layer — PRIMARY classification only (the
 * house matching rule; a secondary "also serves" tag does not count),
 * ordered by variety count with name tiebreaks, counts summed from the
 * live crop rows. Anything that is not a role slug is a true 404. Driven
 * against the home fixture catalog (9 crops, hand-computed expectations —
 * never production numbers).
 */
import { describe, expect, it } from "vitest";
import { createDataCache } from "../../src/data/cache";
import { resolveRoleRoute } from "../../src/server/shop-route";
import { createHomeFakeApi, HOME_CROPS_FIXTURE } from "./home-fixtures";

const api = () => createHomeFakeApi() as never;

describe("resolveRoleRoute", () => {
  it("matches primary-role crops only for Focal (secondary carriers stay out)", async () => {
    const resolved = await resolveRoleRoute(api(), createDataCache(), { slug: "focal" });
    expect(resolved.kind).toBe("ok");
    if (resolved.kind !== "ok") return;
    // Dahlia (primary focal, 35) is the only member. Zinnia (secondary
    // focal, 40) and Sweet Pea (secondary focal, 25) carry focal only as
    // an "also serves" tag and must NOT appear (Dustin, 2026-12-21).
    expect(resolved.data.crops.map((c) => c.slug)).toEqual(["dahlia"]);
    expect(resolved.data.cropCount).toBe(1);
    expect(resolved.data.varietyCount).toBe(35);
    expect(resolved.data.totalCrops).toBe(HOME_CROPS_FIXTURE.length);
  });

  it("excludes a secondary-only role member (Spike via Yarrow)", async () => {
    const resolved = await resolveRoleRoute(api(), createDataCache(), { slug: "spike" });
    expect(resolved.kind).toBe("ok");
    if (resolved.kind !== "ok") return;
    // Snapdragon (primary spike, 35) only — Yarrow's spike tag is secondary.
    expect(resolved.data.crops.map((c) => c.slug)).toEqual(["snapdragon"]);
    expect(resolved.data.varietyCount).toBe(35);
  });

  it("orders multiple primary members by variety count (Foliage)", async () => {
    const resolved = await resolveRoleRoute(api(), createDataCache(), { slug: "foliage" });
    expect(resolved.kind).toBe("ok");
    if (resolved.kind !== "ok") return;
    // Bupleurum (primary foliage, 20) · Ornamental Kale (primary foliage, 10).
    expect(resolved.data.crops.map((c) => c.slug)).toEqual(["bupleurum", "ornamental-kale"]);
    expect(resolved.data.cropCount).toBe(2);
    expect(resolved.data.varietyCount).toBe(30);
  });

  it("resolves a known role with no matched crops to an empty set, not a 404", async () => {
    const unclassified = HOME_CROPS_FIXTURE.map((c) => ({ ...c, rolePrimary: null, roleSecondary: null }));
    const resolved = await resolveRoleRoute(createHomeFakeApi({ crops: unclassified }) as never, createDataCache(), {
      slug: "foliage",
    });
    expect(resolved.kind).toBe("ok");
    if (resolved.kind !== "ok") return;
    expect(resolved.data.crops).toEqual([]);
    expect(resolved.data.cropCount).toBe(0);
    expect(resolved.data.varietyCount).toBe(0);
  });

  it("404s unknown and non-role slugs", async () => {
    for (const slug of ["banana", "focall", "airy", "../focal", ""]) {
      const resolved = await resolveRoleRoute(api(), createDataCache(), { slug });
      expect(resolved.kind, `slug ${JSON.stringify(slug)}`).toBe("notFound");
    }
  });
});
