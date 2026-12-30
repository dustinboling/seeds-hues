import type { PageContextServer } from "vike/types";
import { adminMeForPage } from "../../../src/server/admin-page";

// https://vike.dev/data — the no-access read: the signed-in account's own
// name and email. The privileged and bare-visit redirects are the server's
// 303 gate (serve.ts), not here.
export async function data(pageContext: PageContextServer): Promise<{ name: string; email: string }> {
  const me = await adminMeForPage(pageContext);
  return { name: me.user?.name ?? "", email: me.user?.email ?? "" };
}

export type Data = Awaited<ReturnType<typeof data>>;
