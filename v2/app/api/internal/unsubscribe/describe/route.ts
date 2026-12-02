/**
 * Internal: what an unsubscribe link unsubscribes from, without changing anything (Slice 9
 * Phase B). The converted app's /unsubscribe read calls this at the API origin; the app
 * treats ANY non-200 or unparseable answer as the invalid-link state. Valid tokens answer
 * 200 with the {data, meta} envelope; anything else (missing, malformed, bad signature,
 * unconfigured signing key) is a 404 invalid_token problem — never a 500, never a scope.
 * A pure read: link scanners must not unsubscribe anyone.
 */
import { getServices } from "@/lib/services/context";
import { baseHeaders, CACHE_NO_STORE } from "@/lib/api/http";
import { problemResponse } from "@/lib/api/problem";

export const dynamic = "force-dynamic";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": CACHE_NO_STORE, ...baseHeaders() },
  });
}

export async function GET(req: Request): Promise<Response> {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  // The token-length guard is the /unsubscribe page's own (overlong input is not a token).
  if (!token || token.length > 200) return problemResponse(404, "invalid_token", "This unsubscribe link is not valid.");
  try {
    const services = await getServices();
    const scope = await services.accounts.describeUnsubscribe(token);
    if (!scope) return problemResponse(404, "invalid_token", "This unsubscribe link is not valid.");
    return json(200, { data: scope, meta: { generated_at: new Date().toISOString() } });
  } catch (err) {
    console.error("unsubscribe describe error", err);
    return problemResponse(500, "internal", "Internal error");
  }
}
