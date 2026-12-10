/**
 * Purge-by-URL for the og edge cache (O3, Dustin 2026-12-10). When a seller is
 * revalidated/changed/removed, the revalidation path (/api/revalidate + the shared
 * write-route helper) ALSO purges the seller's page + API URLs from Cloudflare's edge
 * via the purge_cache API — the 24h edge entries from lib/edge-cache.ts would otherwise
 * serve stale HTML/API for a full day after a seller change.
 *
 * Auth is the existing Worker secret CF_CACHE_PURGE_TOKEN (account token "Seeds seller
 * cache purge": Zone > Cache Purge on the hues.flowers zone only), read from the Worker
 * env at runtime (RuntimeEnv.cachePurgeToken) — never hardcoded. A missing/blank token
 * quietly no-ops (local/preview/tests run without it). Every failure path logs and
 * resolves — a purge failure must never fail the revalidation request.
 *
 * Time-boxed og code: re-homes to seeds-hues-app at OG-retirement Phase 2.
 */

const SELLER_SLUG = "[a-z0-9]+(?:-[a-z0-9]+)*";
const SELLER_TAG_RE = new RegExp(`^seller:(${SELLER_SLUG})$`);
const SELLER_PAGE_RE = new RegExp(`^/seller/(${SELLER_SLUG})$`);
const SELLER_API_RE = new RegExp(`^/api/v1/sellers/(${SELLER_SLUG})$`);

/** The og host whose edge entries are purged (og Worker only — never the app Worker). */
export const OG_CACHE_HOST = "https://og.seeds.hues.flowers";
/** The hues.flowers zone (a public identifier, not a secret). */
export const CF_HUES_FLOWERS_ZONE_ID = "0e2fd06883e26d0de9308ed684443ebc";
export const CF_PURGE_URL = `https://api.cloudflare.com/client/v4/zones/${CF_HUES_FLOWERS_ZONE_ID}/purge_cache`;

/**
 * The two edge-cached URLs for a seller (lib/edge-cache.ts caches exactly these shapes;
 * the unit suite pins purge files === edgeCacheKey outputs so a purge provably evicts
 * the entries the wrapper reads).
 */
export function sellerPurgeUrls(slug: string): string[] {
  return [`${OG_CACHE_HOST}/seller/${slug}`, `${OG_CACHE_HOST}/api/v1/sellers/${slug}`];
}

/** Seller slugs named by `seller:{slug}` revalidation tags (anything else ignored). */
export function sellerSlugsFromTags(tags: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const t of tags) {
    const m = SELLER_TAG_RE.exec(t);
    if (m) out.add(m[1]!);
  }
  return [...out];
}

/**
 * Seller slugs named by revalidated site paths (/seller/{slug} + /api/v1/sellers/{slug},
 * exact lowercase slugs only — the shapes the edge cache stores; the seller index,
 * query strings and anything else never match and are ignored).
 */
export function sellerSlugsFromPaths(paths: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const p of paths) {
    const m = SELLER_PAGE_RE.exec(p) ?? SELLER_API_RE.exec(p);
    if (m) out.add(m[1]!);
  }
  return [...out];
}

/** The fetch surface the purge call needs (global fetch satisfies it; tests stub it). */
export interface PurgeFetchInit {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}
export type PurgeFetch = (url: string, init?: PurgeFetchInit) => Promise<{ ok: boolean; status: number }>;

export interface PurgeOpts {
  /** RuntimeEnv.cachePurgeToken — null/blank quietly no-ops. */
  token: string | null | undefined;
  slugs: Iterable<string>;
  /** Sealed for tests (mock the api.cloudflare.com call); default is global fetch. */
  fetchFn?: PurgeFetch;
}

/**
 * Purge every given seller's page + API URLs. Resolves to the purged file list —
 * [] when there was nothing to do (no token, no slugs) or when the purge failed
 * (logged via console.error, never thrown).
 */
export async function purgeSellerCache({ token, slugs, fetchFn = fetch }: PurgeOpts): Promise<string[]> {
  const files = [...new Set(slugs)].filter((s) => SELLER_TAG_RE.test(`seller:${s}`)).flatMap(sellerPurgeUrls);
  if (files.length === 0) return [];
  if (!token || token.trim() === "") return [];
  try {
    const res = await fetchFn(CF_PURGE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ files }),
    });
    if (!res.ok) {
      console.error(`cache purge failed: purge_cache answered ${res.status} for ${files.length} file(s)`);
      return [];
    }
    return files;
  } catch (err) {
    console.error("cache purge failed", err instanceof Error ? err.message : err);
    return [];
  }
}
