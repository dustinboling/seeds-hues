// @vitest-environment jsdom
/**
 * WL-8 list management + WL-11 rename-then-title: create (index), inline
 * rename (unchanged/case-only success, different-list refusal with input
 * preserved), delete confirmation and the index landing. Verbatim C-8/C-12
 * companion expectations throughout.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListsIndexPage } from "../../src/components/wishlist/ListsIndexPage";
import { ListPage } from "../../src/components/wishlist/ListPage";
import { fixtureList, mixedDetail } from "../unit/wishlist-fixtures";
import { textIs } from "../unit/wishlist-queries";

interface MockRoute {
  status: number;
  json: unknown;
}

/** Method-aware fetch mock (GET and POST share the /account/lists path). */
function mockFetch(routes: Record<string, MockRoute | MockRoute[]>) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  const queues: Record<string, MockRoute[]> = Object.fromEntries(
    Object.entries(routes).map(([k, v]) => [k, Array.isArray(v) ? [...v] : [v]]),
  );
  const fn = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    const method = init?.method ?? "GET";
    calls.push({ url: String(url), method, body: init?.body ? (JSON.parse(init.body) as unknown) : undefined });
    const full = String(url);
    const queue = queues[`${method} ${full}`] ?? queues[`${method} ${full.split("?")[0]}`] ?? queues[full] ?? queues[full.split("?")[0]!];
    const route = queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? { status: 404, json: { code: "not_found", detail: "no mock" } });
    return { ok: route.status >= 200 && route.status < 300, status: route.status, json: async () => route.json };
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

const ME = { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } } as const;

