/**
 * Catalog service layer — the single implementation behind Server Components (in-process), the
 * /api/v1 route handlers and /sync (FINAL X2). Every output is parsed by its Zod schema so a bad
 * row fails loudly instead of rendering.
 *
 * Delta: no price ever leaves this layer (R1); listings carry provenance; varieties and sellers
 * carry rating; unknown facts are explicit (R13).
 */
import { z } from "zod";
import type { Db } from "@/lib/db/client";
import * as repo from "@/lib/repositories/catalog-read";
import type {
  ListingQuery,
  PacketRow,
  Page,
  PlantFilters,
  PlantListFilters,
  PublicListingRow,
  SeasonClass,
  SowingMethod,
  VarietyBrowseSort,
  VarietyFilters,
} from "@/lib/repositories/catalog-read";
import { SOWING_METHODS } from "@/lib/db/schema";
import { latestPublish } from "@/lib/repositories/catalog-write";
import { insertSearchEvent } from "@/lib/repositories/events";
import { MIN_QUERY_CHARS, normaliseQuery, searchVarieties, type VarietyMatch } from "@/lib/repositories/fts";
import { catalogSeq } from "@/lib/repositories/seq";
import { SITE_URL } from "@/lib/config";
import { formatFriendlyDate } from "@/lib/format";
import { lifeCycleMatches } from "@/lib/life-cycle";
import { foldText, pickDidYouMean } from "@/lib/names";
import { zeroSellerSentence } from "@/lib/zero-seller";
import { stateByCode } from "@/lib/data/states";
import { totalPages } from "@/lib/paging";
import {
  BROWSE_OPTIONS,
  BROWSE_SORT_REPO,
  SEASON_PARAMS,
  browseCountQueries,
  browseCountStates,
  cropFiltersFromBrowse,
  varietyFiltersFromBrowse,
  type BrowseCountQuery,
  type BrowseCountState,
  type BrowseFilterGroup,
  type BrowseFilterState,
  type ColorFamily,
  type MethodParam,
  type SeasonParam,
} from "@/lib/browse";
import {
  cropCountStates,
  cropHuesForFamilies,
  cropVarietyFiltersFromState,
  type CropCountState,
  type CropDetailFilterState,
} from "@/lib/crop-detail";
import type { SellerBrowseState } from "@/lib/seller-browse";
import {
  BrowseCountsSchema,
  BrowseCropsPayloadSchema,
  BrowseSearchPayloadSchema,
  BrowseVarietiesPayloadSchema,
  CatalogVersionSchema,
  CategoryDetailSchema,
  CategorySchema,
  CoverageItemSchema,
  CropDetailCountsSchema,
  CropDetailSchema,
  CropListItemSchema,
  PublicListingSchema,
  RecentItemSchema,
  SearchResponseSchema,
  SellerBrowseCountsSchema,
  SellerDetailSchema,
  SellerListItemSchema,
  SellerLocationSchema,
  SellerStateSchema,
  SeriesDetailSchema,
  VarietyDetailSchema,
  VarietyListItemSchema,
  VarietySummarySchema,
  type BrowseCounts,
  type BrowseCropsPayload,
  type BrowseSearchPayload,
  type BrowseVarietiesPayload,
  type CatalogVersion,
  type Category,
  type CategoryDetail,
  type CoverageItem,
  type CropDetail,
  type CropDetailCounts,
  type CropListItem,
  type GrowerGuide,
  type LifeCycleParam,
  type Media,
  type PacketSize,
  type PlantRef,
  type PublicListing,
  type Rating,
  type RecentItem,
  type SearchResponse,
  type SearchResult,
  type SearchType,
  type SellerDetail,
  type ImportedRating,
  type BuyerReviews,
  type ReviewQuote,
  type SellerBrowseCounts,
  type SellerListItem,
  type SellerState,
  type SeriesDetail,
  type VarietyDetail,
  type VarietyListItem,
  type VarietySummary,
} from "@/lib/validators";
import { CatalogGrowerGuideInput } from "@/lib/catalog/input";
import { proseCommonName, templateDescription } from "./template";
import { sellerCounts } from "@/lib/seller-counts";

export interface Paged<T> {
  items: T[];
  total: number;
}

/**
 * The crop-detail browse result (Tranche 3.1b-2): the crop page's crop (its varieties window
 * is the page's items) plus the per-option counts describing them. The crop-detail server
 * page (first paint) and GET /api/browse/crops/[slug] share this — the route serves the
 * BrowseCropPayload slice (items/total/page/pages/counts), so SSR and in-place can never
 * disagree.
 */
export interface BrowseCropResult {
  crop: CropDetail;
  total: number;
  colorFamilies: string[];
  page: number;
  pages: number;
  counts: CropDetailCounts;
}

/**
 * The seller browse result (Tranche 3.1b-2): the sellers window plus the per-option counts
 * describing it and the rendered cloud options. The /seller server page (first paint) and
 * GET /api/browse/sellers share this — the route serves the BrowseSellersPayload slice
 * (items/total/page/pages/counts), so SSR and in-place can never disagree.
 */
export interface BrowseSellersResult {
  items: SellerListItem[];
  total: number;
  page: number;
  pages: number;
  counts: SellerBrowseCounts;
  states: SellerState[];
}

/**
 * media row → API media (design D3). url = r2_key as stored (the canonical public path; never
 * rewritten). Since the R2 + Image Transformations migration (2026-11-18) card and hero sizes are
 * transformations computed at render time (lib/images), so no thumbUrl is populated any more —
 * the field stays optional in the schema for API backward compatibility.
 */
export function toMedia(row: repo.MediaRow): Media {
  return { url: row.r2Key, licence: row.licence, credit: row.credit };
}
/** A subject shows an average only once it has this many reviews (canonical §2 "Ratings"). */
const MIN_REVIEWS_FOR_RATING = 3;

