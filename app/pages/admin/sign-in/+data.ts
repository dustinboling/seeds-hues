import type { PageContextServer } from "vike/types";
import { safeAdminNext } from "../../../src/lib/admin/auth";

// https://vike.dev/data — the sign-in landing's read: the safe return
// path. An admin's skip to it is the server's 303 gate, not here.
export async function data(pageContext: PageContextServer): Promise<{ next: string }> {
  const search = new URLSearchParams(pageContext.urlParsed.searchOriginal ?? "");
  return { next: safeAdminNext(search.get("next")) ?? "/admin" };
}

export type Data = Awaited<ReturnType<typeof data>>;
