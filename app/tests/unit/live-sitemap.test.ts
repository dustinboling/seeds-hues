/**
 * The live-sitemap judgeability gate (tests/build/live-sitemap.ts) decides
 * whether the slice2 live-vs-live comparison can judge the tree: a garbled
 * live read (deploy window, throttled CI fetch) must skip loudly, never fail
 * the gate and never silently pass. These tests pin the four brief cases —
 * HTML body, empty body, mismatched slugs, matching slugs — plus the empty
 * extracted set.
 */
import { describe, expect, it } from "vitest";
import { assessLiveSitemap } from "../build/live-sitemap";

const SITE = "https://seeds.hues.flowers";

const urlset = (locs: string[]): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locs
    .map((loc) => `<url>\n<loc>${loc}</loc>\n</url>`)
    .join("\n")}\n</urlset>\n`;

const variety = (slug: string): string => `${SITE}/variety/${slug}`;

describe("assessLiveSitemap", () => {
  it("HTML body → not judgeable, reason names the file and the body start", () => {
    const html = "<!DOCTYPE html><html><body>deploy window</body></html>";
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: html },
        { file: "sitemap-varieties-zero-seller.xml", body: urlset([variety("a")]) },
      ],
      ["a"],
    );
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("sitemap-varieties-listed.xml");
    expect(result.reason).toContain(html.slice(0, 80));
    expect(result.liveVarietySlugs).toEqual([]);
  });

  it("empty body → not judgeable", () => {
    const result = assessLiveSitemap([{ file: "sitemap-varieties-listed.xml", body: "" }], ["a"]);
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("sitemap-varieties-listed.xml");
    expect(result.liveVarietySlugs).toEqual([]);
  });

  it("valid XML with mismatched slugs → not judgeable (live sitemap ≠ live snapshot)", () => {
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: urlset([variety("a"), variety("b")]) },
        { file: "sitemap-varieties-zero-seller.xml", body: urlset([variety("c")]) },
      ],
      ["a", "b", "moved-mid-run"],
    );
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("live sitemap ≠ live snapshot");
    expect(result.liveVarietySlugs).toEqual(["a", "b", "c"]);
  });

  it("valid XML with matching slugs → judgeable with the slugs", () => {
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: urlset([variety("b"), variety("a")]) },
        { file: "sitemap-varieties-zero-seller.xml", body: urlset([variety("c")]) },
        { file: "sitemap-sellers.xml", body: urlset([`${SITE}/seller/shop-a`]) },
      ],
      ["c", "a", "b"],
    );
    expect(result.judgeable).toBe(true);
    expect(result.liveVarietySlugs).toEqual(["a", "b", "c"]);
  });

  it("valid XML with zero extractable variety slugs → not judgeable", () => {
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: urlset([]) },
        { file: "sitemap-varieties-zero-seller.xml", body: urlset([]) },
      ],
      ["a"],
    );
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("live sitemap ≠ live snapshot");
    expect(result.liveVarietySlugs).toEqual([]);
  });

  it("both sides empty → not judgeable (nothing to judge)", () => {
    const result = assessLiveSitemap([{ file: "sitemap-varieties-listed.xml", body: urlset([]) }], []);
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("slug set is empty");
    expect(result.liveVarietySlugs).toEqual([]);
  });

  it("names the offending file when a later segment is garbled", () => {
    const html = "<html><body>throttled</body></html>";
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: urlset([variety("a")]) },
        { file: "sitemap-states.xml", body: html },
      ],
      ["a"],
    );
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("sitemap-states.xml");
    expect(result.reason).not.toContain("sitemap-varieties-listed.xml");
  });
});
