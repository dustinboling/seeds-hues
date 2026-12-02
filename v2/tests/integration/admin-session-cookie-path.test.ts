/**
 * Admin session cookie scope (the 2026-12-02 empty-review-queue fix): the session cookie
 * must be scoped to Path=/ so the converted app's client-side reads from
 * /api/internal/admin/* carry it (a Path=/admin cookie is withheld there per RFC 6265
 * §5.1.4 path-match). Sign-in verify responses additionally clear the legacy Path=/admin
 * scope, and sign-out clears BOTH scopes, so a browser that signed in before the fix ends
 * with exactly one session cookie (two same-name cookies at different Paths are both sent
 * to /admin/*, longest Path first, and readCookie takes the first — the stale one would
 * shadow the fresh one there without the legacy clear).
 *
 * Driven through the real route handlers with real services on a throwaway D1, following
 * the internal-admin.ts integration patterns; the jar below is an RFC 6265-faithful
 * path-match (§5.1.4 request-path vs cookie-path, §5.4 longest-Path-first ordering).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";
import type { RuntimeEnv } from "@/lib/api/runtime-env";

const ctx = vi.hoisted(() => ({ services: null as unknown, env: null as unknown, cookie: null as string | null }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));
vi.mock("@/lib/api/runtime-env", () => ({ getRuntimeEnv: async () => ctx.env, runtimeEnvFrom: (e: unknown) => e }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (name === "sf_admin_session" && ctx.cookie ? { value: ctx.cookie } : undefined) }) }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";
import { hashSessionToken, newSessionToken } from "@/lib/accounts";
import * as accountsRepo from "@/lib/repositories/accounts";
import * as adminRepo from "@/lib/repositories/admin-auth";
import { ADMIN_SESSION_COOKIE, adminSessionCookie, clearAdminSessionCookie } from "@/lib/admin-auth";
import type { Mailer } from "@/lib/mail";
import * as adminRoute from "@/app/api/internal/admin/[...path]/route";
import * as internalVerifyRoute from "@/app/api/internal/admin/sign-in/verify/route";
import * as adminVerifyRoute from "@/app/admin/sign-in/verify/route";
import * as adminSignOutRoute from "@/app/admin/sign-in/sign-out/route";

const SITE = "https://seeds.hues.flowers";
const LEGACY_CLEAR = "sf_admin_session=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax";

let t: TestD1;
let s: Services;
const clock = { t: Date.parse("2026-12-02T10:00:00.000Z") };
const now = () => new Date(clock.t);
const iso = () => now().toISOString();
const advance = (ms: number) => {
  clock.t += ms;
};

const adminCodes: { userId: number; code: string }[] = [];
const lastAdminCode = (userId: number) => [...adminCodes].reverse().find((c) => c.userId === userId)!.code;
const mailer: Mailer = { configured: true, send: async () => ({ ok: true, messageId: "m1" }) };

let reviewerId = 0;

async function makeUser(email: string, role: "visitor" | "reviewer" | "admin", name: string): Promise<number> {
  const u = await accountsRepo.insertUser(t.db, { email, name, phone: "5415550123", zip: "97448", usdaZone: "8b", role });
  return u!.id;
}

async function makeSession(userId: number): Promise<{ cookie: string; token: string }> {
  const token = newSessionToken();
  const at = iso();
  await adminRepo.insertAdminSession(t.db, {
    userId,
    tokenHash: await hashSessionToken(token),
    createdAt: at,
    expiresAt: new Date(Date.parse(at) + 7 * 86_400_000).toISOString(),
    lastSeenAt: at,
  });
  return { cookie: `${ADMIN_SESSION_COOKIE}=${token}`, token };
}

type Handler = (req: Request, c: { params: Promise<Record<string, string | string[] | undefined>> }) => Promise<Response>;

async function call(h: Handler, path: string, init: { body?: unknown; cookie?: string } = {}) {
  const res = await h(
    new Request(`${SITE}${path}`, {
      method: init.body !== undefined ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(init.cookie ? { Cookie: init.cookie } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    }),
    { params: Promise.resolve({}) },
  );
  return res;
}

const setCookiesOf = (res: Response): string[] =>
  typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [res.headers.get("set-cookie") ?? ""];

/* ─── RFC 6265-faithful cookie jar (path-match §5.1.4, longest-Path-first §5.4) ─── */

