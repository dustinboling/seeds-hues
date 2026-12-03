// @vitest-environment jsdom
/**
 * WL-4 card constraint: the rendered DOM of every grid surface contains zero
 * save controls inside or over variety cards, and the card sources stay
 * wishlist-free (byte-identity is censused in the PR body via git; this file
 * guards the same property against future drift).
 */
import { readFileSync } from "node:fs";
import { URL as NodeURL, fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VarietyCard, VarietyGrid } from "../../src/components/variety/VarietyCard";
import { SearchBrowse } from "../../src/components/search/SearchBrowse";
import type { SearchBrowseData } from "../../src/data/load";
import { fixtureListing, fixtureVariety } from "../unit/wishlist-fixtures";

// NodeURL: the jsdom global URL builds objects fileURLToPath rejects.
const APP_ROOT = fileURLToPath(new NodeURL("../..", import.meta.url));

const SAVE_MARKERS = ["save-control", "Save to a list", "wishlist", "Wishlist", "ListPicker", "BookmarkIcon"];

/** No save control inside the container: no marker text, class, or button. */
function expectNoSaveControl(container: HTMLElement): void {
  const html = container.innerHTML;
  for (const marker of SAVE_MARKERS) {
    expect(html, `marker ${marker}`).not.toContain(marker);
  }
  for (const button of Array.from(container.querySelectorAll("button"))) {
    expect(button.textContent ?? "", "button label").not.toMatch(/save/i);
  }
}

const HUES = ["white", "blush", "pink", "peach", "orange", "yellow", "red", "burgundy", "purple", "blue", "green", "chocolate", "mix"] as const;

function searchInitial(): SearchBrowseData {
  return {
    q: "lonely",
    state: { season: null, method: null, lifeCycle: null, hue: [], smallFarm: false, sort: "name" },
    counts: {
      season: { all: 1, options: { cool: 0, warm: 1 } },
      method: { all: 1, options: { direct: 1, trays: 0 } },
      lifeCycle: { all: 1, options: { annual: 1, biennial: 0, perennial: 0 } },
      hue: { all: 1, options: Object.fromEntries(HUES.map((h) => [h, h === "pink" ? 1 : 0])) as Record<(typeof HUES)[number], number> },
      smallFarm: { all: 1, on: 0 },
    },
    crops: [],
    series: [],
    varieties: [{ type: "variety", slug: "lonely-bloom", title: "Lonely Bloom", subtitle: "Cosmos", href: "/variety/lonely-bloom", matchedAlias: null }],
    sellers: [],
    total: 1,
    suggestion: null,
  };
}

describe("WL-4 card constraint", () => {
  it("browse grids (whole-card links): zero save controls", () => {
    const v = fixtureVariety("lonely-bloom", "Lonely Bloom");
    const { container } = render(<VarietyGrid items={[v]} />);
    const card = container.querySelector("a.variety-card")!;
    expect(card).toBeDefined();
    expect(card.querySelectorAll("button").length).toBe(0);
    expectNoSaveControl(container);
  });

  it("shop cards keep their footer contract: Report + the /go/ pill, no third action", () => {
    const v = fixtureVariety("lonely-bloom", "Lonely Bloom");
    const listing = fixtureListing(v, { sellerName: "Blue Ridge Seeds", sellerSlug: "blue-ridge-seeds" });
    const { container } = render(<VarietyCard context="shop" listing={listing} />);
    expect(container.querySelector("a.listing-report")).toBeDefined();
    expect(container.querySelector(`a[href='/go/${listing.id}']`)).toBeDefined();
    expectNoSaveControl(container);
  });

  it("search result rows (single links): zero save controls", () => {
    const { container } = render(<SearchBrowse initial={searchInitial()} q="lonely" />);
    expect(screen.getByText("Lonely Bloom")).toBeDefined();
    expect(container.querySelectorAll("a.search-result-link").length).toBe(1);
    expectNoSaveControl(container);
  });

  it("VarietyCard + ListingRow sources are wishlist-free (drift guard; PR body carries the git census)", () => {
    for (const rel of ["src/components/variety/VarietyCard.tsx", "src/components/variety/ListingRow.tsx"]) {
      const source = readFileSync(`${APP_ROOT}/${rel}`, "utf8");
      for (const marker of SAVE_MARKERS) {
        expect(source, `${rel} marker ${marker}`).not.toContain(marker);
      }
    }
    const search = readFileSync(`${APP_ROOT}/src/components/search/SearchBrowse.tsx`, "utf8");
    for (const marker of SAVE_MARKERS) {
      expect(search, `SearchBrowse marker ${marker}`).not.toContain(marker);
    }
  });
});
