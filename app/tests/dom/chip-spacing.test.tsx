// @vitest-environment jsdom
/**
 * Filter-chip label/count spacing (Dustin, 2026-12-17): `.chip-filter` is
 * `display: inline-flex`, and inside a flex container whitespace-only text
 * nodes are not rendered — so a JSX space between the label and the count
 * span produced NO visible space (`Washington12`, `Dahlia(12)`). The fix
 * carries the space on the count spans themselves (`margin-inline-start`
 * in templates.css), which survives flex layout without relying on flex
 * `gap` (absent in Safari 13.1).
 *
 * Why the discriminating assertions read the CSS instead of raw
 * `textContent`: jsdom performs no layout, so the JSX whitespace node
 * survives in `textContent` even pre-fix and a text-only assertion would
 * pass on the broken tree. The rendered-text assertions below pin the
 * user-visible sequence and the frozen accessible names; the CSS
 * mechanism assertions are what fail pre-fix (no margin on any count
 * class) and pass post-fix.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrowseFilters } from "../../src/components/browse/BrowseFilters";
import type { InPlaceNav } from "../../src/components/browse/InPlaceNav";
import { CropDetailFilters } from "../../src/components/crop/CropDetailFilters";
import { StateFilter } from "../../src/components/seller/StateFilter";
import type { ApiBrowseCounts, ApiCropDetailCounts, ApiSellerBrowseCounts } from "../../src/data/types";
import type { BrowseFilterState } from "../../src/lib/browse";
import type { CropDetailFilterState } from "../../src/lib/crop-detail";
import type { SellerBrowseState } from "../../src/lib/seller-browse";

function stubNav<S>(state: S, hydrated = false): InPlaceNav<S> {
  return {
    hydrated,
    pending: null,
    pendingHref: null,
    pendingCue: false,
    failed: false,
    committed: state,
    shown: state,
    select: () => {},
    go: () => {},
    onAnchorNavigate: () => {},
    firstAllRef: createRef<HTMLButtonElement>(),
    clearAllRef: createRef<HTMLButtonElement>(),
  };
}

const sellerCounts: ApiSellerBrowseCounts = { all: 29, options: { WA: 12, OR: 9 } };
const sellerStates = [
  { code: "WA", name: "Washington", slug: "washington" },
  { code: "OR", name: "Oregon", slug: "oregon" },
];
const sellerBrowseState: SellerBrowseState = { state: null };

const browseCounts: ApiBrowseCounts = {
  season: { all: 55, options: { cool: 28, warm: 27 } },
  method: { all: 55, options: { direct: 30, trays: 25 } },
  lifeCycle: { all: 55, options: { annual: 40, biennial: 8, perennial: 7 } },
  hue: {
    all: 55,
    options: { white: 10, blush: 4, pink: 12, peach: 3, orange: 5, yellow: 16, red: 6, burgundy: 2, purple: 4, blue: 3, green: 1, chocolate: 0, mix: 9 },
  },
  smallFarm: { all: 55, on: 7 },
};
const browseState: BrowseFilterState = { season: null, method: null, lifeCycle: null, hue: [], smallFarm: false, sort: "name" };

const cropCounts: ApiCropDetailCounts = {
  sellers: { all: 20, has: 14, none: 6 },
  hue: { all: 20, options: { pink: 12 } },
  series: { all: 20, options: {} },
};
const cropState: CropDetailFilterState = { hue: [], series: null, hasSellers: null, sort: "name" };

describe("state filter chips (seller index)", () => {
  it("render label and count separated by a space, links before hydration", () => {
    render(
      <StateFilter basePath="/seller" states={sellerStates} counts={sellerCounts} browse={stubNav(sellerBrowseState)} />,
    );
    // Name queries match label + numeral (the frozen sr-only unit rides
    // after it); the textContent assertions pin the visible sequence.
    const washington = screen.getByRole("link", { name: /^Washington 12/ });
    expect(washington.textContent).toContain("Washington 12");
    expect(washington.textContent).not.toContain("Washington12");
    const all = screen.getByRole("link", { name: /^All states 29/ });
    expect(all.textContent).toContain("All states 29");
    expect(screen.getByRole("link", { name: /^Oregon 9/ }).textContent).toContain("Oregon 9");
  });

  it("keep the same spacing and accessible names as hydrated buttons", () => {
    render(
      <StateFilter basePath="/seller" states={sellerStates} counts={sellerCounts} browse={stubNav(sellerBrowseState, true)} />,
    );
    const washington = screen.getByRole("button", { name: /^Washington 12/ });
    expect(washington.textContent).toContain("Washington 12");
    expect(washington.textContent).not.toContain("Washington12");
    expect(screen.getByRole("button", { name: /^All states 29/ }).textContent).toContain("All states 29");
  });
});

describe("browse facet chips", () => {
  it("render label and parenthesized count separated by a space, links before hydration", () => {
    render(<BrowseFilters basePath="/variety" groups={["season", "hue"]} counts={browseCounts} browse={stubNav(browseState)} />);
    const cool = screen.getByRole("link", { name: "Cool Season Hardy Annuals 28 varieties" });
    expect(cool.textContent).toContain("Cool Season Hardy Annuals (28)");
    expect(cool.textContent).not.toContain("Annuals(28)");
    const pink = screen.getByRole("link", { name: "Pink 12 varieties" });
    expect(pink.textContent).toContain("Pink (12)");
    expect(pink.textContent).not.toContain("Pink(12)");
  });

  it("keep the same spacing and accessible names as hydrated buttons", () => {
    render(<BrowseFilters basePath="/variety" groups={["season"]} counts={browseCounts} browse={stubNav(browseState, true)} />);
    const cool = screen.getByRole("button", { name: "Cool Season Hardy Annuals 28 varieties" });
    expect(cool.textContent).toContain("Cool Season Hardy Annuals (28)");
    expect(cool.textContent).not.toContain("Annuals(28)");
  });
});

describe("crop detail chips", () => {
  it("render label and parenthesized count separated by a space", () => {
    render(<CropDetailFilters basePath="/crop/cosmos" state={cropState} counts={cropCounts} hues={["pink"]} series={[]} />);
    const pink = screen.getByRole("link", { name: "Pink 12 varieties" });
    expect(pink.textContent).toContain("Pink (12)");
    expect(pink.textContent).not.toContain("Pink(12)");
    const all = screen.getAllByRole("link", { name: "All 20 varieties" });
    expect(all.length).toBeGreaterThan(0);
    expect(all[0]!.textContent).toContain("All (20)");
  });
});

describe("chip count spacing mechanism (the flex-surviving carrier)", () => {
  // Discriminating half of this file: pre-fix, no count class carries any
  // spacing, so these fail on the broken tree even though jsdom
  // textContent (above) cannot tell the difference. The value band is the
  // brief's 0.25em–0.35em (one space-width at chip type size).
  // Resolved from the package root (the jsdom env gives import.meta.url a
  // non-file scheme, so the unit tests' fileURLToPath pattern cannot run here).
  const templatesCss = readFileSync(resolve(process.cwd(), "src/templates.css"), "utf8");

  const marginOf = (selector: RegExp): number => {
    const m = templatesCss.match(selector);
    expect(m, `count rule not found: ${selector}`).not.toBeNull();
    const value = Number.parseFloat(m![1]!);
    return value;
  };

  it("gives .chip-count / .browse-chip-count a flex-surviving leading margin", () => {
    const em = marginOf(/\.chip-count,\s*\.browse-chip-count\s*\{[^}]*margin-inline-start:\s*([\d.]+)em/);
    expect(em).toBeGreaterThanOrEqual(0.25);
    expect(em).toBeLessThanOrEqual(0.35);
  });

  it("gives .chip-count-plain a flex-surviving leading margin", () => {
    const em = marginOf(/\.chip-count-plain\s*\{[^}]*margin-inline-start:\s*([\d.]+)em/);
    expect(em).toBeGreaterThanOrEqual(0.25);
    expect(em).toBeLessThanOrEqual(0.35);
  });
});
