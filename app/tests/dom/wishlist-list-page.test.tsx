// @vitest-environment jsdom
/**
 * WL-5 list-page stock truth + WL-9 remove/Undo + WL-12 removal
 * announcements: section order and A–Z, listing parity with ListingRow,
 * no-price output, the anchored notice at the removed slot with the ruled
 * focus landings (first/middle/last/only) and ≤1-tab-stop Undo reach, one
 * announcement per removal with the summary silent.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListPage } from "../../src/components/wishlist/ListPage";
import { ListingRow } from "../../src/components/variety/ListingRow";
import {
  fixtureItem,
  fixtureListing,
  fixtureVariety,
  manyGroupDetail,
  mixedDetail,
  payloadStrings,
} from "../unit/wishlist-fixtures";
import { textIs, withText } from "../unit/wishlist-queries";

interface MockRoute {
  status: number;
  json: unknown;
}

function mockFetch(routes: Record<string, MockRoute | MockRoute[]>) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  const queues: Record<string, MockRoute[]> = Object.fromEntries(
    Object.entries(routes).map(([k, v]) => [k, Array.isArray(v) ? [...v] : [v]]),
  );
  const fn = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    calls.push({ url: String(url), method: init?.method ?? "GET", body: init?.body ? (JSON.parse(init.body) as unknown) : undefined });
    const full = String(url);
    const queue = queues[full] ?? queues[full.split("?")[0]!];
    const route = queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? { status: 404, json: { code: "not_found", detail: "no mock" } });
    return { ok: route.status >= 200 && route.status < 300, status: route.status, json: async () => route.json };
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const DETAIL_URL = "/api/v1/account/lists/detail?list=7";

function groupHeadings(): string[] {
  return screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent ?? "");
}

function removeButtonFor(varietyName: string): HTMLElement {
  return withText(screen.getAllByRole("button"), `Remove ${varietyName} from this list`);
}

/** Tabbables in document order (what Tab/Shift+Tab follow). */
function tabbables(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.getAttribute("aria-hidden") !== "true");
}

/** The nearest tabbable strictly before `node` in document order (the Shift+Tab target). */
function previousTabbable(node: Element): HTMLElement | null {
  const before = tabbables().filter((el) => el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
  return before.length > 0 ? before[before.length - 1]! : null;
}

/**
 * The Tab target from `node`: the first tabbable that is not strictly
 * before it in document order (a descendant, like Undo inside the focused
 * notice container, is not "following" — it is contained — so the
 * preceding-tabbables exclusion is the correct test).
 */
function nextTabbable(node: Element): HTMLElement | null {
  return tabbables().find((el) => !(node.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) ?? null;
}

describe("WL-5 list-page stock truth", () => {
  it("heading block order: back, h1, silent C-14 summary, ordering line, C-15 honesty — no status region", async () => {
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail() } },
    });
    const { container } = render(<ListPage siteKey={null} listId="7" />);
    const h1 = await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    const header = h1.closest("header") ?? h1.parentElement!;
    const order = Array.from(header.querySelectorAll("a, h1, p")).map((el) => el.textContent);
    expect(order[0]).toBe("All wishlists");
    expect(order[1]).toBe("Fall planting");
    expect(order[2]).toBe("4 varieties · 1 ready to order");
    expect(order[3]).toBe("This list runs ready-first: ready to order, then not ready, then no sellers yet — A–Z within each.");
    expect(order[4]).toBe("Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the shop, not here.");
    expect(header.querySelector("[role='status'], [role='alert'], [aria-live]")).toBeNull();
    expect(container).toBeDefined();
  });

  it("groups order ready → not-ready → no-sellers, A–Z within; no section headings, no sort chrome", async () => {
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail() } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    // Ready Rose (in stock) → Preorder Plum + Soldout Skye (A–Z, section 2) → Lonely Bloom (no sellers).
    expect(groupHeadings()).toEqual(["Ready Rose", "Preorder Plum", "Soldout Skye", "Lonely Bloom"]);
    expect(screen.queryByText("Ready to order", { selector: "h2,h3" })).toBeNull();
    expect(screen.queryByText("Not ready", { selector: "h2,h3" })).toBeNull();
    expect(screen.queryByText("No sellers yet", { selector: "h2,h3" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("every listing card matches its variety-page card (ListingRow reused whole)", async () => {
    const detail = mixedDetail();
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
    });
    const { container } = render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    const target = detail.items[0]!.listings[0]!;
    const group = screen.getByRole("heading", { level: 2, name: "Ready Rose" }).closest("section")!;
    const card = within(group).getByRole("article", { name: `${target.seller.name}` });
    expect(within(card).getByText("In stock")).toBeDefined();
    expect(card.textContent).toContain("Checked Nov 20");
    const pill = within(card).getByRole("link", { name: /opens in a new tab/ });
    expect(pill.getAttribute("href")).toBe(`/go/${target.id}`);
    expect(pill.getAttribute("target")).toBe("_blank");

    // Byte-parity with a standalone ListingRow for the same listing.
    const solo = render(<ListingRow listing={target} />);
    const soloCard = solo.container.querySelector("article")!;
    expect(card.innerHTML).toBe(soloCard.innerHTML);
    expect(container).toBeDefined();
  });

  it("no price string anywhere in rendered output or payloads", async () => {
    const detail = mixedDetail();
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    const rendered = document.body.textContent ?? "";
    expect(rendered).not.toMatch(/\$\s*\d/);
    expect(rendered).not.toMatch(/price\s*:/i);
    for (const s of payloadStrings(detail)) {
      expect(s).not.toMatch(/\$\s*\d/);
      expect(s.toLowerCase()).not.toContain("price");
    }
  });

  it("rail: outside the h2 link, alt empty, tier order variety → crop → generic", async () => {
    // Tier 3 (the crop pod device) is specified-order parity with the card:
    // seed-form coverage is complete, so no known crop reaches it — the
    // reachable tiers (variety plate, crop plate, generic device) assert here.
    const withPlate = fixtureVariety("plated-poppy", "Plated Poppy");
    const noPlateCrop = fixtureVariety("crop-aster", "Crop Aster", {
      media: [],
      plant: { ...fixtureVariety("x", "X").plant, slug: "china-aster", commonName: "China aster" },
    });
    const noPlateGeneric = fixtureVariety("generic-zz", "Generic Zz", {
      media: [],
      plant: { ...fixtureVariety("x", "X").plant, slug: "zz-unknown-plant", commonName: "Zz" },
    });
    const items = [withPlate, noPlateCrop, noPlateGeneric].map((v) => fixtureItem(v, [fixtureListing(v, { availability: "in_stock" })]));
    const detail = { list: { id: 7, name: "Rails", item_count: 3, ready_count: 3, updated_at: "2026-12-02T00:00:00.000Z" }, items };
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Rails" });

    const imgFor = (name: string): HTMLImageElement => {
      const group = screen.getByRole("heading", { level: 2, name }).closest("section")!;
      const img = group.querySelector("img")!;
      // Outside the h2's link: the rail is not a link and sits beside it.
      expect(img.closest("a")).toBeNull();
      expect(img.getAttribute("alt")).toBe("");
      return img;
    };
    expect(imgFor("Plated Poppy").getAttribute("src")).toContain("plated-poppy");
    expect(imgFor("Crop Aster").getAttribute("src")).toContain("seed-form/china-aster");
    expect(imgFor("Generic Zz").getAttribute("src")).toContain("motif-poppy");
  });
});

