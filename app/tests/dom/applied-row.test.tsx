// @vitest-environment jsdom
/**
 * Applied row dress (combined filter-UI fix, items C + D): removers render
 * as squared tags (.chip-applied, never the picker pill .chip-filter) with
 * the remove disc affordance, Clear All renders as an underlined text
 * action (.clear-all, never .chip-filter), and the row shows the visible
 * "Applied filters" label — on a browse surface and the crop surface.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDataCache } from "../../src/data/cache";
import { loadVarietyBrowse, type VarietyBrowseData } from "../../src/data/load";
import { VarietyBrowse } from "../../src/components/variety/VarietyBrowse";
import { CropDetailBrowse, type CropDetailBrowseInitial } from "../../src/components/crop/CropDetailBrowse";
import { resolveCropRoute } from "../../src/server/shop-route";
import type { BrowseFilterState } from "../../src/lib/browse";
import { browseCatalogState, createBrowseFakeApi } from "../unit/browse-catalog";
import { createShopFakeApi, shopCatalogState } from "../unit/shop-catalog";

const REST: BrowseFilterState = { season: null, method: null, lifeCycle: null, hue: [], smallFarm: false, sort: "name" };

async function renderVarietyWithOneFilter() {
  const api = createBrowseFakeApi(browseCatalogState());
  const cache = createDataCache();
  const initial: VarietyBrowseData = await loadVarietyBrowse({ ...REST, season: "cool" }, 1, api as never, cache);
  return render(<VarietyBrowse initial={initial} navigateFn={vi.fn(async () => {})} />);
}

async function renderCropWithOneFilter() {
  const state = shopCatalogState();
  const api = createShopFakeApi(state);
  const cache = createDataCache();
  const r = await resolveCropRoute(api as never, cache, { slug: "sunflower", search: "?has_sellers=true" });
  if (r.kind !== "ok") throw new Error("fixture crop must resolve");
  const initial: CropDetailBrowseInitial = { state: r.data.state, counts: r.data.counts, items: r.data.items, total: r.data.total, page: r.data.page };
  return render(
    <CropDetailBrowse
      slug="sunflower"
      initial={initial}
      hues={r.data.hues}
      series={r.data.series}
      commonName="Sunflower"
      latinName="Helianthus annuus"
      varietyCount={30}
      varietiesWithSellers={25}
      navigateFn={vi.fn(async () => {})}
    />,
  );
}

function expectAppliedRowDress(row: HTMLElement) {
  // The visible row identity (in addition to the group's aria-label).
  expect(row.querySelector(".applied-filters-label")?.textContent).toBe("Applied filters");
  // Removers are tags, not picker pills, with the remove disc.
  const removers = [...row.querySelectorAll("[data-filter-remove]")];
  expect(removers.length).toBeGreaterThan(0);
  for (const remover of removers) {
    expect(remover.classList.contains("chip-applied")).toBe(true);
    expect(remover.classList.contains("chip-filter")).toBe(false);
    expect(remover.querySelector(".chip-applied-x")).not.toBeNull();
  }
  // Clear All is a text action, not a pill.
  const clearAll = row.querySelector(".clear-all");
  expect(clearAll).not.toBeNull();
  expect(clearAll!.classList.contains("chip-filter")).toBe(false);
  expect(row.querySelectorAll(".chip-filter").length).toBe(0);
}

describe("applied row dress", () => {
  it("browse surface: tag removers, text-action Clear All, visible label", async () => {
    const ui = await renderVarietyWithOneFilter();
    const row = ui.container.querySelector('[data-testid="applied-filters"]');
    expect(row).not.toBeNull();
    expectAppliedRowDress(row as HTMLElement);
    expect(screen.getByRole("button", { name: /Remove the Season filter/ })).toBeDefined();
    expect(screen.getByRole("button", { name: "Clear all filters" })).toBeDefined();
  });

  it("crop surface: tag removers, text-action Clear All, visible label", async () => {
    const ui = await renderCropWithOneFilter();
    const row = ui.container.querySelector('[data-testid="applied-filters"]');
    expect(row).not.toBeNull();
    expectAppliedRowDress(row as HTMLElement);
    expect(screen.getByRole("button", { name: /Remove the Sellers filter/ })).toBeDefined();
    expect(screen.getByRole("button", { name: "Clear all filters" })).toBeDefined();
  });
});
