import type { PageContextServer } from "vike/types";
import { parseCropSortMode } from "../../../src/components/crop/cropIndexSort";
import { parseCropFinder } from "../../../src/lib/crop-finder";
import { getCatalogApi, getDataCache, loadCropIndexData } from "../../../src/data/load";

// https://vike.dev/data — the crop list renders from the live API through the
// shared data cache (the "crops" entry, purged by variety/seller/crop tags).
// Prerender runs this at build (no query string: Common mode); on-demand
// renders resolve `?sort=latin` and the finder filters here, so every URL
// serves complete, correct HTML for its view with no client-side correction. The server
// passes its ONE catalog client + data cache via pageContextInit so the
// revalidate purge reaches the cache this hook reads (and so hermetic
// `stub:parity` serving resolves — the process singletons would read the
// literal stub: value from the env and 500); the singletons are the fallback
// for prerender builds, which never set pageContext values.
export async function data(pageContext: PageContextServer) {
  const api = pageContext.catalogApi ?? getCatalogApi();
  const cache = pageContext.dataCache ?? getDataCache();
  const { crops, total } = await loadCropIndexData(api, cache);
  const search = pageContext.urlParsed.searchOriginal ?? "";
  return { crops, total, sort: parseCropSortMode(search), finder: parseCropFinder(search) };
}

export type Data = Awaited<ReturnType<typeof data>>;
