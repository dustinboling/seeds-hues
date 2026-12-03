// @vitest-environment jsdom
/**
 * Homepage welcome + feature walkthrough (crops off the homepage): the
 * reframed hero, the 3-step learning path with its feature cards, the
 * moved recent feed, the seller invitation band, and the legacy-filter
 * notice strip. Numbers are asserted against the fixture derivations
 * (101 / 17 / 29 / 211 / 41 — never production's snapshot), so a
 * hard-coded catalog total fails here.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Page from "../../pages/index/+Page";
import { createDataCache } from "../../src/data/cache";
import type { Data } from "../../pages/index/+data";
import { resolveHomeBrowse } from "../../src/server/browse-route";
import { createHomeFakeApi } from "../unit/home-fixtures";

let mockHomeData: Data | null = null;

vi.mock("vike-react/useData", () => ({
  useData: () => {
    if (!mockHomeData) throw new Error("mockHomeData unset");
    return mockHomeData;
  },
}));

async function renderHome(search = "") {
  mockHomeData = await resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), { search });
  return render(<Page />);
}

/** The retired treasure-hunt framings: none may appear in served homepage copy. */
const BANNED_FRAMINGS = ["hard-to-find", "hard to find", "rare", "track down", "hunt"];

describe("homepage hero", () => {
  it("welcomes newcomers with the discovery headline and fixture counts", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Discover cut flowers, and where to get their seed");
    expect(ui.container.querySelector(".eyebrow")!.textContent).toBe("New to cut flowers · stock as last seen · direct links");
    expect(ui.container.querySelector(".home-lede")!.textContent).toContain("101 varieties across 17 crops, from 29 sellers");
    expect(within(ui.container).getByTestId("coverage-line").textContent).toContain("101 varieties cataloged across 17 crops");
  });

  it("gains no second CTA: the hero holds the search form and no links", async () => {
    const ui = await renderHome();
    const hero = ui.container.querySelector(".home-hero")!;
    expect(hero.querySelector('form[action="/search"]')).not.toBeNull();
    expect(hero.querySelectorAll("a")).toHaveLength(0);
  });
});

describe("walkthrough learning path", () => {
  it("renders the 3 steps in order with their numerals, H3s, and single links", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 2, name: "New to cut flowers? Start here" })).toBeDefined();
    const steps = [...ui.container.querySelectorAll("ol.home-how-grid > li")];
    expect(steps).toHaveLength(3);
    expect(steps.map((li) => li.querySelector(".home-step-num")!.textContent)).toEqual(["1", "2", "3"]);
    expect(steps.map((li) => li.querySelector("h3")!.textContent)).toEqual([
      "Start with the basics",
      "See what else you can grow",
      "See who has it, and buy it at their shop",
    ]);
    const links = steps.map((li) => [...li.querySelectorAll("a")]);
    for (const group of links) expect(group).toHaveLength(1);
    expect(links[0]![0]!.textContent).toBe("Browse all crops");
    expect(links[0]![0]!.getAttribute("href")).toBe("/crop");
    expect(links[1]![0]!.textContent).toBe("Browse all varieties");
    expect(links[1]![0]!.getAttribute("href")).toBe("/variety");
    expect(links[2]![0]!.textContent).toBe("About the data");
    expect(links[2]![0]!.getAttribute("href")).toBe("/about/data");
  });

  it("sets focal and fillers in strong (weight only) in Step 1", async () => {
    const ui = await renderHome();
    const step1 = ui.container.querySelectorAll("ol.home-how-grid > li")[0]!;
    expect([...step1.querySelectorAll("p strong")].map((el) => el.textContent)).toEqual(["focal", "fillers"]);
  });

  it("carries the settled string with a straight apostrophe in Step 3", async () => {
    const ui = await renderHome();
    const step3 = ui.container.querySelectorAll("ol.home-how-grid > li")[2]!;
    expect(step3.textContent).toContain("We don't sell seed.");
    expect(step3.textContent).not.toContain("We don’t sell seed.");
  });

  it("renders Step 2's planting-class paragraph from fixture counts", async () => {
    const ui = await renderHome();
    const step2 = ui.container.querySelectorAll("ol.home-how-grid > li")[1]!;
    expect(step2.textContent).toContain("101 varieties across 17 crops");
    expect(step2.textContent).toContain("planting class");
  });

  it("pluralizes the feature-card counts at one (Card A sellers, Card B no-seller varieties)", async () => {
    mockHomeData = await resolveHomeBrowse(
      createHomeFakeApi({
        counts: { varieties: 2, plants: 3, sellers: 1, listings: 5 },
        coverage: [
          { crop: { slug: "aster", name: "Aster" }, varieties: 2, varieties_with_sellers: 1, last_updated: "2026-11-22" },
        ],
      }) as never,
      createDataCache(),
      { search: "" },
    );
    const ui = render(<Page />);
    const cards = [...ui.container.querySelectorAll("ul.home-feature-grid > li")];
    expect(cards[0]!.textContent).toContain("Each of the 1 seller in the directory");
    expect(cards[0]!.textContent).not.toContain("1 sellers");
    expect(cards[1]!.textContent).toContain("1 variety in the catalog");
    expect(cards[1]!.textContent).not.toContain("1 varieties");
  });

  it("renders the two feature cards unnumbered with their links", async () => {
    const ui = await renderHome();
    expect(ui.container.querySelector(".home-feature-intro")!.textContent).toBe("Two more things, here when you need them:");
    const cards = [...ui.container.querySelectorAll("ul.home-feature-grid > li")];
    expect(cards).toHaveLength(2);
    for (const card of cards) {
      expect(card.querySelector(".home-step-num")).toBeNull();
      expect(card.querySelectorAll("a")).toHaveLength(1);
    }
    expect(cards[0]!.querySelector("h3")!.textContent).toBe("Every seller has a shop page");
    expect(cards[0]!.textContent).toContain("29 sellers");
    expect(cards[0]!.querySelector("a")!.getAttribute("href")).toBe("/seller");
    expect(cards[1]!.querySelector("h3")!.textContent).toBe("Waiting for a variety?");
    expect(cards[1]!.textContent).toContain("41 varieties");
    expect(cards[1]!.querySelector("a")!.getAttribute("href")).toBe("/variety");
  });
});

