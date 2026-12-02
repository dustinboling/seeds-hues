// @vitest-environment jsdom
/**
 * Admin fail-loud: when a section's PRIMARY read fails, the page container
 * renders an explicit error state (the getAdmin() failure message plus a
 * retry link) in place of the list/zero-state content — never the
 * all-clear. Detail-pane failures show in the pane with the list intact.
 * A failed /home read leaves the shell badge hidden (unknown) and queue
 * counts unrendered, never 0. The designed zero states render only after
 * a successful read that actually returned zero/empty.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";

const pageData = vi.hoisted(() => ({ value: null as Record<string, unknown> | null }));
vi.mock("vike-react/useData", () => ({ useData: () => pageData.value }));

import HomePage from "../../pages/admin/index/+Page";
import ReviewPage from "../../pages/admin/review/+Page";
import SellersPage from "../../pages/admin/sellers/+Page";
import ListingsPage from "../../pages/admin/listings/+Page";
import VarietiesPage from "../../pages/admin/varieties/+Page";
import AccountsPage from "../../pages/admin/accounts/+Page";
import StatisticsPage from "../../pages/admin/statistics/+Page";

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
const SIGNED_OUT = { code: "signed_out", detail: "Your admin session ended. Sign in again to pick up where you left off." };
const fail = (): MockRoute => ({ status: 401, json: SIGNED_OUT });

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

// The /home contract always carries four snapshot cards (live, no-data, or
// error) — an empty cards array means the snapshot read failed, which the
// band renders as its alert. The zero-queues fixture carries healthy cards.
const HOME_ZERO_SNAPSHOT_CARDS = [
  { key: "visitors", label: "Visitors", href: "/admin/statistics", caption: "Last 7 days", total: null, delta: null, trend: null, thinLine: null, noData: "Not connected yet — visitor counts come from Cloudflare Web Analytics.", error: false },
  { key: "accounts", label: "New accounts", href: "/admin/statistics", caption: "Last 7 days", total: 18, delta: null, trend: null, thinLine: null, noData: null, error: false },
  { key: "waitlist", label: "Waitlist signups", href: "/admin/statistics?signal=waitlist", caption: "Last 7 days", total: 4, delta: null, trend: null, thinLine: null, noData: null, error: false },
  { key: "clicks", label: "Clicks to sellers", href: "/admin/statistics?signal=clicks", caption: "Last 7 days", total: 120, delta: null, trend: null, thinLine: null, noData: null, error: false },
];

const HOME_ZERO: MockRoute = { status: 200, json: { data: { cards: [], totalWaiting: 0, decisions: [], wanted: [], snapshot: { cards: HOME_ZERO_SNAPSHOT_CARDS } } } };

const REVIEW_ROW = { ref: { kind: "review", id: 101 }, type: "listing_match", name: "Lonely Bloom", facts: "Blue Ridge Seeds", createdAt: "2026-11-20T09:00:00.000Z", source: null };
const QUEUE_OK: MockRoute = { status: 200, json: { data: { rows: [REVIEW_ROW], total: 1 } } };

const SELLER_ROW = { slug: "geoseed", name: "GeoSeed", location: "Clinton, SC", region: "SC", isSmallFarm: false, status: "active", eligibility: "candidate", listings: 0 };
const LISTING_ROW = { id: 501, title: "Trial packet", varietyName: "King's Ransom", varietySlug: "sweet-pea-kings-ransom", sellerName: "Blue Ridge Seeds", sellerSlug: "blue-ridge-seeds", status: "active", lastCheckedAt: "2026-11-20T08:00:00.000Z" };
const VARIETY_ROW = { slug: "cosmos-lonely-bloom", name: "Lonely Bloom", crop: "cosmos", cropCommon: "Cosmos", sellers: 1, aliases: 0, matchedAlias: null };
const ACCOUNT_ROW = { id: 3, name: "Willa Gardener", email: "willa@example.com", role: "visitor", status: "active", isFarmOwner: false, waitlists: 0 };

const OVERVIEW_OK: MockRoute = {
  status: 200,
  json: {
    data: {
      period: { words: "Nov 17 – Nov 23, 2026", caption: "Last 7 days · Nov 17 – Nov 23, 2026" },
      cards: [{ key: "accounts", label: "New accounts", href: "/admin/accounts", caption: "Last 7 days", total: 18, delta: { kind: "up", text: "▲ 50% up" }, trend: null, thinLine: null, noData: null, error: false }],
    },
  },
};

const POPULARITY_OK: MockRoute = {
  status: 200,
  json: {
    data: {
      signal: "views", title: "Most viewed varieties", valueLabel: "Views",
      rows: [{ rank: 1, slug: "cosmos-candy-stripe", name: "Candy Stripe", crop: "Cosmos", value: 120, movement: { kind: "up", text: "▲ 1" } }],
      shown: 1, total: 1, thin: false, thinLine: null, emptyLine: "No views recorded in this period.", soldOutLine: null, caption: "Last 7 days", error: false,
    },
  },
};

describe("admin home fail-loud", () => {
  it("a failed /home read renders the error state, never the all-clear", async () => {
    pageData.value = { viewer: ADMIN_VIEWER };
    at("/admin");
    mockFetch({ "/api/internal/admin/home": fail() });
    render(<HomePage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Admin home didn’t load.")).not.toBeNull();
    expect(screen.getByText(SIGNED_OUT.detail)).not.toBeNull();
    expect(screen.getByRole("link", { name: "Retry" })).not.toBeNull();
    expect(screen.queryByText("Nothing waiting. The directory is up to date.")).toBeNull();
  });

  it("a failed /home read leaves the shell badge hidden (unknown, never 0-as-known)", async () => {
    pageData.value = { viewer: ADMIN_VIEWER };
    at("/admin");
    mockFetch({ "/api/internal/admin/home": fail() });
    render(<HomePage />);
    await screen.findByRole("alert");
    expect(screen.queryByRole("link", { name: /waiting/ })).toBeNull();
  });

  it("a 200 without the data envelope fails loud too", async () => {
    pageData.value = { viewer: ADMIN_VIEWER };
    at("/admin");
    mockFetch({ "/api/internal/admin/home": { status: 200, json: { meta: {} } } });
    render(<HomePage />);
    await screen.findByRole("alert");
    expect(screen.queryByText("Nothing waiting. The directory is up to date.")).toBeNull();
  });

  it("a successful read that actually returned zero still renders the all-clear", async () => {
    pageData.value = { viewer: ADMIN_VIEWER };
    at("/admin");
    mockFetch({ "/api/internal/admin/home": HOME_ZERO });
    render(<HomePage />);
    await screen.findByText("Nothing waiting. The directory is up to date.");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("while the read is pending, the frame renders with no all-clear", async () => {
    pageData.value = { viewer: ADMIN_VIEWER };
    at("/admin");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        await gate;
        return { ok: true, status: 200, json: async (): Promise<unknown> => HOME_ZERO.json };
      }),
    );
    render(<HomePage />);
    expect(screen.getByText("Needs a decision")).not.toBeNull();
    expect(screen.getByText("How the site is doing")).not.toBeNull();
    expect(screen.queryByText("Nothing waiting. The directory is up to date.")).toBeNull();
    await act(async () => {
      release();
    });
    await screen.findByText("Nothing waiting. The directory is up to date.");
  });
});

describe("review fail-loud", () => {
  it("a failed queue read renders the error state, never the zero-pending copy", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "listings", item: null, decided: false };
    at("/admin/review?queue=listings");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/queue": fail() });
    render(<ReviewPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Review didn’t load.")).not.toBeNull();
    expect(screen.getByText(SIGNED_OUT.detail)).not.toBeNull();
    expect(screen.getByRole("link", { name: "Retry" })).not.toBeNull();
    expect(screen.queryByText("Nothing waiting in Queued listings.")).toBeNull();
  });

  it("a failed decided read fails loud", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "reports", item: null, decided: true };
    at("/admin/review?queue=reports&decided=1");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/decided": fail() });
    render(<ReviewPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Review didn’t load.")).not.toBeNull();
    expect(screen.queryByText("Nothing waiting in Reports.")).toBeNull();
  });

  it("a failed detail read shows the error in the pane, with the list intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "listings", item: "review-101", decided: false };
    at("/admin/review?queue=listings&item=review-101");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/review/queue": QUEUE_OK, "/api/internal/admin/review/detail": fail() });
    render(<ReviewPage />);
    await screen.findByText("Details didn’t load.");
    expect(screen.getByText(SIGNED_OUT.detail)).not.toBeNull();
    expect(screen.getByText("Lonely Bloom")).not.toBeNull();
  });

  it("a failed /home read leaves queue counts unrendered, never (0)", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, queue: "listings", item: null, decided: false };
    at("/admin/review?queue=listings");
    mockFetch({ "/api/internal/admin/home": fail(), "/api/internal/admin/review/queue": QUEUE_OK });
    render(<ReviewPage />);
    await screen.findByText("Lonely Bloom");
    for (const name of ["Duplicate varieties", "Seller candidates", "Queued listings", "Reports"]) {
      expect(screen.getByRole("link", { name })).not.toBeNull();
    }
    expect(screen.queryByRole("link", { name: /waiting/ })).toBeNull();
  });
});

describe("sellers fail-loud", () => {
  it("a failed list read fails loud", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: null };
    at("/admin/sellers");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/sellers": fail() });
    render(<SellersPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Sellers didn’t load.")).not.toBeNull();
    expect(screen.getByText(SIGNED_OUT.detail)).not.toBeNull();
    expect(screen.queryByText("No sellers in the directory yet.")).toBeNull();
  });

  it("a failed detail read shows the error in the pane, with the list intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: "geoseed" };
    at("/admin/sellers?seller=geoseed");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/sellers": { status: 200, json: { data: { rows: [SELLER_ROW], total: 1 } } }, "/api/internal/admin/sellers/geoseed": fail() });
    render(<SellersPage />);
    await screen.findByText("Details didn’t load.");
    expect(screen.getByText("GeoSeed")).not.toBeNull();
  });
});

describe("listings fail-loud", () => {
  it("a failed list read fails loud", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: null };
    at("/admin/listings");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/listings": fail() });
    render(<ListingsPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Listings didn’t load.")).not.toBeNull();
    expect(screen.queryByText("No listings match these filters.")).toBeNull();
  });

  it("a failed detail read shows the error in the pane, with the list intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: 501 };
    at("/admin/listings?listing=501");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/listings": { status: 200, json: { data: { rows: [LISTING_ROW], total: 1 } } }, "/api/internal/admin/listings/501": fail() });
    render(<ListingsPage />);
    await screen.findByText("Details didn’t load.");
    expect(screen.getByText("Trial packet")).not.toBeNull();
  });
});

describe("varieties fail-loud", () => {
  it("a failed list read fails loud", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: null, tab: null };
    at("/admin/varieties");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/varieties": fail() });
    render(<VarietiesPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Varieties didn’t load.")).not.toBeNull();
    expect(screen.queryByText("No varieties match these filters.")).toBeNull();
  });

  it("a failed detail read shows the error in the pane, with the list intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: "cosmos-lonely-bloom", tab: null };
    at("/admin/varieties?variety=cosmos-lonely-bloom");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/varieties": { status: 200, json: { data: { rows: [VARIETY_ROW], total: 1 } } }, "/api/internal/admin/varieties/cosmos-lonely-bloom": fail() });
    render(<VarietiesPage />);
    await screen.findByText("Details didn’t load.");
    expect(screen.getByText("Lonely Bloom")).not.toBeNull();
  });

  it("a failed crops read fails loud", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, selected: null, tab: "crops" };
    at("/admin/varieties?tab=crops");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/crops": fail() });
    render(<VarietiesPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Crops didn’t load.")).not.toBeNull();
  });
});

describe("accounts fail-loud", () => {
  it("a failed list read fails loud", async () => {
    pageData.value = { viewer: ADMIN_ACCOUNT_VIEWER, selected: null };
    at("/admin/accounts");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/accounts": fail(), "/api/internal/admin/seller-options": { status: 200, json: { data: [] } } });
    render(<AccountsPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Accounts didn’t load.")).not.toBeNull();
    expect(screen.queryByText("No accounts match these filters.")).toBeNull();
  });

  it("a failed detail read shows the error in the pane, with the list intact", async () => {
    pageData.value = { viewer: ADMIN_ACCOUNT_VIEWER, selected: 3 };
    at("/admin/accounts?account=3");
    mockFetch({
      "/api/internal/admin/home": HOME_OK,
      "/api/internal/admin/accounts": { status: 200, json: { data: { rows: [ACCOUNT_ROW], total: 1 } } },
      "/api/internal/admin/seller-options": { status: 200, json: { data: [] } },
      "/api/internal/admin/accounts/3": fail(),
    });
    render(<AccountsPage />);
    await screen.findByText("Details didn’t load.");
    expect(screen.getByText("Willa Gardener")).not.toBeNull();
  });

  it("reviewers still land on the reviewer landing (no fetch, no error)", async () => {
    pageData.value = { viewer: { id: 2, name: "Ruth Reviewer", email: "ruth@example.com", role: "reviewer" }, selected: null };
    at("/admin/accounts");
    const { calls } = mockFetch({});
    render(<AccountsPage />);
    await screen.findByText("Account settings");
    expect(calls).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("statistics fail-loud", () => {
  it("a failed overview read fails loud in place of the cards, with popularity intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, range: "7d", signal: "views", show: 10 };
    at("/admin/statistics");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/statistics/overview": fail(), "/api/internal/admin/statistics/popularity": POPULARITY_OK });
    render(<StatisticsPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Statistics didn’t load.")).not.toBeNull();
    expect(screen.getByText("Candy Stripe")).not.toBeNull();
    expect(screen.queryByText("New accounts")).toBeNull();
  });

  it("a failed popularity read fails loud in place of the tables, never the empty line", async () => {
    pageData.value = { viewer: ADMIN_VIEWER, range: "7d", signal: "views", show: 10 };
    at("/admin/statistics");
    mockFetch({ "/api/internal/admin/home": HOME_OK, "/api/internal/admin/statistics/overview": OVERVIEW_OK, "/api/internal/admin/statistics/popularity": fail() });
    render(<StatisticsPage />);
    await screen.findByRole("alert");
    expect(screen.getByText("Statistics didn’t load.")).not.toBeNull();
    expect(screen.getByText("New accounts")).not.toBeNull();
    expect(screen.queryByText("No views recorded in this period.")).toBeNull();
  });
});
