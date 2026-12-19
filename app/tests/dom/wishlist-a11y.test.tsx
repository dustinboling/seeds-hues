// @vitest-environment jsdom
/**
 * ADA harness-testable items (re-gate B-8): dialog semantics, the picker's
 * trap + inert background + focus return, the 52px View slot, ≥44px targets
 * via their dresses, skeleton busy + loading text, announced names, heading
 * outlines, and error placement on surface ground. Rendered measurement
 * (pixels, screen readers, forced-colors paint) is Quinn's build gate.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListPage } from "../../src/components/wishlist/ListPage";
import { ListsIndexPage } from "../../src/components/wishlist/ListsIndexPage";
import { SaveControl } from "../../src/components/wishlist/SaveControl";
import { fixtureItem, fixtureListing, fixtureVariety, mixedDetail } from "../unit/wishlist-fixtures";
import { withText } from "../unit/wishlist-queries";

interface MockRoute {
  status: number;
  json: unknown;
}

function mockFetch(routes: Record<string, MockRoute | MockRoute[]>) {
  const queues: Record<string, MockRoute[]> = Object.fromEntries(
    Object.entries(routes).map(([k, v]) => [k, Array.isArray(v) ? [...v] : [v]]),
  );
  const fn = vi.fn(async (url: string) => {
    const full = String(url);
    const queue = queues[full] ?? queues[full.split("?")[0]!];
    const route = queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? { status: 404, json: { code: "not_found", detail: "no mock" } });
    return { ok: route.status >= 200 && route.status < 300, status: route.status, json: async () => route.json };
  });
  vi.stubGlobal("fetch", fn);
  return { fn };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const ME = { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } } as const;
const SLUG = "lonely-bloom";
const NAME = "Lonely Bloom";

function membership(memberIds: number[] = []): MockRoute {
  return {
    status: 200,
    json: {
      data: {
        signed_in: true,
        variety: { slug: SLUG, name: NAME },
        member_list_ids: memberIds,
        lists: [{ id: 1, name: "Fall planting", item_count: 2, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" }],
      },
    },
  };
}

describe("ADA harness items", () => {
  it("A1/A3/A4: dialog labelled by its visible heading, heading focused on open, focus returned on close", async () => {
    mockFetch({ "/api/v1/account/lists/membership": membership() });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const save = (await screen.findByRole("button", { name: "Save to a list" })) as HTMLElement;
    save.focus();
    fireEvent.click(save);

    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    const labelledBy = dialog.getAttribute("aria-labelledby")!;
    const heading = document.getElementById(labelledBy)!;
    expect(heading.textContent).toBe("Save Lonely Bloom");
    // Initial focus lands in a passive effect, which can flush after the
    // dialog is queryable; wait for it instead of reading focus synchronously.
    await waitFor(() => {
      expect(document.activeElement).toBe(heading);
    });

    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    // Focus returns in the cleanup of that same passive effect; the
    // dialog leaving the DOM does not order after it, so wait for the
    // trigger to hold focus again.
    await waitFor(() => {
      expect(document.activeElement).toBe(save);
    });
  });

  it("A5/(h): toggle names carry name + count + state word; View announces View {list}; Remove announces its variety", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "/api/v1/account/lists/detail?list=7": { status: 200, json: { data: mixedDetail() } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    const remove = withText(screen.getAllByRole("button"), "Remove Ready Rose from this list");
    expect(remove.textContent).toContain("Remove");
    expect(remove.querySelector(".sr-only")!.textContent).toBe(" Ready Rose from this list");
  });

  it("picker toggle + View names (A5/(h) picker half)", async () => {
    mockFetch({ "/api/v1/account/lists/membership": membership([1]) });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    fireEvent.click(await screen.findByRole("button", { name: "Save to a list" }));
    const dialog = await screen.findByRole("dialog");
    const toggle = withText(within(dialog).getAllByRole("button"), "Fall planting 2 varieties Saved");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(withText(within(dialog).getAllByRole("link"), "View Fall planting")).toBeDefined();
  });

  it("(f): wishlist targets wear ≥44px dresses (.btn, 44px rows, filled 52px View slot)", async () => {
    mockFetch({ "/api/v1/account/lists/membership": membership([1]) });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const save = await screen.findByRole("button", { name: "Save to a list" });
    expect(save.className).toContain("btn");
    fireEvent.click(save);
    const dialog = await screen.findByRole("dialog");
    const toggle = withText(within(dialog).getAllByRole("button"), "Fall planting 2 varieties Saved");
    expect(toggle.className).toContain("picker-toggle");
    const view = withText(within(dialog).getAllByRole("link"), "View Fall planting");
    expect(view.className).toContain("picker-view-link");
    // The slot reserves 52px and the link fills it (CSS pins the values; here the structure).
    expect(view.parentElement!.className).toContain("picker-view-slot");
    expect(view.closest("li")!.querySelector(":scope > button")!.getAttribute("aria-pressed")).toBe("true");
  });

  it("(h) skeletons: aria-busy + hidden loading text while loading, cleared on load", async () => {
    let release!: (value: unknown) => void;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/lists/detail")) {
          await gate;
          return { ok: true, status: 200, json: async () => ({ data: mixedDetail() }) };
        }
        return { ok: true, status: 200, json: async () => ({ data: { signed_in: true, user: { name: "Julie" } } }) };
      }),
    );
    render(<ListPage siteKey={null} listId="7" />);
    await waitFor(() => {
      expect(document.querySelector("[aria-busy='true']")).toBeDefined();
    });
    const region = document.querySelector("[aria-busy='true']")!;
    expect(region).toBeDefined();
    expect(region.querySelector(".sr-only")!.textContent).toMatch(/Loading this list/);
    expect(region.querySelectorAll("[aria-hidden='true']").length).toBeGreaterThan(0);
    release(undefined);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    expect(document.querySelector("[aria-busy='true']")).toBeNull();
  });

  it("(d): heading outlines — index h1 only; list h1 → h2 groups → h3 sellers", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "/api/v1/account/lists": { status: 200, json: { data: [{ id: 1, name: "Fall planting", item_count: 1, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" }] } },
    });
    const index = render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });
    expect(index.container.querySelectorAll("h2, h3").length).toBe(0);
    index.unmount();

    mockFetch({
      "/api/v1/account/me": { ...ME },
      "/api/v1/account/lists/detail?list=7": { status: 200, json: { data: mixedDetail() } },
    });
    const list = render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    expect(list.container.querySelectorAll("h1")).toHaveLength(1);
    expect(list.container.querySelectorAll("section h2")).toHaveLength(4);
    expect(list.container.querySelectorAll("h3").length).toBeGreaterThan(0);
    list.unmount();
  });

  it("§2.5: picker failure lines render on surface ground, never inside a tinted row", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": membership([1]),
      "/api/v1/account/lists/items/remove": { status: 500, json: { code: "error", detail: "boom" } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    fireEvent.click(await screen.findByRole("button", { name: "Save to a list" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(withText(within(dialog).getAllByRole("button"), "Fall planting 2 varieties Saved"));
    const line = await within(dialog).findByText("That change didn’t save — the list is as it was. Try again.");
    expect(line.closest("li")).toBeNull();
    expect(line.closest(".picker-row-pressed")).toBeNull();
  });

  it("(h): rail images are decorative (alt empty) beside the naming h2", async () => {
    const v = fixtureVariety("plated-poppy", "Plated Poppy");
    const detail = {
      list: { id: 7, name: "Rails", item_count: 1, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" },
      items: [fixtureItem(v, [fixtureListing(v, { availability: "in_stock" })])],
    };
    mockFetch({ "/api/v1/account/me": { ...ME }, "/api/v1/account/lists/detail?list=7": { status: 200, json: { data: detail } } });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Rails" });
    const group = screen.getByRole("heading", { level: 2, name: "Plated Poppy" }).closest("section")!;
    for (const img of Array.from(group.querySelectorAll("img"))) {
      expect(img.getAttribute("alt")).toBe("");
    }
  });
});
