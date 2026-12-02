// @vitest-environment jsdom
/**
 * Homepage "Browse by crop" filter layer (the Season + Sowing method
 * restoration): both strips render with hand-computed counts, facet
 * semantics hold in the rendered chips, selecting a chip filters the grid
 * in place through the client router, and the SSR/pageContext path agrees
 * with client navigation (the F2 class). Mechanics follow the
 * browse-inplace pattern: navigateFn is a deferred the test owns;
 * "Vike navigates" arrives as a rerender with the resolver's snapshot
 * for the committed state (new identity — the adoption path).
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeBrowse, type HomeBrowseInitial } from "../../src/components/home/HomeBrowse";
import { createDataCache } from "../../src/data/cache";
import type { Data } from "../../pages/index/+data";
import { data as homeData } from "../../pages/index/+data";
import { resolveHomeBrowse } from "../../src/server/browse-route";
import { HOME_CROP_FIXTURE, createHomeFakeApi } from "../unit/home-fixtures";

/** Accessible names of a group's chips, in render order (visible label + sr-only "N crops"). */
function chipNames(legend: string): string[] {
  const group = screen.getByRole("group", { name: legend });
  // The space between the visible "(N)" and the sr-only "N crops" is a
  // textContent artifact (adjacent spans); normalize it so the expectation
  // reads the two counts separately. Labels, numbers, and order stay exact.
  return within(group)
    .getAllByRole("button")
    .map((chip) => chip.textContent!.replace(/\s+/g, " ").replace(/\)(\d)/g, ") $1").trim());
}

function gridNames(container: HTMLElement): string[] {
  return [...container.querySelectorAll("ul.packet-grid li")].map((li) => li.textContent!.replace(/\s+/g, " ").trim());
}

function countLine(container: HTMLElement): string {
  return within(container).getByTestId("filter-result").textContent!.replace(/\s+/g, " ").trim();
}

