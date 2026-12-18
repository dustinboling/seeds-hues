/**
 * The browse/search routes' request-time decisions: strict ?page= parsing
 * (true 404s), forgiving filter parsing, the cached browse/search reads,
 * and the range check. The Vike +data hooks are thin throws over these
 * (render(404) for unknowns); the unit suite drives them directly against
 * the fake catalog and the HTTP suite proves the wire behavior.
 *
 * Static redirects NEVER live here: ?page=1, plural legacy paths, and
 * legacy ?v=/?s= slugs throw from +onBeforeRoute (redirects.ts) before
 * routing — so these resolvers treat ?page=1 as page 1 and never see a
 * legacy slug.
 */
import type { CatalogApi } from "../data/api";
import type { DataCache } from "../data/cache";
import {
  getCatalogApi,
  getDataCache,
  loadHomeData,
  loadSearchResults,
  loadSellerBrowse,
  loadSellerStates,
  loadVarietyBrowse,
  type HomeData,
  type SearchBrowseData,
  type SellerBrowseData,
  type VarietyBrowseData,
} from "../data/load";
import { parseSearchQueryParam, readBrowseFilters, readBrowseFiltersForGroups } from "../lib/browse";
import { pageInRange, parsePageParam, type RawParam } from "../lib/paging";
import { readSellerBrowseFilters } from "../lib/seller-browse";

/** A live query string as a page-query-shaped record (repeats stay arrays — first wins, v2's rule). */
function searchToParams(search: string): Record<string, string | string[] | undefined> {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const out: Record<string, string | string[] | undefined> = {};
  for (const key of new Set(q.keys())) {
    const all = q.getAll(key);
    out[key] = all.length > 1 ? all : (all[0] as string | undefined);
  }
  return out;
}

export type VarietyBrowseResult = { kind: "ok"; data: VarietyBrowseData } | { kind: "notFound" };

export async function resolveVarietyBrowse(
  api: CatalogApi = getCatalogApi(),
  cache: DataCache = getDataCache(),
  request: { search: string },
): Promise<VarietyBrowseResult> {
  const sp: Record<string, RawParam> = searchToParams(request.search);
  const page = parsePageParam(sp.page);
  if (page === null) return { kind: "notFound" };
  const data = await loadVarietyBrowse(readBrowseFilters(sp, "multi"), page, api, cache);
  if (!pageInRange(page, data.total)) return { kind: "notFound" };
  return { kind: "ok", data };
}

export type SellerBrowseResult = { kind: "ok"; data: SellerBrowseData } | { kind: "notFound" };

export async function resolveSellerBrowse(
  api: CatalogApi = getCatalogApi(),
  cache: DataCache = getDataCache(),
  request: { search: string },
): Promise<SellerBrowseResult> {
  const sp: Record<string, RawParam> = searchToParams(request.search);
  const page = parsePageParam(sp.page);
  if (page === null) return { kind: "notFound" };
  // The states list parses ?state= (unknown codes read as All states —
  // forgiving, never a 404) AND renders the cloud; one cached read serves both.
  const states = await loadSellerStates(api, cache);
  const data = await loadSellerBrowse(readSellerBrowseFilters(sp, states), page, api, cache);
  if (!pageInRange(page, data.total)) return { kind: "notFound" };
  return { kind: "ok", data };
}

/** Display words for the notice strip's arrived filter(s). */
const LEGACY_SEASON_LABELS = { cool: "Cool season", warm: "Warm season" } as const;
const LEGACY_METHOD_LABELS = { direct: "Direct sow", trays: "Start indoors" } as const;

/**
 * The home read: counts, coverage, recent events, and the crop list, plus
 * the two no-fetch derivations — the legacy-filter notice (null unless the
 * raw query yields a known season and/or method value) and the no-seller
 * count. Home never 404s (no page param; unknown filter values are
 * ignored, never errors).
 */
export async function resolveHomeBrowse(
  api: CatalogApi = getCatalogApi(),
  cache: DataCache = getDataCache(),
  request: { search: string },
): Promise<HomeData> {
  const sp: Record<string, RawParam> = searchToParams(request.search);
  // The notice parses season + method only — every other group stays
  // unread, so a hand-crafted ?color_family= never produces a notice,
  // exactly as the old home surface parsed.
  const filters = readBrowseFiltersForGroups(sp, ["season", "method"], "single");
  const { counts, coverage, recent, crops } = await loadHomeData(api, cache);
  const withSellers = coverage.reduce((n, c) => n + c.varieties_with_sellers, 0);
  const labels = [
    filters.season ? LEGACY_SEASON_LABELS[filters.season] : null,
    filters.method ? LEGACY_METHOD_LABELS[filters.method] : null,
  ].filter((label) => label !== null);
  const params = new URLSearchParams();
  if (filters.season) params.set("season", filters.season);
  if (filters.method) params.set("method", filters.method);
  return {
    counts,
    coverage,
    recent,
    crops,
    legacyFilterNotice: labels.length === 0 ? null : { filterNames: labels.join(" and "), href: `/variety?${params}` },
    noSellerCount: counts.varieties - withSellers,
  };
}

/** Search never 404s: an empty result set is a 200 with the zero-results state. */
export type SearchBrowseResult = { kind: "ok"; data: SearchBrowseData } | { kind: "empty"; q: ""; filters: SearchBrowseData["state"] };

export async function resolveSearch(
  api: CatalogApi = getCatalogApi(),
  cache: DataCache = getDataCache(),
  request: { search: string },
): Promise<SearchBrowseResult> {
  const sp: Record<string, RawParam> = searchToParams(request.search);
  const q = parseSearchQueryParam(sp.q);
  // /search stays single-select hue with four groups; the sort holds at rest.
  const filters = readBrowseFiltersForGroups(sp, ["season", "method", "lifeCycle", "hue"], "single");
  if (!q) return { kind: "empty", q: "", filters };
  const data = await loadSearchResults(q, filters, api, cache);
  return { kind: "ok", data };
}
