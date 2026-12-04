import type { PageContextServer } from "vike/types";
import { parseCropSortMode } from "../../../src/components/crop/cropIndexSort";
import {
  buildStateFlowerMapData,
  STATE_FLOWERS,
  type StateMapGeometry,
} from "../../../src/data/state-flowers";
import { getCatalogApi, getDataCache, loadCropIndexData } from "../../../src/data/load";
import { imageUrl } from "../../../src/lib/images";
import geometry from "../../../src/lib/state-map-geometry.json";

// https://vike.dev/data — the crop list renders from the live API through the
// shared data cache (the "crops" entry, purged by variety/seller/crop tags).
// Prerender runs this at build (no query string: Common mode); on-demand
// renders resolve `?sort=latin` here, so both URLs serve complete,
// correct HTML for their mode with no client-side correction. The server
// passes its ONE catalog client + data cache via pageContextInit so the
// revalidate purge reaches the cache this hook reads (and so hermetic
// `stub:parity` serving resolves — the process singletons would read the
// literal stub: value from the env and 500); the singletons are the fallback
// for prerender builds, which never set pageContext values.
//
// The hero payload joins the same crop list (no extra request) with the
// state-flower mapping + generated geometry — validated (a violation
// throws here: a build failure, never a shipped bad link). Both modes
// serve the identical hero from this same payload.
export async function data(pageContext: PageContextServer) {
  const api = pageContext.catalogApi ?? getCatalogApi();
  const cache = pageContext.dataCache ?? getDataCache();
  const { crops, total } = await loadCropIndexData(api, cache);
  const mapData = buildStateFlowerMapData(
    STATE_FLOWERS,
    crops,
    geometry as unknown as StateMapGeometry,
    imageUrl("/theme/state-flower-map.webp", { width: 1200 }),
  );
  return { crops, total, sort: parseCropSortMode(pageContext.urlParsed.searchOriginal ?? ""), mapData };
}

export type Data = Awaited<ReturnType<typeof data>>;