interface JarCookie {
  name: string;
  value: string;
  path: string;
}

function parseSetCookie(header: string): JarCookie | null {
  const [nameValue, ...attrs] = header.split(";");
  const eq = nameValue!.indexOf("=");
  if (eq <= 0) return null;
  let path = "/";
  for (const a of attrs) {
    const parts = a.trim().split("=");
    const k = parts[0] ?? "";
    if (k.toLowerCase() === "path") path = parts.slice(1).join("=").trim() || "/";
  }
  return { name: nameValue!.slice(0, eq).trim(), value: nameValue!.slice(eq + 1).trim(), path };
}

/** True when the cookie-path matches the request-path (RFC 6265 §5.1.4). */
function pathMatch(requestPath: string, cookiePath: string): boolean {
  if (requestPath === cookiePath) return true;
  if (requestPath.startsWith(cookiePath)) {
    if (cookiePath.endsWith("/")) return true;
    if (requestPath[cookiePath.length] === "/") return true;
  }
  return false;
}

class CookieJar {
  private cookies: JarCookie[] = [];

  store(setCookieHeaders: string[]): void {
    for (const h of setCookieHeaders) {
      const c = parseSetCookie(h);
      if (!c) continue;
      // An empty value with Max-Age=0 deletes the cookie at that same path.
      if (c.value === "" && /max-age=0/i.test(h)) {
        this.cookies = this.cookies.filter((k) => !(k.name === c.name && k.path === c.path));
        continue;
      }
      this.cookies = this.cookies.filter((k) => !(k.name === c.name && k.path === c.path));
      this.cookies.push(c);
    }
  }

  /** The Cookie header the browser would send for a request path (longest Path first). */
  headerFor(requestPath: string): string {
    return this.cookies
      .filter((c) => pathMatch(requestPath, c.path))
      .sort((a, b) => b.path.length - a.path.length)
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
  }

  count(name: string): number {
    return this.cookies.filter((c) => c.name === name).length;
  }
}

beforeAll(async () => {
  t = await createTestD1({ seed: false });
  s = createServices(t.db, { mailer, siteUrl: SITE, now, onAdminCode: (userId, code) => adminCodes.push({ userId, code }) });
  ctx.services = s;
  ctx.env = { siteUrl: SITE, corsOrigins: [SITE], rateLimiter: null, limiters: { search: null, reports: null, ingest: null }, snapshots: null, revalidateToken: null } satisfies RuntimeEnv;
  reviewerId = await makeUser("jar-reviewer@example.com", "reviewer", "Jar Reviewer");
}, 180_000);

afterAll(async () => {
  await t.dispose();
});

