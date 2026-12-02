// @vitest-environment jsdom
/**
 * Admin home snapshot band failure rendering: the "How the site is doing"
 * band never renders nothing or hollow. An error card shows the Statistics
 * page's own message ("This card didn’t load.") beside its label and
 * caption; an empty cards array renders the band-level alert ("These stats
 * didn’t load." + Try again) instead of vanishing; and a /home payload
 * whose snapshot cards all errored still shows the queue counts.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const pageData = vi.hoisted(() => ({ value: null as Record<string, unknown> | null }));
vi.mock("vike-react/useData", () => ({ useData: () => pageData.value }));

import HomePage from "../../pages/admin/index/+Page";
import { HubView, type HubQueueCard, type HubSnapshotCard } from "../../src/components/admin/HubView";

interface MockRoute {
  status: number;
  json: unknown;
}

function mockFetch(routes: Record<string, MockRoute>): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const key = String(url).split("?")[0] ?? "";
      const route = routes[key];
      if (!route) return { ok: false, status: 500, json: async () => ({ code: "no_mock", detail: "No mock for this read." }) };
      return {
        ok: route.status >= 200 && route.status < 300,
        status: route.status,
        json: async (): Promise<unknown> => route.json,
      };
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  pageData.value = null;
});

function at(path: string): void {
  window.history.replaceState({}, "", path);
}

const ADMIN_VIEWER = { name: "Dustin", email: "dustin@hues.flowers", role: "admin" };
const CAPTION = "Last 7 days · Nov 17 – Nov 23, 2026";

const QUEUE_CARDS: HubQueueCard[] = [
  { key: "duplicates", name: "Duplicate varieties", description: "Possible duplicate varieties held for a decision", count: 1, oldest: null, href: "/admin/review?queue=duplicates" },
  { key: "sellers", name: "Seller candidates", description: "Seller candidates from the hunt and Add Your Farm", count: 2, oldest: null, href: "/admin/review?queue=sellers" },
  { key: "listings", name: "Queued listings", description: "Shop listings waiting to join a variety page", count: 0, oldest: null, href: "/admin/review?queue=listings" },
  { key: "reports", name: "Reports", description: "Visitor reports waiting for a decision", count: 3, oldest: null, href: "/admin/review?queue=reports" },
];

const LIVE_ACCOUNTS: HubSnapshotCard = {
  key: "accounts",
  label: "New accounts",
  href: "/admin/statistics",
  caption: CAPTION,
  total: 18,
  delta: { kind: "up", text: "▲ 50% up" },
  trend: { buckets: [{ key: "2026-11-23", label: "Nov 23", value: 3 }], summary: "New accounts peaked on Sunday, Nov 23, with 3." },
  thinLine: null,
  noData: null,
  error: false,
};

const errorCard = (key: string, label: string, href: string): HubSnapshotCard => ({
  key,
  label,
  href,
  caption: CAPTION,
  total: null,
  delta: null,
  trend: null,
  thinLine: null,
  noData: null,
  error: true,
});

const ERROR_CLICKS = errorCard("clicks", "Clicks to sellers", "/admin/statistics?signal=clicks");

describe("admin home snapshot band failure rendering", () => {
  it("an error card among live cards shows its message, beside its label and caption", () => {
    render(<HubView cards={QUEUE_CARDS} totalWaiting={6} decisions={[]} wanted={[]} snapshot={{ cards: [LIVE_ACCOUNTS, ERROR_CLICKS] }} />);
    expect(screen.getByText("18")).not.toBeNull();
    expect(screen.getByText("▲ 50% up")).not.toBeNull();
    expect(screen.getByText("This card didn’t load.")).not.toBeNull();
    expect(screen.getByText("Clicks to sellers")).not.toBeNull();
    expect(screen.getAllByText(CAPTION)).toHaveLength(2);
  });

  it("an empty cards array renders the band-level alert, never nothing", () => {
    render(<HubView cards={QUEUE_CARDS} totalWaiting={6} decisions={[]} wanted={[]} snapshot={{ cards: [] }} />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("These stats didn’t load.");
    expect(screen.getByRole("link", { name: "Try again" }).getAttribute("href")).toBe("/admin");
  });

  it("a /home payload of all error cards renders four messages with the queue counts intact", async () => {
    pageData.value = { viewer: ADMIN_VIEWER };
    at("/admin");
    mockFetch({
      "/api/internal/admin/home": {
        status: 200,
        json: {
          data: {
            cards: QUEUE_CARDS,
            totalWaiting: 6,
            decisions: [],
            wanted: [],
            snapshot: {
              cards: [
                errorCard("visitors", "Visitors", "/admin/statistics"),
                errorCard("accounts", "New accounts", "/admin/statistics"),
                errorCard("waitlist", "Waitlist signups", "/admin/statistics?signal=waitlist"),
                errorCard("clicks", "Clicks to sellers", "/admin/statistics?signal=clicks"),
              ],
            },
          },
        },
      },
    });
    render(<HomePage />);
    expect(await screen.findAllByText("This card didn’t load.")).toHaveLength(4);
    expect(screen.getByText("Duplicate varieties")).not.toBeNull();
    expect(screen.getByText("1 waiting")).not.toBeNull();
    expect(screen.getByText("3 waiting")).not.toBeNull();
  });
});
