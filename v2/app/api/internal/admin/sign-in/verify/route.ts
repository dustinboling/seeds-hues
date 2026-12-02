/**
 * POST /api/internal/admin/sign-in/verify (Slice 9 Phase B) — check an admin sign-in code.
 * A correct code for a reviewer/admin account answers 200 with the session cookie set
 * exactly as v2's own admin sign-in does; a correct code for a visitor-role account is
 * refused no_role with the account's name (no session); anything else is the code problem
 * (no_code 409, expired/dead 409, incorrect 400). Unknown emails verify nothing (no code
 * was ever issued for them).
 *
 * Its own route file beside the catch-all (not a table row): the no_role refusal carries
 * a data payload the shared router's problem shape has no slot for, and the app's
 * sign-in handler reads that payload for the wrong-role landing.
 */
import { getServices } from "@/lib/services/context";
import { getRuntimeEnv } from "@/lib/api/runtime-env";
import { baseHeaders, CACHE_NO_STORE } from "@/lib/api/http";
import { Problem, problemBody, problemResponse } from "@/lib/api/problem";
import { assertSameOrigin } from "@/lib/api/account-routes";
import { adminSessionCookie, clearLegacyAdminSessionCookie } from "@/lib/admin-auth";
import { ADMIN_CODE_MESSAGES } from "@/lib/services/admin-auth";

export const dynamic = "force-dynamic";

function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": CACHE_NO_STORE, ...baseHeaders(), ...extra },
  });
}

export async function POST(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const env = await getRuntimeEnv();
    assertSameOrigin({ req, url, env });
    const body = (await req.json().catch(() => null)) as { email?: unknown; code?: unknown } | null;
    const email = typeof body?.email === "string" ? body.email : "";
    const code = typeof body?.code === "string" ? body.code : "";
    const services = await getServices();
    const r = await services.adminAuth.verifyCode(email, code);
    if (!r.ok && r.code === "no_role") {
      // The problem shape plus the landing's payload (v2's verifyCode refusal, as JSON).
      return json(403, { ...problemBody(403, "no_role", "This account doesn't have admin access."), data: { name: r.name, email: r.email } });
    }
    if (!r.ok) {
      return problemResponse(r.code === "code_incorrect" ? 400 : 409, r.code, ADMIN_CODE_MESSAGES[r.code]);
    }
    const res = json(200, { data: { name: r.name, email: r.email, role: r.role }, meta: { generated_at: new Date().toISOString() } }, { "Set-Cookie": adminSessionCookie(r.session.token) });
    // Drop the pre-fix Path=/admin cookie alongside the new Path=/ one, so the stale
    // same-name cookie cannot shadow the fresh session on /admin/* (longest Path first).
    res.headers.append("Set-Cookie", clearLegacyAdminSessionCookie());
    return res;
  } catch (err) {
    if (err instanceof Problem) return problemResponse(err.status, err.code, err.detail, err.headers);
    console.error("admin sign-in verify error", err);
    return problemResponse(500, "internal", "Internal error");
  }
}