/** Validate (throws on bad data — fail loudly, NFR4). */
export function parse<T>(schema: z.ZodType<T>, value: unknown, what: string): T {
  const r = schema.safeParse(value);
  if (!r.success) {
    throw new Error(`Invalid ${what} from repository: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  }
  return r.data;
}

export function ratingOf(reviewCount: number, average: number | null): Rating {
  return reviewCount >= MIN_REVIEWS_FOR_RATING && average !== null
    ? { state: "rated", average, review_count: reviewCount }
    : { state: "not_yet_rated", average: null, review_count: reviewCount };
}

export const goUrl = (listingId: number) => `${SITE_URL}/go/${listingId}`;

/** The ONE PlantRef builder: every repository row that joins plants carries these columns. */
function plantRefOf(r: {
  plantSlug: string;
  commonName: string;
  latinName: string | null;
  lifeCycle: string | null;
  seasonClass: SeasonClass | null;
  seasonSourceLabel: string | null;
  sowingMethods: string | null;
  sowingMethodSourceLabel: string | null;
}): PlantRef {
  const methods = sowingMethodsOf(r.sowingMethods);
  return {
    slug: r.plantSlug,
    commonName: r.commonName,
    latinName: r.latinName,
    lifeCycle: r.lifeCycle,
    season_class: r.seasonClass,
    season_source_label: r.seasonClass ? r.seasonSourceLabel : null,
    sowing_methods: methods,
    sowing_method_source_label: methods.length ? r.sowingMethodSourceLabel : null,
  };
}

/**
 * group_concat'd method list → canonical order (direct_sow, transplant). Unknown values are kept
 * so the PlantRef Zod parse rejects them loudly instead of silently dropping them.
 */
export function sowingMethodsOf(raw: string | null): SowingMethod[] {
  if (!raw) return [];
  const got = new Set(raw.split(","));
  const rank = (m: string) => {
    const i = (SOWING_METHODS as readonly string[]).indexOf(m);
    return i === -1 ? SOWING_METHODS.length : i;
  };
  return [...got].sort((a, b) => rank(a) - rank(b)) as SowingMethod[];
}

/**
 * plants.grower_guide JSON text (as imported from catalog.json) → API GrowerGuide. Absent fields
 * become null / [] (explicit unknown); a missing section is null. Malformed stored JSON fails
 * loudly (strict parse), like every other repository row.
 */
export function growerGuideOf(raw: string | null): GrowerGuide | null {
  if (raw == null) return null;
  const g = parse(CatalogGrowerGuideInput, JSON.parse(raw), "stored grower guide");
  const t = (v: string | undefined) => v ?? null;
  const growing = g.growing;
  const seed = g.seedSaving;
  return {
    growing: growing
      ? {
          sowing: t(growing.sowing),
          germination: t(growing.germination),
          transplanting: t(growing.transplanting),
          days_to_bloom: t(growing.days_to_bloom),
          spacing: t(growing.spacing),
          growing: t(growing.growing),
          harvest_for_cutting: t(growing.harvest_for_cutting),
          good_to_know: growing.good_to_know ?? [],
        }
      : null,
    seed_saving: seed
      ? {
          difficulty: t(seed.difficulty),
          when_to_harvest: t(seed.when_to_harvest),
          how_to_collect: t(seed.how_to_collect),
          cleaning: t(seed.cleaning),
          drying: t(seed.drying),
          storage: t(seed.storage),
          pollination_notes: t(seed.pollination_notes),
        }
      : null,
  };
}

function groupPackets(rows: PacketRow[]): Map<number, PacketSize[]> {
  const m = new Map<number, PacketSize[]>();
  for (const r of rows) {
    const list = m.get(r.listingId) ?? [];
    list.push({ label: r.label, seedCount: r.seedCount });
    m.set(r.listingId, list);
  }
  return m;
}

/** The ONE public listing serializer (pages, API, /recent, /sync all go through it). */
function mapListing(l: PublicListingRow, packets: PacketSize[], media: Media[] = [], cropMedia: Media[] = []): PublicListing {
  return parse(
    PublicListingSchema,
    {
      id: l.id,
      variety: {
        slug: l.varietySlug,
        varietyName: l.varietyName,
        plant: plantRefOf(l),
        colorSwatch: l.colorSwatch,
        colorFamily: l.colorFamily,
        media,
        cropMedia,
      },
      seller: {
        slug: l.sellerSlug,
        name: l.sellerName,
        location: l.sellerLocation,
        region: l.sellerRegion,
        country: l.sellerCountry,
        isSmallFarm: l.sellerIsSmallFarm,
      },
      availability: l.availability,
      lastCheckedAt: l.lastCheckedAt,
      firstSeenAt: l.firstSeenAt,
      goUrl: goUrl(l.id),
      productUrl: l.productUrl,
      notes: l.notes,
      status: "published",
      packetSizes: packets,
      provenance: {
        source_url: l.sourceUrl,
        retrieved_at: l.lastCheckedAt,
        method: l.matchMethod,
        confidence: l.confidence,
      },
      sourceLabel: l.sourceLabel ?? null,
    },
    "listing",
  );
}

/** "As of Nov 15, 2026, 3 sellers list King's Ransom: A, B and C." — data only (canonical §5 GEO). */
export function answerSentence(varietyName: string, listings: PublicListing[]): string {
  if (listings.length === 0) return zeroSellerSentence(varietyName);
  const names = [...new Set(listings.map((l) => l.seller.name))];
  const raw = listings
    .map((l) => l.lastCheckedAt?.slice(0, 10))
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  const date = raw ? formatFriendlyDate(raw) : null;
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names.at(-1)!}`;
  const n = names.length;
  const lead = date ? `As of ${date}, ` : "";
  const verb = n === 1 ? "seller lists" : "sellers list";
  // "Songbird Seed Co." already ends the sentence.
  return `${lead}${n} ${verb} ${varietyName}: ${list}${list.endsWith(".") ? "" : "."}`;
}

function summaryFrom(r: repo.VarietySummaryRow): VarietySummary {
  return parse(
    VarietySummarySchema,
    {
      slug: r.slug,
      varietyName: r.varietyName,
      plant: plantRefOf(r),
      category: { slug: r.categorySlug, name: r.categoryName },
      subcategory: r.subcategorySlug && r.subcategoryName ? { slug: r.subcategorySlug, name: r.subcategoryName } : null,
      series: r.seriesSlug && r.seriesName ? { slug: r.seriesSlug, name: r.seriesName } : null,
      colorSwatch: r.colorSwatch,
      colorFamily: r.colorFamily,
      listingCount: r.listingCount ?? 0,
      sellerCount: r.sellerCount ?? 0,
      inStockCount: r.inStockCount ?? 0,
      lastCheckedAt: r.lastChecked,
      indexable: r.indexable,
      rating: ratingOf(0, null),
    },
    "variety summary",
  );
}

type SellerRow = NonNullable<Awaited<ReturnType<typeof repo.sellerRow>>>;

/** The six sellers.imported_rating_* columns (catalog read and sync rows share these names). */
interface ImportedRatingColumns {
  importedRatingSource: ImportedRating["source"] | null;
  importedRatingPlaceName: string | null;
  importedRatingPlaceId: string | null;
  importedRatingValue: number | null;
  importedRatingCount: number | null;
  importedRatingFetchedAt: string | null;
}

/**
 * Imported third-party aggregate, or null. Kept apart from ratingOf(): it never feeds our rating.
 * A row with a source but missing fields is passed through so the schema fails loudly.
 */
export function importedRatingOf(r: ImportedRatingColumns): ImportedRating | null {
  if (r.importedRatingSource === null) return null;
  return {
    source: r.importedRatingSource,
    placeName: r.importedRatingPlaceName as string,
    placeId: r.importedRatingPlaceId as string,
    rating: r.importedRatingValue as number,
    reviewCount: r.importedRatingCount as number,
    fetchedDate: r.importedRatingFetchedAt as string,
  };
}

type ReviewSourceRows = Awaited<ReturnType<typeof repo.sellerReviewSourceRows>>;
type ReviewQuoteRows = Awaited<ReturnType<typeof repo.sellerReviewQuoteRows>>;
type GoogleCacheRows = Awaited<ReturnType<typeof repo.sellerGoogleReviewCacheRows>>;

/**
 * The "What buyers say" honest rule, as constants (migration 0025; feasibility report
 * 2026-12-23 §4): a source's quotes render only when its normalized score clears
 * QUOTE_MIN_NORMALIZED (Google 3.4/5; Watchdog 68% positive); at most
 * MAX_QUOTES_PER_SELLER quotes render per seller across all sources; scores are never
 * blended — each source row stands alone with its own link + checked date.
 */
export const QUOTE_MIN_NORMALIZED = 0.68;
export const MAX_QUOTES_PER_SELLER = 3;

/** Threshold check with float slack: 3.4/5 is 0.67999… in IEEE754 but IS the threshold. */
function clearsQuoteThreshold(normalized: number): boolean {
  return normalized + 1e-9 >= QUOTE_MIN_NORMALIZED;
}
/** Google's no-warehousing rule: cached review text renders only while this fresh. */
export const GOOGLE_CACHE_MAX_AGE_MS = 30 * 86_400_000;

/** The place's Google Maps page from its stored place id (numeric CID or ChIJ id). */
function googlePlaceUrl(placeId: string): string {
  return /^\d+$/.test(placeId)
    ? `https://www.google.com/maps?cid=${placeId}`
    : `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(placeId)}`;
}

/**
 * Assemble the seller's "What buyers say" panel payload, or null when the seller has no
 * review sources at all (the page then renders no panel). The Google row derives from
 * the imported-rating columns (their single store); DavesGarden/BBB rows come from
 * seller_review_sources. Quotes are attached ONLY from sources clearing the threshold —
 * Google's from the ≤30-day refresh cache, Watchdog's from the curated records — and
 * the per-seller cap applies across sources in panel order (Google first).
 */
export function buyerReviewsOf(
  imported: ImportedRating | null,
  sourceRows: ReviewSourceRows,
  quoteRows: ReviewQuoteRows,
  googleCacheRows: GoogleCacheRows,
  now: Date = new Date(),
): BuyerReviews | null {
  const sources: BuyerReviews["sources"] = [];
  const quotes: ReviewQuote[] = [];
  const dgRow = sourceRows.find((r) => r.source === "DavesGarden");
  const bbbRow = sourceRows.find((r) => r.source === "BBB");

  if (imported) {
    sources.push({
      source: "Google",
      score: imported.rating,
      scoreScale: "stars5",
      reviewCount: imported.reviewCount,
      positiveCount: null,
      neutralCount: null,
      negativeCount: null,
      sourceUrl: googlePlaceUrl(imported.placeId),
      checkedDate: imported.fetchedDate,
    });
    if (clearsQuoteThreshold(imported.rating / 5)) {
      for (const c of googleCacheRows) {
        if (quotes.length >= MAX_QUOTES_PER_SELLER) break;
        if (now.getTime() - Date.parse(c.fetchedAt) > GOOGLE_CACHE_MAX_AGE_MS) continue;
        quotes.push({
          source: "Google",
          text: c.text,
          author: c.authorName,
          authorPhotoUrl: c.authorPhotoUrl,
          rating: c.rating,
          ratingWord: null,
          reviewDate: c.publishTime.slice(0, 10),
          linkUrl: c.googleMapsUri,
        });
      }
    }
  }

  if (dgRow) {
    sources.push({
      source: "DavesGarden",
      score: dgRow.percentPositive,
      scoreScale: "percentPositive",
      reviewCount: dgRow.reviewCount,
      positiveCount: dgRow.positiveCount,
      neutralCount: dgRow.neutralCount,
      negativeCount: dgRow.negativeCount,
      sourceUrl: dgRow.sourceUrl,
      checkedDate: dgRow.checkedDate,
    });
    if (clearsQuoteThreshold((dgRow.percentPositive ?? 0) / 100)) {
      for (const q of quoteRows) {
        if (quotes.length >= MAX_QUOTES_PER_SELLER) break;
        if (q.source !== "DavesGarden") continue;
        quotes.push({
          source: "DavesGarden",
          text: q.excerpt,
          author: q.author,
          authorPhotoUrl: null,
          rating: null,
          ratingWord: q.ratingWord,
          reviewDate: q.reviewDate,
          linkUrl: q.sourceUrl,
        });
      }
    }
  }

  if (bbbRow) {
    sources.push({
      source: "BBB",
      score: null,
      scoreScale: null,
      reviewCount: null,
      positiveCount: null,
      neutralCount: null,
      negativeCount: null,
      sourceUrl: bbbRow.sourceUrl,
      checkedDate: bbbRow.checkedDate,
    });
  }

  if (sources.length === 0) return null;
  return { sources, quotes };
}

function sellerBase(r: SellerRow) {
  return {
    slug: r.slug,
    name: r.name,
    type: r.type,
    location: r.location,
    region: r.region,
    country: r.country,
    homepage: r.homepage,
    ratingCount: r.ratingCount,
    ratingAverage: r.ratingCount > 0 ? r.ratingAverage : null,
    rating: ratingOf(r.ratingCount, r.ratingCount > 0 ? r.ratingAverage : null),
    importedRating: importedRatingOf(r),
    isSmallFarm: r.isSmallFarm,
  };
}

function parseShipsTo(raw: string): string[] {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) && v.every((x) => typeof x === "string") && v.length > 0 ? v : ["unknown"];
  } catch {
    return ["unknown"];
  }
}

