/**
 * The crop finder's rules (/crop?role=&zone=&season=&life_cycle=&fit=) and
 * the zone facts behind it: what matches, what never matches by accident,
 * and that the generated tables agree with their sources.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ApiCrop } from "../../src/data/types";
import { cropIndexHead } from "../../pages/crop/index/head";
import { bouquetFactsFor } from "../../src/lib/bouquet";
import { coursesForRole } from "../../src/lib/course-picks";
import { courseTiming } from "../../src/lib/courses";
import { COURSES } from "../../src/lib/courses-data";
import { FRONT_COURSES } from "../../src/lib/courses-front";
import { CROP_HEROES } from "../../src/lib/crop-heroes";
import { EMPTY_FINDER, cropFinderHref, finderCountText, finderCounts, findCrops, parseCropFinder } from "../../src/lib/crop-finder";
import { CROP_ZONES } from "../../src/lib/crop-zones-data";
import { ROLE_GUIDES, ROLE_PICTURES } from "../../src/lib/role-guides";
import { ROLE_ORDER } from "../../src/lib/roles";
import { TEXTURE_CROPS, withRoleOverride } from "../../src/lib/role-overrides";
import { zoneFit, zoneFitLabel } from "../../src/lib/zone-fit";
import { parseZone, zoneForZip, type ZipZoneTable } from "../../src/lib/zones";
import { shouldBypassStaticAsset } from "../../src/server/edge-cache";
import { HOME_CROPS_FIXTURE } from "./home-fixtures";

const slugs = (crops: ApiCrop[]): string[] => crops.map((c) => c.slug);
const HARDY = Object.keys(CROP_ZONES).find((s) => zoneFit(s, 5) === "hardy")!;
const SEASON = Object.keys(CROP_ZONES).find((s) => zoneFit(s, 5) === "season")!;

describe("crop finder URL", () => {
  it("round-trips every filter", () => {
    const state = { role: "filler", season: "cool", lifeCycle: "annual", zone: 8, fit: "hardy" } as const;
    const href = cropFinderHref(state, true);
    expect(href).toBe("/crop?role=filler&season=cool&life_cycle=annual&zone=8&fit=hardy&sort=latin");
    expect(parseCropFinder(href.slice(href.indexOf("?")))).toEqual(state);
    expect(cropFinderHref(EMPTY_FINDER)).toBe("/crop");
  });

  it("reads anything it does not know as no filter", () => {
    expect(parseCropFinder("?role=star&season=mud&life_cycle=x&zone=99&fit=hardy")).toEqual(EMPTY_FINDER);
    // fit means nothing without a zone.
    expect(parseCropFinder("?fit=hardy").fit).toBeNull();
    expect(parseCropFinder("?role=&zone=&season=&life_cycle=")).toEqual(EMPTY_FINDER);
  });

  it("reads half zones as their zone", () => {
    expect(["8b", "8B", " 8 ", "13a"].map(parseZone)).toEqual([8, 8, 8, 13]);
    expect(["0", "14", "8c", "", null].map(parseZone)).toEqual([null, null, null, null, null]);
  });

  it("reaches the renderer, not the resting prerender, and stays out of the index", () => {
    for (const q of ["?role=focal", "?zone=8", "?season=cool", "?life_cycle=annual", "?fit=hardy", "?sort=latin"]) {
      expect(shouldBypassStaticAsset("/crop", q), q).toBe(true);
    }
    expect(shouldBypassStaticAsset("/crop", "")).toBe(false);
    expect(shouldBypassStaticAsset("/crop", "?utm_source=x")).toBe(false);
    expect(cropIndexHead("common", true).robots).toContain("noindex");
    expect(cropIndexHead("common", true).canonical).toBe(cropIndexHead("common").canonical);
    expect(cropIndexHead("common").robots).not.toContain("noindex");
  });
});

describe("crop finder matching", () => {
  it("matches a role on the primary classification only", () => {
    // Zinnia and sweet pea also serve as focal; only dahlia is focal first.
    expect(slugs(findCrops(HOME_CROPS_FIXTURE, { ...EMPTY_FINDER, role: "focal" }))).toEqual(["dahlia"]);
  });

  it("combines filters and counts each option with the others held", () => {
    const state = { ...EMPTY_FINDER, season: "warm" } as const;
    expect(slugs(findCrops(HOME_CROPS_FIXTURE, state)).sort()).toEqual(["cosmos", "dahlia", "zinnia"]);
    const counts = finderCounts(HOME_CROPS_FIXTURE, state);
    expect(counts.role.options.map((o) => o.count)).toEqual([1, 0, 2, 0, 0, 0, 0]);
    expect(counts.season.options.map((o) => o.count)).toEqual([5, 3]);
  });

  it("a zone alone hides nothing; with a fit it narrows", () => {
    const base = HOME_CROPS_FIXTURE[0]!;
    const crops = [HARDY, SEASON, "no-such-crop"].map((slug) => ({ ...base, slug }));
    expect(findCrops(crops, { ...EMPTY_FINDER, zone: 5 })).toHaveLength(3);
    expect(slugs(findCrops(crops, { ...EMPTY_FINDER, zone: 5, fit: "hardy" }))).toEqual([HARDY]);
    expect(slugs(findCrops(crops, { ...EMPTY_FINDER, zone: 5, fit: "season" }))).toEqual([SEASON]);
  });

  it("says a zone is not recorded rather than guessing", () => {
    expect(zoneFitLabel("no-such-crop", 5)).toBe("Zone not recorded");
    expect(zoneFitLabel(HARDY, 5)).toBe("Winter hardy in Zone 5");
  });

  it("words the count line", () => {
    expect(finderCountText(124, 124, false)).toBe("124 crops in the directory, alphabetical by common name.");
    expect(finderCountText(1, 124, true)).toBe("1 of 124 crops, alphabetical by Latin name.");
  });
});

describe("ZIP to zone", () => {
  const raw = readFileSync(new URL("../../public/zip-zones.json", import.meta.url), "utf8");
  const table = JSON.parse(raw) as ZipZoneTable;

  it("serves the same table the backend reads", () => {
    expect(raw).toBe(readFileSync(new URL("../../../v2/lib/data/zip-zones.json", import.meta.url), "utf8"));
  });

  it("looks up known ZIPs and refuses the rest", () => {
    expect(zoneForZip(table, "97448")).toBe("8b");
    expect(zoneForZip(table, "00000")).toBeNull();
    expect(zoneForZip(table, "9744")).toBeNull();
    expect(zoneForZip(table, "abcde")).toBeNull();
  });
});

describe("texture role", () => {
  it("re-files only the listed crops and keeps their stored role as the second", () => {
    const crop = { slug: "eryngium", rolePrimary: "filler", roleSecondary: null } as const;
    expect(withRoleOverride(crop)).toMatchObject({ rolePrimary: "texture", roleSecondary: "filler" });
    expect(withRoleOverride({ ...crop, slug: "dahlia" })).toMatchObject({ rolePrimary: "filler", roleSecondary: null });
    // An API with no roles yet stays unclassified.
    expect(withRoleOverride({ ...crop, rolePrimary: null })).toMatchObject({ rolePrimary: null });
    expect(TEXTURE_CROPS.size).toBe(9);
  });

  it("the role cards' paintings match the crop pages' own", () => {
    for (const [slug, size] of Object.entries(ROLE_PICTURES)) {
      expect(CROP_HEROES[slug], slug).toMatchObject({ path: `/artwork/crop-heroes/${slug}.webp`, ...size });
    }
    for (const role of ROLE_ORDER) expect(ROLE_PICTURES[ROLE_GUIDES[role].example], role).toBeDefined();
  });
});

describe("finish the bouquet", () => {
  it("offers the other roles from the same season, most-cataloged first", () => {
    const facts = bouquetFactsFor("dahlia", HOME_CROPS_FIXTURE);
    expect(facts).toMatchObject({ role: "focal", season: "warm_season_tender_annual" });
    expect(facts.companions).toEqual([
      { role: "supporting", crops: [{ slug: "zinnia", name: "Zinnia" }, { slug: "cosmos", name: "Cosmos" }] },
    ]);
  });

  it("makes no season claim for a crop with none, and stays empty without a role", () => {
    const kale = bouquetFactsFor("ornamental-kale", HOME_CROPS_FIXTURE);
    expect(kale.season).toBeNull();
    expect(kale.companions.map((c) => c.role)).not.toContain("foliage");
    expect(bouquetFactsFor("unknown", HOME_CROPS_FIXTURE).companions).toEqual([]);
  });
});

describe("courses", () => {
  it("holds unique https links and no prices", () => {
    expect(new Set(COURSES.map((c) => c.id)).size).toBe(COURSES.length);
    expect(new Set(COURSES.map((c) => c.url)).size).toBe(COURSES.length);
    for (const c of COURSES) {
      expect(new URL(c.url).protocol).toBe("https:");
      expect(`${c.course} ${c.covers} ${c.cost ?? ""} ${c.when ?? ""}`, c.id).not.toMatch(/[$£€]\s?\d/);
    }
  });

  it("leads with a free lesson, and every front pick exists", () => {
    expect(FRONT_COURSES).toHaveLength(3);
    for (const c of FRONT_COURSES) expect(COURSES).toContainEqual(c);
    expect(FRONT_COURSES[0]!.cost).toBe("free");
    for (const role of ROLE_ORDER) expect(coursesForRole(role).length, role).toBeGreaterThan(0);
  });

  it("says when a course is closed or dated, and nothing when it is always open", () => {
    const base = COURSES[0]!;
    expect(courseTiming({ ...base, status: undefined, when: undefined })).toBeNull();
    expect(courseTiming({ ...base, status: "set date", when: "February 26, 2027" })).toBe("February 26, 2027");
    expect(courseTiming({ ...base, status: "closed, waiting list", when: undefined })).toBe("Closed, waiting list");
  });
});
