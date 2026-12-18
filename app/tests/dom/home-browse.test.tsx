// @vitest-environment jsdom
/**
 * Homepage "The Cutting Garden": the painting hero with search and stat
 * chips, the "Start with the bouquet" role cards filtering the crop grid
 * in place (floor links server-rendered, toggle buttons after hydration),
 * the season panels, the bottom recent/note row, and the legacy-filter
 * notice strip. Numbers are asserted against the fixture derivations
 * (101 / 17 / 29 / 211 / 41 and the 9-crop fixture — never production's
 * snapshot), so a hard-coded catalog total fails here.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "../../pages/index/+Page";
import { createDataCache } from "../../src/data/cache";
import { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER } from "../../src/components/home/HomeGarden";
import type { Data } from "../../pages/index/+data";
import { resolveHomeBrowse } from "../../src/server/browse-route";
import { createHomeFakeApi, HOME_CROPS_FIXTURE } from "../unit/home-fixtures";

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

/** Render the page with a custom crop list (everything else the default fixture). */
async function renderHomeWithCrops(crops: typeof HOME_CROPS_FIXTURE) {
  mockHomeData = await resolveHomeBrowse(createHomeFakeApi({ crops }) as never, createDataCache(), { search: "" });
  return render(<Page />);
}

/** The retired treasure-hunt framings: none may appear in served homepage copy. */
const BANNED_FRAMINGS = ["hard-to-find", "hard to find", "rare", "track down", "hunt"];

const gridNames = (container: HTMLElement): (string | null)[] =>
  [...container.querySelectorAll(".crop-card .crop-card-link")].map((a) => a.textContent);

const RESTING_GRID = ["Zinnia", "Dahlia", "Snapdragon", "Cosmos", "Sweet Pea", "Bupleurum"];

describe("homepage hero", () => {
  it("welcomes newcomers with the discovery headline, lede facts, chips, and coverage line", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Discover cut flowers, and where to get their seed");
    const lede = ui.container.querySelector(".home-lede")!.textContent!;
    expect(lede).toContain("directory for discovering cut flower varieties");
    expect(lede).toContain("especially for people starting out");
    expect(lede).toContain("packet sizes they list");
    expect(lede).toContain("stock as last seen");
    expect(lede).toContain("direct link to the seller's shop");
    const chips = [...ui.container.querySelectorAll(".home-stat-chips li")].map((li) => li.textContent);
    expect(chips).toEqual(["101 varieties", "17 crops", "29 US sellers", "Stock as last seen"]);
    expect(within(ui.container).getByTestId("coverage-line").textContent).toBe(
      "101 varieties cataloged across 17 crops · 60 with a seller · 29 sellers · 211 listings · updated Nov 22, 2026",
    );
  });

  it("carries the painting as the eager LCP image with its reserved box", async () => {
    const ui = await renderHome();
    const img = ui.container.querySelector(".home-hero-img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("https://media.hues.flowers/seeds/homepage/hero-cutting-garden-panorama.webp");
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("width")).toBe("2736");
    expect(img.getAttribute("height")).toBe("912");
    expect(img.getAttribute("loading")).toBe("eager");
    expect(img.getAttribute("fetchpriority")).toBe("high");
  });

  it("gains no second CTA: the hero holds the search form (GET /search) and no links", async () => {
    const ui = await renderHome();
    const hero = ui.container.querySelector(".home-hero")!;
    const form = hero.querySelector('form[action="/search"]')!;
    expect(form.getAttribute("method")?.toLowerCase()).toBe("get");
    expect(hero.querySelectorAll("a")).toHaveLength(0);
  });
});

describe("start with the bouquet role cards", () => {
  it("renders the six real roles in filter order with verbatim definitions and live primary counts", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 2, name: "Start with the bouquet" })).toBeDefined();
    expect(ui.container.querySelector(".home-roles-intro")!.textContent).toContain("focal flowers");
    const cards = [...ui.container.querySelectorAll(".home-role-card")];
    expect(cards).toHaveLength(6);
    expect(cards.map((c) => c.querySelector(".home-role-name")!.textContent)).toEqual(ROLE_ORDER.map((s) => ROLE_LABELS[s]));
    for (const [i, slug] of ROLE_ORDER.entries()) {
      expect(cards[i]!.textContent).toContain(ROLE_DEFINITIONS[slug]);
    }
    // Hand-computed from HOME_CROPS_FIXTURE (see home-fixtures.ts): 1/1/2/2/2/1.
    expect(cards.map((c) => c.querySelector(".home-role-count")!.textContent)).toEqual([
      "1 crop",
      "1 crop",
      "2 crops",
      "2 crops",
      "2 crops",
      "1 crop",
    ]);
  });

  it("server-renders the floor: role cards as /crop links over the resting grid", async () => {
    mockHomeData = await resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), { search: "" });
    // SSR escapes & and ' as entities; decode before asserting on copy.
    const html = renderToString(<Page />)
      .replace(/<!--.*?-->/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
    for (const slug of ROLE_ORDER) {
      expect(html).toContain(ROLE_LABELS[slug]);
      expect(html).toContain(ROLE_DEFINITIONS[slug]);
    }
    // Floor cards link to the real /crop index — never a ?role= parameter.
    expect(html).toContain('href="/crop"');
    expect(html).not.toContain("/crop?role=");
    expect(html).not.toContain("home-all-roles");
    // The resting grid renders server-side too, in variety-count order.
    const zinnia = html.indexOf("/crop/zinnia");
    const dahlia = html.indexOf("/crop/dahlia");
    const snapdragon = html.indexOf("/crop/snapdragon");
    expect(zinnia).toBeGreaterThan(-1);
    expect(zinnia).toBeLessThan(dahlia);
    expect(dahlia).toBeLessThan(snapdragon);
  });

  it("renders cards without counts when the API returns null roles", async () => {
    const unclassified = HOME_CROPS_FIXTURE.map((c) => ({ ...c, rolePrimary: null, roleSecondary: null }));
    const ui = await renderHomeWithCrops(unclassified);
    expect(ui.container.querySelectorAll(".home-role-card")).toHaveLength(6);
    expect(ui.container.querySelector(".home-role-count")).toBeNull();
    // The grid rests at its default top crops regardless.
    expect(gridNames(ui.container)).toEqual(RESTING_GRID);
  });
});

