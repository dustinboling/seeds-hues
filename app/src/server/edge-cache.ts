import { CROP_FINDER_PARAMS } from "../lib/crop-finder";

/**
 * The in-memory edge mock's keying, shared by the Node harness
 * (server/serve.ts) and the Worker entry (server/worker.ts) — one
 * implementation so the two can never disagree on what caches under
 * which key. Only 200s are stored; redirects and errors bypass.
 */
export interface EdgeEntry {
  status: number;
  headers: [string, string][];
  body: string;
  /** When the entry was stored (epoch ms); storeEdge sets it. */
  storedAt?: number;
}

/**
 * How long, and how many, rendered pages one isolate keeps. Without an age limit a page stayed
 * for the isolate's whole life, so a removed seller could outlast every other cache; without a
 * size limit every distinct filter URL a crawler invents is held in memory (128 MB at most).
 */
export const EDGE_ENTRY_MAX_AGE_MS = 10 * 60 * 1000;
export const EDGE_MAX_ENTRIES = 200;

/** The stored page for a key, or undefined when there is none or it is too old (then dropped). */
export function readEdge(edge: Map<string, EdgeEntry>, key: string, now = Date.now()): EdgeEntry | undefined {
  const entry = edge.get(key);
  if (entry?.storedAt !== undefined && now - entry.storedAt >= EDGE_ENTRY_MAX_AGE_MS) {
    edge.delete(key);
    return undefined;
  }
  return entry;
}

/** Store a page, dropping the oldest ones once the isolate holds its limit. */
export function storeEdge(edge: Map<string, EdgeEntry>, key: string, entry: EdgeEntry, now = Date.now()): void {
  edge.delete(key);
  while (edge.size >= EDGE_MAX_ENTRIES) {
    const oldest = edge.keys().next().value;
    if (oldest === undefined) break;
    edge.delete(oldest);
  }
  edge.set(key, { ...entry, storedAt: now });
}

/**
 * Edge key for a variety URL: the pathname plus the variant marker when the
 * forgiving parse is on (?small_farm=true exactly once). All other query
 * strings are ignored — the route renders identically without them.
 */
export function edgeKey(pathname: string, search: string): string {
  const values = new URLSearchParams(search).getAll("small_farm");
  const variant = values.length === 1 && values[0] === "true";
  return variant ? `${pathname}?small_farm=true` : pathname;
}

/** Single-segment shop/hub detail paths (the browse indexes stay uncached, Slice 4's rule). */
export const DETAIL_PATTERN = /^\/(?:seller|crop|series|state)\/[^/]+$/;

/**
 * Client-navigation data requests (Vike's `.pageContext.json`: the JSON the
 * client router fetches on every in-place navigation) bypass the edge mock
 * entirely — never served, never stored. They vary by the FULL query string
 * (every filter/sort/page combination is its own data), so the variety
 * detail key — which deliberately ignores every query but ?small_farm=true
 * — would serve one filter's data as another's (Quinn F2: the unfiltered
 * /variety data warmed by tab-bar navigation answered the later
 * ?color_family=white tap with the unfiltered total). The browse indexes'
 * HTML already stays uncached (Slice 4's rule); their data stays uncached
 * with it — and the revalidate purge keys on page paths, so a stored JSON
 * entry could never be purged with its page anyway. Freshness comes from
 * the data cache underneath, which the revalidate hook purges by key.
 */
export function isPageContextJsonPath(pathname: string): boolean {
  return pathname.endsWith(".pageContext.json");
}

/**
 * Quinn F1 (the homepage is the first prerendered surface to gain
 * query-driven data): requests that must bypass the static prerender and
 * reach the renderer INSTEAD of the static asset, in both serving entries
 * (server/serve.ts and server/worker-handler.ts — one implementation so
 * the two can never disagree). Asset matching ignores the query string,
 * so without this the resting index.html / index.pageContext.json would
 * answer every filtered homepage request and the filter layer would be
 * inert end-to-end.
 *
 * Three cases, and only these: a homepage request (`/` or `/index.html`)
 * carrying a `season` or `method` parameter (any value — parsing stays
 * forgiving downstream), a crop-index request (`/crop` or
 * `/crop/index.html`) carrying a `sort` parameter or any crop-finder
 * parameter (any value — the Latin and filtered views render server-side;
 * without this the resting Common prerender would answer them and the
 * no-JS floor would be inert), and any
 * `.pageContext.json` request carrying a query string (the data varies
 * by the full query — the same principle the edge-cache bypass above
 * applies via isPageContextJsonPath, extended to the asset step).
 * Everything else keeps today's behavior: the unparameterized homepage,
 * crop index, and pageContext still serve the prerendered asset, and no
 * other route's asset behavior changes.
 */
export function shouldBypassStaticAsset(pathname: string, search: string): boolean {
  if (isPageContextJsonPath(pathname) && search.length > 0) return true;
  if (pathname === "/" || pathname === "/index.html") {
    const params = new URLSearchParams(search);
    if (params.has("season") || params.has("method")) return true;
  }
  if (pathname === "/crop" || pathname === "/crop/index.html") {
    const params = new URLSearchParams(search);
    if (params.has("sort") || CROP_FINDER_PARAMS.some((key) => params.has(key))) return true;
  }
  return false;
}

/**
 * Edge key for a shop/hub URL: the pathname plus the FULL query string.
 * Every filtered, searched, sorted, and paged view keys separately from
 * the clean page (and from each other), so a variant can never serve as
 * the clean page — at the cost of one entry per distinct URL.
 */
export function detailKey(pathname: string, search: string): string {
  return search ? `${pathname}${search}` : pathname;
}

/**
 * Drop an edge entry and every variant keyed under its pathname (a page's
 * filtered/paged views purge with the page itself).
 */
export function purgeEdge(edge: Map<string, EdgeEntry>, path: string): void {
  edge.delete(path);
  for (const key of [...edge.keys()]) {
    if (key.startsWith(`${path}?`)) edge.delete(key);
  }
}
