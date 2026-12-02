/**
 * Internal: is a variety live ("active"), merged onto a survivor ("merged"), or unknown
 * ("unknown": absent, soft-deleted, draft/discontinued, or merged onto a non-live target)?
 * Called by the converted app (via its internalBase = the API origin) so /variety/{slug}
 * can 404 unknown slugs and 301 merged ones instead of 500ing on the lookup. Sibling of
 * /api/internal/seller-status/[slug]: always 200, a lookup, not a fetch. Not part of the
 * public API.
 */
import { getServices } from "@/lib/services/context";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await ctx.params;
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Content-Type": "application/json" };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) return new Response('{"status":"unknown","merged_into":null}', { headers });
  const { catalog } = await getServices();
  const v = await catalog.varietyStatus(slug);
  return new Response(JSON.stringify({ status: v.status, merged_into: v.mergedInto }), { headers });
}
