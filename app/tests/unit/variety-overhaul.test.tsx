/**
 * Variety page overhaul: the new contract, pinned before the build. Every
 * expectation is hardcoded from Nadia's audit (NADIA-AUDIT.md) and Elena's
 * treatment (ELENA-TREATMENT.md) — never computed by the code under test.
 * Component-level (renderToStaticMarkup, no DOM): the built-artifact suite
 * (slice3-variety.test.ts) re-proves the same contract over HTTP.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VarietyView } from "../../src/components/variety/VarietyView";
import { SellerFilterSection } from "../../src/components/variety/SellerFilterSection";
import { ListingRow } from "../../src/components/variety/ListingRow";
import { resolveColorChip } from "../../src/lib/color-chip";
import { imageUrl, originalKey } from "../../src/lib/images";
import { zeroSellerSentence } from "../../src/lib/zero-seller";
import type { ApiVarietyDetail } from "../../src/data/types";
import { fakeCatalogState } from "./fake-catalog";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));

const decode = (html: string): string =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

/** Visible text only: no scripts, no tags, entities decoded. */
const visibleText = (html: string): string =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]*>/g, " "));

const countOf = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

const state = () => fakeCatalogState();
const kingsRansom = () => state().details["sweet-pea-kings-ransom"]!;
const lonelyBloom = () => state().details["cosmos-lonely-bloom"]!;
const candyStripe = () => state().details["cosmos-candy-stripe"]!;
const mysteryBloom = () => state().details["cosmos-mystery-bloom"]!;

const view = (detail: ApiVarietyDetail, smallFarmOnly = false): string =>
  decode(renderToStaticMarkup(<VarietyView detail={detail} siblings={[]} smallFarmOnly={smallFarmOnly} />));

/** An unpainted variety of a pilot crop: the seed-form hero case. */
function snapdragonUnpainted(): ApiVarietyDetail {
  const base = candyStripe();
  return {
    ...base,
    slug: "snapdragon-cannes-dark-orange",
    varietyName: "Cannes Dark Orange",
    plant: {
      ...base.plant,
      slug: "snapdragon",
      commonName: "Snapdragon",
      latinName: "Antirrhinum majus",
    },
    series: null,
    media: [],
  };
}

describe("overhaul: unpainted parity (one grid, three assets)", () => {
  it("renders the seed-form figure for an unpainted pilot-crop variety, never as the variety's portrait", () => {
    const html = view(snapdragonUnpainted());
    expect(html).toContain('data-testid="variety-seed-form"');
    expect(html).toContain("alt=\"Snapdragon with seed pods — generic crop illustration, not the variety\"");
    expect(html).toContain("Crop plate — in seed");
    expect(html).toContain("Snapdragon with dried seed pods — not this variety.");
    // The variety's name appears nowhere in the seed-form figure.
    const figure = html.slice(html.indexOf('data-testid="variety-seed-form"') - 200, html.indexOf("</figure>"));
    expect(figure).not.toContain("Cannes Dark Orange");
    // Never through the hero component's portrait alt.
    expect(html).not.toContain("Cannes Dark Orange Snapdragon — illustration");
    expect(html).not.toContain('data-testid="variety-hero"');
  });

  it("renders the variety's own plate with its minimal caption when painted", () => {
    const html = view(kingsRansom());
    expect(html).toContain('data-testid="variety-hero"');
    expect(html).toContain("alt=\"King's Ransom Sweet Pea — illustration\"");
    expect(html).toContain("King's Ransom — illustration.");
    expect(html).not.toContain('data-testid="variety-seed-form"');
  });

  it("renders the same core-grid structure painted and unpainted, action first", () => {
    for (const detail of [kingsRansom(), snapdragonUnpainted()]) {
      const html = view(detail);
      const grid = html.indexOf("variety-core");
      const action = html.indexOf("variety-buy", grid);
      const media = html.indexOf("<figure", grid);
      const facts = html.indexOf("variety-facts", grid);
      expect(grid, `${detail.slug} core grid`).toBeGreaterThan(0);
      expect(action, `${detail.slug} action area`).toBeGreaterThan(grid);
      expect(media, `${detail.slug} media figure`).toBeGreaterThan(action);
      expect(facts, `${detail.slug} facts panel`).toBeGreaterThan(media);
    }
  });

  it("renders the seed-form figure for an unpainted variety of any catalogued crop (full registry)", () => {
    // Cosmos was this suite's no-plate fixture in the pilot era; since the
    // full-registry landing (PR #124) it has a plate like every crop, so
    // its unpainted varieties render the seed-form figure, never the motif.
    const cosmos = view(candyStripe());
    expect(cosmos).toContain('data-testid="variety-seed-form"');
    expect(cosmos).toContain("artwork/seed-form/cosmos.webp");
    expect(cosmos).toContain("Cosmos with dried seed pods — not this variety.");
    expect(cosmos).not.toContain('data-testid="variety-motif"');
  });

  it("falls back to the decorative pod-motif device where the crop has no seed-form plate", () => {
    // Every catalogued crop now has a seed-form plate, so the motif tier is
    // reachable only for a slug absent from the table. An unlisted plant
    // with no pod art either gets the generic device, still decorative.
    const exotic = view({ ...candyStripe(), plant: { ...candyStripe().plant, slug: "not-a-crop", commonName: "Mystery Plant", latinName: null } });
    expect(exotic).toContain('data-testid="variety-motif"');
    expect(exotic).toContain("motif-poppy");
    expect(exotic).toContain("Crop plate — in seed");
    expect(exotic).toContain("Mystery Plant seed pods — a placeholder motif, not this variety.");
    const img = exotic.match(/<img[^>]*data-testid="variety-motif-img"[^>]*>/)?.[0] ?? "";
    expect(img).toContain('alt=""');
    expect(img).toContain('aria-hidden="true"');
  });

  it("keeps structure free of media-presence conditionals", () => {
    const source = readFileSync(`${APP_ROOT}/src/components/variety/VarietyView.tsx`, "utf8");
    expect(source).not.toContain("media[0]");
  });
});

