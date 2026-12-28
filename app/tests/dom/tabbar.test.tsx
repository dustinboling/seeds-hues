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
 * placeholder remnant, no SVG icons beyond the decorative stitch layer, no stem rule, and none of PR #139's
 * deleted wrappers anywhere.
 */
import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { describe, expect, it } from "vitest";
import Layout from "../../pages/+Layout.js";
import { TabBar } from "../../src/components/TabBar";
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
      expect(img.getAttribute("src"), `${link.textContent} art is media-hosted`).toMatch(/^https:\/\/media\.hues\.flowers\/seeds\/tabbar\/v10\//);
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

  it("has no SVG icons beyond the decorative stitch layer, no stem rule, and none of PR #139's deleted wrappers", () => {
    renderShell("/variety");
    const nav = getPrimaryNav();
    // The intent is "no SVG icons": the one permitted svg is the decorative
    // stitch layer (aria-hidden, three stitch paths — each top row is one
    // continuous offset of the disc outline, STITCH-SPEC v11: the upper
    // straight continues into the outer ring, the lower into the inner
    // ring, so the centre lines never cross) inside the plate layer, above
    // the plate art and below the tab buttons. Any other svg fails.
    const svgs = nav.querySelectorAll("svg");
    expect(svgs, "exactly one svg in the bar: the stitch layer").toHaveLength(1);
    const stitch = svgs[0]!;
    expect(stitch.getAttribute("aria-hidden"), "stitch layer is decorative").toBe("true");
    expect(stitch.getAttribute("viewBox")).toBe("0 0 1170 408");
    expect(stitch.getAttribute("preserveAspectRatio")).toBe("none");
    const paths = stitch.querySelectorAll("path");
    expect(paths, "the stitch layer carries its three paths").toHaveLength(3);
    expect([...paths].map((p) => p.getAttribute("d"))).toEqual([
      "M 11 145.5 L 455.64 145.5 A 133.5 133.5 0 0 1 714.36 145.5 L 1159 145.5",
      "M 11 151.5 L 454.26 151.5 A 133.5 133.5 0 0 1 715.74 151.5 L 1159 151.5",
      "M 26 397.5 L 1159 397.5",
    ]);
    // No dash phase shift anywhere: the v11 paths never cross by
    // construction, so there is no crossing for a dashoffset to hide.
    for (const p of paths) {
      expect(p.getAttribute("stroke-dashoffset"), "no dash phase shift").toBeNull();
    }
    for (const p of paths) {
      expect(p.getAttribute("fill"), "stitch paths are unfilled strokes").toBe("none");
    }
    const plate = nav.querySelector(":scope > .tabbar-plate");
    expect(plate?.contains(stitch), "stitch lives inside the plate layer").toBe(true);
    expect(nav.querySelector(".tabbar-tabs svg"), "no svg inside the tab buttons").toBeNull();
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

  it("carries no admin-route suppression of its own (the layout split decides where the bar mounts)", () => {
    // PR #189 made the bar vanish on signed-in admin routes because the
    // admin pages rode this public layout. Since the admin shell split
    // (2026-12-23), /admin/* renders inside pages/admin/+Layout, which
    // never mounts this bar, and the root layout yields for admin
    // routes — so the bar itself is route-blind and renders at any
    // path it is mounted under. That the admin layout mounts no public
    // chrome is pinned in admin-layout.test.tsx.
    for (const route of ["/admin/sign-in", "/admin", "/admin/review", "/admin/sellers"]) {
      const { unmount } = render(
        <VikeReactProviderPageContext pageContext={{ urlOriginal: route, urlPathname: route } as PageContext}>
          <TabBar />
        </VikeReactProviderPageContext>,
      );
      expect(getPrimaryNav(), `${route} renders the bar when mounted`).not.toBeNull();
      unmount();
    }
  });
});
