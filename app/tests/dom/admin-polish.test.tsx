// @vitest-environment jsdom
/**
 * Admin polish Build 1 — class-level component edits: the phone tab bar's
 * riding mini-pill + petal dot, the rail-row sign-out, and the statistics
 * numeric-column classes. Queue/count data flow is untouched — these tests
 * pin markup classes only.
 */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { AdminShell } from "../../src/components/admin/AdminShell";
import { StatisticsView } from "../../src/components/admin/StatisticsView";

function setViewport(width: number, height: number): void {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event("resize"));
}

const ADMIN = { name: "Dustin", email: "dustin@hues.flowers", role: "admin" };

describe("phone tab bar count dress", () => {
  it("the review count rides the label's top-right as a mini-pill (equal tab heights)", () => {
    setViewport(390, 844);
    const { container } = render(
      <AdminShell viewer={ADMIN} section="sellers" reviewTotal={5}>
        <p>pane</p>
      </AdminShell>,
    );
    const reviewTab = screen.getByRole("link", { name: "Review, 5 waiting" });
    const label = reviewTab.querySelector(".admin-tab-label");
    expect(label, "tab label wrapper exists").not.toBeNull();
    const pill = label!.querySelector(".admin-tab-badge");
    expect(pill, "mini-pill rides inside the label").not.toBeNull();
    expect(pill!.textContent).toBe("5");
    // No stacked pill directly under the tab: every tab's height comes from the label row.
    expect(reviewTab.querySelector(":scope > .admin-count-badge"), "no stacked count badge").toBeNull();
    expect(container.querySelector(".admin-tab > .admin-count-badge"), "no stacked badge anywhere").toBeNull();
  });

  it("zero means no badge at all", () => {
    setViewport(390, 844);
    render(
      <AdminShell viewer={ADMIN} section="home" reviewTotal={0}>
        <p>pane</p>
      </AdminShell>,
    );
    expect(document.querySelector(".admin-tab-badge"), "no mini-pill at zero").toBeNull();
  });

  it("the active tab gains the petal dot under its label; inactive tabs have none", () => {
    setViewport(390, 844);
    render(
      <AdminShell viewer={ADMIN} section="review" reviewTotal={5}>
        <p>pane</p>
      </AdminShell>,
    );
    const active = screen.getByRole("link", { name: "Review, 5 waiting" });
    expect(active.querySelector(".admin-tab-dot"), "active tab carries the dot").not.toBeNull();
    const inactive = screen.getByRole("link", { name: "Home" });
    expect(inactive.querySelector(".admin-tab-dot"), "inactive tab has no dot").toBeNull();
  });
});

describe("rail sign-out demotion", () => {
  it("sign-out is a rail row, not a btn-secondary box — still a native POST", () => {
    setViewport(1024, 768);
    render(
      <AdminShell viewer={ADMIN} section="home" reviewTotal={0}>
        <p>pane</p>
      </AdminShell>,
    );
    const button = screen.getByRole("button", { name: "Sign out of admin" });
    expect(button.classList.contains("admin-rail-signout-btn"), "rail-row class").toBe(true);
    expect(button.classList.contains("btn-secondary"), "no secondary box").toBe(false);
    const form = button.closest("form")!;
    expect(form.getAttribute("method")).toBe("post");
    expect(form.getAttribute("action")).toBe("/admin/sign-in/sign-out");
  });
});

describe("statistics numeric columns", () => {
  it("rank + measure cells carry the right-aligned tabular class", () => {
    setViewport(1180, 834);
    render(
      <StatisticsView
        range="7d"
        signal="views"
        show={10}
        period={{ words: "Nov 17 – Nov 23, 2026", caption: "Last 7 days · Nov 17 – Nov 23, 2026" }}
        cards={[]}
        popularity={{
          signal: "views", title: "Most viewed varieties", valueLabel: "Views",
          rows: [{ rank: 1, slug: "cosmos-candy-stripe", name: "Candy Stripe", crop: "Cosmos", value: 120, movement: { kind: "up", text: "▲ 1" } }],
          shown: 1, total: 1, thin: false, thinLine: null, emptyLine: "No views recorded in this period.", soldOutLine: null, caption: "Last 7 days", error: false,
        }}
      />,
    );
    const table = screen.getByRole("table");
    const numeric = table.querySelectorAll(".admin-table-num");
    expect(numeric.length, "rank + value header and cell classes").toBeGreaterThanOrEqual(4);
    const headers = [...table.querySelectorAll("thead th")].map((th) => th.textContent);
    expect(headers).toEqual(["Rank", "Variety", "Views", "Movement"]);
    const rankCell = screen.getByRole("cell", { name: "1" });
    expect(rankCell.classList.contains("admin-table-num"), "rank cell is numeric").toBe(true);
  });
});
