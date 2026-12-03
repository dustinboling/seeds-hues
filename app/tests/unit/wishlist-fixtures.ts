/**
 * Wishlist acceptance fixtures (WL series): a mixed-catalog fixture with one
 * ready, one sold-out-only, one preorder-only, and one zero-seller variety,
 * plus merged/terminal builders and a ≥10-group list-detail builder. Payload
 * shapes mirror the run-1 wishlist service wire shapes (v2/lib/services/
 * wishlists.ts); catalog shapes mirror app/src/data/types.ts. No prices
 * anywhere, ever.
 */
import type { ApiAvailability, ApiPublicListing, ApiVarietyListItem } from "../../src/data/types";
import type { WishlistDetail, WishlistDetailItem, WishlistList } from "../../src/components/wishlist/types";

let nextId = 1000;
export function resetFixtureIds(): void {
  nextId = 1000;
}

function plant(slug: string, commonName: string, latinName: string | null = "Testus plantus") {
  return {
    slug,
    commonName,
    latinName,
    lifeCycle: "annual" as const,
    season_class: null,
    season_source_label: null,
    sowing_methods: [] as never[],
    sowing_method_source_label: null,
  };
}

export function fixtureVariety(
  slug: string,
  varietyName: string,
  overrides: Partial<ApiVarietyListItem> = {},
): ApiVarietyListItem {
  return {
    slug,
    varietyName,
    plant: plant("cosmos", "Cosmos"),
    category: { slug: "annuals", name: "Annuals" },
    subcategory: null,
    series: null,
    colorSwatch: null,
    colorFamily: "pink",
    listingCount: 0,
    sellerCount: 0,
    inStockCount: 0,
    lastCheckedAt: null,
    indexable: true,
    rating: { state: "not_yet_rated", average: null, review_count: 0 },
    media: [{ url: `/plates/${slug}.webp`, licence: "own-work", credit: "Hues" }],
    cropMedia: [],
    ...overrides,
  };
}

export function fixtureListing(
  variety: Pick<ApiVarietyListItem, "slug" | "varietyName" | "plant" | "colorSwatch" | "colorFamily" | "media" | "cropMedia">,
  overrides: Partial<ApiPublicListing> & { sellerName?: string; sellerSlug?: string } = {},
): ApiPublicListing {
  const id = nextId++;
  const { sellerName = `Seller ${id}`, sellerSlug = `seller-${id}`, ...rest } = overrides;
  return {
    id,
    variety: {
      slug: variety.slug,
      varietyName: variety.varietyName,
      plant: variety.plant,
      colorSwatch: variety.colorSwatch,
      colorFamily: variety.colorFamily,
      media: variety.media,
      cropMedia: variety.cropMedia,
    },
    seller: {
      slug: sellerSlug,
      name: sellerName,
      location: "Asheville, NC",
      region: "North Carolina",
      country: "USA",
      isSmallFarm: false,
    },
    availability: "in_stock",
    lastCheckedAt: "2026-11-20T00:00:00.000Z",
    firstSeenAt: "2026-10-01T00:00:00.000Z",
    goUrl: `/go/${id}`,
    productUrl: `https://example.com/shop/${id}`,
    notes: null,
    status: "published",
    packetSizes: [],
    provenance: { source_url: null, retrieved_at: "2026-11-20T00:00:00.000Z", method: "human", confidence: 1 },
    sourceLabel: null,
    ...rest,
  };
}

export function fixtureList(name: string, overrides: Partial<WishlistList> = {}): WishlistList {
  const id = nextId++;
  return { id, name, item_count: 0, ready_count: 0, updated_at: "2026-12-02T00:00:00.000Z", ...overrides };
}

export function fixtureItem(
  variety: ApiVarietyListItem,
  listings: ApiPublicListing[],
  overrides: Partial<WishlistDetailItem> = {},
): WishlistDetailItem {
  return {
    id: nextId++,
    variety_id: nextId++,
    variety_name: variety.varietyName,
    terminal: false,
    variety,
    listings,
    on_waitlist: false,
    ...overrides,
  };
}

export function terminalItem(snapshotName: string, overrides: Partial<WishlistDetailItem> = {}): WishlistDetailItem {
  return {
    id: nextId++,
    variety_id: nextId++,
    variety_name: snapshotName,
    terminal: true,
    variety: null,
    listings: [],
    on_waitlist: false,
    ...overrides,
  };
}

/** The WL-5 mixed fixture: ready, sold-out-only, preorder-only, zero-seller. */
export function mixedDetail(listName = "Fall planting", listId?: number): WishlistDetail {
  const ready = fixtureVariety("dahlia-ready-rose", "Ready Rose");
  const soldOut = fixtureVariety("aster-soldout-skye", "Soldout Skye");
  const preorder = fixtureVariety("zinnia-preorder-plum", "Preorder Plum");
  const zeroSeller = fixtureVariety("cosmos-lonely-bloom", "Lonely Bloom");
  const items: WishlistDetailItem[] = [
    fixtureItem(ready, [
      fixtureListing(ready, { availability: "in_stock", sellerName: "Blue Ridge Seeds", sellerSlug: "blue-ridge-seeds" }),
      fixtureListing(ready, { availability: "sold_out", sellerName: "Foxglove Farm", sellerSlug: "foxglove-farm" }),
    ]),
    fixtureItem(soldOut, [fixtureListing(soldOut, { availability: "sold_out" })]),
    fixtureItem(preorder, [fixtureListing(preorder, { availability: "preorder" })]),
    fixtureItem(zeroSeller, []),
  ];
  return { list: fixtureList(listName, { item_count: 4, ready_count: 1, ...(listId !== undefined ? { id: listId } : {}) }), items };
}

/** A ≥10-group detail (WL-9): `count` ready groups named for stable A–Z order. */
export function manyGroupDetail(count = 12, listName = "Fall planting"): WishlistDetail {
  const names = [
    "Aster Alpha",
    "Bloom Beta",
    "Cosmos Gamma",
    "Dahlia Delta",
    "Echinacea Epsilon",
    "Foxglove Zeta",
    "Gaillardia Eta",
    "Helianthus Theta",
    "Iberis Iota",
    "Jacobinia Kappa",
    "Knautia Lambda",
    "Larkspur Mu",
  ];
  const items = names.slice(0, count).map((name, i) => {
    const v = fixtureVariety(`variety-${i}-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`, name);
    // Even groups ready, odd groups sold-out-only: exercises section order on a long page.
    const availability: ApiAvailability = i % 2 === 0 ? "in_stock" : "sold_out";
    return fixtureItem(v, [fixtureListing(v, { availability })]);
  });
  const readyCount = items.filter((item) => item.listings.some((l) => l.availability === "in_stock")).length;
  return { list: fixtureList(listName, { item_count: items.length, ready_count: readyCount }), items };
}

/** Walk every string in a payload; the price guard asserts none is a price. */
export function payloadStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(payloadStrings);
  if (value && typeof value === "object") return Object.values(value).flatMap(payloadStrings);
  return [];
}
