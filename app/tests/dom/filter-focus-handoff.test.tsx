// @vitest-environment jsdom
/**
 * F-04 focus handoff on crop pages and shops: after removing the last
 * remover and after Clear All, focus lands on the first group's All chip
 * (the surfaces' firstAllRef) instead of dropping to <body>.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDataCache } from "../../src/data/cache";
import { resolveCropRoute, resolveShopRoute } from "../../src/server/shop-route";
import { CropDetailBrowse, type CropDetailBrowseInitial } from "../../src/components/crop/CropDetailBrowse";
import { ShopBrowse, type ShopBrowseInitial } from "../../src/components/seller/ShopBrowse";
import { createShopFakeApi, shopCatalogState } from "../unit/shop-catalog";

/** The first filter group's first chip — where firstAllRef attaches. */
function firstAllChip(container: HTMLElement): HTMLButtonElement {
  const firstGroup = container.querySelectorAll(".browse-filter-group")[0];
  expect(firstGroup).not.toBeUndefined();
  const chip = firstGroup!.querySelector("button");
  expect(chip).not.toBeNull();
  return chip as HTMLButtonElement;
}

describe("filter focus handoff on crop and shop surfaces (F-04)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function setupCrop() {
    const state = shopCatalogState();
    const api = createShopFakeApi(state);
    const cache = createDataCache();
    const resolved = await resolveCropRoute(api as never, cache, { slug: "sunflower", search: "" });
    if (resolved.kind !== "ok") throw new Error("fixture crop must resolve");
    const base = {
      slug: "sunflower",
      hues: resolved.data.hues,
      series: resolved.data.series,
      commonName: "Sunflower",
      latinName: "Helianthus annuus",
      varietyCount: 30,
      varietiesWithSellers: 25,
    };
    const snapshotFor = async (search: string): Promise<CropDetailBrowseInitial> => {
      const r = await resolveCropRoute(api as never, cache, { slug: "sunflower", search });
      if (r.kind !== "ok") throw new Error(`fixture crop must resolve ${search}`);
      return { state: r.data.state, counts: r.data.counts, items: r.data.items, total: r.data.total, page: r.data.page };
    };
    let release!: () => void;
    const gate = (): Promise<void> => new Promise<void>((resolve) => void (release = resolve));
    let pendingGate = gate();
    const navigateFn = vi.fn((_href: string): Promise<void> => pendingGate);
    const renderBrowse = (snapshot: CropDetailBrowseInitial) =>
      render(<CropDetailBrowse {...base} initial={snapshot} navigateFn={navigateFn} />);
    const settleNavigation = async (ui: ReturnType<typeof render>, snapshot: CropDetailBrowseInitial): Promise<void> => {
      ui.rerender(<CropDetailBrowse {...base} initial={snapshot} navigateFn={navigateFn} />);
      await act(async () => {
        release();
        pendingGate = gate();
      });
    };
    return { renderBrowse, settleNavigation, snapshotFor };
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
    let release!: () => void;
    const gate = (): Promise<void> => new Promise<void>((resolve) => void (release = resolve));
    let pendingGate = gate();
    const navigateFn = vi.fn((_href: string): Promise<void> => pendingGate);
    const renderBrowse = (snapshot: ShopBrowseInitial) => render(<ShopBrowse {...base} initial={snapshot} navigateFn={navigateFn} />);
    const settleNavigation = async (ui: ReturnType<typeof render>, snapshot: ShopBrowseInitial): Promise<void> => {
      ui.rerender(<ShopBrowse {...base} initial={snapshot} navigateFn={navigateFn} />);
      await act(async () => {
        release();
        pendingGate = gate();
      });
    };
    return { renderBrowse, settleNavigation, snapshotFor };
  }

  it("crop: removing the last remover lands focus on the first group's All chip", async () => {
    const { renderBrowse, settleNavigation, snapshotFor } = await setupCrop();
    const ui = renderBrowse(await snapshotFor("?has_sellers=true"));
    fireEvent.click(screen.getByRole("button", { name: /Remove the Sellers filter/ }));
    await settleNavigation(ui, await snapshotFor(""));
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(firstAllChip(ui.container));
  });

  it("crop: Clear All lands focus on the first group's All chip", async () => {
    const { renderBrowse, settleNavigation, snapshotFor } = await setupCrop();
    const ui = renderBrowse(await snapshotFor("?has_sellers=true"));
    fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
    await settleNavigation(ui, await snapshotFor(""));
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(firstAllChip(ui.container));
  });

  it("shop: removing the last remover lands focus on the first group's All chip", async () => {
    const { renderBrowse, settleNavigation, snapshotFor } = await setupShop();
    const ui = renderBrowse(await snapshotFor("?crop=cosmos"));
    fireEvent.click(screen.getByRole("button", { name: /Remove the Crop filter/ }));
    await settleNavigation(ui, await snapshotFor(""));
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(firstAllChip(ui.container));
  });

  it("shop: Clear All lands focus on the first group's All chip", async () => {
    const { renderBrowse, settleNavigation, snapshotFor } = await setupShop();
    const ui = renderBrowse(await snapshotFor("?crop=cosmos"));
    fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
    await settleNavigation(ui, await snapshotFor(""));
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(firstAllChip(ui.container));
  });
});
