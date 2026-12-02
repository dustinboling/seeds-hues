// @vitest-environment jsdom
/**
 * Homepage "Recently restocked and newly listed" styling parity: the
 * variety link renders font-weight 500 with NO underline (production
 * renders links unadorned — Tailwind's preflight resets anchor
 * decoration — while the app's cascade leaves the browser default
 * underline in place), and the seller link inside the muted context span
 * renders unadorned too. Computed-style assertions against the real page
 * markup with the real shipped stylesheets — not class-name snapshots.
 */
import { readFileSync } from "node:fs";
import { URL as NodeURL, fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import Page from "../../pages/index/+Page";
import { createDataCache } from "../../src/data/cache";
import type { ApiRecentItem } from "../../src/data/types";
import { resolveHomeBrowse } from "../../src/server/browse-route";
import type { Data } from "../../pages/index/+data";
import { HOME_COUNTS_FIXTURE, createHomeFakeApi } from "../unit/home-fixtures";

let mockHomeData: Data | null = null;

vi.mock("vike-react/useData", () => ({
  useData: () => {
    if (!mockHomeData) throw new Error("mockHomeData unset");
    return mockHomeData;
  },
}));

// NodeURL: the jsdom global URL builds objects fileURLToPath rejects.
const APP_ROOT = fileURLToPath(new NodeURL("../..", import.meta.url));

const RECENT: ApiRecentItem[] = [
  {
    event: "restocked",
    at: "2026-11-20T08:00:00.000Z",
    listing: {
      id: 7,
      availability: "in_stock",
      variety: { slug: "monaco-yellow", varietyName: "Monaco Yellow", plant: { commonName: "Snapdragon" } },
      seller: { slug: "geoseed", name: "GeoSeed" },
    },
  },
];

beforeAll(async () => {
  // The real shipped stylesheets, as the document serves them.
  const css = ["src/shell.css", "src/templates.css"].map((rel) => readFileSync(`${APP_ROOT}/${rel}`, "utf8")).join("\n");
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
  // The real page data: resting browse snapshot plus one recent entry.
  const browse = await resolveHomeBrowse(createHomeFakeApi() as never, createDataCache(), { search: "" });
  mockHomeData = { ...browse, recent: RECENT };
});

describe("home recent entries", () => {
  it("renders the variety link font-weight 500 with no underline", () => {
    render(<Page />);
    const link = screen.getByRole("link", { name: /Monaco Yellow/ });
    expect(link.getAttribute("href")).toBe("/variety/monaco-yellow");
    const style = getComputedStyle(link);
    expect(style.getPropertyValue("font-weight")).toBe("500");
    expect(style.getPropertyValue("text-decoration-line")).toBe("none");
  });

  it("renders the seller link unadorned inside the muted context", () => {
    render(<Page />);
    const seller = screen.getByRole("link", { name: "GeoSeed" });
    expect(seller.getAttribute("href")).toBe("/seller/geoseed");
    expect(getComputedStyle(seller).getPropertyValue("text-decoration-line")).toBe("none");
    expect(seller.closest(".recent-context")).not.toBeNull();
  });
});
