// @vitest-environment jsdom
/**
 * The role hub page (/role/<slug>, Dustin 2026-12-20): name + definition
 * lede, live facts, the full matched crop set in the shared crop-card
 * grid, and the other-roles nav. Rendered from a fabricated resolver
 * result over the home fixture crops — expectations are hand-computed
 * from the fixture, never production numbers.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { coursesForRole } from "../../src/lib/course-picks";
import { RoleView } from "../../src/components/role/RoleView";
import { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER } from "../../src/lib/roles";
import type { RoleHubData } from "../../src/server/shop-route";
import { HOME_CROPS_FIXTURE } from "../unit/home-fixtures";

const bySlug = (slug: string) => HOME_CROPS_FIXTURE.find((c) => c.slug === slug)!;

const FOCAL_DATA: RoleHubData = {
  role: "focal",
  // Primary-only membership (Dustin, 2026-12-21): Dahlia is the fixture's
  // only primary-focal crop — Zinnia and Sweet Pea carry focal as a
  // secondary tag and no longer resolve onto the Focal hub.
  crops: [bySlug("dahlia")],
  cropCount: 1,
  varietyCount: 35,
  totalCrops: HOME_CROPS_FIXTURE.length,
  courses: coursesForRole("focal").slice(0, 4),
};

describe("role hub page", () => {
  it("carries the role name, its definition line, and the live facts", () => {
    const ui = render(<RoleView resolved={{ kind: "ok", data: FOCAL_DATA }} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Focal");
    expect(ui.container.querySelector(".role-lede")!.textContent).toBe(ROLE_DEFINITIONS.focal);
    const facts = ui.container.querySelector(".role-facts")!;
    for (const label of ["Look for", "How much to use", "When it goes in the vase", "Florists call it"]) {
      expect(facts.textContent).toContain(label);
    }
    expect(facts.textContent).toContain("Focal or form flowers");
    expect(screen.getByRole("heading", { level: 2, name: "1 crop to grow" })).toBeDefined();
    expect(ui.container.querySelector(".role-crops-note")!.textContent).toContain("35 varieties");
    expect(screen.getByRole("link", { name: "Narrow them by zone or season →" }).getAttribute("href")).toBe("/crop?role=focal");
  });

  it("lists the courses whose own page teaches the role, free ones first", () => {
    const ui = render(<RoleView resolved={{ kind: "ok", data: FOCAL_DATA }} />);
    const facts = [...ui.container.querySelectorAll(".course-card .course-facts")].map((p) => p.textContent!);
    expect(facts.length).toBeGreaterThan(0);
    expect(facts.length).toBeLessThanOrEqual(4);
    expect(facts[0]).toMatch(/^Free/);
    expect(screen.getByRole("link", { name: "See every floral design course →" }).getAttribute("href")).toBe("/floral-design-courses");
  });

  it("lists the full matched set as crop cards in resolver order, with meta chips", () => {
    const ui = render(<RoleView resolved={{ kind: "ok", data: FOCAL_DATA }} />);
    const cards = [...ui.container.querySelectorAll(".crop-card")];
    expect(cards).toHaveLength(1);
    const hrefs = [...ui.container.querySelectorAll(".crop-card .crop-card-link")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/crop/dahlia"]);
    // Dahlia card: variety count, season, and primary role chips (the /crop card pattern).
    expect([...cards[0]!.querySelectorAll(".home-crop-meta li")].map((li) => li.textContent)).toEqual([
      "35 varieties",
      "Warm-season",
      "Focal",
    ]);
    expect(cards[0]!.querySelector(".crop-card-latin")!.textContent).toContain("Dahlia pinnata");
    expect(cards[0]!.querySelector("[data-testid='crop-card-image']")).not.toBeNull();
  });

  it("links onward to the other roles and the crop index, never to itself", () => {
    render(<RoleView resolved={{ kind: "ok", data: FOCAL_DATA }} />);
    const nav = screen.getByRole("navigation", { name: "Other bouquet roles" });
    const links = within(nav).getAllByRole("link");
    const hrefs = links.map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([...ROLE_ORDER.filter((r) => r !== "focal").map((r) => `/role/${r}`), "/crop"]);
    expect(links.slice(0, -1).map((a) => a.querySelector(".home-role-name")!.textContent)).toEqual(
      ROLE_ORDER.filter((r) => r !== "focal").map((r) => ROLE_LABELS[r]),
    );
    expect(links[links.length - 1]!.textContent).toBe("Browse all 9 crops →");
  });

  it("shows the empty line when the role matches no crop", () => {
    const empty: RoleHubData = { role: "foliage", crops: [], cropCount: 0, varietyCount: 0, totalCrops: 9, courses: [] };
    const ui = render(<RoleView resolved={{ kind: "ok", data: empty }} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Foliage");
    expect(ui.container.querySelector('[data-testid="role-crop-empty"]')!.textContent).toContain("No crops have this role yet.");
    expect(ui.container.querySelectorAll(".crop-card")).toHaveLength(0);
  });
});
