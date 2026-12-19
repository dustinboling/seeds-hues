// @vitest-environment jsdom
/**
 * Tab-bar contract (painted construction): the shell mounts the tab bar — a
 * nav labelled "Primary" with exactly the five live tabs in Home / Varieties /
 * Crops (disc) / Sellers / Search order (href + real-text label each), built
 * as a plate layer (the tab-plate painting) plus a tabs layer. Every tab's
 * artwork is a silent <img> (the label names the link): flanks swap between
 * rest and -lit medallion paintings, Crops carries the one disc painting
 * with data-glow when active. The active link carries aria-current on its
 * matching routes; active matching mirrors v2's TabBar exactly. No
 * placeholder remnant, no SVG glyph, no stem rule, and none of PR #139's
 * deleted wrappers anywhere. The one inline SVG in the bar is the v7
 * stitch code layer: a decorative dashed-stitch overlay in the plate
 * layer (the plate painting itself ships stitch-free).
 */
import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { describe, expect, it } from "vitest";
import Layout from "../../pages/+Layout.js";
import { ART_BASE } from "./tabbar-gate-helpers";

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
  it("renders exactly the five live tabs with href and visible label, plate layer plus tabs layer", () => {
    renderShell("/");
    const nav = getPrimaryNav();
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => `${a.getAttribute("href")} ${a.textContent}`)).toEqual(
      TABS.map((t) => `${t.href} ${t.label}`),
    );
    // Spec §4 assembly: one plate layer behind, one tabs layer of five items.
    const plate = nav.querySelector(":scope > .tabbar-plate");
    expect(plate, "plate layer exists").not.toBeNull();
    expect(plate!.querySelector("img.tabbar-plate-art")?.getAttribute("src")).toBe(`${ART_BASE}/tab-plate.webp`);
    const tabs = nav.querySelector(":scope > ul.tabbar-tabs");
    expect(tabs, "tabs layer exists").not.toBeNull();
    expect(tabs!.querySelectorAll(":scope > li.tabbar-tab")).toHaveLength(5);
  });

  it("carries artwork as silent <img> on every tab: medallions on flanks, the disc on Crops", () => {
    renderShell("/");
    const nav = getPrimaryNav();
    const links = within(nav).getAllByRole("link");
    for (const link of links) {
      const imgs = link.querySelectorAll("img");
      expect(imgs, `${link.textContent} carries exactly one artwork img`).toHaveLength(1);
      const img = imgs[0]!;
      expect(img.getAttribute("src"), `${link.textContent} art is media-hosted`).toMatch(/^https:\/\/media\.hues\.flowers\/seeds\/tabbar\/v7\//);
      // Decorative: the visible label names the link, so the art stays silent.
      expect(img.getAttribute("alt")).toBe("");
      expect(img.getAttribute("aria-hidden")).toBe("true");
      if (link.textContent === "Crops") {
        expect(img.classList.contains("tabbar-disc")).toBe(true);
        expect(img.getAttribute("src")).toBe(`${ART_BASE}/crops-disc.webp`);
      } else {
        expect(img.classList.contains("tabbar-medallion")).toBe(true);
      }
    }
    // Labels are real text in the link (never baked into art).
    for (const link of links) {
      const label = link.querySelector(".tabbar-label");
      expect(label, `${link.textContent} has a real-text label`).not.toBeNull();
      expect(label!.textContent).toBe(link.textContent);
    }
  });

  it("has no SVG glyph, no stem rule, and none of PR #139's deleted wrappers", () => {
    renderShell("/variety");
    const nav = getPrimaryNav();
    // The only inline SVG is the v7 stitch code layer in the plate layer:
    // decorative, pointer-transparent, drawn in plate units (viewBox
    // 1170x336, stroke scaling with the bar — no non-scaling-stroke).
    const svgs = nav.querySelectorAll("svg");
    expect(svgs, "exactly one inline SVG (the stitch layer; no SVG glyph icons)").toHaveLength(1);
    const stitch = svgs[0]!;
    expect(nav.querySelector(":scope > .tabbar-plate")!.contains(stitch), "stitch layer lives in the plate layer").toBe(true);
    expect(stitch.getAttribute("viewBox")).toBe("0 0 1170 336");
    expect(stitch.getAttribute("preserveAspectRatio")).toBe("none");
    expect(stitch.getAttribute("aria-hidden")).toBe("true");
    expect(stitch.style.pointerEvents, "stitch never intercepts taps").toBe("none");
    expect(stitch.hasAttribute("vector-effect"), "stroke scales with the bar").toBe(false);
    expect(stitch.style.getPropertyValue("--tabbar-stitch-color")).toBe("rgb(184, 147, 79)");
    expect(stitch.style.getPropertyValue("--tabbar-stitch-weight")).toBe("2.6");
    expect(stitch.style.getPropertyValue("--tabbar-stitch-dash")).toBe("10");
    expect(stitch.style.getPropertyValue("--tabbar-stitch-gap")).toBe("3");
    const paths = [...stitch.querySelectorAll("path")];
    expect(paths.map((p) => p.getAttribute("d"))).toEqual([
      "M 11 145.5 L 470.6 145.5 A 114.5 114.5 0 1 1 699.4 145.5 L 1159 145.5",
      "M 11 151.5 L 465.5 151.5 A 120 120 0 1 1 704.5 151.5 L 1159 151.5",
      "M 26 325.5 L 1159 325.5",
    ]);
    for (const p of paths) {
      expect(p.getAttribute("fill")).toBe("none");
      expect(p.hasAttribute("vector-effect")).toBe(false);
      expect(p.style.stroke, "stroke reads the stitch color token").toBe("var(--tabbar-stitch-color)");
      expect(p.style.strokeWidth, "stroke-width reads the stitch weight token").toBe("var(--tabbar-stitch-weight)");
      expect(p.style.strokeDasharray, "dasharray reads the dash/gap tokens").toBe(
        "var(--tabbar-stitch-dash) var(--tabbar-stitch-gap)",
      );
      expect(p.style.cssText).not.toContain("color-mix");
    }
    for (const gone of [".tabbar-dot", ".tabbar-stem", ".tabbar-content", ".tabbar-slot", ".tabbar-disc-img"]) {
      expect(nav.querySelector(gone), `no ${gone} anywhere in the bar`).toBeNull();
    }
    // The disc img sits directly in its link: no span seat wrapper.
    const crops = within(nav).getAllByRole("link").find((a) => a.textContent === "Crops")!;
    expect(crops.querySelector(":scope > img.tabbar-disc"), "disc img is a direct child of the link").not.toBeNull();
    for (const link of within(nav).getAllByRole("link")) {
      if (link.textContent === "Crops") continue;
      expect(link.querySelector(":scope > img.tabbar-medallion"), `${link.textContent} medallion is a direct child`).not.toBeNull();
    }
  });

  it.each([
    ["/", "Home"],
    ["/crop", "Crops"],
    ["/crop/wheat", "Crops"],
    ["/series", "Crops"],
    ["/series/floret-mix", "Crops"],
    ["/variety", "Varieties"],
    ["/variety/cool-crimson", "Varieties"],
    ["/seller", "Sellers"],
    ["/seller/floret", "Sellers"],
    ["/state", "Sellers"],
    ["/state/oregon", "Sellers"],
    ["/search", "Search"],
    ["/search/rose", "Search"],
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
    expect(document.querySelector(".tabbar-placeholder")).toBeNull();
  });
});
