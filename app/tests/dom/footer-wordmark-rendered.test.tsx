// @vitest-environment jsdom
/**
 * Footer wordmark color — rendered-DOM cascade outcome, not stylesheet text.
 *
 * Loads the REAL shipped shell stylesheets in the REAL production page order
 * (tokens.css, fonts.css, shell.css, templates.css — the +Layout import
 * order) and asserts getComputedStyle on the REAL SiteFooter markup, so a
 * cascade or token regression cannot pass silently (cf.
 * admin-polish-rendered.test.tsx's approach).
 */
import { readFileSync } from "node:fs";
import { URL as NodeURL, fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { beforeAll, describe, expect, it } from "vitest";
import { SiteFooter } from "../../src/components/SiteFooter";

// NodeURL: the jsdom global URL builds objects fileURLToPath rejects.
const APP_ROOT = fileURLToPath(new NodeURL("../..", import.meta.url));

beforeAll(() => {
  // One <style> per sheet, in the production shell's real order (+Layout).
  for (const rel of [
    "src/design-system/tokens.css",
    "src/design-system/fonts.css",
    "src/shell.css",
    "src/templates.css",
  ]) {
    const style = document.createElement("style");
    style.textContent = readFileSync(`${APP_ROOT}/${rel}`, "utf8");
    document.head.appendChild(style);
  }
});

describe("footer wordmark color", () => {
  it("the footer wordmark computes the gold accent-ink, matching the header", () => {
    // The footer needs a page context (FooterStem reads the route pathname).
    render(
      <VikeReactProviderPageContext pageContext={{ urlOriginal: "/" } as PageContext}>
        <SiteFooter />
      </VikeReactProviderPageContext>,
    );
    const wordmark = screen.getByText("The Flower Seed Directory", { selector: "p.site-footer-wordmark" });
    expect(getComputedStyle(wordmark).getPropertyValue("color")).toBe("rgb(125, 98, 28)");
    // Retention: the hues script beside it stays accent-ink too.
    const logo = document.querySelector(".site-footer-logo")!;
    expect(getComputedStyle(logo).getPropertyValue("color")).toBe("rgb(125, 98, 28)");
  });
});