describe("WL-8 create (lists index)", () => {
  it("index: h1, C-5 intro, whole-card links, C-14 counts with the n=0 single-segment exception", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "GET /api/v1/account/lists": {
        status: 200,
        json: { data: [fixtureList("Fall planting", { id: 1, item_count: 12, ready_count: 5 }), fixtureList("Empty", { id: 2 })] },
      },
    });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });
    expect(screen.getByText(/The varieties you’re keeping, in lists you name/)).toBeDefined();
    const cards = screen.getAllByRole("link", { name: /planting|Empty/ });
    expect(cards).toHaveLength(2);
    expect(cards[0]!.getAttribute("href")).toBe("/account/lists/1");
    expect(within(cards[0]! as HTMLElement).getByText(textIs("12 varieties · 5 ready to order"))).toBeDefined();
    // Q-12: n=0 renders the single segment, no ready segment.
    expect(within(cards[1]! as HTMLElement).getByText("0 varieties")).toBeDefined();
    expect(within(cards[1]! as HTMLElement).queryByText(/ready to order/)).toBeNull();
  });

  it("create on the index: the new card appears and takes focus (C-d); the field clears", async () => {
    const { calls } = mockFetch({
      "/api/v1/account/me": { ...ME },
      "GET /api/v1/account/lists": [
        { status: 200, json: { data: [fixtureList("Fall planting", { id: 1, item_count: 2, ready_count: 1 })] } },
        {
          status: 200,
          json: { data: [fixtureList("Summer", { id: 9 }), fixtureList("Fall planting", { id: 1, item_count: 2, ready_count: 1 })] },
        },
      ],
      "POST /api/v1/account/lists": { status: 201, json: { data: fixtureList("Summer", { id: 9 }) } },
    });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });

    const field = screen.getByLabelText("Name your list") as HTMLInputElement;
    fireEvent.change(field, { target: { value: "Summer" } });
    fireEvent.click(screen.getByRole("button", { name: "Create list" }));

    const card = await screen.findByRole("link", { name: /Summer/ });
    expect(card.getAttribute("href")).toBe("/account/lists/9");
    // The focus moves in an effect, which can run just after the card is in the DOM.
    await waitFor(() => expect(document.activeElement).toBe(card));
    expect((screen.getByLabelText("Name your list") as HTMLInputElement).value).toBe("");
    expect(calls.filter((c) => c.method === "POST" && c.url === "/api/v1/account/lists")[0]!.body).toEqual({ name: "Summer" });
  });

  it("duplicate create is refused inline naming the existing list; input preserved", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "GET /api/v1/account/lists": { status: 200, json: { data: [fixtureList("Fall planting", { id: 1 })] } },
      "POST /api/v1/account/lists": { status: 409, json: { code: "duplicate_list_name", detail: "dup" } },
    });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });

    const field = screen.getByLabelText("Name your list") as HTMLInputElement;
    fireEvent.change(field, { target: { value: "FALL PLANTING" } });
    fireEvent.click(screen.getByRole("button", { name: "Create list" }));

    await screen.findByText("You already have a list named “Fall planting”.");
    expect((screen.getByLabelText("Name your list") as HTMLInputElement).value).toBe("FALL PLANTING");
  });

  it("session-expiry on index create transitions in place to the signed-out frame (§8.4)", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "GET /api/v1/account/lists": { status: 200, json: { data: [fixtureList("Fall planting", { id: 1 })] } },
      "POST /api/v1/account/lists": { status: 401, json: { code: "signed_out", detail: "expired" } },
    });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });

    fireEvent.change(screen.getByLabelText("Name your list"), { target: { value: "Summer" } });
    fireEvent.click(screen.getByRole("button", { name: "Create list" }));
    expect(await screen.findByText("Sign in to see your wishlists.")).toBeDefined();
    expect(screen.getByRole("heading", { name: "New here? Create an account" })).toBeDefined();
  });

  it("empty submits and cap-coded failures map to their C-8/C-19 lines (never try-again for caps)", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      "GET /api/v1/account/lists": { status: 200, json: { data: [] } },
      "POST /api/v1/account/lists": { status: 409, json: { code: "list_limit_reached", detail: "capped" } },
    });
    render(<ListsIndexPage siteKey={null} />);
    await screen.findByRole("heading", { level: 1, name: "Your wishlists" });

    fireEvent.click(screen.getAllByRole("button", { name: "Create list" })[0]!);
    expect(await screen.findByText("Enter a name for your list.")).toBeDefined();

    fireEvent.change(screen.getByLabelText("Name your list"), { target: { value: "One too many" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Create list" })[0]!);
    await screen.findByText("You already have 50 lists, the most an account can hold. Delete one before making another.");
    expect(screen.queryByText(/Try again/)).toBeNull();
  });
});