function likePattern(query: string): string {
  const lowered = query.replace(/[%_\\]/g, "").toLowerCase();
  return [...lowered].length >= 3 ? `%${lowered}%` : `${lowered}%`;
}

interface SearchOptions {
  limit?: number;
  types?: SearchType[];
  /** When set, the search is logged to search_events with this client label. */
  logClient?: string | null;
  /** Only crops / series / varieties whose crop has this season class (sellers are unaffected). */
  season?: SeasonClass;
  /** Only crops / series / varieties whose crop has ANY of these sowing methods (sellers are unaffected). */
  methods?: SowingMethod[];
  /** Only crops / series / varieties whose crop is in ANY of these life-cycle buckets (sellers are unaffected). */
  lifeCycle?: LifeCycleParam[];
  /** Only varieties of these colour families (variety-level: crops, series and sellers are unaffected). */
  colorFamily?: string[];
}

/** The /search page's result cap (also the browse-search payload's): 50 varieties, 5 per other group. */
const SEARCH_BROWSE_LIMIT = 50;

/** Crop / series / seller search rows → SearchResult (shared by search and browseSearch). */
type PlantSearchRow = Awaited<ReturnType<typeof repo.searchPlantRows>>[number];
type SeriesSearchRow = Awaited<ReturnType<typeof repo.searchSeriesRows>>[number];
type SellerSearchRow = Awaited<ReturnType<typeof repo.searchSellerRows>>[number];

function cropSearchResult(p: PlantSearchRow): SearchResult {
  return {
    type: "crop",
    slug: p.slug,
    title: proseCommonName(p.commonName),
    subtitle: p.latinName ? `${p.latinName} · crop` : "crop",
    href: `/crop/${p.slug}`,
    matchedAlias: null,
  };
}

function cropSearchResults(rows: PlantSearchRow[]): SearchResult[] {
  return rows.map(cropSearchResult);
}

function seriesSearchResult(s: SeriesSearchRow): SearchResult {
  return {
    type: "series",
    slug: s.slug,
    title: `${s.name} series`,
    subtitle: `${proseCommonName(s.commonName)} · series`,
    href: `/series/${s.slug}`,
    matchedAlias: null,
  };
}

function seriesSearchResults(rows: SeriesSearchRow[]): SearchResult[] {
  return rows.map(seriesSearchResult);
}

function sellerSearchResult(s: SellerSearchRow): SearchResult {
  return {
    type: "seller",
    slug: s.slug,
    title: s.name,
    subtitle: s.location ? `${s.location} · seller` : "seller",
    href: `/seller/${s.slug}`,
    matchedAlias: null,
  };
}

function sellerSearchResults(rows: SellerSearchRow[]): SearchResult[] {
  return rows.map(sellerSearchResult);
}

/**
 * One name against the lowered query (§5.3.2): exact (1); a prefix of the name or of a word
 * of it (2 — the varieties' tier-1 test: `starts`/`wordStarts` in lib/repositories/fts.ts);
 * anything else that matches (3).
 */
function nameMatchClass(name: string, loweredQuery: string): 1 | 2 | 3 {
  const n = name.toLowerCase();
  if (n === loweredQuery) return 1;
  if (n.startsWith(loweredQuery) || n.split(/\s+/).some((w) => w.startsWith(loweredQuery))) return 2;
  return 3;
}

/** The best class over a row's names (a crop matches through its common or its Latin name). */
function bestNameMatchClass(names: (string | null)[], loweredQuery: string): 1 | 2 | 3 {
  let best: 1 | 2 | 3 = 3;
  for (const name of names) {
    if (name === null) continue;
    const c = nameMatchClass(name, loweredQuery);
    if (c < best) best = c;
  }
  return best;
}

/**
 * The autocomplete's combined list (§5.3.2): match class first, type second. Varieties carry
 * their FTS tier (exact → prefix → full text, tier + 1 = class); crops, series and sellers
 * classify by the same test on their names. Within a class, varieties first (keeping their
 * tier order and has-listings tiebreak), then crops, series, sellers, each alphabetical —
 * the sort is stable, so every group's incoming order survives. The grouped layout does NOT
 * change: this governs the flat `results` list only.
 */
function rankAutocompleteResults(
  query: string,
  varietyEntries: { result: SearchResult; tier: VarietyMatch["tier"] }[],
  plantRows: PlantSearchRow[],
  seriesRows: SeriesSearchRow[],
  sellerRows: SellerSearchRow[],
): SearchResult[] {
  const q = query.toLowerCase();
  const classed: { result: SearchResult; cls: 1 | 2 | 3; type: number }[] = [
    ...varietyEntries.map((e) => ({ result: e.result, cls: ((e.tier + 1) as 1 | 2 | 3), type: 0 })),
    ...plantRows.map((p) => ({ result: cropSearchResult(p), cls: bestNameMatchClass([p.commonName, p.latinName], q), type: 1 })),
    ...seriesRows.map((s) => ({ result: seriesSearchResult(s), cls: bestNameMatchClass([s.name], q), type: 2 })),
    ...sellerRows.map((s) => ({ result: sellerSearchResult(s), cls: bestNameMatchClass([s.name], q), type: 3 })),
  ];
  classed.sort((a, b) => a.cls - b.cls || a.type - b.type);
  return classed.map((c) => c.result);
}

