// @vitest-environment jsdom
/**
 * Admin shell contract (2026-12-23): /admin/* renders inside its own
 * layout (pages/admin/+Layout) — the admin header with the directory
 * identity marked as Admin, one main landmark, the skip link, and the
 * route-announcement live region — and NONE of the public shell's
 * chrome (wordmark header, footer, painted tab bar). The public
 * shell's own contract lives in shell.test.tsx / tabbar.test.tsx.
 */
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { describe, expect, it } from "vitest";
import AdminLayout from "../../pages/admin/+Layout.js";
import RootLayout, { isAdminRoute } from "../../pages/+Layout.js";

function stubPageContext(urlOriginal: string): PageContext {
  return { urlOriginal } as PageContext;
}

function renderAdmin(urlOriginal: string, children: ReactNode = <h1>Admin page</h1>) {
  return render(
    <VikeReactProviderPageContext pageContext={stubPageContext(urlOriginal)}>
      <AdminLayout>{children}</AdminLayout>
    </VikeReactProviderPageContext>,
  );
}

describe("admin shell landmarks", () => {
  it("renders the admin header, main, the admin footer, and no public chrome", () => {
    renderAdmin("/admin/review");
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("main")).toBeTruthy();
    // The shell's own contentinfo: the admin footer carrying the
    // site's policy sentences — never the public footer's element.
    const footer = screen.getByRole("contentinfo");
    expect(footer.textContent).toContain("No prices are shown.");
    expect(footer.className).toContain("admin-footer");
    expect(screen.queryByRole("navigation", { name: "Primary" })).toBeNull();
    expect(document.querySelector(".site-header")).toBeNull();
    expect(document.querySelector(".site-footer")).toBeNull();
    expect(document.querySelector(".tabbar")).toBeNull();
  });

  it("header carries the directory identity marked as Admin, linking to the admin home", () => {
    renderAdmin("/admin");
    const banner = screen.getByRole("banner");
    expect(banner.textContent).toContain("The Flower Seed Directory");
    expect(banner.textContent).toContain("Admin");
    const brand = screen.getByRole("link", { name: "The Flower Seed Directory — admin home" });
    expect(brand.getAttribute("href")).toBe("/admin");
  });

  it("header carries the way back to the public site", () => {
    renderAdmin("/admin/sign-in");
    const back = screen.getByRole("link", { name: "Back to seeds.hues.flowers" });
    expect(back.getAttribute("href")).toBe("/");
  });

  it("skip link targets the main landmark, which is focusable", () => {
    renderAdmin("/admin/sellers");
    const skip = screen.getByRole("link", { name: "Skip to main content" });
    expect(skip.getAttribute("href")).toBe("#main");
    const main = screen.getByRole("main");
    expect(main.getAttribute("id")).toBe("main");
    expect(main.getAttribute("tabindex")).toBe("-1");
  });

  it("provides the silent route-announcement live region", () => {
    renderAdmin("/admin/statistics");
    const live = screen.getByRole("status");
    expect(live.getAttribute("aria-live")).toBe("polite");
    expect(live.textContent).toBe("");
  });
});

describe("root layout yield", () => {
  it("isAdminRoute matches the admin area exactly", () => {
    expect(isAdminRoute("/admin")).toBe(true);
    expect(isAdminRoute("/admin/review")).toBe(true);
    expect(isAdminRoute("/admin/sign-in")).toBe(true);
    expect(isAdminRoute("/")).toBe(false);
    expect(isAdminRoute("/seller")).toBe(false);
    expect(isAdminRoute("/administer")).toBe(false);
  });

  it("the public root layout mounts no chrome of its own on admin routes", () => {
    render(
      <VikeReactProviderPageContext pageContext={stubPageContext("/admin/review")}>
        <RootLayout>
          <AdminLayout>
            <h1>Admin page</h1>
          </AdminLayout>
        </RootLayout>
      </VikeReactProviderPageContext>,
    );
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(document.querySelector(".shell")).toBeNull();
    expect(document.querySelector(".site-header")).toBeNull();
    expect(document.querySelector(".tabbar")).toBeNull();
  });

  it("the public root layout still mounts its full shell on public routes", () => {
    render(
      <VikeReactProviderPageContext pageContext={stubPageContext("/seller")}>
        <RootLayout>
          <h1>Public page</h1>
        </RootLayout>
      </VikeReactProviderPageContext>,
    );
    expect(document.querySelector(".shell")).not.toBeNull();
    expect(document.querySelector(".site-header")).not.toBeNull();
    expect(document.querySelector(".tabbar")).not.toBeNull();
  });
});