describe("the composed session cookie", () => {
  it("is scoped to Path=/ — never Path=/admin — with name, Max-Age and flags unchanged", () => {
    expect(adminSessionCookie("tok")).toBe("sf_admin_session=tok; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax");
    expect(adminSessionCookie("tok")).toContain("Path=/;");
    expect(adminSessionCookie("tok")).not.toContain("Path=/admin");
  });

  it("clears the Path=/ scope", () => {
    expect(clearAdminSessionCookie()).toBe("sf_admin_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
    expect(clearAdminSessionCookie()).not.toContain("Path=/admin");
  });
});

describe("internal sign-in verify sets a cookie the SPA reads send", () => {
  it("the jar presents sf_admin_session for BOTH /api/internal/admin/home and /admin", async () => {
    await s.adminAuth.requestCode("jar-reviewer@example.com");
    const res = await call(internalVerifyRoute.POST, "/api/internal/admin/sign-in/verify", {
      body: { email: "jar-reviewer@example.com", code: lastAdminCode(reviewerId) },
    });
    expect(res.status).toBe(200);
    const jar = new CookieJar();
    jar.store(setCookiesOf(res));
    expect(jar.headerFor("/admin")).toMatch(/^sf_admin_session=[^;]+/);
    // The starved read: a Path=/admin cookie never matches this request path.
    expect(jar.headerFor("/api/internal/admin/home")).toMatch(/^sf_admin_session=[^;]+/);
  });

  it("additionally clears the legacy Path=/admin scope", async () => {
    advance(61_000);
    await s.adminAuth.requestCode("jar-reviewer@example.com");
    const res = await call(internalVerifyRoute.POST, "/api/internal/admin/sign-in/verify", {
      body: { email: "jar-reviewer@example.com", code: lastAdminCode(reviewerId) },
    });
    expect(res.status).toBe(200);
    const set = setCookiesOf(res);
    expect(set).toHaveLength(2);
    expect(set.filter((h) => /^sf_admin_session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/.test(h))).toHaveLength(1);
    expect(set).toContain(LEGACY_CLEAR);
  });

  it("a pre-fix browser ends with exactly one session cookie (the legacy stale one cannot shadow the fresh one)", async () => {
    const jar = new CookieJar();
    jar.store(["sf_admin_session=stale-prefixtoken; Path=/admin; Max-Age=604800; HttpOnly; Secure; SameSite=Lax"]);
    advance(61_000);
    await s.adminAuth.requestCode("jar-reviewer@example.com");
    const res = await call(internalVerifyRoute.POST, "/api/internal/admin/sign-in/verify", {
      body: { email: "jar-reviewer@example.com", code: lastAdminCode(reviewerId) },
    });
    jar.store(setCookiesOf(res));
    expect(jar.count("sf_admin_session")).toBe(1);
    const fresh = setCookiesOf(res)
      .map((h) => h.split(";")[0]!)
      .find((p) => p !== "sf_admin_session=")!;
    expect(jar.headerFor("/admin")).toBe(fresh);
    expect(jar.headerFor("/api/internal/admin/home")).toBe(fresh);
  });
});

describe("sign-out clears BOTH scopes", () => {
  it("internal sign-out clears Path=/ and Path=/admin", async () => {
    const { cookie } = await makeSession(reviewerId);
    const res = await call(adminRoute.POST, "/api/internal/admin/sign-out", { body: {}, cookie });
    expect(res.status).toBe(200);
    const set = setCookiesOf(res);
    expect(set).toContain("sf_admin_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
    expect(set).toContain(LEGACY_CLEAR);
  });

  it("v2's own sign-out clears Path=/ and Path=/admin", async () => {
    const { token } = await makeSession(reviewerId);
    ctx.cookie = token;
    try {
      const res = await adminSignOutRoute.POST(new Request(`${SITE}/admin/sign-in/sign-out`, { method: "POST" }));
      expect(res.status).toBe(303);
      const set = setCookiesOf(res);
      expect(set).toContain("sf_admin_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
      expect(set).toContain(LEGACY_CLEAR);
    } finally {
      ctx.cookie = null;
    }
  });
});

describe("v2's own sign-in verify", () => {
  it("sets the Path=/ session cookie and clears the legacy Path=/admin scope", async () => {
    advance(61_000);
    await s.adminAuth.requestCode("jar-reviewer@example.com");
    const form = new FormData();
    form.set("email", "jar-reviewer@example.com");
    form.set("code", lastAdminCode(reviewerId));
    form.set("next", "/admin");
    const res = await adminVerifyRoute.POST(new Request(`${SITE}/admin/sign-in/verify`, { method: "POST", body: form }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/admin");
    const set = setCookiesOf(res);
    expect(set).toHaveLength(2);
    expect(set.filter((h) => /^sf_admin_session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/.test(h))).toHaveLength(1);
    expect(set).toContain(LEGACY_CLEAR);
  });
});