describe("HomeBrowse filter strips", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function setup(crops = HOME_CROP_FIXTURE) {
    const api = createHomeFakeApi(crops);
    const cache = createDataCache();
    const snapshotFor = async (search: string): Promise<HomeBrowseInitial> => {
      const data = await resolveHomeBrowse(api as never, cache, { search });
      // Fresh state identity per snapshot — the real router fresh-parses
      // pageContext data every navigation, and adoption keys on it.
      return { ...data.browse, state: { ...data.browse.state, hue: [...data.browse.state.hue] } };
    };
    const initial = await snapshotFor("");
    const hrefs: string[] = [];
    let release!: () => void;
    const gate = (): Promise<void> => new Promise<void>((resolve) => void (release = resolve));
    let pendingGate = gate();
    const navigateFn = vi.fn((href: string): Promise<void> => {
      hrefs.push(href);
      return pendingGate;
    });
    const renderBrowse = (snapshot: HomeBrowseInitial) => render(<HomeBrowse initial={snapshot} navigateFn={navigateFn} />);
    const settleNavigation = async (ui: ReturnType<typeof render>, snapshot: HomeBrowseInitial): Promise<void> => {
      // Vike re-renders with the committed snapshot (adoption), then the
      // navigation resolves (focus handoff). Order matches the real router.
      ui.rerender(<HomeBrowse initial={snapshot} navigateFn={navigateFn} />);
      await act(async () => {
        release();
        pendingGate = gate();
      });
    };
    return { api, cache, initial, hrefs, navigateFn, renderBrowse, settleNavigation, snapshotFor };
  }

  it("renders both filter strips with the three Season and three Sowing method options in production order, each with a count", async () => {
    const { renderBrowse, initial } = await setup();
    const ui = renderBrowse(initial);
    // Group order: Season first, Sowing method second.
    expect([...ui.container.querySelectorAll("fieldset > legend")].map((el) => el.textContent)).toEqual(["Season", "Sowing method"]);
    // Every chip: visible label + parenthesized count + sr-only "N crops".
    expect(chipNames("Season")).toEqual([
      "All (13) 13 crops",
      "Cool Season Hardy Annuals (5) 5 crops",
      "Warm Season Tender Annuals (4) 4 crops",
    ]);
    expect(chipNames("Sowing method")).toEqual(["All (13) 13 crops", "Direct Sow (7) 7 crops", "Start indoors (7) 7 crops"]);
    // Resting grid: the resting order capped at 12 with the cap line.
    expect(gridNames(ui.container)).toEqual([
      "Larkspur",
      "Kale",
      "Jasmine",
      "Bells of Ireland",
      "Iris",
      "Cosmos",
      "Gaillardia",
      "Aster",
      "Echinacea",
      "Calendula",
      "Feverfew",
      "Dahlia",
    ]);
    expect(countLine(ui.container)).toBe("13 crops");
    expect(within(ui.container).getByTestId("home-crop-cap").textContent!.replace(/\s+/g, " ").trim()).toBe(
      "Showing 12 of 13 crops — see all crops",
    );
    // No applied row at rest.
    expect(within(ui.container).queryByTestId("applied-filters")).toBeNull();
  });

  it("facet semantics: each group's counts exclude its own filter but include the other's", async () => {
    const { renderBrowse, snapshotFor } = await setup();
    // Season active: Method counts reflect the cool-filtered set; Season still reflects all crops.
    const cool = renderBrowse(await snapshotFor("?season=cool"));
    expect(chipNames("Season")).toEqual([
      "All (13) 13 crops",
      "Cool Season Hardy Annuals (5) 5 crops",
      "Warm Season Tender Annuals (4) 4 crops",
    ]);
    expect(chipNames("Sowing method")).toEqual(["All (5) 5 crops", "Direct Sow (2) 2 crops", "Start indoors (3) 3 crops"]);
    expect(countLine(cool.container)).toBe("5 crops · Cool Season Hardy Annuals");
    cool.unmount();
    // Method active, vice versa.
    const direct = renderBrowse(await snapshotFor("?method=direct"));
    expect(chipNames("Sowing method")).toEqual(["All (13) 13 crops", "Direct Sow (7) 7 crops", "Start indoors (7) 7 crops"]);
    expect(chipNames("Season")).toEqual([
      "All (7) 7 crops",
      "Cool Season Hardy Annuals (2) 2 crops",
      "Warm Season Tender Annuals (3) 3 crops",
    ]);
    expect(countLine(direct.container)).toBe("7 crops · Direct Sow");
  });

  it("selecting a chip filters the grid in place; Clear all restores the resting capped grid", async () => {
    const { initial, hrefs, navigateFn, renderBrowse, settleNavigation, snapshotFor } = await setup();
    const ui = renderBrowse(initial);

    fireEvent.click(screen.getByRole("button", { name: /Cool Season Hardy Annuals/ }));
    // One commit, one navigation — the shareable parameterized URL.
    expect(navigateFn).toHaveBeenCalledTimes(1);
    expect(hrefs[0]).toBe("/?season=cool");
    // No document reload: the URL bar is untouched until the commit lands (Vike owns the entry).
    expect(window.location.pathname).toBe("/");
    // Pending: the results region is busy while the commit is in flight.
    const pendingRegion = ui.container.querySelector("ul.packet-grid")!.parentElement!;
    expect(pendingRegion.getAttribute("aria-busy")).toBe("true");

    await settleNavigation(ui, await snapshotFor("?season=cool"));
    expect(pendingRegion.getAttribute("aria-busy")).toBeNull();
    // The filtered grid keeps the payload's A-Z order and the cap lifts: every match shows.
    expect(gridNames(ui.container)).toEqual(["Aster", "Bells of Ireland", "Calendula", "Helianthus", "Larkspur"]);
    expect(countLine(ui.container)).toBe("5 crops · Cool Season Hardy Annuals");
    expect(within(ui.container).queryByTestId("home-crop-cap")).toBeNull();
    // The applied row carries the season remover beside Clear all.
    expect(screen.getByRole("button", { name: "Remove the Season filter, Cool Season Hardy Annuals" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Clear all filters" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
    expect(navigateFn).toHaveBeenCalledTimes(2);
    expect(hrefs[1]).toBe("/");

    await settleNavigation(ui, await snapshotFor(""));
    expect(gridNames(ui.container)).toHaveLength(12);
    expect(gridNames(ui.container)[0]).toBe("Larkspur");
    expect(countLine(ui.container)).toBe("13 crops");
    expect(within(ui.container).getByTestId("home-crop-cap")).toBeDefined();
    expect(within(ui.container).queryByTestId("applied-filters")).toBeNull();
  });

  it("SSR/pageContext agreement: a fresh load of a filtered URL renders what client navigation settles on", async () => {
    const { api, cache, renderBrowse, settleNavigation, snapshotFor } = await setup();
    // The SSR side: the real +data hook against the raw filtered URL (what
    // renderPage runs for a fresh load and what .pageContext.json carries).
    const ssr: Data = await homeData({
      urlParsed: { searchOriginal: "?season=cool&method=trays" },
      catalogApi: api,
      dataCache: cache,
    } as never);
    const fresh = renderBrowse({ ...ssr.browse });
    const freshCount = countLine(fresh.container);
    const freshGrid = gridNames(fresh.container);
    const freshChips = [...fresh.container.querySelectorAll(".filter-strip-list")].map((list) =>
      [...list.querySelectorAll("button")].map((chip) => chip.textContent!.replace(/\s+/g, " ").trim()),
    );
    fresh.unmount();
    // The client side: two in-place commits from rest to the same URL.
    const ui = renderBrowse(await snapshotFor(""));
    fireEvent.click(screen.getByRole("button", { name: /Cool Season Hardy Annuals/ }));
    await settleNavigation(ui, await snapshotFor("?season=cool"));
    fireEvent.click(screen.getByRole("button", { name: /Start indoors/ }));
    await settleNavigation(ui, await snapshotFor("?season=cool&method=trays"));
    expect(countLine(ui.container)).toBe(freshCount);
    expect(countLine(ui.container)).toBe("3 crops · Cool Season Hardy Annuals · Start indoors");
    expect(gridNames(ui.container)).toEqual(freshGrid);
    expect(gridNames(ui.container)).toEqual(["Aster", "Bells of Ireland", "Larkspur"]);
    expect(
      [...ui.container.querySelectorAll(".filter-strip-list")].map((list) =>
        [...list.querySelectorAll("button")].map((chip) => chip.textContent!.replace(/\s+/g, " ").trim()),
      ),
    ).toEqual(freshChips);
  });

  it("filtered-empty keeps production's copy with the applied row visible for recovery", async () => {
    const narrow = HOME_CROP_FIXTURE.filter((c) => c.slug === "dahlia" || c.slug === "calendula");
    const { renderBrowse, snapshotFor } = await setup(narrow);
    const ui = renderBrowse(await snapshotFor("?season=warm&method=direct"));
    expect(countLine(ui.container)).toBe("0 crops · Warm Season Tender Annuals · Direct Sow");
    expect(within(ui.container).getByTestId("home-crop-empty").textContent!.replace(/\s+/g, " ").trim()).toContain(
      "No crops match.",
    );
    // Recovery stays visible: the applied row plus the inline Clear filters.
    expect(within(ui.container).getByTestId("applied-filters")).toBeDefined();
    expect(screen.getByRole("button", { name: "Clear all filters" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeDefined();
  });

  it("both strips render inside the guarded scroller with a filter applied (overflow-sweep structure)", async () => {
    const { renderBrowse, snapshotFor } = await setup();
    const ui = renderBrowse(await snapshotFor("?method=direct"));
    const lists = ui.container.querySelectorAll(".filter-strip-list");
    expect(lists.length).toBe(2);
    for (const list of lists) {
      // Every chip — and its absolutely positioned sr-only count span the
      // containment guard anchors — sits inside the overflow-x scroller.
      expect(list.querySelectorAll(":scope > li").length).toBe(3);
      expect(list.querySelectorAll(":scope .sr-only").length).toBe(3);
    }
  });

  describe("packet card Latin names", () => {
    const withLatin = (latinBySlug: Record<string, string>) =>
      HOME_CROP_FIXTURE.map((c) =>
        latinBySlug[c.slug] === undefined ? c : { ...c, latinName: latinBySlug[c.slug]! },
      );

    it("renders the Latin name inside the card link, in the name zone after the common name", async () => {
      const { renderBrowse, snapshotFor } = await setup(withLatin({ aster: "Callistephus chinensis" }));
      const ui = renderBrowse(await snapshotFor(""));
      const link = ui.container.querySelector('ul.packet-grid a[href="/crop/aster"]')!;
      const zone = link.querySelector(".packet-card-name-zone")!;
      // Common name first, Latin after — both real text inside the card link.
      expect([...zone.children].map((el) => el.className)).toEqual(["packet-card-name", "packet-card-latin"]);
      expect(zone.querySelector(".packet-card-name")!.textContent).toBe("Aster");
      const latin = zone.querySelector(".packet-card-latin")!;
      expect(latin.textContent).toBe("Callistephus chinensis");
      // Mirrors the /crop index pattern: the Latin line wraps an <i>.
      expect(latin.querySelector("i")!.textContent).toBe("Callistephus chinensis");
    });

    it("renders no Latin element when latinName is null, keeping the same name-zone structure", async () => {
      const { renderBrowse, snapshotFor } = await setup(withLatin({ aster: "Callistephus chinensis" }));
      const ui = renderBrowse(await snapshotFor(""));
      const withLatinZone = ui.container.querySelector('ul.packet-grid a[href="/crop/aster"] .packet-card-name-zone')!;
      const nullZone = ui.container.querySelector('ul.packet-grid a[href="/crop/kale"] .packet-card-name-zone')!;
      expect(nullZone.querySelector(".packet-card-latin")).toBeNull();
      // Same fixed-height structure: identical zone class, name only.
      expect(nullZone.className).toBe(withLatinZone.className);
      expect([...nullZone.children].map((el) => el.className)).toEqual(["packet-card-name"]);
    });

    it("renders long Latin names in full, never truncated", async () => {
      const latins = {
        aster: "Agastache foeniculum / A. rugosa hybrids",
        kale: "Schizanthus × wisetonensis",
        jasmine: "Tanacetum ptarmiciflorum",
      };
      expect(latins.aster.length).toBe(40); // The longest Latin name in the catalog.
      const { renderBrowse, snapshotFor } = await setup(withLatin(latins));
      const ui = renderBrowse(await snapshotFor(""));
      for (const [slug, latin] of Object.entries(latins)) {
        const el = ui.container.querySelector(`ul.packet-grid a[href="/crop/${slug}"] .packet-card-latin`)!;
        expect(el.textContent).toBe(latin);
      }
    });
  });
});
