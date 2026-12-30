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

/** When the copy was stored (epoch ms); internal, never sent on. */
const STORED_AT_HEADER = "X-Edge-Stored-At";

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

/** The copy that goes into the cache: the storable copy stamped with the time it was stored. */
function toStampedResponse<R extends EdgeResponse>(res: R, now: number): R {
  const headers = new Headers();
  res.headers.forEach((value, key) => headers.append(key, value));
  headers.set(STORED_AT_HEADER, String(now));
  return new Response(res.body as BodyInit | null, { status: res.status, statusText: res.statusText, headers }) as unknown as R;
}

/**
 * A hit, sent on with only the time it has left. The caches in front of this Worker start their
 * own count from the Cache-Control they receive, so passing on a full 24h from a 23-hour-old copy
 * would keep a removed seller up for close to two days. This keeps the whole chain to 24h.
 */
function fromStampedResponse<R extends EdgeResponse>(res: R, now: number): R {
  const stored = Number(res.headers.get(STORED_AT_HEADER) ?? NaN);
  const age = Number.isFinite(stored) ? Math.max(0, Math.floor((now - stored) / 1000)) : 0;
  const headers = new Headers();
  res.headers.forEach((value, key) => headers.append(key, value));
  headers.delete(STORED_AT_HEADER);
  headers.delete("Age");
  headers.set("Cache-Control", `public, max-age=${Math.max(0, EDGE_CACHE_TTL_SECONDS - age)}`);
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
  opts: { cache: EdgeCacheLike<R>; waitUntil?: (p: Promise<unknown>) => void; now?: () => number },
): Promise<R> {
  const key = edgeCacheKey(req);
  if (key === null) return origin(req);
  const hit = await opts.cache.match(key);
  const now = opts.now ?? Date.now;
  if (hit) return fromStampedResponse(hit, now());
  const res = await origin(req);
  if (!isCacheableResponse(res)) return res;
  const storable = toStorableResponse(res);
  const stored = opts.cache.put(key, toStampedResponse(storable.clone() as R, now()));
  if (opts.waitUntil) opts.waitUntil(stored);
  else await stored;
  return storable;
}
