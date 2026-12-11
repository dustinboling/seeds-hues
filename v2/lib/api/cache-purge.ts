/**
 * Purge-by-URL for the seller edge cache (O3, Dustin 2026-12-10). When a seller
 * is revalidated/changed/removed, the revalidation path ALSO purges the two
 * edge-cached URLs for that seller (the page and the API read — the exact keys
 * lib/edge-cache.ts stores under) via the Cloudflare purge_cache API, so a
 * change is visible immediately instead of lingering up to the 24h edge TTL.
 *
 * The token is the og Worker secret CF_CACHE_PURGE_TOKEN (Zone > Cache Purge
 * on the hues.flowers zone only), read from the Worker env at runtime — NEVER
 * hardcoded here. Absent secret = quiet no-op (local/preview/tests run without
 * it). Fire-and-forget: a purge failure is logged and never fails revalidation.
 *
 * OG-retirement note: this og-side piece re-homes to seeds-hues-app at Phase 2.
 */

/** The og host whose edge cache holds the seller entries (purge target host). */
export const OG_SITE_URL = "https://og.seeds.hues.flowers";
/** The hues.flowers zone id (public routing identifier, not a secret). */
export const CF_PURGE_ZONE_ID = "0e2fd06883e26d0de9308ed684443ebc";
const CF_PURGE_URL = `https://api.cloudflare.com/client/v4/zones/${CF_PURGE_ZONE_ID}/purge_cache`;

/** The two edge-cached URLs for a seller: page + API read (edgeCacheKey keys). */
export function sellerPurgeUrls(slug: string): string[] {
  return [`${OG_SITE_URL}/seller/${slug}`, `${OG_SITE_URL}/api/v1/sellers/${slug}`];
}

const SELLER_TAG = /^seller:([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const SELLER_PATH = /^\/seller\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

/** Seller slugs needing an edge-cache purge, from revalidation tags + paths. */
export function sellerSlugsForPurge(tags: Iterable<string>, paths: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const t of tags) {
    const m = SELLER_TAG.exec(t);
    if (m) out.add(m[1]!);
  }
  for (const p of paths) {
    const m = SELLER_PATH.exec(p);
    if (m) out.add(m[1]!);
  }
  return [...out];
}

/** The outbound-fetch surface purgeCacheByUrls needs (mocked at this boundary in tests). */
export type PurgeFetch = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number }>;

/**
 * POST {"files":[...]} to the Cloudflare purge_cache API. Returns false (never
 * throws) when the secret is absent, the file list is empty, the API answers
 * non-2xx, or the fetch itself fails — every failure path logs and continues.
 */
export async function purgeCacheByUrls(
  files: string[],
  token: string | null | undefined,
  fetchImpl: PurgeFetch = fetch as unknown as PurgeFetch,
): Promise<boolean> {
  if (!token || files.length === 0) return false;
  try {
    const res = await fetchImpl(CF_PURGE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ files }),
    });
    if (!res.ok) {
      console.error(`cache purge failed: purge_cache answered ${res.status} for ${files.length} file(s)`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("cache purge failed", err instanceof Error ? err.message : err);
    return false;
  }
}

/**
 * Fire-and-forget entry for the revalidation path: purge every given seller's
 * page + API URLs. Returns void — the caller never awaits it, and it never
 * throws or rejects (purgeCacheByUrls swallows every failure by contract).
 */
export function purgeSellerCaches(slugs: Iterable<string>, token: string | null | undefined, fetchImpl?: PurgeFetch): void {
  const files = [...new Set([...slugs].flatMap(sellerPurgeUrls))];
  if (files.length === 0 || !token) return;
  void purgeCacheByUrls(files, token, fetchImpl);
}
