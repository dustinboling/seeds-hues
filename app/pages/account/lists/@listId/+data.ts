import type { PageContextServer } from "vike/types";
import { turnstileSiteKey } from "../../../../src/data/load";

// https://vike.dev/data — the list-page shell read: the Turnstile site
// key for the signed-out frame plus the route's list id (validated to a
// numeric id by the page; anything else renders not-found without
// fetching). No session read server-side; the client resolves it.
export async function data(pageContext: PageContextServer): Promise<{ siteKey: string | null; listId: string }> {
  return { siteKey: turnstileSiteKey(pageContext), listId: pageContext.routeParams.listId ?? "" };
}

export type Data = Awaited<ReturnType<typeof data>>;
