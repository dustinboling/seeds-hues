// @vitest-environment jsdom
/**
 * Tab-bar contract (section-6 build): the shell mounts the tab bar — a nav
 * labelled "Primary" with exactly the five live tabs in Home / Varieties /
 * Crops (plate) / Sellers / Search order (href + visible label each; flanks
 * carry an SVG glyph, the plate carries artwork), the active link carrying
 * aria-current on a matching route, the stem-rule (not the retired petal
 * dot) marking the active flank, and no placeholder remnant anywhere.
 * Active matching mirrors v2's TabBar exactly.
 */
import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { describe, expect, it } from "vitest";
import Layout from "../../pages/+Layout.js";

const TABS: Array<{ href: string; label: string }> = [
  { href: "/", label: "Home" },
  { href: "/variety", label: "Varieties" },
  { href: "/crop", label: "Crops" },
  { href: "/seller", label: "Sellers" },
  { href: "/search", label: "Search" },
];

function renderShell(urlPathname: string, children: ReactNode = <h1>Test page</h1>) {
  return render(
    <VikeReactProviderPageContext pageContext={{ urlOriginal: urlPathname, urlPathname } as PageContext}>
      <Layout>{children}</Layout>
    </VikeReactProviderPageContext>,
  );
}

function getPrimaryNav(): HTMLElement {
  return screen.getByRole("navigation", { name: "Primary" });
}

describe("tab bar", () => {
  it("renders exactly the five live tabs with href, visible label, and glyph or plate artwork each", () => {
    renderShell("/");
    const nav = getPrimaryNav();
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => `${a.getAttribute("href")} ${a.textContent}`)).toEqual(
      TABS.map((t) => `${t.href} ${t.label}`),
    );
    for (const link of links) {
      if (link.textContent === "Crops") {
        expect(link.querySelector("img"), "plate carries artwork").not.toBeNull();
      } else {
        expect(link.querySelector("svg"), `${link.textContent} has a glyph`).not.toBeNull();
      }
    }
  });

  it("marks the active flank with the stem rule; the petal dot is retired from the bar", () => {
    renderShell("/variety");
    const nav = getPrimaryNav();
    expect(nav.querySelector(".tabbar-dot"), "no petal dot anywhere in the bar").toBeNull();
    const links = within(nav).getAllByRole("link");
    for (const link of links) {
      if (link.textContent === "Crops") {
        expect(link.querySelector(".tabbar-stem"), "no stem rule on the plate").toBeNull();
      } else {
        expect(link.querySelector(".tabbar-stem"), `${link.textContent} reserves the stem slot`).not.toBeNull();
      }
    }
  });

  it.each([
    ["/", "Home"],
    ["/crop", "Crops"],
    ["/crop/wheat", "Crops"],
    ["/series/floret-mix", "Crops"],
    ["/variety", "Varieties"],
    ["/variety/cool-crimson", "Varieties"],
    ["/seller", "Sellers"],
    ["/seller/floret", "Sellers"],
    ["/state/oregon", "Sellers"],
    ["/search", "Search"],
    ["/search", "Search"],
  ])("marks %s active on %s", (pathname, label) => {
    renderShell(pathname);
    const nav = getPrimaryNav();
    const current = within(nav).getAllByRole("link").filter((a) => a.getAttribute("aria-current") === "page");
    expect(current.map((a) => a.textContent)).toEqual([label]);
  });

  it("marks no tab active off the five sections", () => {
    renderShell("/about");
    const nav = getPrimaryNav();
    expect(
      within(nav)
        .getAllByRole("link")
        .filter((a) => a.getAttribute("aria-current") === "page"),
    ).toHaveLength(0);
  });

  it("leaves no placeholder remnant in the shell", () => {
    renderShell("/");
    expect(document.querySelector("[data-placeholder]")).toBeNull();
    // .tabbar-slot is the live 32px glyph slot (R8), not a placeholder remnant.
    expect(document.querySelector(".tabbar-placeholder")).toBeNull();
  });
});
