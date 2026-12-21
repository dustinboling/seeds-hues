/**
 * Reading a query string into the record shape every filter parser takes
 * (`readBrowseFilters`, `readShopBrowseFilters`, `readCropDetailFilters`, …).
 *
 * Both the server route resolvers (src/server/*-route.ts, which get the
 * request's `?…` string) and the hydrated pages' popstate handlers (which
 * read `location.search`) go through these two helpers, so a URL parses the
 * same way on first load and on Back/Forward.
 *
 * The rules, shared by both helpers:
 * - a leading "?" is tolerated;
 * - a key given once is a string; a key given more than once stays an array
 *   (the parsers then keep the first value — v2's rule);
 * - an absent key reads as undefined.
 */
import type { RawParam } from "./paging";

function parseQuery(search: string): URLSearchParams {
  return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
}

function rawValue(query: URLSearchParams, key: string): RawParam {
  const all = query.getAll(key);
  return all.length > 1 ? all : all[0];
}

/** Every key in the query string, as a page-query-shaped record. */
export function searchToParams(search: string): Record<string, RawParam> {
  const query = parseQuery(search);
  const out: Record<string, RawParam> = {};
  for (const key of new Set(query.keys())) out[key] = rawValue(query, key);
  return out;
}

/**
 * A reader for single keys of the query string. Use it when the caller
 * builds a record of only the keys its parser knows (the popstate mirrors).
 */
export function searchParamReader(search: string): (key: string) => RawParam {
  const query = parseQuery(search);
  return (key) => rawValue(query, key);
}
