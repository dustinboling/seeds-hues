/**
 * Seed-form placeholder: a variety without its own plate shows its crop's
 * dried seed-form plate — never the crop's bloom plate (Dustin: one pink
 * snapdragon bloom on dark-orange varieties reads as those varieties'
 * flower). Server-rendered (renderToStaticMarkup needs no DOM), following
 * variety-components.test.tsx. Alt text is Ada's ruling, pinned verbatim.
 * Registry spec (2026-12-02 reconciliation): every seed-form plate's
 * original is the identity WEBP (artwork/seed-form/<slug>.webp, R2-verified
 * 124/124) — never a .png twin.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ApiMedia } from "../../src/data/types";
import { VarietyCard } from "../../src/components/variety/VarietyCard";
import { VarietyCardImage } from "../../src/components/variety/VarietyCardImage";
import { VarietyMediaFigure } from "../../src/components/variety/VarietyMediaFigure";
import { originalKey } from "../../src/lib/images";
import { SEED_FORM_PLATES, seedFormPlateFor } from "../../src/lib/seed-form-plates";
import { fakeCatalogState } from "./fake-catalog";

const decode = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

const plate = (url: string): ApiMedia => ({ url, licence: "CC BY-NC 4.0", credit: "Hues Floral Park" });

const SHOP_ALT = "Sweet Pea with seed pods — generic crop illustration, not the variety";

describe("seed-form plate table", () => {
  it("covers exactly the 124 crops, each resolving to its stored path", () => {
    expect(Object.keys(SEED_FORM_PLATES)).toHaveLength(124);
    expect(seedFormPlateFor("snapdragon")).toEqual({ path: "/artwork/seed-form/snapdragon.webp" });
    expect(seedFormPlateFor("sweet-pea")).toEqual({ path: "/artwork/seed-form/sweet-pea.webp" });
    for (const [slug, art] of Object.entries(SEED_FORM_PLATES)) {
      expect(art.path, slug).toBe(`/artwork/seed-form/${slug}.webp`);
    }
  });

  it("misses cleanly: unknown, null, undefined, and prototype keys fall through", () => {
    expect(seedFormPlateFor("not-a-crop")).toBeNull();
    expect(seedFormPlateFor(null)).toBeNull();
    expect(seedFormPlateFor(undefined)).toBeNull();
    expect(seedFormPlateFor("toString")).toBeNull();
    expect(seedFormPlateFor("__proto__")).toBeNull();
  });

  it("every table path resolves through the image manifest to its identity .webp original (never .png)", () => {
    for (const [slug, art] of Object.entries(SEED_FORM_PLATES)) {
      expect(originalKey(art.path), slug).toBe(`artwork/seed-form/${slug}.webp`);
    }
  });
});

describe("VarietyCardImage seed-form tier", () => {
  const siblings = () => fakeCatalogState().listItems;

  it("renders the crop's seed-form plate for an unpainted variety — never the crop plate", () => {
    const roseQueen = siblings()[1]!;
    const html = renderToStaticMarkup(
      VarietyCardImage({
        media: [],
        varietyName: roseQueen.varietyName,
        cropName: roseQueen.plant.commonName,
        plantSlug: roseQueen.plant.slug,
      }),
    );
    expect(html).toContain('data-testid="variety-card-image"');
    expect(html).toContain("artwork/seed-form/sweet-pea.webp");
    expect(html).not.toContain("artwork/seed-form/sweet-pea.png");
    expect(html).not.toContain("artwork/crops/sweet-pea");
  });

  it("paints Dustin's snapdragon case: dark-orange variety, no bloom promise", () => {
    const html = renderToStaticMarkup(
      VarietyCardImage({
        media: [],
        varietyName: "Potomac Dark Orange",
        cropName: "Snapdragon",
        plantSlug: "snapdragon",
      }),
    );
    expect(html).toContain("artwork/seed-form/snapdragon.webp");
    expect(html).not.toContain("artwork/seed-form/snapdragon.png");
    expect(html).not.toContain("artwork/crops/snapdragon");
  });

  it("still renders a painted variety's own plate", () => {
    const blueRibbon = siblings()[0]!;
    const html = renderToStaticMarkup(
      VarietyCardImage({
        media: blueRibbon.media,
        varietyName: "Blue Ribbon",
        cropName: "Sweet Pea",
        plantSlug: "sweet-pea",
      }),
    );
    expect(decode(html)).toContain('alt="Blue Ribbon — illustration"');
    expect(html).toContain("sweet-pea-blue-ribbon");
    expect(html).not.toContain("seed-form");
  });

  it("browse context (default): the seed-form image is decorative", () => {
    const html = renderToStaticMarkup(
      VarietyCardImage({
        media: [],
        varietyName: "Rose Queen",
        cropName: "Sweet Pea",
        plantSlug: "sweet-pea",
      }),
    );
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');
    expect(decode(html)).not.toContain("Rose Queen");
  });

  it("shop context: Ada's informative alt, verbatim, without the variety name", () => {
    const html = renderToStaticMarkup(
      VarietyCardImage({
        media: [],
        varietyName: "Rose Queen",
        cropName: "Sweet Pea",
        plantSlug: "sweet-pea",
        context: "shop",
      }),
    );
    expect(decode(html)).toContain(`alt="${SHOP_ALT}"`);
    expect(decode(html)).not.toContain("Rose Queen");
    expect(html).not.toContain("aria-hidden");
  });

  it("falls through to the pod device when the crop has no seed-form entry", () => {
    const html = renderToStaticMarkup(
      VarietyCardImage({ media: [], varietyName: "X", cropName: "Quinoa-ish", plantSlug: "not-a-crop" }),
    );
    expect(html).toContain('data-testid="variety-card-placeholder"');
    expect(html).toContain("motif-poppy");
    expect(html).toContain('alt=""');
  });
});

describe("the sewn No-illustration label (Dustin 2026-12-20)", () => {
  it("rides the card's seed-form tier in both contexts, worded exactly", () => {
    for (const context of ["browse", "shop"] as const) {
      const html = renderToStaticMarkup(
        VarietyCardImage({
          media: [],
          varietyName: "Rose Queen",
          cropName: "Sweet Pea",
          plantSlug: "sweet-pea",
          context,
        }),
      );
      expect(html, context).toContain("no-illus-tag no-illus-tag-card");
      expect(decode(html), context).toContain("No illustration available");
    }
  });

  it("is absent the moment a variety has its own plate", () => {
    const blueRibbon = fakeCatalogState().listItems[0]!;
    const html = renderToStaticMarkup(
      VarietyCardImage({
        media: blueRibbon.media,
        varietyName: "Blue Ribbon",
        cropName: "Sweet Pea",
        plantSlug: "sweet-pea",
      }),
    );
    expect(html).not.toContain("no-illus-tag");
    expect(html).not.toContain("No illustration available");
  });

  it("stays off the pod-device tier (the label belongs to the seed-form plate)", () => {
    const html = renderToStaticMarkup(
      VarietyCardImage({ media: [], varietyName: "X", cropName: "Quinoa-ish", plantSlug: "not-a-crop" }),
    );
    expect(html).toContain('data-testid="variety-card-placeholder"');
    expect(html).not.toContain("no-illus-tag");
  });

  it("rides the variety page's seed-form figure at hero size", () => {
    const html = renderToStaticMarkup(
      VarietyMediaFigure({
        media: [],
        label: "Rose Queen Sweet Pea",
        varietyName: "Rose Queen",
        cropName: "Sweet Pea",
        plantSlug: "sweet-pea",
      }),
    );
    expect(html).toContain('data-testid="variety-seed-form"');
    expect(html).toContain("no-illus-tag no-illus-tag-hero");
    expect(decode(html)).toContain("No illustration available");
  });

  it("is absent from the variety page when the variety is painted", () => {
    const blueRibbon = fakeCatalogState().listItems[0]!;
    const html = renderToStaticMarkup(
      VarietyMediaFigure({
        media: blueRibbon.media,
        label: "Blue Ribbon Sweet Pea",
        varietyName: "Blue Ribbon",
        cropName: "Sweet Pea",
        plantSlug: "sweet-pea",
      }),
    );
    expect(html).toContain('data-testid="variety-hero"');
    expect(html).not.toContain("no-illus-tag");
  });
});

describe("VarietyCard context threading", () => {
  it("browse cards render the seed-form plate decoratively inside the named link", () => {
    const roseQueen = fakeCatalogState().listItems[1]!;
    const html = decode(renderToStaticMarkup(VarietyCard({ v: roseQueen })));
    expect(html).toContain('aria-label="Rose Queen — Sweet Pea"');
    expect(html).toContain("artwork/seed-form/sweet-pea.webp");
    expect(html).not.toContain("artwork/seed-form/sweet-pea.png");
    expect(html).not.toContain("artwork/crops/sweet-pea");
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');
  });

  it("shop cards render the seed-form plate with Ada's informative alt", () => {
    const listing = fakeCatalogState().details["sweet-pea-kings-ransom"]!.listings[0]!;
    const unpainted = {
      ...listing,
      variety: { ...listing.variety, varietyName: "Rose Queen", media: [], cropMedia: [plate("/artwork/crops/sweet-pea.webp")] },
    };
    const html = decode(renderToStaticMarkup(VarietyCard({ listing: unpainted, context: "shop" })));
    expect(html).toContain("artwork/seed-form/sweet-pea.webp");
    expect(html).not.toContain("artwork/seed-form/sweet-pea.png");
    expect(html).toContain(`alt="${SHOP_ALT}"`);
  });
});
