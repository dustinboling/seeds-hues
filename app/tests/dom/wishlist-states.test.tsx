// @vitest-environment jsdom
/**
 * WL-10 every §8 state: no-lists, empty-list, signed-out lists routes, load
 * failure with retry, not-found, offline cold (C-21, never the /offline
 * promise), offline mid-session (loaded data stays, writes revert, nothing
 * queues), session-expiry mid-use (401 transitions in place, intent kept).
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListsIndexPage } from "../../src/components/wishlist/ListsIndexPage";
import { ListPage } from "../../src/components/wishlist/ListPage";
import { C18_FULL, c12ListDeleted } from "../../src/components/wishlist/copy";
import { DELETED_LIST_KEY } from "../../src/components/wishlist/lib";
import { withText } from "../unit/wishlist-queries";
import { fixtureItem, fixtureList, fixtureVariety, mixedDetail } from "../unit/wishlist-fixtures";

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

function offlineFetch() {
  const calls: { url: string; method: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: { method?: string }) => {
      calls.push({ url: String(url), method: init?.method ?? "GET" });
      throw new TypeError("network down");
    }),
  );
  Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
  return { calls };
}

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
});

const ME = { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } } as const;
const SIGNED_OUT = { status: 200, json: { data: { signed_in: false } } } as const;
const DETAIL_URL = "/api/v1/account/lists/detail?list=7";

describe("WL-10 states", () => {
  it("no-lists: C-18 words + empty-no-sellers at the 220px art-frame presentation + the create form in the state", async () => {
    mockFetch({ "/api/v1/account/me": { ...ME }, "/api/v1/account/lists": { status: 200, json: { data: [] } } });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });
    expect(screen.getByText(/Keep each season’s varieties in its own list/)).toBeDefined();
    const art = document.querySelector("img[src*='empty-no-sellers']") as HTMLImageElement;
    expect(art).toBeDefined();
    expect(art.getAttribute("alt")).toBe("");
    expect(art.className).toContain("art-frame");
    expect(art.className).toContain("wishlist-empty-art");
    expect(screen.getByLabelText("Name your list")).toBeDefined();
    expect(screen.getByRole("button", { name: "Create list" })).toBeDefined();
  });

  it("empty list: heading, 0 varieties, two doors, Rename/Delete intact", async () => {
    const detail = { list: { id: 7, name: "Empty", item_count: 0, ready_count: 0, updated_at: "2026-12-02T00:00:00.000Z" }, items: [] };
    mockFetch({ "/api/v1/account/me": { ...ME }, [DETAIL_URL]: { status: 200, json: { data: detail } } });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Empty" });
    expect(screen.getByText("0 varieties")).toBeDefined();
    expect(screen.getByText("Nothing saved here yet. Varieties you save to this list will show up here.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Browse varieties" }).getAttribute("href")).toBe("/variety");
    expect(screen.getByRole("link", { name: "Browse crops" }).getAttribute("href")).toBe("/crop");
    expect(screen.getByRole("button", { name: "Rename" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Delete this list" })).toBeDefined();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("signed-out lists routes: the signed-out frame with the generic C-3 line; sign-in swaps the lists in", async () => {
    mockFetch({
      "/api/v1/account/me": [{ ...SIGNED_OUT }, { ...ME }],
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": { status: 200, json: { data: [] } },
      "/api/v1/account/sign-in": { status: 200, json: { data: { next: "/account" } } },
    });
    render(<ListsIndexPage siteKey={null} />);
    expect(await screen.findByText("Sign in to see your wishlists.")).toBeDefined();
    expect(screen.getByRole("heading", { name: "New here? Create an account" })).toBeDefined();

    fireEvent.change(document.getElementById("signin-email") as HTMLInputElement, { target: { value: "julie@example.com" } });
    fireEvent.change(document.getElementById("signin-phone") as HTMLInputElement, { target: { value: "(503) 555-0100" } });
    fireEvent.submit((document.getElementById("signin-email") as HTMLElement).closest("form")!);
    // In place: the visitor's lists swap in on the same route (no navigation away).
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });
    expect(screen.queryByText("Sign in to see your wishlists.")).toBeNull();
  });

  it("load failure: plain line + Retry in place, shell untouched; Retry re-reads", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "/api/v1/account/lists": [
        { status: 500, json: { code: "error", detail: "boom" } },
        { status: 200, json: { data: [] } },
      ],
    });
    render(<ListsIndexPage siteKey={null} />);
    expect(await screen.findByText("We couldn’t load your lists just now.")).toBeDefined();
    expect(screen.getByRole("heading", { level: 1, name: "Your wishlists" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText(/Keep each season’s varieties/);
  });

  it("not-found: C-20 + door, leaking nothing (no name, no counts)", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 404, json: { code: "list_not_found", detail: "That list isn’t here." } },
    });
    const { container } = render(<ListPage siteKey={null} listId="7" />);
    expect(await screen.findByText("That list isn’t here.")).toBeDefined();
    const door = screen.getByRole("link", { name: "Go to your wishlists" });
    expect(door.getAttribute("href")).toBe("/account/lists");
    expect(container.textContent).not.toMatch(/\d+ variet/);
    expect(screen.queryByRole("button", { name: "Rename" })).toBeNull();
  });

  it("another account's list id renders the same not-found state (WL-11 no-leak)", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "/api/v1/account/lists/detail?list=4242": { status: 404, json: { code: "list_not_found", detail: "That list isn’t here." } },
    });
    const { container } = render(<ListPage siteKey={null} listId="4242" />);
    expect(await screen.findByText("That list isn’t here.")).toBeDefined();
    expect(container.textContent).not.toContain("Fall planting");
  });

  it("offline cold on a private route: the C-21 line — never /offline's cached-pages promise", async () => {
    offlineFetch();
    render(<ListsIndexPage siteKey={null} />);
    expect(await screen.findByText("You’re offline — your lists need a connection, so we can’t show them right now.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
    expect(document.body.textContent).not.toContain("Pages you have already opened still work offline");
  });

  it("offline mid-session: loaded data stays, writes revert with the in-place failure, nothing queues", async () => {
    const v = fixtureVariety("lonely-bloom", "Lonely Bloom");
    const detail = {
      list: { id: 7, name: "Fall planting", item_count: 1, ready_count: 0, updated_at: "2026-12-02T00:00:00.000Z" },
      items: [fixtureItem(v, [])],
    };
    mockFetch({ "/api/v1/account/me": { ...ME }, [DETAIL_URL]: { status: 200, json: { data: detail } } });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    // The connection drops; the join attempt fails in place.
    const { calls } = offlineFetch();
    const group = screen.getByRole("heading", { level: 2, name: "Lonely Bloom" }).closest("section")!;
    fireEvent.click(within(group).getByRole("button", { name: "Join the waiting list" }));
    await waitFor(() => {
      expect(within(group).getByText("That join didn’t go through — you’re not on the waiting list yet. Try again.")).toBeDefined();
    });
    expect(calls.filter((c) => c.url === "/api/v1/account/waitlist/join")).toHaveLength(1);
    // Loaded data stays; the group and its join action are intact for a later retry.
    expect(screen.getByRole("heading", { level: 2, name: "Lonely Bloom" })).toBeDefined();
    expect(within(group).getByRole("button", { name: "Join the waiting list" })).toBeDefined();
  });

  it("session-expiry mid-use: a 401 on a write transitions in place to the signed-out frame (return = this route)", async () => {
    mockFetch({
      "/api/v1/account/me": [{ ...ME }, { ...SIGNED_OUT }],
      [DETAIL_URL]: [
        { status: 200, json: { data: mixedDetail() } },
        { status: 401, json: { code: "signed_out", detail: "expired" } },
      ],
      "/api/v1/account/lists/items/remove": { status: 401, json: { code: "signed_out", detail: "expired" } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(withText(screen.getAllByRole("button"), "Remove Ready Rose from this list"));
    // In place: the signed-out frame with the generic context line; the group reverts.
    expect(await screen.findByText("Sign in to see your wishlists.")).toBeDefined();
    expect(screen.getByRole("heading", { name: "New here? Create an account" })).toBeDefined();
  });

  it("list-page load failure uses the list C-19 line with Retry", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: [
        { status: 500, json: { code: "error", detail: "boom" } },
        { status: 200, json: { data: mixedDetail() } },
      ],
    });
    render(<ListPage siteKey={null} listId="7" />);
    expect(await screen.findByText("We couldn’t load this list just now.")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
  });
});

describe("F-1: deleting the last list lands on the full no-lists state", () => {
  it("post-delete-last-list: C-18 + art + create form in the state, C-12 line still in the status region", async () => {
    sessionStorage.setItem(DELETED_LIST_KEY, "Fall planting");
    mockFetch({ "/api/v1/account/me": { ...ME }, "/api/v1/account/lists": { status: 200, json: { data: [] } } });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });
    // The no-lists state of a fresh zero-lists visit: the C-18 sentence, the
    // empty-no-sellers art, and the create form together in one state block.
    const sentence = screen.getByText(C18_FULL);
    const state = sentence.parentElement!;
    expect(state.querySelector("img[src*='empty-no-sellers']")).not.toBeNull();
    expect(within(state).getByLabelText("Name your list")).toBeDefined();
    expect(within(state).getByRole("button", { name: "Create list" })).toBeDefined();
    // The deletion is still announced in the index's reserved status region.
    expect(within(screen.getByRole("status")).getByText(c12ListDeleted("Fall planting"))).toBeDefined();
  });

  it("delete landing with lists remaining: grid + C-12 line, no no-lists state", async () => {
    sessionStorage.setItem(DELETED_LIST_KEY, "Fall planting");
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "/api/v1/account/lists": { status: 200, json: { data: [fixtureList("Spring", { id: 8 })] } },
    });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });
    expect(within(screen.getByRole("status")).getByText(c12ListDeleted("Fall planting"))).toBeDefined();
    expect(screen.getByRole("link", { name: /Spring/ }).getAttribute("href")).toBe("/account/lists/8");
    expect(screen.queryByText(C18_FULL)).toBeNull();
    expect(document.querySelector("img[src*='empty-no-sellers']")).toBeNull();
  });
});
