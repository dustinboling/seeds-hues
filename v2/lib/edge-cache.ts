/**
 * Edge cache for seller lookups (D1 read-overage fix, 2026-12-10): the og Worker caches
 * GET /seller/{slug} and GET /api/v1/sellers/{slug} in caches.default for 24h, so repeat
 * crawls never reach D1. Only 200 responses without set-cookie are stored; every other
 * status, conditional request, non-GET method and non-page query string bypasses.
 *
 * Pure helpers (edgeCacheKey / isCacheableResponse / toStorableResponse) plus the
 * withEdgeCache wrapper worker.ts applies around the OpenNext fetch handler. Request and
 * response types are minimal structural interfaces so the same code serves the Worker's
 * Cloudflare types and the DOM types everywhere else.
 */

/** 24h edge TTL (Dustin's decision, 2026-12-10). */
export const EDGE_CACHE_TTL_SECONDS = 86400;
export const EDGE_CACHE_CONTROL = "public, max-age=86400";

const SELLER_PAGE_RE = /^\/seller\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SELLER_API_RE = /^\/api\/v1\/sellers\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The headers surface caching needs (DOM and Workers headers both satisfy it). */
export interface EdgeHeaders {
  get(name: string): string | null;
  has(name: string): boolean;
  forEach(callback: (value: string, key: string) => void): void;
}

/** The request surface the cache key needs (DOM and Workers requests both satisfy it). */
export interface EdgeRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: EdgeHeaders;
}

/** The response surface caching needs (DOM and Workers responses both satisfy it). */
export interface EdgeResponse {
  readonly status: number;
  readonly statusText: string;
  readonly headers: EdgeHeaders;
  readonly body: unknown;
  clone(): EdgeResponse;
}

/** The caches.default surface withEdgeCache needs (a Map-backed fake in tests). */
export interface EdgeCacheLike<R extends EdgeResponse = EdgeResponse> {
  match(key: string): Promise<R | undefined>;
  put(key: string, res: R): Promise<void>;
}

/**
 * The cache key for a request, or null when it must bypass the cache: non-GET methods,
 * paths outside the two seller shapes, conditional requests (If-None-Match revalidates
 * at origin, preserving the API's ETag/304 behaviour), repeated ?page=, and any query
 * parameter besides a single page.
 */
export function edgeCacheKey(req: EdgeRequest): string | null {
  if (req.method !== "GET") return null;
  const url = new URL(req.url);
  if (!SELLER_PAGE_RE.test(url.pathname) && !SELLER_API_RE.test(url.pathname)) return null;
  if (req.headers.get("if-none-match") !== null) return null;
  const keys = [...url.searchParams.keys()];
  if (keys.some((k) => k !== "page")) return null;
  const pages = url.searchParams.getAll("page");
  if (pages.length > 1) return null;
  if (pages.length === 1) return `${url.origin}${url.pathname}?page=${encodeURIComponent(pages[0]!)}`;
  return `${url.origin}${url.pathname}`;
}

/** 200 responses without set-cookie only — never 404/410/errors, never 304s. */
export function isCacheableResponse(res: Pick<EdgeResponse, "status" | "headers">): boolean {
  if (res.status !== 200) return false;
  return !res.headers.has("set-cookie");
}

/**
 * The storable copy: identical headers plus the 24h Cache-Control. Every origin header
 * (ETag, X-Robots-Tag, content type, …) survives caching untouched. Built with the
 * ambient Response constructor — the Worker runtime's own in production — so the cast
 * back to R is exactly what the environment constructs.
 */
export function toStorableResponse<R extends EdgeResponse>(res: R): R {
  const headers = new Headers();
  res.headers.forEach((value, key) => headers.append(key, value));
  headers.set("Cache-Control", EDGE_CACHE_CONTROL);
  return new Response(res.body as BodyInit | null, { status: res.status, statusText: res.statusText, headers }) as unknown as R;
}

/**
 * Serve a cacheable GET from the edge cache when present; otherwise run origin, store
 * the response when cacheable, and return it. The put goes through waitUntil when the
 * caller passes it (the Worker), else it is awaited (tests).
 */
export async function withEdgeCache<R extends EdgeResponse>(
  req: EdgeRequest,
  origin: (req: EdgeRequest) => Promise<R>,
  opts: { cache: EdgeCacheLike<R>; waitUntil?: (p: Promise<unknown>) => void },
): Promise<R> {
  const key = edgeCacheKey(req);
  if (key === null) return origin(req);
  const hit = await opts.cache.match(key);
  if (hit) return hit;
  const res = await origin(req);
  if (!isCacheableResponse(res)) return res;
  const storable = toStorableResponse(res);
  const stored = opts.cache.put(key, storable.clone() as R);
  if (opts.waitUntil) opts.waitUntil(stored);
  else await stored;
  return storable;
}
