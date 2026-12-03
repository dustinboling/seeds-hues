// @vitest-environment jsdom
/**
 * The /account "Your wishlists" section (SPEC §4.3, UI-DESIGN §4): placed
 * immediately after Alerts, C-4/C-5 verbatim, up to three rows with C-14
 * counts and the C-6 door, the compact no-lists card, load failure + retry
 * — and the C-13 deletion sentence.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountPage } from "../../src/components/account/AccountPage";
import { AccountPanel } from "../../src/components/account/AccountPanel";
import { fixtureList } from "../unit/wishlist-fixtures";
import { textIs } from "../unit/wishlist-queries";

interface MockRoute {
  status: number;
  json: unknown;
}

function mockFetch(routes: Record<string, MockRoute>) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  const fn = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    calls.push({ url: String(url), method: init?.method ?? "GET", body: init?.body ? (JSON.parse(init.body) as unknown) : undefined });
    const route = routes[String(url).split("?")[0]!] ?? { status: 404, json: { code: "not_found", detail: "no mock" } };
    return { ok: route.status >= 200 && route.status < 300, status: route.status, json: async () => route.json };
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const USER = {
  name: "Julie",
  email: "julie@example.com",
  phone: "(503) 555-0100",
  phone_display: "(503) 555-0100",
  usda_zone: "8b",
  email_verified: true,
  notify_opt_out: false,
  farm_owner_declared: false,
  is_farm_owner: false,
  alert_phone: null,
  alert_phone_display: null,
  alert_phone_verified: false,
  sms_opt_in: false,
};

describe("account Your wishlists section", () => {
  it("sits immediately after Alerts with the C-4 heading and the C-5 no-alerts distinction, verbatim", async () => {
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: USER } } },
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": { status: 200, json: { data: [fixtureList("Fall planting", { id: 1, item_count: 4, ready_count: 2 })] } },
    });
    render(<AccountPage siteKey={null} deleted={false} />);
    const section = (await screen.findByRole("heading", { name: "Your wishlists" })).closest("section")!;
    const sections = Array.from(document.querySelectorAll("section"));
    const alertsAt = sections.findIndex((s) => s.querySelector("#alerts-title"));
    const listsAt = sections.findIndex((s) => s === section);
    expect(listsAt).toBe(alertsAt + 1);
    expect(within(section).getByText("The varieties you’re keeping, in lists you name — we don’t send alerts for these; open a list when you’re ready to order and see who sells each one.")).toBeDefined();
    expect(section.querySelector("h2")!.tagName).toBe("H2");
  });

  it("up to three rows, most-recently-updated first, with C-14 counts and the C-6 door", async () => {
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: USER } } },
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": {
        status: 200,
        json: {
          data: [
            fixtureList("Newest", { id: 4, item_count: 1, ready_count: 1 }),
            fixtureList("Middle", { id: 3, item_count: 2, ready_count: 0 }),
            fixtureList("Older", { id: 2, item_count: 3, ready_count: 3 }),
            fixtureList("Oldest", { id: 1, item_count: 5, ready_count: 5 }),
          ],
        },
      },
    });
    render(<AccountPage siteKey={null} deleted={false} />);
    const section = (await screen.findByRole("heading", { name: "Your wishlists" })).closest("section")!;
    const rows = within(section).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => within(r).getByRole("link").textContent)).toEqual(["Newest", "Middle", "Older"]);
    expect(within(section).getByText(textIs("1 variety · 1 ready to order"))).toBeDefined();
    const door = within(section).getByRole("link", { name: "See all your wishlists" });
    expect(door.getAttribute("href")).toBe("/account/lists");
  });

  it("compact no-lists form: statement + inline Start-a-list door, no art, no form", async () => {
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: USER } } },
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": { status: 200, json: { data: [] } },
    });
    render(<AccountPage siteKey={null} deleted={false} />);
    const section = (await screen.findByRole("heading", { name: "Your wishlists" })).closest("section")!;
    expect(within(section).getByText(/You haven’t made a list yet\./)).toBeDefined();
    expect(within(section).getByRole("link", { name: "Start a list" }).getAttribute("href")).toBe("/account/lists");
    expect(section.querySelector("img, picture")).toBeNull();
    expect(section.querySelector("form, input, button")).toBeNull();
  });

  it("lists load failure renders the C-19 line with Retry in place of the rows", async () => {
    const routes: Record<string, MockRoute> = {
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: true, user: USER } } },
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": { status: 500, json: { code: "error", detail: "boom" } },
    };
    mockFetch(routes);
    render(<AccountPage siteKey={null} deleted={false} />);
    const section = (await screen.findByRole("heading", { name: "Your wishlists" })).closest("section")!;
    expect(within(section).getByText("We couldn’t load your lists just now.")).toBeDefined();
    routes["/api/v1/account/lists"] = { status: 200, json: { data: [fixtureList("Fall planting", { id: 1 })] } };
    fireEvent.click(within(section).getByRole("button", { name: "Try again" }));
    expect(await within(section).findByRole("link", { name: "Fall planting" })).toBeDefined();
  });

  it("C-13: the account-deletion sentence gains wishlists, nothing else reworded", () => {
    render(<AccountPanel user={USER} alerts={[]} lists={[]} onReloadLists={() => {}} onChanged={() => {}} onDeleted={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete my account" }));
    expect(screen.getByText("This permanently deletes your account, your waiting lists, your wishlists and any queued alerts. It can’t be undone.")).toBeDefined();
  });
});
