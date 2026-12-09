// @vitest-environment jsdom
/**
 * Section-6 desktop gates: D-H1 (the >=md header never hides and its only
 * active change is the stem-rule treatment). jsdom cannot emulate viewport
 * widths, so scroll-invariance is asserted viewport-independently (the header
 * must never carry hide machinery at any width) while the >=768px bar cutoff
 * is pinned from stylesheet text.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isHidden,
  isShown,
  loadGateStyles,
  primaryNav,
  renderBar,
  scrollBy,
  scrollTo,
  shellCss,
  stubMatchMedia,
  stubScrollGeometry,
} from "./tabbar-gate-helpers";

beforeAll(() => {
  loadGateStyles();
});

beforeEach(() => {
  vi.useFakeTimers();
  stubScrollGeometry();
  stubMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  const w = window as unknown as { matchMedia?: unknown };
  delete w.matchMedia;
});

describe("D-H1 desktop header never hides", () => {
  it("scroll down+up leaves the header and every shared ancestor byte-identical", async () => {
    renderBar("/crop");
    const header = document.querySelector(".site-header") as HTMLElement;
    const shell = document.querySelector(".shell") as HTMLElement;
    const before = [header.outerHTML, shell.getAttribute("class")];
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: the mobile bar hides on this drive").toBe(true);
    expect(header.outerHTML, "header untouched while the bar hides").toBe(before[0]);
    for (const el of [header, shell, document.querySelector(".header-nav") as HTMLElement, document.querySelector("main") as HTMLElement]) {
      expect(el.style.transform, `<${el.tagName.toLowerCase()}> carries no transform`).toBe("");
      expect(el.hasAttribute("data-tabbar-hidden")).toBe(false);
      expect(el.className).not.toMatch(/hidden|collapsed|scrolled-away/);
    }
    await scrollBy(-12);
    expect(isShown(primaryNav()), "the bar shows on the return drive").toBe(true);
    expect(header.outerHTML, "header untouched across the full down+up").toBe(before[0]);
    expect(shell.getAttribute("class")).toBe(before[1]);
  });

  it("marks the active header link with the stem-rule treatment, not the underline", () => {
    renderBar("/crop");
    const current = document.querySelector(".header-nav-current") as HTMLElement | null;
    expect(current, "an active header link exists").not.toBeNull();
    expect(current!.textContent).toBe("Crops");
    const stem = current!.querySelector("[class*='stem' i]");
    expect(stem, "active header link carries a stem marker").not.toBeNull();
    const currentRule = shellCss().match(/\.header-nav-current\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(currentRule, "no underline treatment on the active header link").not.toMatch(/text-decoration\s*:/);
    const stemRules = [...shellCss().matchAll(/([^{}]*header-nav[^{}]*stem[^{}]*)\{([^{}]*)\}/gi)].map((m) => m[0]);
    expect(stemRules.length, "header stem marker is shaped in CSS").toBeGreaterThan(0);
  });

  it("retention: the bar stays display:none at >=768px", () => {
    expect(shellCss()).toMatch(/@media\s*\(\s*min-width:\s*768px\s*\)\s*\{[^}]*\.tabbar\s*\{[^}]*display:\s*none/s);
  });
});