describe("WL-9 remove + Undo at every position (≥10-group fixture)", () => {
  function twelveGroupRoutes() {
    return {
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: manyGroupDetail(12) } },
      "/api/v1/account/lists/items/remove": { status: 200, json: { data: { list_id: 7, removed: true, on_list: false } } },
      "/api/v1/account/lists/items/add": { status: 200, json: { data: { list_id: 7, variety: "x", added: true, on_list: true } } },
    };
  }

  it("middle removal: notice at the removed slot, focus on the next h2, Undo one Shift+Tab", async () => {
    mockFetch(twelveGroupRoutes());
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    expect(groupHeadings()).toHaveLength(12);

    fireEvent.click(removeButtonFor("Echinacea Epsilon"));
    const notice = await screen.findByRole("status");
    expect(notice.textContent).toContain("Echinacea Epsilon removed from Fall planting. Undo is here if you need it.");
    // At the removed slot: Cosmos Gamma's group above, Gaillardia Eta's below.
    const prevGroup = screen.getByRole("heading", { level: 2, name: "Cosmos Gamma" }).closest("section")!;
    const nextGroup = screen.getByRole("heading", { level: 2, name: "Gaillardia Eta" }).closest("section")!;
    expect(prevGroup.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(notice.compareDocumentPosition(nextGroup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.activeElement!.textContent).toBe("Gaillardia Eta");
    // Undo is one Shift+Tab from the landing: the nearest preceding tabbable.
    expect(previousTabbable(document.activeElement!)!.textContent).toBe("Undo");
    // The summary line is silent plain text.
    const summary = screen.getByText(textIs("11 varieties · 5 ready to order"));
    expect(summary.hasAttribute("aria-live")).toBe(false);
    expect(summary.getAttribute("role")).toBeNull();
  });

  it("first-group removal behaves like middle", async () => {
    mockFetch(twelveGroupRoutes());
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(removeButtonFor("Aster Alpha"));
    await screen.findByRole("status");
    expect(document.activeElement!.textContent).toBe("Cosmos Gamma");
    expect(previousTabbable(document.activeElement!)!.textContent).toBe("Undo");
  });

  it("last-group removal: focus on the notice container itself, Undo the next tab stop", async () => {
    mockFetch(twelveGroupRoutes());
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    const last = groupHeadings()[groupHeadings().length - 1]!;

    fireEvent.click(removeButtonFor(last));
    const notice = await screen.findByRole("status");
    expect(document.activeElement).toBe(notice);
    expect(notice.getAttribute("tabindex")).toBe("-1");
    expect(nextTabbable(notice)!.textContent).toBe("Undo");
  });

  it("only-group removal: focus on the h1, notice below the heading, empty body beneath", async () => {
    const v = fixtureVariety("solo-bloom", "Solo Bloom");
    const detail = {
      list: { id: 7, name: "Solo", item_count: 1, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" },
      items: [fixtureItem(v, [fixtureListing(v, { availability: "in_stock" })])],
    };
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
      "/api/v1/account/lists/items/remove": { status: 200, json: { data: { list_id: 7, removed: true, on_list: false } } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Solo" });

    fireEvent.click(removeButtonFor("Solo Bloom"));
    const notice = await screen.findByRole("status");
    expect(document.activeElement!.textContent).toBe("Solo");
    const h1 = screen.getByRole("heading", { level: 1, name: "Solo" });
    expect(h1.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Nothing saved here yet. Varieties you save to this list will show up here.")).toBeDefined();
    expect(notice.compareDocumentPosition(screen.getByText("Nothing saved here yet. Varieties you save to this list will show up here.")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("0 varieties")).toBeDefined();
  });

  it("Undo restores the group at its §7.2 position and lands focus on the restored h2", async () => {
    mockFetch(twelveGroupRoutes());
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(removeButtonFor("Cosmos Gamma"));
    await screen.findByRole("status");
    expect(groupHeadings()).not.toContain("Cosmos Gamma");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => {
      expect(groupHeadings()).toContain("Cosmos Gamma");
    });
    // Ready section, A–Z: Cosmos Gamma sits between Aster Alpha and Echinacea Epsilon.
    const headings = groupHeadings();
    expect(headings.indexOf("Cosmos Gamma")).toBeGreaterThan(headings.indexOf("Aster Alpha"));
    expect(headings.indexOf("Cosmos Gamma")).toBeLessThan(headings.indexOf("Echinacea Epsilon"));
    expect(document.activeElement!.textContent).toBe("Cosmos Gamma");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("a second removal replaces the notice fresh at the new position (never moved-and-retexted)", async () => {
    mockFetch(twelveGroupRoutes());
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(removeButtonFor("Cosmos Gamma"));
    const first = await screen.findByRole("status");
    fireEvent.click(removeButtonFor("Echinacea Epsilon"));
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("Echinacea Epsilon removed from Fall planting.");
    });
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).not.toBe(first);
  });

  it("failed Undo keeps the notice and states the failure beside it (§8.4 in place)", async () => {
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: manyGroupDetail(12) } },
      "/api/v1/account/lists/items/remove": { status: 200, json: { data: { list_id: 7, removed: true, on_list: false } } },
      "/api/v1/account/lists/items/add": { status: 500, json: { code: "error", detail: "boom" } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(removeButtonFor("Echinacea Epsilon"));
    const notice = await screen.findByRole("status");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await screen.findByText("That change didn’t save — the list is as it was. Try again.");
    const line = document.getElementById("wishlist-undo-error")!;
    // Beside the Undo that caused it: directly below the notice, not after the groups.
    expect(line.previousElementSibling).toBe(notice);
    expect(screen.getByRole("status")).toBe(notice);
    expect(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-describedby")).toBe("wishlist-undo-error");
  });

  it("WL-12: one announcement per removal — the sr-only twin; failed removes revert with the C-19 line", async () => {
    const detail = mixedDetail();
    const { calls } = mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
      "/api/v1/account/lists/items/remove": [
        { status: 200, json: { data: { list_id: 7, removed: true, on_list: false } } },
        { status: 500, json: { code: "error", detail: "boom" } },
      ],
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(removeButtonFor("Ready Rose"));
    const notice = await screen.findByRole("status");
    const announced = notice.querySelector(".sr-only")!.textContent;
    expect(announced).toBe("Ready Rose removed from Fall planting. Undo is available at its place in the list.");
    expect(screen.getAllByRole("status")).toHaveLength(1);

    fireEvent.click(removeButtonFor("Soldout Skye"));
    await waitFor(() => {
      expect(screen.getByText("That change didn’t save — Soldout Skye is still on this list. Try again.")).toBeDefined();
    });
    // Reverted: the group is back, the earlier notice still stands (one announcer).
    expect(groupHeadings()).toContain("Soldout Skye");
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(calls.filter((c) => c.url === "/api/v1/account/lists/items/remove")).toHaveLength(2);
  });
});
