// @vitest-environment jsdom
/**
 * Admin client-nav detail panes: the admin pages are Vike SPA pages, so a
 * row click re-renders the SAME page component with fresh useData (no
 * remount). The data effect must therefore be keyed on the full segment
 * (selection included) and the pane must render what is actually true —
 * never the queue's zero line for a selected-but-unread item.
 *
 * The rerender-without-remount shape below IS the reproduction: mount,
 * let the rows render, then rerender with a new selection + URL (exactly
 * Vike's client-nav shape) and assert the detail read fires.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";

const pageData = vi.hoisted(() => ({ value: null as Record<string, unknown> | null }));
vi.mock("vike-react/useData", () => ({ useData: () => pageData.value }));

import ReviewPage from "../../pages/admin/review/+Page";
import ListingsPage from "../../pages/admin/listings/+Page";
import SellersPage from "../../pages/admin/sellers/+Page";
import VarietiesPage from "../../pages/admin/varieties/+Page";
import AccountsPage from "../../pages/admin/accounts/+Page";

interface MockRoute {
  status: number;
  json: unknown;
}

function mockFetch(routes: Record<string, MockRoute>): { calls: string[] } {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const key = String(url).split("?")[0] ?? "";
      calls.push(String(url));
      const route = routes[key];
      if (!route) return { ok: false, status: 500, json: async () => ({ code: "no_mock", detail: "No mock for this read." }) };
      return {
        ok: route.status >= 200 && route.status < 300,
        status: route.status,
        json: async (): Promise<unknown> => route.json,
      };
    }),
  );
  return { calls };
}

afterEach(() => {
  vi.unstubAllGlobals();
  pageData.value = null;
});

function at(path: string): void {
  window.history.replaceState({}, "", path);
}

const ADMIN_VIEWER = { name: "Dustin", email: "dustin@hues.flowers", role: "admin" };
const ADMIN_ACCOUNT_VIEWER = { id: 1, name: "Dustin", email: "dustin@hues.flowers", role: "admin" };

const HOME_OK: MockRoute = {
  status: 200,
  json: {
    data: {
      cards: [
        { key: "duplicates", count: 1 },
        { key: "sellers", count: 2 },
        { key: "listings", count: 1 },
        { key: "reports", count: 3 },
      ],
      totalWaiting: 7,
    },
  },
};

const DUP_ROW = { ref: { kind: "review", id: 1242 }, type: "duplicate_hold", name: "Held Bloom", facts: "Looks like 'Candy Stripe'", createdAt: "2026-11-22T11:00:00.000Z", source: "From the scout" };
const DUP_QUEUE_OK: MockRoute = { status: 200, json: { data: { rows: [DUP_ROW], total: 1 } } };
const DUP_DETAIL_OK: MockRoute = {
  status: 200,
  json: {
    data: {
      ref: { kind: "review", id: 1242 },
      type: "duplicate_hold",
      name: "Held Bloom",
      createdAt: "2026-11-22T11:00:00.000Z",
      held: { name: "Held Bloom", cropCommon: "Cosmos", sellerName: "Blue Ridge Seeds", titleRaw: "Held Bloom seeds", productUrl: null },
      existing: { name: "Candy Stripe", slug: "cosmos-candy-stripe", cropCommon: "Cosmos", seriesName: null, sellerCount: 2, aliases: [], listings: [] },
      rank: { rank: 1, total: 1 },
    },
  },
};

const LISTING_ROW = { ref: { kind: "review", id: 101 }, type: "listing_match", name: "Lonely Bloom", facts: "Blue Ridge Seeds", createdAt: "2026-11-20T09:00:00.000Z", source: null };
const LISTINGS_QUEUE_OK: MockRoute = { status: 200, json: { data: { rows: [LISTING_ROW], total: 1 } } };
const QUEUE_EMPTY_OK: MockRoute = { status: 200, json: { data: { rows: [], total: 0 } } };

const DECIDED_ROW = { ref: { kind: "review", id: 9 }, type: "duplicate_hold", name: "Old Hold", outcome: "Marked a duplicate of 'Candy Stripe'", decider: "Hue", at: "2026-11-20T09:00:00.000Z" };
const DECIDED_OK: MockRoute = { status: 200, json: { data: { rows: [DECIDED_ROW], total: 1 } } };
const DECIDED_EMPTY_OK: MockRoute = { status: 200, json: { data: { rows: [], total: 0 } } };

function detailCalls(calls: string[]): string[] {
  return calls.filter((c) => c.startsWith("/api/internal/admin/review/detail"));
}

describe("review client-nav selection", () => {
  it("selecting a row after mount fires the detail read and renders the pane", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: null, decided: false };
    at("/admin/review?queue=duplicates");
    const { calls } = mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/queue": DUP_QUEUE_OK, "/api/internal/admin/review/detail": DUP_DETAIL_OK });
    const { rerender } = render(<ReviewPage />);
    await screen.findByText("Looks like 'Candy Stripe'");
    expect(detailCalls(calls)).toHaveLength(0);

    // Vike client nav: same component, fresh useData, no remount.
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: "review-1242", decided: false };
    at("/admin/review?queue=duplicates&item=review-1242");
    rerender(<ReviewPage />);

    await screen.findByRole("button", { name: "It's a duplicate" });
    expect(screen.getByRole("button", { name: "Not a duplicate" })).not.toBeNull();
    expect(document.getElementById("review-detail-title")?.textContent).toBe("Held Bloom");
    expect(detailCalls(calls)).toHaveLength(1);
    expect(calls.some((c) => c === "/api/internal/admin/review/detail?kind=review&id=1242")).toBe(true);
    expect(screen.queryByText("Nothing waiting in Duplicate varieties.")).toBeNull();
  });

  it("a selected item with the detail read still pending shows loading, never the zero line", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: "review-1242", decided: false };
    at("/admin/review?queue=duplicates&item=review-1242");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const key = String(url).split("?")[0] ?? "";
        if (key === "/api/internal/admin/review/detail") await gate;
        const bodies: Record<string, unknown> = {
          "/api/internal/admin/home": HOME_OK.json,
          "/api/internal/admin/review/queue": DUP_QUEUE_OK.json,
          "/api/internal/admin/review/detail": DUP_DETAIL_OK.json,
        };
        return { ok: true, status: 200, json: async (): Promise<unknown> => bodies[key] };
      }),
    );
    render(<ReviewPage />);
    await screen.findByText("Looks like 'Candy Stripe'");
    expect(screen.getByText("Loading…")).not.toBeNull();
    expect(screen.queryByText("Nothing waiting in Duplicate varieties.")).toBeNull();
    await act(async () => {
      release();
    });
    await screen.findByRole("button", { name: "It's a duplicate" });
  });

  it("a failed detail read after client nav renders the error card with the list intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: null, decided: false };
    at("/admin/review?queue=duplicates");
    mockFetch({
      "/api/internal/admin/home": HOME_OK,
      "/api/internal/admin/review/queue": DUP_QUEUE_OK,
      "/api/internal/admin/review/detail": { status: 500, json: { code: "boom", detail: "The detail read blew up." } },
    });
    const { rerender } = render(<ReviewPage />);
    await screen.findByText("Looks like 'Candy Stripe'");

    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: "review-1242", decided: false };
    at("/admin/review?queue=duplicates&item=review-1242");
    rerender(<ReviewPage />);

    await screen.findByText("Details didn’t load.");
    expect(screen.getByText("The detail read blew up.")).not.toBeNull();
    expect(screen.getByText("Looks like 'Candy Stripe'")).not.toBeNull();
    expect(screen.queryByText("Nothing waiting in Duplicate varieties.")).toBeNull();
  });

  it("no selection with a non-empty queue prompts to pick; an empty queue keeps its zero line", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: null, decided: false };
    at("/admin/review?queue=duplicates");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/queue": DUP_QUEUE_OK });
    const { unmount } = render(<ReviewPage />);
    await screen.findByText("Pick an item from the queue to review it.");
    expect(screen.queryByText("Nothing waiting in Duplicate varieties.")).toBeNull();
    unmount();

    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: null, decided: false };
    at("/admin/review?queue=duplicates");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/queue": QUEUE_EMPTY_OK });
    render(<ReviewPage />);
    await screen.findByText("Nothing waiting in Duplicate varieties.");
  });

  it("navigating to another queue without a selection drops the stale pane", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: "review-1242", decided: false };
    at("/admin/review?queue=duplicates&item=review-1242");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = new URL(String(url), "http://test.invalid");
        let body: unknown = HOME_OK.json;
        if (u.pathname === "/api/internal/admin/review/queue") body = (u.searchParams.get("queue") === "listings" ? LISTINGS_QUEUE_OK : DUP_QUEUE_OK).json;
        if (u.pathname === "/api/internal/admin/review/detail") body = DUP_DETAIL_OK.json;
        return { ok: true, status: 200, json: async (): Promise<unknown> => body };
      }),
    );
    const { rerender } = render(<ReviewPage />);
    await screen.findByRole("button", { name: "It's a duplicate" });

    pageData.value = { viewer: ADMIN_VIEWER, queue: "listings", item: null, decided: false };
    at("/admin/review?queue=listings");
    rerender(<ReviewPage />);

    await screen.findByText("Lonely Bloom");
    expect(screen.queryByRole("button", { name: "It's a duplicate" })).toBeNull();
    expect(screen.queryByText("Candy Stripe")).toBeNull();
    expect(screen.getByText("Pick an item from the queue to review it.")).not.toBeNull();
  });
});

describe("review decided segment", () => {
  it("a selected decided row renders its read-only summary card", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: null, decided: true };
    at("/admin/review?queue=duplicates&decided=1");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/decided": DECIDED_OK });
    const { rerender } = render(<ReviewPage />);
    await screen.findByText("Select a decided item to read it.");

    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: "review-9", decided: true };
    at("/admin/review?queue=duplicates&decided=1&item=review-9");
    rerender(<ReviewPage />);

    // The h2 appears only once the summary card renders (the row also
    // names the item, so scope to the heading).
    const title = await screen.findByText("Old Hold", { selector: "h2" });
    expect(title.getAttribute("id")).toBe("review-detail-title");
    expect(title.closest("article")?.textContent).toContain("Marked a duplicate of 'Candy Stripe'");
    expect(title.closest("article")?.textContent).toContain("Hue");
    expect(screen.queryByRole("button", { name: "It's a duplicate" })).toBeNull();
    expect(screen.queryByText("Nothing waiting in Duplicate varieties.")).toBeNull();
  });

  it("a decided segment with zero rows says so", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "duplicates", item: null, decided: true };
    at("/admin/review?queue=duplicates&decided=1");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/decided": DECIDED_EMPTY_OK });
    render(<ReviewPage />);
    await screen.findByText("No decisions in this queue yet.");
    expect(screen.queryByText("Nothing waiting in Duplicate varieties.")).toBeNull();
  });
});

describe("sweep pages client-nav selection", () => {
  it("listings: selecting a row after mount fires the detail read and renders the pane", async () => {
    const row = { id: 501, title: "Trial packet", varietyName: "King's Ransom", varietySlug: "sweet-pea-kings-ransom", sellerName: "Blue Ridge Seeds", sellerSlug: "blue-ridge-seeds", status: "active", lastCheckedAt: "2026-11-20T08:00:00.000Z" };
    pageData.value = { viewer: ADMIN_VIEWER, selected: null };
    at("/admin/listings");
    const { calls } = mockFetch({
      "/api/internal/admin/home": HOME_OK,
      "/api/internal/admin/listings": { status: 200, json: { data: { rows: [row], total: 1 } } },
      "/api/internal/admin/listings/501": {
        status: 200,
        json: { data: { id: 501, title: "Trial packet", varietyName: "King's Ransom", varietySlug: "sweet-pea-kings-ransom", sellerName: "Blue Ridge Seeds", sellerSlug: "blue-ridge-seeds", productUrl: null, status: "active", packets: [{ label: "10 seeds", seedCount: 10 }], lastCheckedAt: null, history: [] } },
      },
    });
    const { rerender } = render(<ListingsPage />);
    await screen.findByText("Trial packet");
    expect(calls.filter((c) => c === "/api/internal/admin/listings/501")).toHaveLength(0);

    pageData.value = { viewer: ADMIN_VIEWER, selected: 501 };
    at("/admin/listings?listing=501");
    rerender(<ListingsPage />);

    expect(calls.filter((c) => c === "/api/internal/admin/listings/501")).toHaveLength(1);
    await screen.findByText("10 seeds (10 seeds)");
    expect(document.getElementById("detail-title")?.textContent).toBe("Trial packet");
  });

  it("sellers: selecting a row after mount fires the detail read and renders the pane", async () => {
    const row = { slug: "geoseed", name: "GeoSeed", location: "Clinton, SC", region: "SC", isSmallFarm: false, status: "active", eligibility: "candidate", listings: 0 };
    pageData.value = { viewer: ADMIN_VIEWER, selected: null };
    at("/admin/sellers");
    const { calls } = mockFetch({
      "/api/internal/admin/home": HOME_OK,
      "/api/internal/admin/sellers": { status: 200, json: { data: { rows: [row], total: 1 } } },
      "/api/internal/admin/sellers/geoseed": {
        status: 200,
        json: {
          data: {
            slug: "geoseed", name: "GeoSeed", type: "retail", platform: null, homepage: null, contactEmail: null, csPhone: null, csEmail: null,
            location: "Clinton, SC", locations: [], region: "SC", country: "US", shipsTo: "unknown", description: null, orderingNotes: null,
            status: "active", eligibility: "candidate", listingPolicy: "standard", isSmallFarm: false, liveListingCount: 0, listings: [], notes: [],
          },
        },
      },
    });
    const { rerender } = render(<SellersPage />);
    await screen.findByText("GeoSeed");
    expect(calls.filter((c) => c === "/api/internal/admin/sellers/geoseed")).toHaveLength(0);

    pageData.value = { viewer: ADMIN_VIEWER, selected: "geoseed" };
    at("/admin/sellers?seller=geoseed");
    rerender(<SellersPage />);

    expect(calls.filter((c) => c === "/api/internal/admin/sellers/geoseed")).toHaveLength(1);
    await screen.findByText("Information");
    expect(document.getElementById("detail-title")?.textContent).toBe("GeoSeed");
  });

  it("varieties: selecting a row after mount fires the detail read and renders the pane", async () => {
    const row = { slug: "cosmos-lonely-bloom", name: "Lonely Bloom", crop: "cosmos", cropCommon: "Cosmos", sellers: 1, aliases: 0, matchedAlias: null };
    pageData.value = { viewer: ADMIN_VIEWER, selected: null, tab: null };
    at("/admin/varieties");
    const { calls } = mockFetch({
      "/api/internal/admin/home": HOME_OK,
      "/api/internal/admin/varieties": { status: 200, json: { data: { rows: [row], total: 1 } } },
      "/api/internal/admin/varieties/cosmos-lonely-bloom": {
        status: 200,
        json: { data: { slug: "cosmos-lonely-bloom", name: "Lonely Bloom", crop: "cosmos", cropCommon: "Cosmos", liveListingCount: 0, listingCounts: [], listingTotal: 0, waiters: 0, aliases: [] } },
      },
    });
    const { rerender } = render(<VarietiesPage />);
    await screen.findByText("Lonely Bloom");
    expect(calls.filter((c) => c === "/api/internal/admin/varieties/cosmos-lonely-bloom")).toHaveLength(0);

    pageData.value = { viewer: ADMIN_VIEWER, selected: "cosmos-lonely-bloom", tab: null };
    at("/admin/varieties?variety=cosmos-lonely-bloom");
    rerender(<VarietiesPage />);

    expect(calls.filter((c) => c === "/api/internal/admin/varieties/cosmos-lonely-bloom")).toHaveLength(1);
    await screen.findByText("Other names");
    expect(document.getElementById("detail-title")?.textContent).toBe("Lonely Bloom");
  });

  it("accounts: selecting a row after mount fires the detail read and renders the pane", async () => {
    const row = { id: 3, name: "Willa Gardener", email: "willa@example.com", role: "visitor", status: "active", isFarmOwner: false, waitlists: 0 };
    // The viewer reference stays stable across the rerender: the selection
    // alone must refire the reads (no reliance on identity churn).
    const viewer = ADMIN_ACCOUNT_VIEWER;
    pageData.value = { viewer, selected: null };
    at("/admin/accounts");
    const { calls } = mockFetch({
      "/api/internal/admin/home": HOME_OK,
      "/api/internal/admin/accounts": { status: 200, json: { data: { rows: [row], total: 1 } } },
      "/api/internal/admin/seller-options": { status: 200, json: { data: [] } },
      "/api/internal/admin/accounts/3": {
        status: 200,
        json: { data: { id: 3, name: "Willa Gardener", email: "willa@example.com", role: "visitor", status: "active", isFarmOwner: false, seller: null, waitlists: 0, joinedAt: "2026-11-20T09:00:00.000Z" } },
      },
    });
    const { rerender } = render(<AccountsPage />);
    await screen.findByText("Willa Gardener");
    expect(calls.filter((c) => c === "/api/internal/admin/accounts/3")).toHaveLength(0);

    pageData.value = { viewer, selected: 3 };
    at("/admin/accounts?account=3");
    rerender(<AccountsPage />);

    expect(calls.filter((c) => c === "/api/internal/admin/accounts/3")).toHaveLength(1);
    await screen.findByText("Farm owner");
    expect(document.getElementById("detail-title")?.textContent).toBe("Willa Gardener");
  });
});
