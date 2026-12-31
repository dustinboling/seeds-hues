import { render } from "vike/abort";
import type { PageContextServer } from "vike/types";
import { getCatalogApi, getDataCache } from "../../../src/data/load";
import { resolveRoleRoute } from "../../../src/server/shop-route";
import { roleHead } from "./head";

// https://vike.dev/data — the role hub's request-time read: the slug must
// be one of the floral roles (anything else is a true 404), and the
// matched crop set comes from the shared cached crop list. The server
// passes its ONE catalog client + data cache via pageContextInit so the
// revalidate purge reaches the cache these hooks read; the process
// singletons are the fallback (prerender builds never render this route).
export async function data(pageContext: PageContextServer) {
  const api = pageContext.catalogApi ?? getCatalogApi();
  const cache = pageContext.dataCache ?? getDataCache();
  const resolved = await resolveRoleRoute(api, cache, { slug: pageContext.routeParams.slug ?? "" });
  if (resolved.kind === "notFound") throw render(404);
  const { role, cropCount, varietyCount } = resolved.data;
  return { hub: resolved.data, documentTitle: roleHead({ role, cropCount, varietyCount }).title };
}

export type Data = Awaited<ReturnType<typeof data>>;
