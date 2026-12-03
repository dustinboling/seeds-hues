// @vitest-environment jsdom
/**
 * WL-7 catalog change: merged varieties render as their survivor (name,
 * link, art, listings) and dedupe against a directly saved survivor;
 * terminal varieties render the terminal state (snapshot name, C-17, no
 * link, Remove only, sorted last) with a working Remove path.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListPage } from "../../src/components/wishlist/ListPage";
import { fixtureItem, fixtureListing, fixtureVariety, terminalItem } from "../unit/wishlist-fixtures";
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
const ME = { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } } as const;

describe("WL-7 catalog change", () => {
  it("a merged group renders in full survivor dress (name, link, art, listings)", async () => {
    const survivor = fixtureVariety("survivor-sun", "Survivor Sun");
    const detail = {
      list: { id: 7, name: "Merges", item_count: 1, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" },
      // Stored row points at the merged-away variety (id 4242); the read resolved the survivor.
      items: [{ ...fixtureItem(survivor, [fixtureListing(survivor, { availability: "in_stock" })]), variety_id: 4242, variety_name: "Old Merged Name" }],
    };
    mockFetch({ "/api/v1/account/me": { ...ME }, [DETAIL_URL]: { status: 200, json: { data: detail } } });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Merges" });

    const h2 = screen.getByRole("heading", { level: 2, name: "Survivor Sun" });
    const group = h2.closest("section")!;
    expect(within(h2).getByRole("link").getAttribute("href")).toBe("/variety/survivor-sun");
    expect(group.querySelector("img")!.getAttribute("src")).toContain("survivor-sun");
    expect(within(group).getByText("In stock")).toBeDefined();
    expect(screen.queryByText("Old Merged Name")).toBeNull();
  });

  it("terminal groups: snapshot name, C-17, no rail, no link, Remove only — sorted last (Q-11)", async () => {
    const live = fixtureVariety("z-live", "Zed Live");
    const detail = {
      list: { id: 7, name: "Terminals", item_count: 3, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" },
      items: [
        terminalItem("Zulu Gone"),
        fixtureItem(live, [fixtureListing(live, { availability: "in_stock" })]),
        terminalItem("Alpha Gone"),
      ],
    };
    mockFetch({ "/api/v1/account/me": { ...ME }, [DETAIL_URL]: { status: 200, json: { data: detail } } });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Terminals" });

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Zed Live", "Alpha Gone", "Zulu Gone"]);
    for (const snapshot of ["Alpha Gone", "Zulu Gone"]) {
      const h2 = screen.getByRole("heading", { level: 2, name: snapshot });
      const group = h2.closest("section")!;
      expect(within(h2).queryByRole("link")).toBeNull();
      expect(group.querySelector("img")).toBeNull();
      expect(within(group).getByText("No longer in the directory.")).toBeDefined();
      const buttons = within(group).getAllByRole("button");
      expect(buttons).toHaveLength(1);
      expect(buttons[0]!.textContent).toBe(`Remove ${snapshot} from this list`);
      expect(buttons[0]!.querySelector(".sr-only")!.textContent).toBe(` ${snapshot} from this list`);
    }
  });

  it("terminal Remove sends the stored identity and removes exactly that group", async () => {
    const live = fixtureVariety("z-live", "Zed Live");
    const doomed = terminalItem("Doomed Daisy");
    const kept = terminalItem("Kept Kale");
    const detail = {
      list: { id: 7, name: "Terminals", item_count: 3, ready_count: 1, updated_at: "2026-12-02T00:00:00.000Z" },
      items: [fixtureItem(live, [fixtureListing(live, { availability: "in_stock" })]), doomed, kept],
    };
    const { calls } = mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
      "/api/v1/account/lists/items/remove": { status: 200, json: { data: { list_id: 7, removed: true, on_list: false } } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Terminals" });

    fireEvent.click(withText(screen.getAllByRole("button"), "Remove Doomed Daisy from this list"));
    await screen.findByRole("status");
    // The stored identity (no slug exists): variety_id scoped to the list.
    const removes = calls.filter((c) => c.url === "/api/v1/account/lists/items/remove");
    expect(removes).toHaveLength(1);
    expect(removes[0]!.body).toEqual({ list_id: 7, variety: doomed.variety_id });
    expect(screen.queryByRole("heading", { level: 2, name: "Doomed Daisy" })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Kept Kale" })).toBeDefined();
    expect(screen.getByText(textIs("2 varieties · 1 ready to order"))).toBeDefined();
  });
});
