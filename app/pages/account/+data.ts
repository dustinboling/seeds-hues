import type { PageContextServer } from "vike/types";
import { getCatalogApi, getDataCache, turnstileSiteKey } from "../../src/data/load";
import { returnVarietySlug, validateReturnTo } from "../../src/components/wishlist/lib";

// https://vike.dev/data — the /account shell read: the Turnstile site
// key, the ?deleted=1 notice flag, and the wishlist return intent
// (?return= + the save flag). No session read server-side (the app never
// renders another user's state into shared HTML); the client resolves
// the session itself.
//
// The return intent is validated to a same-site absolute path; a variety
// return additionally resolves its name for the C-3 named line (an
// unresolvable variety falls back to plain /account — the surface never
// names a variety it cannot prove).
export async function data(pageContext: PageContextServer): Promise<{
  siteKey: string | null;
  deleted: boolean;
  returnTo: string | null;
  returnVarietyName: string | null;
  saveIntent: boolean;
}> {
  const search = new URLSearchParams(pageContext.urlParsed.searchOriginal ?? "");
  const returnTo = validateReturnTo(search.get("return"));
  let returnVarietyName: string | null = null;
  let validReturn = returnTo;
  const slug = returnVarietySlug(returnTo);
  if (returnTo && slug) {
    try {
      const api = pageContext.catalogApi ?? getCatalogApi();
      const cache = pageContext.dataCache ?? getDataCache();
      const detail = await cache.get(`account:return-variety:${slug}`, () => api.getVarietyDetail(slug).then((value) => ({ value, paths: [] as string[] })));
      if (detail) returnVarietyName = detail.varietyName;
      else validReturn = null;
    } catch {
      validReturn = null;
    }
  }
  return {
    siteKey: turnstileSiteKey(pageContext),
    deleted: search.get("deleted") === "1",
    returnTo: validReturn,
    returnVarietyName,
    saveIntent: validReturn !== null && search.get("save") === "1",
  };
}

export type Data = Awaited<ReturnType<typeof data>>;