describe("homepage sections without crops", () => {
  it("carries no crop grid, no filter strips, and no HomeBrowse", async () => {
    const ui = await renderHome();
    expect(ui.container.querySelector("ul.packet-grid")).toBeNull();
    expect(within(ui.container).queryByTestId("filter-result")).toBeNull();
    expect(within(ui.container).queryByTestId("home-crop-cap")).toBeNull();
    expect(within(ui.container).queryByTestId("applied-filters")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Browse by crop" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Season" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Sowing method" })).toBeNull();
  });

  it("orders walkthrough, recent feed, then the seller invitation", async () => {
    const ui = await renderHome();
    expect([...ui.container.querySelectorAll("h2")].map((h) => h.textContent)).toEqual([
      "New to cut flowers? Start here",
      "Recently restocked and newly listed",
      "Sell flower seed? Join the directory",
    ]);
    expect([...ui.container.querySelectorAll("h1")]).toHaveLength(1);
  });

  it("keeps the recent feed with its empty state", async () => {
    const ui = await renderHome();
    expect(ui.container.textContent).toContain("Nothing new yet.");
  });

  it("invites sellers with a single CTA to /add-your-farm", async () => {
    await renderHome();
    const band = screen.getByRole("heading", { level: 2, name: "Sell flower seed? Join the directory" }).closest("section")!;
    expect(band.textContent).toContain("29 sellers are already listed.");
    const cta = within(band).getByRole("link", { name: "Add Your Farm" });
    expect(cta.getAttribute("href")).toBe("/add-your-farm");
    expect(within(band).getAllByRole("link")).toHaveLength(1);
  });
});

describe("homepage framing and capability honesty", () => {
  it("contains none of the retired treasure-hunt framings", async () => {
    const ui = await renderHome();
    const text = ui.container.textContent!.toLowerCase();
    for (const framing of BANNED_FRAMINGS) expect(text, `banned framing: ${framing}`).not.toContain(framing);
  });

  it("promises no bloom-time capability and no focal/filler browse", async () => {
    const ui = await renderHome();
    const text = ui.container.textContent!.toLowerCase();
    // Bloom-time language (the deck's "eye-catching blooms" names flowers,
    // not timing, so the bare word is not the gate — timing phrases are).
    for (const phrase of ["in bloom", "bloom time", "bloom season", "bloom calendar", "when it blooms", "what's in bloom"]) {
      expect(text, `bloom-time phrase: ${phrase}`).not.toContain(phrase);
    }
    expect(text).not.toContain("focal filter");
    expect(text).not.toContain("filler filter");
  });
});

describe("legacy-filter notice strip", () => {
  it("is absent on the resting homepage", async () => {
    const ui = await renderHome();
    expect(ui.container.querySelector(".home-notice")).toBeNull();
  });

  it("names the arrived filter with links to the filtered browse and the crop index", async () => {
    const ui = await renderHome("?season=cool");
    const strip = ui.container.querySelector(".home-notice")!;
    expect(strip.textContent).toContain("This link came with a filter:");
    expect(strip.querySelector("strong")!.textContent).toBe("Cool season");
    const primary = within(strip as HTMLElement).getByRole("link", { name: "Browse varieties with this filter" });
    expect(primary.getAttribute("href")).toBe("/variety?season=cool");
    const secondary = within(strip as HTMLElement).getByRole("link", { name: "Browse all crops" });
    expect(secondary.getAttribute("href")).toBe("/crop");
  });

  it("names both arrived filters joined with 'and'", async () => {
    const ui = await renderHome("?season=warm&method=direct");
    const strip = ui.container.querySelector(".home-notice")!;
    expect(strip.querySelector("strong")!.textContent).toBe("Warm season and Direct sow");
    const primary = within(strip as HTMLElement).getByRole("link", { name: "Browse varieties with this filter" });
    expect(primary.getAttribute("href")).toBe("/variety?season=warm&method=direct");
  });

  it("stays absent for unknown values", async () => {
    const ui = await renderHome("?season=banana");
    expect(ui.container.querySelector(".home-notice")).toBeNull();
  });
});