describe("role filtering of the crop grid", () => {
  it("rests on the top-6 crops by variety count (ties by common name A–Z) with card links and meta chips", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 2, name: "Browse the crops" })).toBeDefined();
    const all = screen.getByRole("link", { name: "Browse all 17 crops →" });
    expect(all.getAttribute("href")).toBe("/crop");
    expect(gridNames(ui.container)).toEqual(RESTING_GRID);
    const hrefs = [...ui.container.querySelectorAll(".crop-card .crop-card-link")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(RESTING_GRID.map((n) => `/crop/${n.toLowerCase().replace(" ", "-")}`));
    // Zinnia card: variety count, season, and primary role chips.
    const zinnia = ui.container.querySelectorAll(".crop-card")[0]!;
    expect([...zinnia.querySelectorAll(".home-crop-meta li")].map((li) => li.textContent)).toEqual([
      "40 varieties",
      "Warm-season",
      "Supporting",
    ]);
    expect(zinnia.querySelector(".crop-card-latin")!.textContent).toContain("Zinnia elegans");
    expect(zinnia.querySelector("[data-testid='crop-card-image']")).not.toBeNull();
  });

  it("selecting Focal filters by primary-or-secondary match, All roles restores", async () => {
    const ui = await renderHome();
    const focal = screen.getByRole("button", { name: /^Focal/ });
    expect(focal.getAttribute("aria-pressed")).toBe("false");
    const allRoles = screen.getByRole("button", { name: "All roles" });
    expect(allRoles.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(focal);
    // Zinnia (secondary focal, 40) · Dahlia (primary focal, 35) · Sweet Pea (secondary focal, 25).
    expect(gridNames(ui.container)).toEqual(["Zinnia", "Dahlia", "Sweet Pea"]);
    expect(focal.getAttribute("aria-pressed")).toBe("true");
    expect(allRoles.getAttribute("aria-pressed")).toBe("false");
    expect(ui.container.textContent).toContain("Showing Focal crops.");

    fireEvent.click(allRoles);
    expect(gridNames(ui.container)).toEqual(RESTING_GRID);
    expect(focal.getAttribute("aria-pressed")).toBe("false");
    expect(allRoles.getAttribute("aria-pressed")).toBe("true");
    expect(ui.container.textContent).toContain("Showing all crops.");
  });

  it("matches a secondary role (Spike via Yarrow) and toggles off on re-tap", async () => {
    const ui = await renderHome();
    const spike = screen.getByRole("button", { name: /^Spike/ });
    fireEvent.click(spike);
    expect(gridNames(ui.container)).toEqual(["Snapdragon", "Yarrow"]);
    expect(spike.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(spike);
    expect(gridNames(ui.container)).toEqual(RESTING_GRID);
    expect(spike.getAttribute("aria-pressed")).toBe("false");
  });

  it("omits the season chip for a null-season crop (Ornamental Kale under Foliage)", async () => {
    const ui = await renderHome();
    fireEvent.click(screen.getByRole("button", { name: /^Foliage/ }));
    expect(gridNames(ui.container)).toEqual(["Bupleurum", "Ornamental Kale"]);
    const kale = ui.container.querySelectorAll(".crop-card")[1]!;
    expect([...kale.querySelectorAll(".home-crop-meta li")].map((li) => li.textContent)).toEqual(["10 varieties", "Foliage"]);
  });

  it("shows the empty line when a role matches no crop", async () => {
    const noSpike = HOME_CROPS_FIXTURE.filter((c) => c.slug !== "snapdragon").map((c) =>
      c.slug === "yarrow" ? { ...c, roleSecondary: null } : c,
    );
    const ui = await renderHomeWithCrops(noSpike);
    fireEvent.click(screen.getByRole("button", { name: /^Spike/ }));
    expect(gridNames(ui.container)).toEqual([]);
    expect(within(ui.container).getByTestId("home-crop-empty").textContent).toContain("No crops have this role yet.");
  });
});