/**
 * Count-query totals → BrowseCounts. The matrix shape is validated by the schema parse (a
 * missing or extra option fails loudly); the sellers on-count is looked up strictly — a
 * missing "true" option is a matrix defect, never a silent 0.
 */
function assembleBrowseCounts(queries: BrowseCountQuery[], totals: number[]): BrowseCounts {
  const byGroup = new Map<string, { all: number; options: Record<string, number> }>();
  for (const [i, q] of queries.entries()) {
    const g = byGroup.get(q.group) ?? { all: 0, options: {} };
    if (q.option === null) g.all = totals[i] ?? 0;
    else g.options[q.option] = totals[i] ?? 0;
    byGroup.set(q.group, g);
  }
  const g = (name: string) => byGroup.get(name) ?? { all: 0, options: {} };
  const sellers = g("smallFarm");
  const on = sellers.options["true"];
  if (on === undefined) throw new Error("browse counts: small-farm on-count missing from the count matrix");
  return parse(
    BrowseCountsSchema,
    {
      season: g("season"),
      method: g("method"),
      lifeCycle: g("lifeCycle"),
      hue: g("hue"),
      smallFarm: { all: sellers.all, on },
    },
    "browse counts",
  );
}

/**
 * The /variety counts matrix, consolidated (B-1 latency fix): the unit-pinned
 * browseCountQueries matrix still defines every cell's filter set, but a group's option
 * cells are answered by ONE grouped query over the group's All set instead of one plain
 * total per chip — 10 queries instead of 26 (the per-count life-cycle DISTINCT fan-out
 * drops with them). Grouped sums partition the same FROM/WHERE the plain totals scan, so
 * the numbers are identical by construction; the browse-counts integration suite pins them.
 */
async function browseVarietyCounts(db: Db, filters: BrowseFilterState): Promise<BrowseCounts> {
  const queries = browseCountQueries(filters);
  const filtersOf = (group: BrowseFilterGroup, option: string | null): VarietyFilters => {
    const q = queries.find((x) => x.group === group && x.option === option);
    if (!q) throw new Error(`browse counts: ${group}:${option ?? "all"} missing from the count matrix`);
    return q.filters;
  };
  const [
    seasonAll,
    seasonCells,
    methodAll,
    methodCells,
    lifeAll,
    lifeCells,
    hueAll,
    hueCells,
    smallAll,
    smallOn,
  ] = await Promise.all([
    repo.countVarietyRows(db, filtersOf("season", null)),
    repo.countVarietySeasonCells(db, filtersOf("season", null)),
    repo.countVarietyRows(db, filtersOf("method", null)),
    repo.countVarietyMethodCells(db, filtersOf("method", null)),
    repo.countVarietyRows(db, filtersOf("lifeCycle", null)),
    repo.countVarietyLifeCycleCells(db, filtersOf("lifeCycle", null)),
    repo.countVarietyRows(db, filtersOf("hue", null)),
    repo.countVarietyHueCells(db, filtersOf("hue", null)),
    repo.countVarietyRows(db, filtersOf("smallFarm", null)),
    repo.countVarietyRows(db, filtersOf("smallFarm", "true")),
  ]);
  const allOf: Record<BrowseFilterGroup, number> = {
    season: seasonAll,
    method: methodAll,
    lifeCycle: lifeAll,
    hue: hueAll,
    smallFarm: smallAll,
  };
  const totals = queries.map((q) => {
    if (q.option === null) return allOf[q.group];
    switch (q.group) {
      case "season":
        return seasonCells.get(SEASON_PARAMS[q.option as SeasonParam]) ?? 0;
      case "method":
        return methodCells[q.option as MethodParam];
      case "lifeCycle": {
        const bucket = q.option as LifeCycleParam;
        let n = 0;
        for (const [stored, c] of lifeCells) if (lifeCycleMatches(stored, [bucket])) n += c;
        return n;
      }
      case "hue": {
        // Toggle semantics (PB-2), summed: the count if the family left/joined the current
        // set — the column is single-valued per variety, so a non-empty set's total is its
        // member cells' sum. Exactly the sets toggleHue builds for the plain-count form;
        // the toggle to the EMPTY set clears the group, so it reads the All cell.
        const set = new Set(filters.hue);
        const f = q.option as ColorFamily;
        if (set.has(f)) set.delete(f);
        else set.add(f);
        if (set.size === 0) return hueAll;
        let n = 0;
        for (const g of set) n += hueCells.get(g) ?? 0;
        return n;
      }
      case "smallFarm":
        return smallOn;
    }
  });
  return assembleBrowseCounts(queries, totals);
}

/**
 * Count-query totals → BrowseCounts for a surface rendering a subset of the groups
 * (Tranche 3.1b). Queried groups stay strict (a missing cell is a matrix defect, never a
 * silent 0); groups the surface does not render carry their honest All — the result total,
 * since the group is always cleared — and fail-closed 0 options. No chip reads those
 * cells; if one ever did, the 0 renders and stays operable per the zero-count rule.
 */
function assemblePartialBrowseCounts(queries: BrowseCountState[], totals: number[], total: number): BrowseCounts {
  const queried = new Set(queries.map((q) => q.group));
  const cells = new Map<string, number>();
  queries.forEach((q, i) => {
    const t = totals[i];
    if (t === undefined) throw new Error(`browse counts: missing total for ${q.group}:${q.option ?? "all"}`);
    cells.set(`${q.group}:${q.option ?? "all"}`, t);
  });
  const cell = (group: BrowseFilterGroup, option: string | null): number => {
    const hit = cells.get(`${group}:${option ?? "all"}`);
    if (hit !== undefined) return hit;
    if (queried.has(group)) throw new Error(`browse counts: ${group}:${option ?? "all"} missing from the count matrix`);
    return option === null ? total : 0;
  };
  const group = (name: BrowseFilterGroup) => ({
    all: cell(name, null),
    options: Object.fromEntries(
      BROWSE_OPTIONS[name].options.filter((o) => o.value !== null).map((o) => [o.value, cell(name, o.value)]),
    ),
  });
  return parse(
    BrowseCountsSchema,
    {
      season: group("season"),
      method: group("method"),
      lifeCycle: group("lifeCycle"),
      hue: group("hue"),
      smallFarm: { all: cell("smallFarm", null), on: cell("smallFarm", "true") },
    },
    "browse counts",
  );
}

/**
 * Crop-detail count-query totals → CropDetailCounts (Tranche 3.1b-2). Every queried cell is
 * strict (a missing cell is a matrix defect, never a silent 0); the hue/series option keys
 * are the matrix's own rendered options, so the counts and the chips share one option list.
 * Zero counts are kept: a 0-count option renders its 0 and stays operable.
 */
function assembleCropDetailCounts(queries: CropCountState[], totals: number[]): CropDetailCounts {
  const cells = new Map<string, number>();
  queries.forEach((q, i) => {
    const t = totals[i];
    if (t === undefined) throw new Error(`crop-detail counts: missing total for ${q.group}:${q.option ?? "all"}`);
    cells.set(`${q.group}:${q.option ?? "all"}`, t);
  });
  const cell = (group: CropCountState["group"], option: string | null): number => {
    const hit = cells.get(`${group}:${option ?? "all"}`);
    if (hit === undefined) throw new Error(`crop-detail counts: ${group}:${option ?? "all"} missing from the count matrix`);
    return hit;
  };
  const options = (group: CropCountState["group"]): Record<string, number> =>
    Object.fromEntries(queries.filter((q) => q.group === group && q.option !== null).map((q) => [q.option, cell(group, q.option)]));
  return parse(
    CropDetailCountsSchema,
    {
      sellers: { all: cell("sellers", null), has: cell("sellers", "true"), none: cell("sellers", "false") },
      hue: { all: cell("hue", null), options: options("hue") },
      series: { all: cell("series", null), options: options("series") },
    },
    "crop-detail counts",
  );
}

