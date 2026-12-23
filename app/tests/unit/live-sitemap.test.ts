/**
 * The live-sitemap judgeability gate (tests/build/live-sitemap.ts) decides
 * whether the slice2 live-vs-live comparison can judge the tree: a garbled
 * live read (deploy window, throttled CI fetch) must skip loudly, never fail
 * the gate and never silently pass. These tests pin the brief cases —
 * HTML body, empty body, mismatched slugs, matching slugs — plus the empty
 * extracted set. A slug mismatch between two readable sets JUDGES (since
 * the machine-file regeneration fix, production sitemaps move between
 * deploys): the mismatch is handed to the seq-drift accounting
 * (assessCatalogDrift, tested below), which excuses only drift a catalog
 * change after the bake fully explains.
 */
import { describe, expect, it } from "vitest";
import { assessCatalogDrift, assessLiveSitemap, type CatalogDriftInput } from "../build/live-sitemap";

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

  it("valid XML with mismatched slugs → judgeable; the mismatch goes to seq-drift accounting", () => {
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: urlset([variety("a"), variety("b")]) },
        { file: "sitemap-varieties-zero-seller.xml", body: urlset([variety("c")]) },
      ],
      ["a", "b", "moved-mid-run"],
    );
    expect(result.judgeable).toBe(true);
    expect(result.reason).toContain("live sitemap ≠ live snapshot");
    expect(result.reason).toContain("drift accounting");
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

  it("valid XML with zero extractable variety slugs → not judgeable (a broken read is indistinguishable from a mass removal)", () => {
    const result = assessLiveSitemap(
      [
        { file: "sitemap-varieties-listed.xml", body: urlset([]) },
        { file: "sitemap-varieties-zero-seller.xml", body: urlset([]) },
      ],
      ["a"],
    );
    expect(result.judgeable).toBe(false);
    expect(result.reason).toContain("cannot be distinguished");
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

describe("assessCatalogDrift — only seq-explained drift is excused", () => {
  const base = (over: Partial<CatalogDriftInput>): CatalogDriftInput => ({
    kind: "seller",
    generated: [],
    live: [],
    rows: [],
    bakeSeq: 100,
    buildSeq: 110,
    tombstonesAfterBake: [],
    tombstonesAfterBuild: [],
    spentTombstones: new Set<string>(),
    ...over,
  });
  const sellerRow = (slug: string, seq: number) => ({ slug, updated_seq: seq, region: "OR", country: "US" });

  it("identical sets are equal", () => {
    const v = assessCatalogDrift(base({ generated: ["a"], live: ["a"], rows: [sellerRow("a", 50)] }));
    expect(v.status).toBe("equal");
  });

  it("a seller added after the bake explains the live asset missing it (the Seeds 'N Such shape)", () => {
    const v = assessCatalogDrift(
      base({
        generated: ["a", "seeds-n-such"],
        live: ["a"],
        rows: [sellerRow("a", 50), sellerRow("seeds-n-such", 105)],
      }),
    );
    expect(v.status).toBe("explained");
    expect(v.reason).toContain("seeds-n-such");
    expect(v.reason).toContain("105");
  });

  it("CONVICTION: an unchanged seller missing from the live asset is unexplained — seq excuses nothing", () => {
    const v = assessCatalogDrift(
      base({
        generated: ["a", "b"],
        live: ["a"],
        rows: [sellerRow("a", 50), sellerRow("b", 60)],
      }),
    );
    expect(v.status).toBe("unexplained");
    expect(v.reason).toContain("b");
    expect(v.reason).toContain("unchanged since the bake");
  });

  it("CONVICTION mirror: a non-member variety unchanged since the bake but present live is unexplained", () => {
    const v = assessCatalogDrift(
      base({
        kind: "variety",
        generated: [],
        live: ["ghost"],
        rows: [{ slug: "ghost", updated_seq: 40, indexable: false }],
      }),
    );
    expect(v.status).toBe("unexplained");
    expect(v.reason).toContain("not a member and unchanged since the bake");
  });

  it("a removal with a tombstone after the bake is explained; without one it is unexplained", () => {
    const explained = assessCatalogDrift(
      base({ generated: ["a"], live: ["a", "gone"], rows: [sellerRow("a", 50)], tombstonesAfterBake: [{ type: "seller", id: 9 }] }),
    );
    expect(explained.status).toBe("explained");
    const unexplained = assessCatalogDrift(base({ generated: ["a"], live: ["a", "gone"], rows: [sellerRow("a", 50)] }));
    expect(unexplained.status).toBe("unexplained");
    expect(unexplained.reason).toContain("no removal tombstone");
  });

  it("one tombstone explains one slug — two removals need two tombstones", () => {
    const v = assessCatalogDrift(
      base({
        generated: ["a"],
        live: ["a", "gone-1", "gone-2"],
        rows: [sellerRow("a", 50)],
        tombstonesAfterBake: [{ type: "seller", id: 9 }],
      }),
    );
    expect(v.status).toBe("unexplained");
    expect(v.reason).toContain("gone-2");
  });

  it("a variety that stopped being indexable after the bake explains its live-only presence", () => {
    const v = assessCatalogDrift(
      base({
        kind: "variety",
        generated: [],
        live: ["flipped"],
        rows: [{ slug: "flipped", updated_seq: 105, indexable: false }],
      }),
    );
    expect(v.status).toBe("explained");
  });

  it("a merged variety is explained only with its survivor generated and the merge tombstone in the window", () => {
    const ok = assessCatalogDrift(
      base({
        kind: "variety",
        generated: ["survivor"],
        live: ["survivor", "old-slug"],
        rows: [{ slug: "survivor", updated_seq: 105, indexable: true }],
        tombstonesAfterBake: [{ type: "variety", id: 9, merged_into: 7 }],
        mergedSurvivor: { "old-slug": "survivor" },
        survivorIdBySlug: { survivor: 7 },
      }),
    );
    expect(ok.status).toBe("explained");
    const noTombstone = assessCatalogDrift(
      base({
        kind: "variety",
        generated: ["survivor"],
        live: ["survivor", "old-slug"],
        rows: [{ slug: "survivor", updated_seq: 105, indexable: true }],
        mergedSurvivor: { "old-slug": "survivor" },
        survivorIdBySlug: { survivor: 7 },
      }),
    );
    expect(noTombstone.status).toBe("unexplained");
  });

  it("the regenerated-asset race: a member changed after the build explains its live-only presence", () => {
    const v = assessCatalogDrift(
      base({
        generated: ["a"],
        live: ["a", "raced"],
        rows: [sellerRow("a", 50), sellerRow("raced", 120)],
      }),
    );
    expect(v.status).toBe("explained");
    // But a member whose change predates the build must have been generated.
    const stale = assessCatalogDrift(
      base({
        generated: ["a"],
        live: ["a", "raced"],
        rows: [sellerRow("a", 50), sellerRow("raced", 105)],
      }),
    );
    expect(stale.status).toBe("unexplained");
  });

  it("a generated slug whose row vanished needs a post-BUILD tombstone (a post-bake one is not enough)", () => {
    const ok = assessCatalogDrift(
      base({ generated: ["a", "churned"], live: ["a"], rows: [sellerRow("a", 50)], tombstonesAfterBuild: [{ type: "seller", id: 5 }] }),
    );
    expect(ok.status).toBe("explained");
    const notOk = assessCatalogDrift(
      base({ generated: ["a", "churned"], live: ["a"], rows: [sellerRow("a", 50)], tombstonesAfterBake: [{ type: "seller", id: 5 }] }),
    );
    expect(notOk.status).toBe("unexplained");
  });

  it("the legacy incident under the derived horizon: bake = floor, the one post-floor addition explains everything", () => {
    // Live asset baked before seq comments existed; the derived floor is
    // now − 1000. 83 sellers unchanged since before the floor match the
    // asset exactly; the 84th was added at the current seq.
    const rows = Array.from({ length: 83 }, (_, i) => sellerRow(`seller-${i}`, 4000 + i));
    rows.push(sellerRow("seeds-n-such", 5996));
    const v = assessCatalogDrift(
      base({
        bakeSeq: 4996,
        buildSeq: 5996,
        generated: rows.map((r) => r.slug),
        live: rows.slice(0, 83).map((r) => r.slug),
        rows,
      }),
    );
    expect(v.status).toBe("explained");
    // And drift older than the horizon fails by design: an unchanged old
    // seller missing from the asset is unexplained at any window.
    const old = assessCatalogDrift(
      base({
        bakeSeq: 4996,
        buildSeq: 5996,
        generated: rows.map((r) => r.slug),
        live: rows.slice(0, 82).map((r) => r.slug),
        rows,
      }),
    );
    expect(old.status).toBe("unexplained");
    expect(old.reason).toContain("seller-82");
  });

  it("states: an arrival after the bake explains a generated-only state; no seller churn leaves a live-only state unexplained", () => {
    const arrived = assessCatalogDrift(
      base({
        kind: "state",
        generated: ["georgia", "oregon"],
        live: ["oregon"],
        rows: [],
        sellerRows: [sellerRow("a", 50), { slug: "seeds-n-such", updated_seq: 105, region: "GA", country: "US" }],
      }),
    );
    expect(arrived.status).toBe("explained");
    const orphan = assessCatalogDrift(
      base({
        kind: "state",
        generated: ["oregon"],
        live: ["oregon", "georgia"],
        rows: [],
        sellerRows: [sellerRow("a", 50)],
      }),
    );
    expect(orphan.status).toBe("unexplained");
    expect(orphan.reason).toContain("georgia");
  });
});
