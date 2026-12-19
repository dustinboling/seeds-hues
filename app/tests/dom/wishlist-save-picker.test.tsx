// @vitest-environment jsdom
/**
 * WL-2 save flow + WL-12/WL-15/ADA picker halves: the variety-page Save
 * control, the picker (toggles, Q-6 live counts, create-from-picker born at
 * 1), cap-coded lines at the toggle, failure reverts, the focus trap, focus
 * return, exactly-once announcements, and the no-beacon/no-history
 * discipline. Copy expectations are hardcoded from COPY.md, verbatim.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SaveControl } from "../../src/components/wishlist/SaveControl";
import { fixtureList } from "../unit/wishlist-fixtures";
import { withText } from "../unit/wishlist-queries";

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
    const queue = queues[String(url).split("?")[0]!] ?? queues[String(url)];
    const route = queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? { status: 404, json: { code: "not_found", detail: "no mock" } });
    return { ok: route.status >= 200 && route.status < 300, status: route.status, json: async () => route.json };
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const SLUG = "lonely-bloom";
const NAME = "Lonely Bloom";

function membership(lists: { id: number; name: string; item_count: number }[], memberIds: number[]): MockRoute {
  return {
    status: 200,
    json: {
      data: {
        signed_in: true,
        variety: { slug: SLUG, name: NAME },
        member_list_ids: memberIds,
        lists: lists.map((l, i) => ({ ...fixtureList(l.name, { id: l.id, item_count: l.item_count }), updated_at: `2026-12-0${2 - i}T00:00:00.000Z` })),
      },
    },
  };
}

function listsFixture() {
  return [
    { id: 1, name: "Fall planting", item_count: 3 },
    { id: 2, name: "Spring", item_count: 0 },
  ];
}

/** Open the picker from a signed-in control; resolves when the dialog is up. */
async function openPicker(): Promise<HTMLElement> {
  const save = await screen.findByRole("button", { name: "Save to a list" });
  save.focus();
  fireEvent.click(save);
  return (await screen.findByRole("dialog")) as HTMLElement;
}

function rowByName(dialog: HTMLElement, name: string): HTMLElement {
  const toggles = within(dialog)
    .getAllByRole("button")
    .filter((b) => b.classList.contains("picker-toggle"));
  const row = toggles.find((b) => (b.textContent ?? "").startsWith(`${name} `));
  if (!row) throw new Error(`no picker row for ${name}`);
  return row;
}

function viewLinkFor(dialog: HTMLElement, name: string): HTMLElement {
  return withText(
    within(dialog).getAllByRole("link"),
    `View ${name}`,
  );
}

