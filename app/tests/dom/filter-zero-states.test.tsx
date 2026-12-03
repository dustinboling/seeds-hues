// @vitest-environment jsdom
/**
 * F-05 zero-results states on Search and Shop: when active filters
 * contribute to a zero result, the empty state names the FILTERS as the
 * cause and carries the same inline Clear control Variety/Crop/Home ship.
 * The genuinely-not-in-catalog states (no filters active) are unchanged.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDataCache } from "../../src/data/cache";
import type { SearchBrowseData } from "../../src/data/load";
import type { ApiBrowseCounts } from "../../src/data/types";
import { SearchBrowse } from "../../src/components/search/SearchBrowse";
import { ShopBrowse, type ShopBrowseInitial } from "../../src/components/seller/ShopBrowse";
import { resolveShopRoute } from "../../src/server/shop-route";
import type { BrowseFilterState } from "../../src/lib/browse";
import { createShopFakeApi, shopCatalogState } from "../unit/shop-catalog";

const REST: BrowseFilterState = { season: null, method: null, lifeCycle: null, hue: [], smallFarm: false, sort: "name" };

const ZERO_COUNTS: ApiBrowseCounts = {
  season: { all: 0, options: { cool: 0, warm: 0 } },
  method: { all: 0, options: { direct: 0, trays: 0 } },
  lifeCycle: { all: 0, options: { annual: 0, biennial: 0, perennial: 0 } },
  hue: {
    all: 0,
    options: {
      white: 0, blush: 0, pink: 0, peach: 0, orange: 0, yellow: 0, red: 0,
      burgundy: 0, purple: 0, blue: 0, green: 0, chocolate: 0, mix: 0,
    },
  },
  smallFarm: { all: 0, on: 0 },
};

function searchData(state: BrowseFilterState): SearchBrowseData {
  return {
    q: "testbloomx",
    state,
    counts: ZERO_COUNTS,
    crops: [],
    series: [],
    varieties: [],
    sellers: [],
    total: 0,
    suggestion: { name: "Testbloom", href: "/search?q=Testbloom" },
  };
}

/** A navigate that never settles: commits stay in flight, hrefs are recorded. */
function pendingNavigate() {
  return vi.fn((_href: string): Promise<void> => new Promise<void>(() => {}));
}

async function setupShop() {
  const state = shopCatalogState();
  const api = createShopFakeApi(state);
  const cache = createDataCache();
  const resolved = await resolveShopRoute(api as never, cache, { slug: "blue-ridge-seeds", search: "" });
  if (resolved.kind !== "ok") throw new Error("fixture shop must resolve");
  const base = {
    basePath: "/seller/blue-ridge-seeds",
    sellerName: "Blue Ridge Seeds",
    baseTitle: "Blue Ridge Seeds — Flower Seed Seller",
    full: resolved.seller.listings,
    crops: resolved.crops,
  };
  const snapshotFor = async (search: string): Promise<ShopBrowseInitial> => {
    const r = await resolveShopRoute(api as never, cache, { slug: "blue-ridge-seeds", search });
    if (r.kind !== "ok") throw new Error(`fixture shop must resolve ${search}`);
    return { state: r.state, counts: r.counts, items: r.items, total: r.total, page: r.page };
  };
  return { base, snapshotFor };
}

describe("filter-caused zero-results states (F-05)", () => {
  it("search with filters active names the filters as the cause and offers an inline Clear", () => {
    const navigateFn = pendingNavigate();
    const ui = render(<SearchBrowse initial={searchData({ ...REST, season: "cool" })} q="testbloomx" navigateFn={navigateFn} />);
    const zero = ui.getByTestId("zero-results");
    expect(zero.textContent).toMatch(/with these filters/);
    // Not the not-in-catalog lecture: no spelling advice, no report link.
    expect(zero.textContent).not.toMatch(/Check the spelling/);
    expect(zero.querySelector('a[href="/report?type=correct"]')).toBeNull();
    const clear = ui.getByRole("button", { name: "Clear filters" });
    expect(clear.classList.contains("link-button")).toBe(true);
    fireEvent.click(clear);
    expect(navigateFn).toHaveBeenCalledWith("/search?q=testbloomx");
  });

  it("search with no filters active keeps the original not-in-catalog state", () => {
    const ui = render(<SearchBrowse initial={searchData(REST)} q="testbloomx" navigateFn={pendingNavigate()} />);
    const zero = ui.getByTestId("zero-results");
    expect(zero.textContent).toMatch(/Nothing matches “testbloomx”\. Check the spelling or try fewer words/);
    expect(zero.querySelector('a[href="/report?type=correct"]')).not.toBeNull();
    expect(ui.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(ui.getByTestId("did-you-mean")).toBeDefined();
  });

  it("shop filter-only zero names the filters and offers an inline Clear", async () => {
    const { base, snapshotFor } = await setupShop();
    const navigateFn = pendingNavigate();
    const ui = render(<ShopBrowse {...base} initial={await snapshotFor("?crop=sunflower")} navigateFn={navigateFn} />);
    const zero = ui.getByTestId("shop-zero-combination");
    expect(zero.textContent).toMatch(/match those filters/);
    const clear = ui.getByRole("button", { name: "Clear filters" });
    expect(clear.classList.contains("link-button")).toBe(true);
    fireEvent.click(clear);
    expect(navigateFn).toHaveBeenCalledWith("/seller/blue-ridge-seeds");
  });

  it("shop query-plus-filters zero keeps the filter-cause line and offers an inline Clear", async () => {
    const { base, snapshotFor } = await setupShop();
    const navigateFn = pendingNavigate();
    const initial = await snapshotFor("?q=lonely&crop=cosmos");
    expect(initial.total).toBe(0);
    const ui = render(<ShopBrowse {...base} initial={initial} navigateFn={navigateFn} />);
    expect(screen.getByTestId("shop-no-matches").textContent).toMatch(/No matches for “lonely”/);
    const filtersLine = ui.container.querySelector(".shop-no-matches-filters");
    expect(filtersLine).not.toBeNull();
    expect(filtersLine!.textContent).toMatch(/With the current filters applied/);
    // The inline Clear (scoped to the zero state — the applied row above carries its own).
    const clear = within(filtersLine as HTMLElement).getByRole("button", { name: "Clear search and filters" });
    expect(clear.classList.contains("link-button")).toBe(true);
    fireEvent.click(clear);
    expect(navigateFn).toHaveBeenCalledWith("/seller/blue-ridge-seeds");
  });

  it("shop query-only zero is unchanged (no Clear, did-you-mean owns recovery)", async () => {
    const { base, snapshotFor } = await setupShop();
    const initial = await snapshotFor("?q=lonely");
    expect(initial.total).toBe(0);
    const ui = render(<ShopBrowse {...base} initial={initial} navigateFn={pendingNavigate()} />);
    expect(screen.getByTestId("shop-no-matches").textContent).toMatch(/No matches for “lonely”/);
    expect(ui.container.querySelector(".shop-no-matches-filters")).toBeNull();
    // No inline Clear inside the zero state itself (the applied row above keeps its own).
    const results = ui.container.querySelector("#shop-results");
    expect(results).not.toBeNull();
    expect(results!.querySelector(".link-button")).toBeNull();
  });
});