describe("overhaul: facts honesty (known values only)", () => {
  // Unknown pollination/height/days-to-bloom, no series/aliases/tags — with a
  // filed colour family so the hex-absence assertion has a hex to hunt.
  const hybrid = (): ApiVarietyDetail => ({ ...mysteryBloom(), colorFamily: "pink" });

  it("renders no Unknown, None, hex, or Not-yet-rated text", () => {
    const detail = hybrid();
    const chip = resolveColorChip({ colorFamily: detail.colorFamily, colorSwatch: detail.colorSwatch });
    if (chip.kind !== "hex") throw new Error("hybrid fixture must resolve a hex chip");
    const text = visibleText(view(detail));
    expect(text).not.toContain("Unknown");
    expect(text).not.toContain("None");
    expect(text).not.toContain(chip.hex);
    expect(text).not.toContain("Not yet rated");
    expect(text).not.toContain("No other names on file");
  });

  it("omits the removed rows and keeps header-only facts out of the panel", () => {
    const html = view(hybrid());
    const panel = html.slice(html.indexOf("variety-facts"), html.indexOf("variety-report"));
    for (const label of ["Crop", "Latin name", "Series", "Rating", "Swatch"]) {
      expect(panel, `facts label ${label}`).not.toContain(`>${label}<`);
    }
    // The sowing block's designed absence keeps the panel's shape.
    expect(panel).toContain("Sowing & growing");
    expect(panel).toContain("Sowing notes for Cosmos are still being gathered.");
  });

  it("still renders every known fact, with the series line in the header", () => {
    const html = view(kingsRansom());
    const panel = html.slice(html.indexOf("variety-facts"), html.indexOf("variety-report"));
    for (const fact of ["Pink", "Cool Season Hardy Annuals", "Direct Sow", "Start indoors", "Open-pollinated", "180 cm (about 71 in)", "70 days–80 days", "Ransom", "Fragrant"]) {
      expect(panel, fact).toContain(fact);
    }
    expect(panel).not.toContain("Spencer");
    expect(html).toContain("Part of the");
    expect(html).toContain('<a href="/series/spencer-mix">Spencer</a>');
    // Variety notes + crop guidance fold into the panel; the appendix is gone.
    expect(panel).toContain("Sow indoors 4 weeks before last frost.");
    expect(panel).toContain("For Sweet Pea generally —");
    expect(html).not.toContain("Sowing and growing");
    expect(html).not.toContain("sowing-title");
  });
});