describe("WL-2 save flow", () => {
  it("signed in, in no list: neutral summary; Save opens the picker listing every list MRU-first", async () => {
    mockFetch({ "/api/v1/account/lists/membership": membership(listsFixture(), []) });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    expect(await screen.findByText("Not saved to a list yet")).toBeDefined();

    const dialog = await openPicker();
    expect(within(dialog).getByRole("heading", { name: "Save Lonely Bloom" })).toBeDefined();
    const toggles = within(dialog).getAllByRole("button", { expanded: undefined });
    const names = toggles.filter((t) => t.getAttribute("aria-pressed") !== null).map((t) => t.textContent);
    expect(names[0]).toContain("Fall planting");
    expect(names[1]).toContain("Spring");
    expect(rowByName(dialog, "Fall planting").getAttribute("aria-pressed")).toBe("false");
    expect(within(dialog).getByText("3 varieties")).toBeDefined();
    expect(within(dialog).getByText("0 varieties")).toBeDefined();
  });

  it("toggling on saves immediately: row flips, count +1 in place, C-2 updates, one announcement", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": membership(listsFixture(), []),
      "/api/v1/account/lists/items/add": { status: 200, json: { data: { list_id: 1, variety: SLUG, added: true, on_list: true } } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const dialog = await openPicker();

    const regions = [document.querySelector("[data-testid='save-live-region']")!, dialog.querySelector("[data-testid='picker-live-region']")!];
    let mutations = 0;
    const observer = new MutationObserver(() => {
      mutations += 1;
    });
    for (const region of regions) observer.observe(region, { childList: true, characterData: true, subtree: true });

    fireEvent.click(rowByName(dialog, "Fall planting"));

    await waitFor(() => {
      expect(rowByName(dialog, "Fall planting").getAttribute("aria-pressed")).toBe("true");
    });
    // Q-6: the row's own count line moves +1 in place.
    expect(within(dialog).getByText("4 varieties")).toBeDefined();
    expect(within(dialog).queryByText("3 varieties")).toBeNull();
    // The page-behind summary names the one list.
    expect(await screen.findByText("Saved in Fall planting")).toBeDefined();
    // Exactly one announcement, the C-12 saved twin, from inside the dialog.
    await waitFor(() => {
      expect(dialog.querySelector("[data-testid='picker-live-region']")!.textContent).toBe("Lonely Bloom saved in Fall planting.");
    });
    expect(mutations).toBe(1);
    observer.disconnect();
  });

  it("toggling off removes from that list only; second list keeps the variety; C-2 counts", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": membership(
        [
          { id: 1, name: "Fall planting", item_count: 3 },
          { id: 2, name: "Spring", item_count: 1 },
        ],
        [1, 2],
      ),
      "/api/v1/account/lists/items/remove": { status: 200, json: { data: { list_id: 1, removed: true, on_list: false } } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    expect(await screen.findByText("Saved in 2 lists")).toBeDefined();
    const dialog = await openPicker();

    fireEvent.click(rowByName(dialog, "Fall planting"));
    await waitFor(() => {
      expect(rowByName(dialog, "Fall planting").getAttribute("aria-pressed")).toBe("false");
    });
    expect(within(dialog).getByText("2 varieties")).toBeDefined();
    expect(rowByName(dialog, "Spring").getAttribute("aria-pressed")).toBe("true");
    expect(await screen.findByText("Saved in Spring")).toBeDefined();
    expect(dialog.querySelector("[data-testid='picker-live-region']")!.textContent).toBe("Lonely Bloom removed from Fall planting.");
  });

  it("a failed toggle reverts row + count with the C-19 line and announces nothing new", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": membership(listsFixture(), []),
      "/api/v1/account/lists/items/add": { status: 500, json: { code: "error", detail: "boom" } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const dialog = await openPicker();

    fireEvent.click(rowByName(dialog, "Fall planting"));
    await waitFor(() => {
      expect(within(dialog).getByText("That change didn’t save — the list is as it was. Try again.")).toBeDefined();
    });
    expect(rowByName(dialog, "Fall planting").getAttribute("aria-pressed")).toBe("false");
    expect(within(dialog).getByText("3 varieties")).toBeDefined();
    expect(screen.getByText("Not saved to a list yet")).toBeDefined();
    expect(dialog.querySelector("[data-testid='picker-live-region']")!.textContent).toBe("");
  });

  it("WL-15 UI: a cap-coded 409 at the toggle renders the C-19 cap line, never try-again", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": membership(listsFixture(), []),
      "/api/v1/account/lists/items/add": { status: 409, json: { code: "list_item_limit_reached", detail: "capped" } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const dialog = await openPicker();

    fireEvent.click(rowByName(dialog, "Fall planting"));
    await waitFor(() => {
      expect(within(dialog).getByText("This list already holds 500 varieties, the most a list can hold. Remove some before adding more.")).toBeDefined();
    });
    expect(within(dialog).queryByText(/Try again/)).toBeNull();
    expect(rowByName(dialog, "Fall planting").getAttribute("aria-pressed")).toBe("false");
  });

  it("create-from-picker saves the variety in the same act; the row is born at 1; focus lands on it (C-d)", async () => {
    const { calls } = mockFetch({
      "/api/v1/account/lists/membership": membership(listsFixture(), []),
      "/api/v1/account/lists": { status: 201, json: { data: { id: 9, name: "Summer", item_count: 0, ready_count: 0, updated_at: "2026-12-02T00:00:00.000Z" } } },
      "/api/v1/account/lists/items/add": { status: 200, json: { data: { list_id: 9, variety: SLUG, added: true, on_list: true } } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const dialog = await openPicker();

    fireEvent.change(within(dialog).getByLabelText("Name your list"), { target: { value: "Summer" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create list" }));

    await waitFor(() => {
      expect(rowByName(dialog, "Summer").getAttribute("aria-pressed")).toBe("true");
    });
    const newRow = rowByName(dialog, "Summer");
    expect(within(newRow).getByText("1 variety")).toBeDefined();
    // The created row takes focus in ListPicker's C-d passive effect,
    // which can flush after the aria-pressed commit waited on above;
    // wait for focus instead of reading it synchronously.
    await waitFor(() => {
      expect(document.activeElement).toBe(newRow);
    });
    expect(await screen.findByText("Saved in Summer")).toBeDefined();
    expect(calls.filter((c) => c.url === "/api/v1/account/lists").map((c) => c.method)).toEqual(["POST"]);
    expect(calls.filter((c) => c.url === "/api/v1/account/lists/items/add")).toHaveLength(1);
  });

  it("View slot: in-list rows carry a View link to the list; out rows carry none", async () => {
    mockFetch({ "/api/v1/account/lists/membership": membership(listsFixture(), [1]) });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const dialog = await openPicker();

    const view = viewLinkFor(dialog, "Fall planting");
    expect(view.getAttribute("href")).toBe("/account/lists/1");
    expect(view.textContent).toContain("View");
    expect(within(dialog).getAllByRole("link").some((l) => l.textContent === "View Spring")).toBe(false);
  });

  it("closing the picker returns focus to Save and re-announces nothing (WL-12)", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": membership(listsFixture(), []),
      "/api/v1/account/lists/items/add": { status: 200, json: { data: { list_id: 1, variety: SLUG, added: true, on_list: true } } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const saveTrigger = await screen.findByRole("button", { name: "Save to a list" });
    const dialog = await openPicker();
    fireEvent.click(rowByName(dialog, "Fall planting"));
    await waitFor(() => {
      expect(dialog.querySelector("[data-testid='picker-live-region']")!.textContent).toBe("Lonely Bloom saved in Fall planting.");
    });

    const saveLive = document.querySelector("[data-testid='save-live-region']")!;
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    // Focus returns in the cleanup of Sheet's passive effect; the dialog
    // leaving the DOM does not order after it, so wait for the trigger to
    // hold focus again (see wishlist-a11y).
    await waitFor(() => {
      expect(document.activeElement).toBe(saveTrigger);
    });
    expect(saveLive.textContent).toBe("");
    expect(screen.getByText("Saved in Fall planting")).toBeDefined();
  });

  it("ADA trap: Tab cycles inside the panel, background inert, heading focused on open", async () => {
    mockFetch({ "/api/v1/account/lists/membership": membership(listsFixture(), [1]) });
    render(
      <div>
        <a href="/elsewhere">elsewhere</a>
        <SaveControl slug={SLUG} varietyName={NAME} />
      </div>,
    );
    const dialog = await openPicker();
    const heading = document.getElementById(dialog.getAttribute("aria-labelledby")!)!;
    expect(heading.textContent).toBe("Save Lonely Bloom");
    // Initial focus lands in a passive effect; wait for it (see wishlist-a11y).
    await waitFor(() => {
      expect(document.activeElement).toBe(heading);
    });

    const panel = dialog;
    const focusables = Array.from(panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])"));
    expect(focusables.length).toBeGreaterThan(3);
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;

    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);

    // The page behind is inert while the picker stands.
    const root = document.body.firstElementChild!;
    for (const el of Array.from(document.body.children)) {
      if (el.getAttribute("role") === "presentation" || el.contains(dialog)) continue;
      expect(el.hasAttribute("inert"), "background inert").toBe(true);
    }
    expect(root).toBeDefined();
  });

  it("in-place discipline: toggles fire no beacon, create no history entry, settle on the last state", async () => {
    const beacons: unknown[] = [];
    Object.defineProperty(navigator, "sendBeacon", { value: vi.fn((...args: unknown[]) => void beacons.push(args)), configurable: true });
    const pushState = vi.spyOn(window.history, "pushState");
    const { calls } = mockFetch({
      "/api/v1/account/lists/membership": [
        membership(listsFixture(), []),
        membership(listsFixture(), []),
      ],
      "/api/v1/account/lists/items/add": { status: 200, json: { data: { list_id: 1, variety: SLUG, added: true, on_list: true } } },
      "/api/v1/account/lists/items/remove": { status: 200, json: { data: { list_id: 1, removed: true, on_list: false } } },
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const dialog = await openPicker();

    // Rapid on-off-on settles on the last state (in the list).
    fireEvent.click(rowByName(dialog, "Fall planting"));
    fireEvent.click(rowByName(dialog, "Fall planting"));
    fireEvent.click(rowByName(dialog, "Fall planting"));
    await waitFor(() => {
      expect(rowByName(dialog, "Fall planting").getAttribute("aria-pressed")).toBe("true");
    });
    expect(calls.every((c) => !c.url.includes("/api/track"))).toBe(true);
    expect(beacons).toHaveLength(0);
    expect(pushState).not.toHaveBeenCalled();
    pushState.mockRestore();
  });

  it("60-character list name: the one-list C-2 form wraps in its box (no truncation, no clamp)", async () => {
    const long = "x".repeat(60);
    mockFetch({ "/api/v1/account/lists/membership": membership([{ id: 1, name: long, item_count: 1 }], [1]) });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const summary = await screen.findByText(`Saved in ${long}`);
    expect(summary.className).not.toMatch(/ellipsis|clamp|truncate|nowrap/);
    expect(summary.tagName).not.toBe("MARQUEE");
  });

  it("picker re-reads on open (SPEC §5.1): a list created elsewhere appears without reload", async () => {
    mockFetch({
      "/api/v1/account/lists/membership": [
        membership(listsFixture(), []),
        membership([...listsFixture(), { id: 3, name: "Elsewhere", item_count: 0 }], []),
      ],
    });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    await screen.findByText("Not saved to a list yet");
    const dialog = await openPicker();
    await waitFor(() => { expect(rowByName(dialog, "Elsewhere")).toBeDefined(); });
  });
});
