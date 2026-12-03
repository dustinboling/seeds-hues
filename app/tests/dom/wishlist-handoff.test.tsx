// @vitest-environment jsdom
/**
 * WL-6 waiting-list handoff: the zero-seller group's join action (existing
 * seam, in place), the joined state, the already_listed in-place refresh
 * with no failure line, C-22's held state, the generic failure line — and
 * no join offer on sold-out/preorder-only groups (PB-4).
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListPage } from "../../src/components/wishlist/ListPage";
import { fixtureListing, mixedDetail } from "../unit/wishlist-fixtures";
import { textIs } from "../unit/wishlist-queries";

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

const DETAIL_URL = "/api/v1/account/lists/detail";
const ME = { status: 200, json: { data: { signed_in: true, user: { name: "Julie" } } } } as const;

function zeroSellerGroup(): HTMLElement {
  return screen.getByRole("heading", { level: 2, name: "Lonely Bloom" }).closest("section")!;
}

describe("WL-6 waiting-list handoff", () => {
  it("unjoined zero-seller group: C-16 sentence + C-9 join; join completes in place to C-10 + Alerts door", async () => {
    const { calls } = mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail() } },
      "/api/v1/account/waitlist/join": { status: 200, json: { data: { variety: "cosmos-lonely-bloom", joined: true, on_list: true, held: [] } } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    const group = zeroSellerGroup();
    expect(within(group).getByText("No seller found selling Lonely Bloom yet.")).toBeDefined();
    fireEvent.click(within(group).getByRole("button", { name: "Join the waiting list" }));

    await waitFor(() => {
      expect(within(group).getByText("You’re on the waiting list for Lonely Bloom.")).toBeDefined();
    });
    expect(within(group).getByRole("link", { name: "Your alerts" }).getAttribute("href")).toBe("/account");
    expect(within(group).queryByRole("button", { name: "Join the waiting list" })).toBeNull();
    const joins = calls.filter((c) => c.url === "/api/v1/account/waitlist/join");
    expect(joins).toHaveLength(1);
    expect(joins[0]!.body).toEqual({ variety: "cosmos-lonely-bloom" });
  });

  it("already-joined groups render C-10 directly (no join action)", async () => {
    const detail = mixedDetail();
    detail.items.find((i) => i.variety?.varietyName === "Lonely Bloom")!.on_waitlist = true;
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: detail } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    const group = zeroSellerGroup();
    expect(within(group).getByText("You’re on the waiting list for Lonely Bloom.")).toBeDefined();
    expect(within(group).queryByRole("button", { name: "Join the waiting list" })).toBeNull();
  });

  it("already_listed: the group refreshes in place to its listings state with NO failure line", async () => {
    const listed = mixedDetail();
    const lonely = listed.items.find((i) => i.variety?.varietyName === "Lonely Bloom")!;
    lonely.listings = [fixtureListing(lonely.variety!, { availability: "in_stock", sellerName: "Fresh Seeds", sellerSlug: "fresh-seeds" })];
    listed.list.item_count = 4;
    listed.list.ready_count = 2;
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: [{ status: 200, json: { data: mixedDetail() } }, { status: 200, json: { data: listed } }],
      "/api/v1/account/waitlist/join": { status: 409, json: { code: "already_listed", detail: "Good news — listed." } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(within(zeroSellerGroup()).getByRole("button", { name: "Join the waiting list" }));
    // The group now shows listings (its earned §7.2 section-1 position) and counts move.
    await waitFor(() => {
      expect(screen.getByText(textIs("4 varieties · 2 ready to order"))).toBeDefined();
    });
    const group = screen.getByRole("heading", { level: 2, name: "Lonely Bloom" }).closest("section")!;
    expect(within(group).getByText("Fresh Seeds")).toBeDefined();
    expect(within(group).queryByRole("button", { name: "Join the waiting list" })).toBeNull();
    expect(document.body.textContent).not.toContain("Try again");
    expect(document.body.textContent).not.toContain("didn’t go through");
  });

  it("held outcome renders C-22 in C-10's position and dress — never the failure dress (BB-3)", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail() } },
      "/api/v1/account/waitlist/join": {
        status: 200,
        json: { data: { variety: "cosmos-lonely-bloom", joined: true, on_list: true, held: ["confirm your email"] } },
      },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(within(zeroSellerGroup()).getByRole("button", { name: "Join the waiting list" }));
    const group = zeroSellerGroup();
    await waitFor(() => {
      expect(within(group).getByText("Your join for Lonely Bloom is held, waiting for confirmation — you’re not on the waiting list yet.")).toBeDefined();
    });
    const line = within(group).getByText(/Your join for Lonely Bloom is held/).closest("p")!;
    expect(line.className).toContain("alert-status");
    expect(line.className).not.toContain("field-error");
    expect(line.className).not.toContain("form-message-alert");
    expect(within(group).getByRole("link", { name: "Your alerts" })).toBeDefined();
  });

  it("generic join failure: button stays, C-19 join line in place", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail() } },
      "/api/v1/account/waitlist/join": { status: 500, json: { code: "error", detail: "boom" } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });

    fireEvent.click(within(zeroSellerGroup()).getByRole("button", { name: "Join the waiting list" }));
    await waitFor(() => {
      expect(within(zeroSellerGroup()).getByText("That join didn’t go through — you’re not on the waiting list yet. Try again.")).toBeDefined();
    });
    const retry = within(zeroSellerGroup()).getByRole("button", { name: "Join the waiting list" });
    // B5: the failure is associated with its control, so it reads in context.
    const describedBy = retry.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)!.textContent).toContain("That join didn’t go through");
  });

  it("PB-4: sold-out-only and preorder-only groups carry NO join offer", async () => {
    mockFetch({
      "/api/v1/account/me": { ...ME },
      [DETAIL_URL]: { status: 200, json: { data: mixedDetail() } },
    });
    render(<ListPage siteKey={null} listId="7" />);
    await screen.findByRole("heading", { level: 1, name: "Fall planting" });
    for (const name of ["Soldout Skye", "Preorder Plum"]) {
      const group = screen.getByRole("heading", { level: 2, name }).closest("section")!;
      expect(within(group).queryByRole("button", { name: "Join the waiting list" })).toBeNull();
      expect(within(group).queryByText(/waiting list/)).toBeNull();
    }
  });
});