export function createCatalogService(db: Db) {
  /**
   * Variety summaries without media. Used directly only where list media is never shown: search
   * (maps to SearchResult) and getVariety (fetches its own media). Everything else uses summaries().
   */
  async function baseSummaries(filters: VarietyFilters, sort: VarietyBrowseSort, page: Page): Promise<Paged<VarietySummary> & { ids: number[]; plantIds: number[] }> {
    const { rows, total } = await repo.listVarietySummaryRows(db, filters, sort, page);
    return { items: rows.map(summaryFrom), ids: rows.map((r) => r.id), plantIds: rows.map((r) => r.plantId), total };
  }

  /** List items: the page's summaries plus each variety's media and its crop's media (two batched media queries — no N+1). */
  async function summaries(filters: VarietyFilters, sort: VarietyBrowseSort, page: Page): Promise<Paged<VarietyListItem> & { ids: number[] }> {
    const { items, ids, plantIds, total } = await baseSummaries(filters, sort, page);
    const [mediaByVariety, mediaByPlant] = await Promise.all([
      repo.listMediaForVarieties(db, ids),
      repo.listMediaForPlants(db, plantIds),
    ]);
    return {
      items: items.map((v, i) =>
        parse(
          VarietyListItemSchema,
          {
            ...v,
            media: (mediaByVariety.get(ids[i]!) ?? []).map(toMedia),
            cropMedia: (mediaByPlant.get(plantIds[i]!) ?? []).map(toMedia),
          },
          "variety list item",
        ),
      ),
      ids,
      total,
    };
  }

  async function listings(q: ListingQuery): Promise<PublicListing[]> {
    const rows = await repo.publicListingRows(db, q);
    const packets = groupPackets(await repo.packetRows(db, rows.map((l) => l.id)));
    // Seller-listing artwork: the varieties' own plates + their crops' plates, two batched
    // queries (chunked at 50 ids, like packets) — no N+1. Absent from the map = [] when none.
    const mediaByVariety = await repo.listMediaForVarieties(db, rows.map((l) => l.varietyId));
    const mediaByPlant = await repo.listMediaForPlants(db, rows.map((l) => l.plantId));
    return rows.map((l) =>
      mapListing(
        l,
        packets.get(l.id) ?? [],
        (mediaByVariety.get(l.varietyId) ?? []).map(toMedia),
        (mediaByPlant.get(l.plantId) ?? []).map(toMedia),
      ),
    );
  }

  async function cropListItem(
    p: Awaited<ReturnType<typeof repo.listPlantRows>>["rows"][number],
    mediaRows: repo.MediaRow[],
  ): Promise<CropListItem> {
    return parse(
      CropListItemSchema,
      {
        ...plantRefOf({ ...p, plantSlug: p.slug }),
        rolePrimary: p.rolePrimary,
        roleSecondary: p.roleSecondary,
        category: { slug: p.categorySlug, name: p.categoryName },
        varietyCount: p.coverage.varieties,
        varietiesWithSellers: p.coverage.withSellers,
        lastUpdated: p.coverage.lastUpdated,
        media: mediaRows.map(toMedia),
      },
      "crop",
    );
  }

  /** Crop windows with media (one batched media query) — shared by listCrops and browseCrops. */
  async function cropListItems(page: Page, opts: PlantListFilters = {}): Promise<Paged<CropListItem>> {
    const { rows, total } = await repo.listPlantRows(db, page, {
      season: opts.season,
      methods: opts.methods,
      lifeCycle: opts.lifeCycle,
    });
    const mediaByPlant = await repo.listMediaForPlants(db, rows.map((r) => r.id));
    return { items: await Promise.all(rows.map((r) => cropListItem(r, mediaByPlant.get(r.id) ?? []))), total };
  }

  /**
   * FTS variety matches → filtered, ranked variety results (shared by search and
   * browseSearch): exact → prefix → full text, has-listings first on ties. matchCount is the
   * untruncated ranked length (the logged search total's variety slice); entries is the
   * rendered group, capped at lim, each carrying its FTS tier for the autocomplete's
   * match-class ranking (§5.3.2 — the grouped layout reads only the results).
   */
  async function varietySearchResults(
    matches: VarietyMatch[],
    filters: VarietyFilters,
    lim: number,
  ): Promise<{ entries: { result: SearchResult; tier: VarietyMatch["tier"] }[]; matchCount: number }> {
    if (!matches.length) return { entries: [], matchCount: 0 };
    const found = await baseSummaries(
      { ...filters, ids: matches.map((m) => m.varietyId) },
      "name",
      { offset: 0, limit: matches.length },
    );
    const byId = new Map(found.ids.map((id, i) => [id, found.items[i]!]));
    const ranked = matches
      .map((m, order) => ({ m, order, v: byId.get(m.varietyId) }))
      .filter((x): x is { m: VarietyMatch; order: number; v: VarietySummary } => Boolean(x.v))
      .sort((a, b) => a.m.tier - b.m.tier || Number(b.v.listingCount > 0) - Number(a.v.listingCount > 0) || a.order - b.order);
    const entries: { result: SearchResult; tier: VarietyMatch["tier"] }[] = ranked.slice(0, lim).map(({ m, v }) => ({
      result: {
        type: "variety",
        slug: v.slug,
        title: v.varietyName,
        subtitle: `${proseCommonName(v.plant.commonName)} · ${v.sellerCount === 0 ? "no seller listing yet" : `${v.sellerCount} seller${v.sellerCount === 1 ? "" : "s"}`}`,
        href: `/variety/${v.slug}`,
        matchedAlias: m.matchedAlias,
      },
      tier: m.tier,
    }));
    return { entries, matchCount: ranked.length };
  }

  /**
   * US states with at least one visible seller, alphabetical by name, with counts. Drives the
   * /seller?state= chips and decides which /state/{slug} pages exist. Regions that are not a
   * US state code (or non-US sellers) are left out.
   */
  async function sellerStates(): Promise<SellerState[]> {
    const rows = await repo.sellerRegionCountRows(db);
    const out: SellerState[] = [];
    for (const r of rows) {
      const st = r.country === "US" ? stateByCode(r.region) : null;
      if (st && r.region === st.code) out.push(parse(SellerStateSchema, { ...st, sellerCount: r.n }, "seller state"));
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }

  return {
    async listVarieties(opts: { filters?: VarietyFilters; sort?: VarietyBrowseSort; page: Page }): Promise<Paged<VarietyListItem>> {
      const { items, total } = await summaries(opts.filters ?? {}, opts.sort ?? "name", opts.page);
      return { items, total };
    },

    /**
     * The /variety browse payload (Tranche 3.1a): the page of results plus the per-option
     * counts describing them, from the same query behind the results. The server page and
     * GET /api/browse/varieties share this — first paint and every in-place update consume
     * the identical contract. The order follows the state's ?sort= (resting Name A–Z, PB-1);
     * the counts matrix is order-independent, so it never changes with the sort.
     */
    async browseVarieties(opts: { filters: BrowseFilterState; page: Page }): Promise<BrowseVarietiesPayload> {
      const vf = varietyFiltersFromBrowse(opts.filters);
      const [{ items, total }, counts] = await Promise.all([
        summaries(vf, BROWSE_SORT_REPO[opts.filters.sort], opts.page),
        browseVarietyCounts(db, opts.filters),
      ]);
      return parse(
        BrowseVarietiesPayloadSchema,
        {
          items,
          total,
          page: Math.floor(opts.page.offset / opts.page.limit) + 1,
          pages: totalPages(total, opts.page.limit),
          counts,
        },
        "browse varieties payload",
      );
    },

    async getVariety(slug: string): Promise<VarietyDetail | null> {
      const row = await repo.varietyDetailRow(db, slug);
      if (!row) return null;
      const [{ tags, aliases }, ls, s, mediaRows] = await Promise.all([
        repo.varietyTagsAndAliases(db, row.id),
        listings({ varietyId: row.id }),
        baseSummaries({ ids: [row.id] }, "name", { offset: 0, limit: 1 }),
        repo.listMediaForVariety(db, row.id),
      ]);
      const summary = s.items[0];
      if (!summary) return null;
      const detail: VarietyDetail = {
        ...summary,
        plant: {
          ...plantRefOf(row),
          description: row.plantDescription,
          sowingNotes: row.plantSowingNotes,
        },
        description: row.description,
        templateDescription: templateDescription({
          varietyName: row.varietyName,
          commonName: row.commonName,
          latinName: row.latinName,
          sellerCount: sellerCounts(ls).sellers,
        }),
        answer: answerSentence(row.varietyName, ls),
        sowingNotes: row.sowingNotes,
        heightCm: row.heightCm,
        facts: {
          color_family: row.colorFamily,
          pollination: row.pollination,
          // One sourced height is both ends of the range; null means unknown.
          height_cm: { min: row.heightCm, max: row.heightCm },
          days_to_bloom: { min: row.daysToBloomMin, max: row.daysToBloomMax },
        },
        tags,
        aliases,
        protection: row.protection,
        protectionNote: row.protectionNote,
        contentLevel: row.contentLevel,
        updatedAt: row.updatedAt,
        listings: ls,
        media: mediaRows.map(toMedia),
      };
      return parse(VarietyDetailSchema, detail, "variety detail");
    },

    /** Surviving slug for a merged variety (pages 308 to it). */
    mergedVarietyTarget: (slug: string) => repo.mergedVarietyTarget(db, slug),

    async varietyListings(slug: string, q: Pick<ListingQuery, "availability" | "shipsTo" | "smallFarmOnly"> = {}): Promise<PublicListing[] | null> {
      const row = await repo.varietyDetailRow(db, slug);
      if (!row) return null;
      return listings({ varietyId: row.id, ...q });
    },

    /**
     * Variety list items keyed by variety id (the wishlist detail read: resolved survivors need
     * the existing summary shape with media for the list page's plate rail). Ids that resolve
     * to no active variety are absent. One batched summaries fetch — never per-id queries.
     */
    async summariesByIds(ids: number[]): Promise<Map<number, VarietyListItem>> {
      const out = new Map<number, VarietyListItem>();
      const distinct = [...new Set(ids)];
      if (distinct.length === 0) return out;
      const { items, ids: found } = await summaries({ ids: distinct }, "name", { offset: 0, limit: distinct.length });
      items.forEach((item, i) => out.set(found[i]!, item));
      return out;
    },

    /**
     * Published listings keyed by variety slug, each group in the shipped in-stock-first order
     * (the wishlist detail read; the public shape carries the slug, not the numeric id). One
     * batched rows fetch per ≤ 50-id chunk plus the shared packets/media loaders — never
     * per-variety queries. Varieties with no visible listings are absent from the map.
     */
    async listingsByVarietyIds(ids: number[]): Promise<Map<string, PublicListing[]>> {
      const out = new Map<string, PublicListing[]>();
      const distinct = [...new Set(ids)];
      if (distinct.length === 0) return out;
      for (let i = 0; i < distinct.length; i += 50) {
        for (const l of await listings({ varietyIds: distinct.slice(i, i + 50) })) {
          const group = out.get(l.variety.slug);
          if (group) group.push(l);
          else out.set(l.variety.slug, [l]);
        }
      }
      return out;
    },

    async listSellers(page: Page, filters: repo.SellerFilters = {}): Promise<Paged<SellerListItem>> {
      const { rows, total } = await repo.listSellerRows(db, page, filters);
      const items = rows.map((r) =>
        parse(SellerListItemSchema, { ...sellerBase(r), varietyCount: r.varietyCount ?? 0 }, "seller list item"),
      );
      return { items, total };
    },

    listSellerStates: sellerStates,

    /**
     * The seller browse result (Tranche 3.1b-2): the sellers window plus the per-option
     * counts describing it and the rendered cloud options. The /seller server page (first
     * paint) and GET /api/browse/sellers share this — first paint and every in-place update
     * consume the identical contract. The counts are the cloud's own numbers (the All-states
     * total plus each state chip's seller count, from the same sellerStates() the cloud
     * renders), so the chips and the payload can never disagree.
     */
    async browseSellers(opts: { state: SellerBrowseState; page: Page }): Promise<BrowseSellersResult> {
      const states = await sellerStates();
      const { rows, total } = await repo.listSellerRows(db, opts.page, opts.state.state ? { region: [opts.state.state] } : {});
      const items = rows.map((r) =>
        parse(SellerListItemSchema, { ...sellerBase(r), varietyCount: r.varietyCount ?? 0 }, "seller list item"),
      );
      return {
        items,
        total,
        page: Math.floor(opts.page.offset / opts.page.limit) + 1,
        pages: totalPages(total, opts.page.limit),
        counts: parse(
          SellerBrowseCountsSchema,
          {
            all: states.reduce((n, s) => n + s.sellerCount, 0),
            options: Object.fromEntries(states.map((s) => [s.code, s.sellerCount])),
          },
          "seller browse counts",
        ),
        states,
      };
    },

    async getSeller(slug: string): Promise<SellerDetail | null> {
      const r = await repo.sellerRow(db, slug);
      if (!r) return null;
      const [ls, locRows, reviewSourceRows, reviewQuoteRows, googleCacheRows] = await Promise.all([
        listings({ sellerId: r.id }),
        repo.sellerLocationRows(db, r.id),
        repo.sellerReviewSourceRows(db, r.id),
        repo.sellerReviewQuoteRows(db, r.id),
        repo.sellerGoogleReviewCacheRows(db, r.id),
      ]);
      const detail: SellerDetail = {
        ...sellerBase(r),
        description: r.description,
        orderingNotes: r.orderingNotes,
        varietyCount: r.varietyCount ?? 0,
        updatedAt: r.updatedAt,
        claimStatus: r.claimStatus,
        shipsTo: parseShipsTo(r.shipsTo),
        isSiteOwner: r.isSiteOwner,
        listings: ls,
        customerServicePhone: r.customerServicePhone,
        customerServiceEmail: r.customerServiceEmail,
        locations: locRows.map((l) => parse(SellerLocationSchema, l, "seller location")),
        buyerReviews: buyerReviewsOf(importedRatingOf(r), reviewSourceRows, reviewQuoteRows, googleCacheRows),
      };
      return parse(SellerDetailSchema, detail, "seller detail");
    },

    /** "ok" (visible), "gone" (removed at the seller's request → 410), or "missing" (→ 404). */
    async sellerStatus(slug: string): Promise<"ok" | "gone" | "missing"> {
      const e = await repo.sellerEligibility(db, slug);
      if (!e) return "missing";
      // The visibleSeller predicate, decided in code from the 1-row lookup above (D1
      // read-overage fix, 2026-12-10) — identical outcomes to the old sellerRow check.
      const visible = e.eligibility === "approved" && e.status === "active" && e.listingPolicy !== "removed" && e.deletedAt === null;
      if (e.eligibility === "removed_by_request" || e.listingPolicy === "removed") return "gone";
      return visible ? "ok" : "missing";
    },

    /**
     * The variety-status lookup (GET /api/internal/variety-status/[slug]): "active" for a
     * live row, "merged" with the live survivor's slug, or "unknown" for everything else
     * (absent, soft-deleted, draft/discontinued, or merged onto a non-live target). The
     * exact ApiVarietyStatus classification the converted app validates — a merged answer
     * without a valid target would 500 its lookup, so unresolvable merges are unknown.
     */
    async varietyStatus(slug: string): Promise<{ status: "active" | "merged" | "unknown"; mergedInto: string | null }> {
      const unknown = { status: "unknown", mergedInto: null } as const;
      const row = await repo.varietyStatusRow(db, slug);
      if (!row) return unknown;
      if (row.deletedAt !== null) return unknown;
      if (row.status === "active") return { status: "active", mergedInto: null };
      if (row.status === "merged") {
        const target = await repo.mergedVarietyTarget(db, slug);
        if (!target) return unknown;
        return { status: "merged", mergedInto: target };
      }
      return unknown;
    },

    async sellerListings(slug: string, q: Pick<ListingQuery, "availability" | "plant"> = {}): Promise<PublicListing[] | null> {
      // Id-only lookup (D1 read-overage fix, 2026-12-10): the listings query needs the
      // seller id, never the full sellerRow with its variety count.
      const sellerId = await repo.visibleSellerId(db, slug);
      if (sellerId === null) return null;
      return listings({ sellerId, ...q });
    },

    async listCategories(): Promise<Category[]> {
      const rows = await repo.categoryRows(db);
      return rows.map((c) => parse(CategorySchema, c, "category"));
    },

    async getCategory(slug: string, page: Page): Promise<{ category: CategoryDetail; total: number } | null> {
      const [c] = await repo.categoryRows(db, slug);
      if (!c) return null;
      const { items, total } = await summaries({ category: slug }, "name", page);
      return { category: parse(CategoryDetailSchema, { ...c, varieties: items }, "category detail"), total };
    },

    async listCrops(page: Page, opts: PlantListFilters = {}): Promise<Paged<CropListItem>> {
      return cropListItems(page, opts);
    },

    /**
     * Every live crop's slug + common name (seller-as-shop: the shop Crop group's global
     * vocabulary for ?crop= parsing and remover labels). One small query, no counts.
     */
    cropCatalog: (): Promise<{ slug: string; commonName: string }[]> => repo.plantSlugNameRows(db),

    /**
     * The crop browse payload (Tranche 3.1b): the crop window plus the per-option counts
     * describing them, from the same query behind the results. The home page and the /crop
     * index (first paint) and GET /api/browse/crops share this — first paint and every
     * in-place update consume the identical contract. Resting order is Name A–Z, the whole
     * catalog on one window (no sort control on the crop surfaces — §5.2.1, a decision).
     */
    async browseCrops(opts: { filters: BrowseFilterState; page: Page }): Promise<BrowseCropsPayload> {
      const queries = browseCountStates(opts.filters, ["season", "method"], "single");
      const [{ items, total }, totals] = await Promise.all([
        cropListItems(opts.page, cropFiltersFromBrowse(opts.filters)),
        Promise.all(queries.map((q) => repo.countPlantRows(db, cropFiltersFromBrowse(q.state)))),
      ]);
      return parse(
        BrowseCropsPayloadSchema,
        {
          items,
          total,
          page: Math.floor(opts.page.offset / opts.page.limit) + 1,
          pages: totalPages(total, opts.page.limit),
          counts: assemblePartialBrowseCounts(queries, totals, total),
        },
        "browse crops payload",
      );
    },

    async getCrop(
      slug: string,
      opts: { page: Page; filters?: Pick<VarietyFilters, "colorFamily" | "series" | "hasListings">; sort?: VarietyBrowseSort },
    ): Promise<{ crop: CropDetail; total: number; colorFamilies: string[] } | null> {
      const p = await repo.plantRow(db, slug);
      if (!p) return null;
      const [s, seriesRows, colorFamilies, mediaRows] = await Promise.all([
        summaries({ ...opts.filters, plant: [slug] }, opts.sort ?? "name", opts.page),
        repo.seriesForPlant(db, p.id),
        repo.colorFamiliesForPlant(db, slug),
        repo.listMediaForPlant(db, p.id),
      ]);
      const crop: CropDetail = {
        ...(await cropListItem(p, mediaRows)),
        description: p.description,
        sowingNotes: p.sowingNotes,
        life_cycle: p.lifeCycle,
        hardiness: p.hardiness,
        grower_guide: growerGuideOf(p.growerGuide),
        series: seriesRows,
        varieties: s.items,
      };
      return { crop: parse(CropDetailSchema, crop, "crop detail"), total: s.total, colorFamilies };
    },

    /**
     * The crop-detail browse result (Tranche 3.1b-2): the crop page's crop (its varieties
     * window is the page's items) plus the per-option counts describing them, each counted
     * by the same total query behind the results, so counts and results can never disagree.
     * The crop-detail server page (first paint) and GET /api/browse/crops/[slug] share this
     * — first paint and every in-place update consume the identical contract. The order
     * follows the state's ?sort= (resting Name A–Z, PB-1); the counts matrix is
     * order-independent, so it never changes with the sort.
     */
    async browseCrop(slug: string, opts: { state: CropDetailFilterState; page: Page }): Promise<BrowseCropResult | null> {
      const p = await repo.plantRow(db, slug);
      if (!p) return null;
      const [s, seriesRows, colorFamilies, mediaRows] = await Promise.all([
        summaries({ ...cropVarietyFiltersFromState(opts.state), plant: [slug] }, BROWSE_SORT_REPO[opts.state.sort], opts.page),
        repo.seriesForPlant(db, p.id),
        repo.colorFamiliesForPlant(db, slug),
        repo.listMediaForPlant(db, p.id),
      ]);
      const queries = cropCountStates(opts.state, {
        hues: cropHuesForFamilies(colorFamilies),
        series: seriesRows.map((r) => r.slug),
      });
      const totals = await Promise.all(
        queries.map((q) => repo.countVarietyRows(db, { ...cropVarietyFiltersFromState(q.state), plant: [slug] })),
      );
      const crop: CropDetail = {
        ...(await cropListItem(p, mediaRows)),
        description: p.description,
        sowingNotes: p.sowingNotes,
        life_cycle: p.lifeCycle,
        hardiness: p.hardiness,
        grower_guide: growerGuideOf(p.growerGuide),
        series: seriesRows,
        varieties: s.items,
      };
      return {
        crop: parse(CropDetailSchema, crop, "crop detail"),
        total: s.total,
        colorFamilies,
        page: Math.floor(opts.page.offset / opts.page.limit) + 1,
        pages: totalPages(s.total, opts.page.limit),
        counts: assembleCropDetailCounts(queries, totals),
      };
    },

    async getSeries(slug: string): Promise<SeriesDetail | null> {
      const r = await repo.seriesRow(db, slug);
      if (!r) return null;
      const { items } = await summaries({ series: [slug] }, "name", { offset: 0, limit: 100 });
      return parse(
        SeriesDetailSchema,
        {
          slug: r.slug,
          name: r.name,
          crop: plantRefOf(r),
          varietyCount: items.length,
          varietiesWithSellers: items.filter((v) => v.listingCount > 0).length,
          varieties: items,
        },
        "series detail",
      );
    },

    async coverage(): Promise<CoverageItem[]> {
      const rows = await repo.coverageRows(db);
      return rows.map((r) =>
        parse(
          CoverageItemSchema,
          {
            crop: { slug: r.slug, name: r.commonName },
            varieties: r.coverage.varieties,
            varieties_with_sellers: r.coverage.withSellers,
            last_updated: r.coverage.lastUpdated,
          },
          "coverage",
        ),
      );
    },

    async recent(opts: { plant?: string[]; since?: string; limit: number }): Promise<RecentItem[]> {
      const events = await repo.recentEventRows(db, opts);
      const byId = new Map((await listings({ ids: [...new Set(events.map((e) => e.listingId))] })).map((l) => [l.id, l]));
      return events
        .filter((e) => byId.has(e.listingId))
        .map((e) => parse(RecentItemSchema, { event: e.event, at: e.at, listing: byId.get(e.listingId) }, "recent item"));
    },

    /**
     * Search (R12). Any query of ≥ 2 characters searches; varieties rank exact → prefix → full
     * text with has-listings first on ties. The flat `results` list (autocomplete) ranks by
     * match class first, type second (§5.3.2). Logs one search_events row when `logClient` is set.
     */
    async search(q: string, opts: SearchOptions = {}): Promise<SearchResponse> {
      const query = normaliseQuery(q);
      const lim = Math.max(1, Math.min(opts.limit ?? 10, 50));
      const types = new Set<SearchType>(opts.types?.length ? opts.types : ["variety", "series", "crop", "seller"]);
      const empty = { query, results: [], varieties: [], series: [], crops: [], sellers: [] };
      if ([...query.replace(/[%_\\]/g, "")].length < MIN_QUERY_CHARS) {
        if (opts.logClient && query) await logSearch(query, 0, opts.logClient);
        return parse(SearchResponseSchema, empty, "search");
      }
      const pattern = likePattern(query);
      const plantFilters: PlantFilters = { season: opts.season, methods: opts.methods, lifeCycle: opts.lifeCycle };
      const [plantRows, seriesRows, matches, sellerRows] = await Promise.all([
        types.has("crop") ? repo.searchPlantRows(db, pattern, Math.min(5, lim), plantFilters) : Promise.resolve([]),
        types.has("series") ? repo.searchSeriesRows(db, pattern, Math.min(5, lim), plantFilters) : Promise.resolve([]),
        types.has("variety") ? searchVarieties(db, query, { limit: 100 }) : Promise.resolve([] as VarietyMatch[]),
        types.has("seller") ? repo.searchSellerRows(db, pattern, Math.min(5, lim)) : Promise.resolve([]),
      ]);
      const vr = await varietySearchResults(
        matches,
        {
          season: opts.season ? [opts.season] : undefined,
          methods: opts.methods,
          lifeCycle: opts.lifeCycle,
          colorFamily: opts.colorFamily,
        },
        lim,
      );
      const varieties = vr.entries.map((e) => e.result);
      const crops = cropSearchResults(plantRows);
      const series = seriesSearchResults(seriesRows);
      const sellers = sellerSearchResults(sellerRows);
      const results = rankAutocompleteResults(query, vr.entries, plantRows, seriesRows, sellerRows).slice(0, lim);
      const total = vr.matchCount + crops.length + series.length + sellers.length;
      if (opts.logClient) await logSearch(query, total, opts.logClient);
      return parse(SearchResponseSchema, { query, results, varieties, series, crops, sellers }, "search");
    },

    /**
     * The /search browse payload (Tranche 3.1b): the grouped results for the query under the
     * active filters, the grouped total, and the per-option counts describing it. The FTS
     * matches compute once, then filter per count state; sellers never filter (constant
     * across the matrix); hue moves only the variety slice (variety-level); season, method
     * and life cycle move varieties, crops and series (plant-level). The /search page and
     * GET /api/browse/search share this. Logs one search_events row when `logClient` is
     * set — the /search page view sets it (client `web/search-page`), so the page view is
     * logged exactly once; the browse endpoint never sets it — refinements are silent,
     * like every in-place change.
     */
    async browseSearch(q: string, opts: { filters: BrowseFilterState; logClient?: string | null }): Promise<BrowseSearchPayload> {
      const query = normaliseQuery(q);
      const lim = SEARCH_BROWSE_LIMIT;
      if ([...query.replace(/[%_\\]/g, "")].length < MIN_QUERY_CHARS) {
        if (opts.logClient && query) await logSearch(query, 0, opts.logClient);
        return parse(
          BrowseSearchPayloadSchema,
          {
            crops: [],
            series: [],
            varieties: [],
            sellers: [],
            total: 0,
            page: 1,
            pages: 1,
            counts: assemblePartialBrowseCounts([], [], 0),
          },
          "browse search payload",
        );
      }
      const pattern = likePattern(query);
      const matches = await searchVarieties(db, query, { limit: 100 });
      const sellers = sellerSearchResults(await repo.searchSellerRows(db, pattern, Math.min(5, lim)));
      // The plant/series LIKE scans depend only on the plant-level filters
      // (season/method/lifeCycle via cropFiltersFromBrowse) — never on hue.
      // The count matrix below walks ~25 states, but the hue states and the
      // groups' "All" states repeat the same plant filters, so memoize the
      // scan pair per distinct filter signature within this call
      // (performance Slice 3: the un-memoized fan-out re-ran both LIKE
      // scans for every count state).
      const scanCache = new Map<string, Promise<{ plantRows: PlantSearchRow[]; seriesRows: SeriesSearchRow[] }>>();
      const scansFor = (s: BrowseFilterState) => {
        const pf = cropFiltersFromBrowse(s);
        const key = JSON.stringify(pf);
        let hit = scanCache.get(key);
        if (!hit) {
          hit = Promise.all([
            repo.searchPlantRows(db, pattern, Math.min(5, lim), pf),
            repo.searchSeriesRows(db, pattern, Math.min(5, lim), pf),
          ]).then(([plantRows, seriesRows]) => ({ plantRows, seriesRows }));
          scanCache.set(key, hit);
        }
        return hit;
      };
      const groupsFor = async (s: BrowseFilterState) => {
        const [{ plantRows, seriesRows }, vr] = await Promise.all([
          scansFor(s),
          varietySearchResults(matches, varietyFiltersFromBrowse(s), lim),
        ]);
        const crops = cropSearchResults(plantRows);
        const series = seriesSearchResults(seriesRows);
        const varieties = vr.entries.map((e) => e.result);
        return { crops, series, varieties, total: crops.length + series.length + varieties.length + sellers.length };
      };
      const countQueries = browseCountStates(opts.filters, ["season", "method", "lifeCycle", "hue"], "single");
      const [main, totals] = await Promise.all([
        groupsFor(opts.filters),
        Promise.all(countQueries.map((c) => groupsFor(c.state).then((g) => g.total))),
      ]);
      if (opts.logClient) await logSearch(query, main.total, opts.logClient);
      return parse(
        BrowseSearchPayloadSchema,
        {
          crops: main.crops,
          series: main.series,
          varieties: main.varieties,
          sellers,
          total: main.total,
          page: 1,
          pages: 1,
          counts: assemblePartialBrowseCounts(countQueries, totals, main.total),
        },
        "browse search payload",
      );
    },

    /**
     * Did-you-mean (§5.3.4): the /search zero-results state's single near-match suggestion —
     * the closest variety/crop name sharing the query's first letter (edit distance ≤ 2, a
     * transposition counting as 1), ties to the name with sellers, then alphabetical. Null
     * when nothing qualifies. Called only when the result set is empty (the page gates it);
     * never consulted by the autocomplete.
     */
    async suggestCorrection(q: string): Promise<{ name: string; href: string } | null> {
      const query = normaliseQuery(q);
      if (!query) return null;
      const first = [...query.toLowerCase()][0]!;
      const name = pickDidYouMean(query, await repo.varietyCropNamesByLetter(db, first));
      return name === null ? null : { name, href: `/search?q=${encodeURIComponent(name)}` };
    },

    async catalogVersion(siteUrl: string): Promise<CatalogVersion> {
      const p = await latestPublish(db);
      return parse(
        CatalogVersionSchema,
        p
          ? {
              version: p.version,
              publishedAt: p.publishedAt,
              snapshotUrl: p.snapshotKey ? `${siteUrl}/api/v1/catalog/snapshot/${p.version}.sqlite` : null,
            }
          : { version: 0, publishedAt: null, snapshotUrl: null },
        "catalog version",
      );
    },

    catalogSeq: () => catalogSeq(db),
    counts: () => repo.catalogCounts(db),
    sitemapEntries: async () => ({
      varieties: await repo.indexableVarietyRows(db),
      sellers: await repo.allSellerSlugs(db),
      states: (await sellerStates()).map((st) => ({ slug: st.slug })),
      crops: await repo.allPlantSlugs(db),
      series: await repo.allSeriesSlugs(db),
    }),
  };

  async function logSearch(query: string, resultCount: number, client: string) {
    try {
      await insertSearchEvent(db, {
        at: new Date().toISOString(),
        queryNormalized: foldText(query).slice(0, 100),
        resultCount,
        client: client.slice(0, 60),
      });
    } catch (err) {
      // Logging must never break search.
      console.error("search_events insert failed", err);
    }
  }
}

export type CatalogService = ReturnType<typeof createCatalogService>;