describe("overhaul: about (real description only)", () => {
  it("renders no About section for a template-only variety", () => {
    const html = view(candyStripe());
    expect(html).not.toContain("about-title");
    expect(html).not.toContain("About Candy Stripe");
  });

  it("renders a real description exactly once, with no Directory summary shadow", () => {
    const detail = kingsRansom();
    const text = visibleText(view(detail));
    expect(countOf(text, new RegExp(detail.description!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))).toBe(1);
    expect(text).not.toContain("Directory summary");
  });
});

describe("overhaul: one status line", () => {
  const section = (smallFarmOnly: boolean): string =>
    decode(
      renderToStaticMarkup(
        <SellerFilterSection
          slug={kingsRansom().slug}
          varietyName={kingsRansom().varietyName}
          listings={kingsRansom().listings}
          initialSmallFarmOnly={smallFarmOnly}
        />,
      ),
    );

  it("carries the unfiltered format with listing counts", () => {
    const html = section(false);
    expect(html).toContain('id="variety-listing-count"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("buy-status");
    expect(html).toContain("3 listings · 1 in stock");
  });

  it("carries the filtered format with the filtered counts", () => {
    const html = section(true);
    expect(html).toContain("2 of 3 listings · Small farms only · 1 in stock");
  });

  it("renders no .listing-summary in either view", () => {
    expect(view(kingsRansom(), false)).not.toContain("listing-summary");
    expect(view(kingsRansom(), true)).not.toContain("listing-summary");
  });

  it("demotes the legend to a closed native disclosure in its slot", () => {
    const html = section(false);
    expect(html).toContain("small-farm-gloss");
    expect(html).toContain("What does 'Small farm' mean?");
    expect(html).toContain(
      "The Small farm badge marks a seller we judge to be a small family farm — it's our call, so you can spot them and choose to buy from them.",
    );
    expect(html).not.toContain("<details open");
    expect(html).not.toContain("small-farm-legend");
  });
});

describe("overhaul: zero-seller region", () => {
  const region = (): string => {
    const html = view(lonelyBloom());
    return html.slice(html.indexOf("variety-zero"));
  };

  it("tells the truth once: H2, one statement, invitation, no honesty line, no empty art", () => {
    const html = view(lonelyBloom());
    // Visible text only: the JSON-LD ItemList legitimately keeps its "Where to buy" name.
    expect(visibleText(html)).not.toContain("Where to buy");
    expect(html).toContain("Not listed yet");
    expect(html).not.toContain(
      "Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the shop, not here.",
    );
    expect(html).not.toContain("empty-no-sellers");
    const sentence = zeroSellerSentence("Lonely Bloom");
    expect(countOf(region(), new RegExp(sentence.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))).toBe(1);
    expect(region()).toContain("Join the waiting list and we'll let you know when a seller lists it.");
  });

  it("keeps the waitlist block mounted with its anchor, plus the recovery row", () => {
    const html = region();
    expect(html).toContain('id="waitlist-block"');
    expect(html).toContain('<a href="/seller">Browse all sellers</a>');
    expect(html).toContain('<a href="/crop/cosmos">More cosmos varieties</a>');
    expect(html).toContain('<a href="/report?type=correct&variety=cosmos-lonely-bloom">Tell us about a seller</a>');
  });
});

describe("overhaul: seed-form registry", () => {
  const slugs = ["breadseed-poppy", "nigella", "snapdragon", "sunflower", "zinnia"];

  it("resolves the five pilot plates through lib/images", () => {
    for (const slug of slugs) {
      const path = `/artwork/seed-form/${slug}.webp`;
      expect(originalKey(path)).toBe(`artwork/seed-form/${slug}.webp`);
      expect(imageUrl(path, { width: 800 })).toBe(
        `https://images.seeds.hues.flowers/cdn-cgi/image/width=800,quality=80,format=jpeg,fit=scale-down/artwork/seed-form/${slug}.webp`,
      );
    }
  });

  it("maps the five pilot crops — and, since the full-registry landing, every crop", async () => {
    const { SEED_FORM_PLATES, seedFormPlateFor } = await import("../../src/lib/seed-form-plates");
    for (const slug of slugs) {
      expect(seedFormPlateFor(slug)).toEqual({ path: `/artwork/seed-form/${slug}.webp` });
    }
    // The pilot-era absence assertions (cosmos/eucalyptus → null) were
    // superseded when the card-placeholder build completed the table to
    // all 124 crops (PR #124): those crops now resolve to their plates.
    expect(seedFormPlateFor("cosmos")).toEqual({ path: "/artwork/seed-form/cosmos.webp" });
    expect(seedFormPlateFor("eucalyptus")).toEqual({ path: "/artwork/seed-form/eucalyptus.webp" });
    expect(Object.keys(SEED_FORM_PLATES)).toHaveLength(124);
    expect(seedFormPlateFor("not-a-crop")).toBeNull();
    expect(seedFormPlateFor(null)).toBeNull();
  });

  it("registers the identity entries in v2's table and the synced app encoding", () => {
    const v2 = readFileSync(`${APP_ROOT}/../v2/lib/images-data.ts`, "utf8");
    // 1200 at the seed-form landing; +1 for the crop state-flower map
    // master (theme/state-flower-map.png, 2026-12-03); +10 restart-tranche
    // variety plates (2026-12-21: Celosia 'Act Dara Velvet' + 9 Act/Asuka);
    // +3 crop-page hero pilots (2026-12-29: snapdragon/sweet-pea/zinnia).
    expect(v2).toContain("1224 entries");
    for (const slug of slugs) {
      expect(v2).toContain(`"/artwork/seed-form/${slug}.webp": "artwork/seed-form/${slug}.webp"`);
    }
    const app = readFileSync(`${APP_ROOT}/src/lib/images-data.ts`, "utf8");
    expect(app).toContain("1224-entry manifest");
  });
});

describe("overhaul: header (identity + answer)", () => {
  it("renders no swatch without a colour, and an H1 of the variety name only", () => {
    const html = view(mysteryBloom());
    expect(html).not.toContain("swatch");
    expect(html).not.toContain("variety-title-crop");
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(h1.trim()).toBe("Mystery Bloom");
  });

  it("renders the demoted chip with a colour on file", () => {
    const html = view(kingsRansom());
    expect(html).toContain("swatch-xs");
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(h1).toContain("King's Ransom");
    expect(h1).not.toContain("Sweet Pea seeds");
  });
});

describe("overhaul: listing cards (content height, designed states)", () => {
  it("renders the no-packets line when a listing has neither packets nor notes", () => {
    const bare = { ...kingsRansom().listings[2]!, notes: null, packetSizes: [] };
    const html = decode(renderToStaticMarkup(<ListingRow listing={bare} />));
    expect(html).toContain("Packet sizes not listed — see the shop for details.");
  });

  it("bands notes without packets, without the no-packets line", () => {
    const html = decode(renderToStaticMarkup(<ListingRow listing={kingsRansom().listings[2]!} />));
    expect(html).toContain("Treated seed.");
    expect(html).not.toContain("Packet sizes not listed");
  });

  it("labels the correction channel per scope and never disables the sold-out pill", () => {
    const soldOut = decode(renderToStaticMarkup(<ListingRow listing={kingsRansom().listings[1]!} />));
    expect(soldOut).toContain("Report this listing");
    expect(soldOut).not.toContain("Report a problem");
    expect(soldOut).toContain('href="/go/2"');
    expect(soldOut).not.toContain("disabled");
    const html = view(kingsRansom());
    expect(html).toContain("Report a problem with this page");
  });
});

describe("overhaul: page order + shared CSS rules", () => {
  it("orders breadcrumbs, header, core, about, report, siblings", () => {
    const html = decode(
      renderToStaticMarkup(
        <VarietyView detail={kingsRansom()} siblings={state().listItems.slice(0, 3)} smallFarmOnly={false} />,
      ),
    );
    const markers = ["Breadcrumb", "variety-header", "variety-core", "about-title", "variety-report", "variety-siblings"].map(
      (m) => html.indexOf(m),
    );
    expect(markers.every((p) => p >= 0)).toBe(true);
    expect([...markers].sort((a, b) => a - b)).toEqual(markers);
  });

  it("keeps plates uncropped, bordered from the token, and breadcrumbs at 44px", () => {
    const variety = readFileSync(`${APP_ROOT}/src/variety.css`, "utf8");
    expect(variety).toContain("--variety-card-border: var(--sys-color-border-strong)");
    expect(variety).toContain(".variety-core");
    expect(variety).not.toContain("380px minmax(0,1fr)");
    expect(variety).not.toContain("object-fit: cover");
    expect(variety).not.toContain("object-fit:cover");
    expect(variety.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    const templates = readFileSync(`${APP_ROOT}/src/templates.css`, "utf8");
    expect(templates).not.toContain("min-height: 0");
  });
});
