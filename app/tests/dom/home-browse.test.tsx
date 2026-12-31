// @vitest-environment jsdom
/**
 * Homepage "The Cutting Garden": the painting hero with search and stat
 * chips, the "Start with the bouquet" role tiles linking to the role hub
 * pages (no in-place filtering, no homepage crop grid — Dustin,
 * 2026-12-20), the season panels, the bottom recent/note row, and the
 * legacy-filter notice strip. Numbers are asserted against the fixture
 * derivations (101 / 17 / 29 / 211 / 41 and the 9-crop fixture — never
 * production's snapshot), so a hard-coded catalog total fails here.
 */
import { render, screen, within } from "@testing-library/react";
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

describe("homepage hero", () => {
  it("welcomes newcomers with the discovery headline, lede facts, and chips", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Discover cut flowers, and where to get their seed");
    const lede = ui.container.querySelector(".home-lede")!.textContent!;
    expect(lede).toContain("what goes into a bouquet");
    expect(lede).toContain("what grows in your zone");
    expect(lede).toContain("especially for people starting out");
    // Almost no listing records a packet size, so the page promises none.
    expect(lede).not.toContain("packet size");
    expect(lede).toContain("stock as last seen");
    expect(lede).toContain("direct link to the seller's shop");
    const chips = [...ui.container.querySelectorAll(".home-stat-chips li")].map((li) => li.textContent);
    expect(chips).toEqual(["101 varieties", "17 crops", "29 US sellers", "Stock as last seen"]);
    // The stats live only in the hero chips: the standalone under-hero
    // coverage line and the vine motif divider were removed (Dustin,
    // 2026-12-20) — neither may come back.
    expect(ui.container.querySelector('[data-testid="coverage-line"]')).toBeNull();
    expect(ui.container.querySelector('[data-testid="home-motif"]')).toBeNull();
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

  it("serves every screen a sized copy of the painting, never cropping its height", async () => {
    const ui = await renderHome();
    const sources = [...ui.container.querySelectorAll(".home-hero picture > source")];
    expect(sources).toHaveLength(4);
    for (const s of sources) expect(s.getAttribute("srcset")).toContain("https://images.seeds.hues.flowers/cdn-cgi/image/");
    // The three crops are wider in shape than the band at the top of their
    // width range (band min-heights 528/528/560 in templates.css), so
    // object-fit: cover keeps the full painted height.
    const bands: [number, number][] = [[480, 528], [639.98, 528], [1023.98, 560]];
    bands.forEach(([width, height], i) => {
      const m = /width=(\d+),height=(\d+),/.exec(sources[i]!.getAttribute("srcset")!)!;
      expect(Number(m[1]) / Number(m[2]), `crop ${i}`).toBeGreaterThanOrEqual(width / height);
    });
    expect(sources[3]!.getAttribute("srcset")).toContain("1920w");
  });

  it("gains no second CTA: the hero holds the search form (GET /search) and only the stat-chip links", async () => {
    const ui = await renderHome();
    const hero = ui.container.querySelector(".home-hero")!;
    const form = hero.querySelector('form[action="/search"]')!;
    expect(form.getAttribute("method")?.toLowerCase()).toBe("get");
    // The only hero links are the three stat chips (Dustin, 2026-12-22):
    // no separate CTA button or text link joins them.
    const hrefs = [...hero.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/variety", "/crop", "/seller"]);
  });

  it("links the three stat chips to their index pages and leaves the stock note unlinked", async () => {
    const ui = await renderHome();
    const chips = [...ui.container.querySelectorAll(".home-stat-chips li")];
    const chipLink = (index: number) => chips[index]!.querySelector("a");
    expect(chipLink(0)!.getAttribute("href")).toBe("/variety");
    expect(chipLink(0)!.textContent).toBe("101 varieties");
    expect(chipLink(1)!.getAttribute("href")).toBe("/crop");
    expect(chipLink(1)!.textContent).toBe("17 crops");
    expect(chipLink(2)!.getAttribute("href")).toBe("/seller");
    expect(chipLink(2)!.textContent).toBe("29 US sellers");
    expect(chips[3]!.textContent).toBe("Stock as last seen");
    expect(chipLink(3)).toBeNull();
  });
});

describe("start with the bouquet role cards", () => {
  it("renders the seven roles in display order with verbatim definitions and live primary counts", async () => {
    const ui = await renderHome();
    expect(screen.getByRole("heading", { level: 2, name: "Start with the bouquet" })).toBeDefined();
    expect(ui.container.querySelector(".home-roles-intro")!.textContent).toContain("focal flowers");
    const cards = [...ui.container.querySelectorAll(".home-role-card")];
    // The seven roles, then the way in to the design basics page.
    expect(cards).toHaveLength(8);
    expect(cards.map((c) => c.querySelector(".home-role-name")!.textContent)).toEqual([
      ...ROLE_ORDER.map((s) => ROLE_LABELS[s]),
      "Put it all together",
    ]);
    expect(cards[7]!.getAttribute("href")).toBe("/floral-design-basics");
    for (const [i, slug] of ROLE_ORDER.entries()) {
      expect(cards[i]!.textContent).toContain(ROLE_DEFINITIONS[slug]);
    }
    // The most-cataloged crops of the role, from the live list.
    expect(cards[2]!.querySelector(".home-role-examples")!.textContent).toBe("Zinnia, cosmos");
    // Hand-computed from HOME_CROPS_FIXTURE (see home-fixtures.ts): 1/1/2/2/2/0/1.
    expect(cards.map((c) => c.querySelector(".home-role-count")!.textContent)).toEqual([
      "1 crop",
      "1 crop",
      "2 crops",
      "2 crops",
      "2 crops",
      "0 crops",
      "1 crop",
      "The basics",
    ]);
  });

  it("server-renders the tiles as links to the role pages, with no grid below", async () => {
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
      // Each tile links to its own role hub — never a ?role= parameter.
      expect(html).toContain(`href="/role/${slug}"`);
    }
    expect(html).not.toContain("?role=");
    expect(html).not.toContain("home-all-roles");
    // No crop grid on the homepage at all (the section was removed).
    expect(html).not.toContain("Browse the crops");
    expect(html).not.toContain("crop-grid");
  });

  it("renders cards without counts when the API returns null roles", async () => {
    const unclassified = HOME_CROPS_FIXTURE.map((c) => ({ ...c, rolePrimary: null, roleSecondary: null }));
    const ui = await renderHomeWithCrops(unclassified);
    const cards = [...ui.container.querySelectorAll(".home-role-card")];
    expect(cards).toHaveLength(8);
    for (const card of cards.slice(0, 7)) {
      expect(card.querySelector(".home-role-count")).toBeNull();
      expect(card.querySelector(".home-role-examples")).toBeNull();
    }
  });
});

describe("role tiles link to the role pages (no in-place filtering, no homepage crop grid)", () => {
  it("renders every tile as a link to its /role/<slug> page, in role order", async () => {
    const ui = await renderHome();
    const tiles = [...ui.container.querySelectorAll(".home-role-card")];
    expect(tiles).toHaveLength(8);
    for (const [i, slug] of ROLE_ORDER.entries()) {
      expect(tiles[i]!.tagName).toBe("A");
      expect(tiles[i]!.getAttribute("href")).toBe(`/role/${slug}`);
    }
    const focal = screen.getByRole("link", { name: /^Focal ?Florists/ });
    expect(focal.getAttribute("href")).toBe("/role/focal");
  });

  it("carries no filter UI: no buttons, no pressed state, no All roles reset, no live status", async () => {
    const ui = await renderHome();
    const roles = ui.container.querySelector(".home-roles")!;
    expect(roles.querySelectorAll("button")).toHaveLength(0);
    expect(roles.querySelectorAll("[aria-pressed]")).toHaveLength(0);
    expect(roles.textContent).not.toContain("All roles");
    expect(roles.querySelector('[aria-live="polite"]')).toBeNull();
    expect(ui.container.textContent).not.toContain("Showing Focal crops.");
    expect(ui.container.textContent).toContain("Pick a role to see what it does and every crop that plays it.");
    expect(ui.container.textContent).not.toContain("filter the crops below");
  });

  it("shows no crop grid or Browse-the-crops section anywhere on the homepage", async () => {
    const ui = await renderHome();
    expect(screen.queryByRole("heading", { level: 2, name: "Browse the crops" })).toBeNull();
    expect(ui.container.querySelector("ul.crop-grid")).toBeNull();
    expect(ui.container.querySelectorAll(".crop-card")).toHaveLength(0);
    expect(ui.container.querySelector('[data-testid="home-crop-empty"]')).toBeNull();
  });
});

describe("season panels", () => {
  it("carries live counts (null-season crops in neither panel) and links to the season-filtered crop list", async () => {
    const ui = await renderHome();
    const cool = screen.getByRole("link", { name: "Cool-season (5)" });
    expect(cool.getAttribute("href")).toBe("/crop?season=cool");
    const warm = screen.getByRole("link", { name: "Warm-season (3)" });
    expect(warm.getAttribute("href")).toBe("/crop?season=warm");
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
      "Learn to design with what you grow",
      "What grows where you are?",
      "Browse by season",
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
  it("carries no crop grid, packet grid, or filter strips", async () => {
    const ui = await renderHome();
    expect(ui.container.querySelector("ul.crop-grid")).toBeNull();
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
    // Roles are pages, not parameters: no link may carry ?role=.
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