describe("WL-8 rename (inline on the list page)", () => {
  const DETAIL_URL = "/api/v1/account/lists/detail?list=7";

  function detailRoutes(extra: Record<string, MockRoute | MockRoute[]> = {}) {
    return {
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail("Fall planting", 7) } },
      "GET /api/v1/account/lists": { status: 200, json: { data: [fixtureList("Fall planting", { id: 7 }), fixtureList("Spring", { id: 8 })] } },
      ...extra,
    };
  }

  it("rename swaps the h1 for a prefilled field; unchanged + case-only saves succeed and store as typed", async () => {
    const { calls } = mockFetch(
      detailRoutes({
        "POST /api/v1/account/lists/rename": [
          { status: 200, json: { data: fixtureList("Fall planting", { id: 7, item_count: 4, ready_count: 1 }) } },
          { status: 200, json: { data: fixtureList("FALL PLANTING", { id: 7, item_count: 4, ready_count: 1 }) } },
        ],
      }),
    );
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    // Unchanged name: succeeds.
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    const field = (await screen.findByLabelText("Name your list")) as HTMLInputElement;
    expect(field.value).toBe("Fall planting");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Fall planting" })).toBeDefined();
    });

    // Case-only rename: succeeds and stores as typed.
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    fireEvent.change(await screen.findByLabelText("Name your list"), { target: { value: "FALL PLANTING" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("heading", { level: 1, name: "FALL PLANTING" });

    expect(calls.filter((c) => c.url === "/api/v1/account/lists/rename").map((c) => c.body)).toEqual([
      { list_id: 7, name: "Fall planting" },
      { list_id: 7, name: "FALL PLANTING" },
    ]);
  });

  it("rename onto a DIFFERENT list's name (case-variant) is refused inline; input preserved", async () => {
    mockFetch(
      detailRoutes({
        "POST /api/v1/account/lists/rename": { status: 409, json: { code: "duplicate_list_name", detail: "dup" } },
      }),
    );
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    fireEvent.change(await screen.findByLabelText("Name your list"), { target: { value: "spring" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await screen.findByText("You already have a list named “Spring”.");
    expect((screen.getByLabelText("Name your list") as HTMLInputElement).value).toBe("spring");
    expect(document.activeElement).toBe(screen.getByLabelText("Name your list"));
  });

  it("WL-11: the document title never changes — generic before AND after a rename", async () => {
    document.title = "Your wishlists";
    mockFetch(
      detailRoutes({
        "POST /api/v1/account/lists/rename": { status: 200, json: { data: fixtureList("Renamed", { id: 7, item_count: 4, ready_count: 1 }) } },
      }),
    );
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    expect(document.title).toBe("Your wishlists");

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    fireEvent.change(await screen.findByLabelText("Name your list"), { target: { value: "Renamed" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("heading", { level: 1, name: "Renamed" });
    expect(document.title).toBe("Your wishlists");
  });
});

describe("WL-8 delete (confirmation + index landing)", () => {
  const DETAIL_URL = "/api/v1/account/lists/detail?list=7";

  it("confirmation names the list and what survives; Cancel focused first; quiet rest, primary commit", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail("Fall planting", 7) } },
    });
    const { container } = render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    const rest = screen.getByRole("button", { name: "Delete this list" });
    expect(rest.className).toContain("btn-secondary");
    expect(rest.className).not.toContain("btn-primary");
    expect(container.innerHTML).not.toContain("btn-danger");
    fireEvent.click(rest);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Delete “Fall planting”\? The list goes away for good\./)).toBeDefined();
    expect(document.activeElement!.textContent).toBe("Cancel");
    expect(within(dialog).getByRole("button", { name: "Delete" }).className).toContain("btn-primary");

    // Cancel: closes, focus back on the Delete control, nothing deleted.
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(document.activeElement!.textContent).toContain("Delete this list");
  });

  it("a failed delete stays in the dialog with the failure associated to its control (B5)", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail("Fall planting", 7) } },
      "POST /api/v1/account/lists/delete": { status: 500, json: { code: "error", detail: "boom" } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(screen.getByRole("button", { name: "Delete this list" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await within(dialog).findByText("That change didn’t save — the list is as it was. Try again.");
    const commit = within(dialog).getByRole("button", { name: "Delete" });
    expect(commit.getAttribute("aria-describedby")).toBe("wishlist-delete-error");
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });

  it("confirming deletes, stores the name, and lands on the index with the C-12 line + h1 focus", async () => {
    const navigateFn = vi.fn();
    const { calls } = mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail("Fall planting", 7) } },
      "POST /api/v1/account/lists/delete": { status: 200, json: { data: { deleted: true, list_id: 7 } } },
      "GET /api/v1/account/lists": { status: 200, json: { data: [fixtureList("Spring", { id: 8 })] } },
    });
    render(<ListPage siteKey={null} listId="7" navigateFn={navigateFn} />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(screen.getByRole("button", { name: "Delete this list" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(navigateFn).toHaveBeenCalledWith("/account/lists");
    });
    expect(calls.filter((c) => c.url === "/api/v1/account/lists/delete")[0]!.body).toEqual({ list_id: 7 });

    // The index landing: the deleted line in the reserved region, focus on the h1.
    render(<ListsIndexPage siteKey={null} />);
    const line = await screen.findByText("“Fall planting” deleted.");
    expect(line.closest("[role='status']")).toBeDefined();
    expect(document.activeElement!.textContent).toBe("Your wishlists");
  });
});
