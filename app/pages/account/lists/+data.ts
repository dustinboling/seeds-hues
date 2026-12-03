import type { PageContextServer } from "vike/types";
import { turnstileSiteKey } from "../../../src/data/load";

// https://vike.dev/data — the /account/lists shell read: the Turnstile
// site key for the signed-out frame. No session read server-side (the
// app never renders another user's state into shared HTML); the client
// resolves the session itself.
export async function data(pageContext: PageContextServer): Promise<{ siteKey: string | null }> {
  return { siteKey: turnstileSiteKey(pageContext) };
}

export type Data = Awaited<ReturnType<typeof data>>;