describe("season panels", () => {
  it("carries live counts (null-season crops in neither panel) and links to the season-filtered browse", async () => {
    const ui = await renderHome();
    const cool = screen.getByRole("link", { name: "Cool-season (5)" });
    expect(cool.getAttribute("href")).toBe("/variety?season=cool");
    const warm = screen.getByRole("link", { name: "Warm-season (3)" });
    expect(warm.getAttribute("href")).toBe("/variety?season=warm");
    const panels = ui.container.querySelector(".home-season-grid")!;
    expect(panels.textContent).toContain("Started early and hardy — sweet pea, snapdragon, larkspur");
    expect(panels.textContent).toContain("Tender kinds that start after frost — zinnia, celosia, sunflower");
  });
});

describe("bottom row: recent feed, note panel, waiting list", () => {
  it("orders the sections and keeps the recent feed's empty state", async () => {
    const ui = await renderHome();
    expect([...ui.container.querySelectorAll("h2")].map((h) => h.textContent)).toEqual([
      "Start with the bouquet",
      "Browse by season",
      "Browse the crops",
      "Recently restocked and newly listed",
      "We don't sell seed.",
    ]);
    expect([...ui.container.querySelectorAll("h1")]).toHaveLength(1);
    expect(ui.container.textContent).toContain("Nothing new yet.");
  });

  it("carries the settled string with a straight apostrophe as the note panel heading", async () => {
    const ui = await renderHome();
    const panel = ui.container.querySelector(".home-note")!;
    expect(panel.querySelector("h2")!.textContent).toBe("We don't sell seed.");
    expect(panel.textContent).not.toContain("We don’t sell seed.");
    expect(panel.textContent).toContain("Every Shop button goes straight to the seller's own shop");
    expect(panel.textContent).toContain("Each of the 29 sellers in the directory has a shop page of their own.");
    const link = within(panel as HTMLElement).getByRole("link", { name: "Browse the sellers →" });
    expect(link.getAttribute("href")).toBe("/seller");
  });

  it("closes with the waiting-list line and a varieties link", async () => {
    const ui = await renderHome();
    const line = ui.container.querySelector(".home-waitlist")!;
    expect(line.textContent).toContain(
      "41 varieties have no seller yet — each of those pages carries a waiting list, with email and optional text alerts.",
    );
    expect(within(line as HTMLElement).getByRole("link", { name: "Browse varieties" }).getAttribute("href")).toBe("/variety");
  });

  it("pluralizes the note and waiting-list counts at one", async () => {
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
    expect(ui.container.querySelector(".home-note")!.textContent).toContain("Each of the 1 seller in the directory");
    expect(ui.container.querySelector(".home-note")!.textContent).not.toContain("1 sellers");
    expect(ui.container.querySelector(".home-waitlist")!.textContent).toContain("1 variety has no seller yet");
    expect(ui.container.querySelector(".home-waitlist")!.textContent).not.toContain("1 varieties");
  });
});

describe("homepage structure without the retired surfaces", () => {
  it("carries the crop grid in the /crop card pattern, with no packet grid or filter strips", async () => {
    const ui = await renderHome();
    expect(ui.container.querySelector("ul.crop-grid")).not.toBeNull();
    expect(ui.container.querySelector("ul.packet-grid")).toBeNull();
    expect(within(ui.container).queryByTestId("filter-result")).toBeNull();
    expect(within(ui.container).queryByTestId("home-crop-cap")).toBeNull();
    expect(within(ui.container).queryByTestId("applied-filters")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Browse by crop" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Season" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Sowing method" })).toBeNull();
    // No walkthrough or seller-invitation remnants from the previous homepage.
    expect(ui.container.textContent).not.toContain("New to cut flowers? Start here");
    expect(ui.container.textContent).not.toContain("Sell flower seed? Join the directory");
  });
});

describe("homepage framing and capability honesty", () => {
  it("contains none of the retired treasure-hunt framings", async () => {
    const ui = await renderHome();
    const text = ui.container.textContent!.toLowerCase();
    for (const framing of BANNED_FRAMINGS) expect(text, `banned framing: ${framing}`).not.toContain(framing);
  });

  it("promises no bloom-time capability and no /crop role-filter parameter", async () => {
    const ui = await renderHome();
    const text = ui.container.textContent!.toLowerCase();
    // Bloom-time language (the deck's "eye-catching blooms" names flowers,
    // not timing, so the bare word is not the gate — timing phrases are).
    for (const phrase of ["in bloom", "bloom time", "bloom season", "bloom calendar", "when it blooms", "what's in bloom"]) {
      expect(text, `bloom-time phrase: ${phrase}`).not.toContain(phrase);
    }
    // Role filtering is the on-page grid only: no link may carry ?role=.
    expect(ui.container.querySelectorAll('a[href*="role="]')).toHaveLength(0);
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
