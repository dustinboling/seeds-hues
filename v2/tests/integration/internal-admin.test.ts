/**
 * Slice 9 Phase B (Deliverable 2): /api/internal/admin/* on a throwaway seeded D1, driven
 * through the real route handlers with real services: the /me session resolution incl. the
 * A3 expired-session email, the sign-in request/verify/sign-out round trip, the stub's
 * gate/gateAdmin matrix on every endpoint (401 signed_out, 403 no_role / forbidden,
 * pre-effect), one decide round trip per headline path (candidate + duplicate hold), one
 * section-action round trip per section, and the key-auth refusal that keeps duplicate
 * holds decidable ONLY through the session decide path.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";
import type { RuntimeEnv } from "@/lib/api/runtime-env";

const ctx = vi.hoisted(() => ({ services: null as unknown, env: null as unknown }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));
vi.mock("@/lib/api/runtime-env", () => ({ getRuntimeEnv: async () => ctx.env, runtimeEnvFrom: (e: unknown) => e }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";
import { hashSessionToken, newSessionToken } from "@/lib/accounts";
import * as accountsRepo from "@/lib/repositories/accounts";
import * as adminRepo from "@/lib/repositories/admin-auth";
import * as reviewRepo from "@/lib/repositories/admin";
import type { Mailer, OutgoingEmail } from "@/lib/mail";
import * as adminRoute from "@/app/api/internal/admin/[...path]/route";
import * as verifyRoute from "@/app/api/internal/admin/sign-in/verify/route";

const SITE = "https://seeds.hues.flowers";

let t: TestD1;
let s: Services;
const clock = { t: Date.parse("2026-11-24T10:00:00.000Z") };
const now = () => new Date(clock.t);
const iso = () => now().toISOString();

const adminCodes: { userId: number; code: string }[] = [];
const lastAdminCode = (userId: number) => [...adminCodes].reverse().find((c) => c.userId === userId)!.code;
const mails: OutgoingEmail[] = [];
const mailer: Mailer = {
  configured: true,
  send: async (m) => {
    mails.push(m);
    return { ok: true, messageId: `m${mails.length}` };
  },
};

type Handler = (req: Request, c: { params: Promise<Record<string, string | string[] | undefined>> }) => Promise<Response>;

async function call(h: Handler, path: string, init: { body?: unknown; cookie?: string; headers?: Record<string, string> } = {}) {
  const res = await h(
    new Request(`${SITE}${path}`, {
      method: init.body !== undefined ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(init.cookie ? { Cookie: init.cookie } : {}), ...(init.headers ?? {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    }),
    { params: Promise.resolve({}) },
  );
  const json = (await res.json().catch(() => ({}))) as { data?: Record<string, unknown>; meta?: Record<string, unknown>; code?: string; detail?: string; status?: number; type?: string; title?: string };
  return { status: res.status, headers: res.headers, json };
}
const get = (path: string, cookie?: string, headers?: Record<string, string>) => call(adminRoute.GET, path, { cookie, headers });
const post = (path: string, body: unknown, cookie?: string, headers?: Record<string, string>) => call(adminRoute.POST, path, { body, cookie, headers });
// sign-in/verify is its own route file beside the catch-all (Next routes the static path
// there); call it directly, as production routing would.
const postVerify = (body: unknown) => call(verifyRoute.POST, "/api/internal/admin/sign-in/verify", { body });

let adminId = 0;
let reviewerId = 0;
let visitorId = 0;
let adminCookie = "";
let reviewerCookie = "";
let visitorCookie = "";
let songbirdId = 0;
let songbirdDomain = "";
let chantillyId = 0;

async function makeUser(email: string, role: "visitor" | "reviewer" | "admin", name: string): Promise<number> {
  const u = await accountsRepo.insertUser(t.db, { email, name, phone: "5415550123", zip: "97448", usdaZone: "8b", role });
  return u!.id;
}

async function makeSession(userId: number, at: string = iso()): Promise<string> {
  const token = newSessionToken();
  await adminRepo.insertAdminSession(t.db, {
    userId,
    tokenHash: await hashSessionToken(token),
    createdAt: at,
    expiresAt: new Date(Date.parse(at) + 7 * 86_400_000).toISOString(),
    lastSeenAt: at,
  });
  return `sf_admin_session=${token}`;
}

beforeAll(async () => {
  t = await createTestD1();
  s = createServices(t.db, { mailer, siteUrl: SITE, now, onAdminCode: (userId, code) => adminCodes.push({ userId, code }) });
  ctx.services = s;
  ctx.env = { siteUrl: SITE, corsOrigins: [SITE], rateLimiter: null, limiters: { search: null, reports: null, ingest: null }, snapshots: null, revalidateToken: null } satisfies RuntimeEnv;
  adminId = await makeUser("phaseb-admin@example.com", "admin", "Phase B Admin");
  reviewerId = await makeUser("phaseb-reviewer@example.com", "reviewer", "Phase B Reviewer");
  visitorId = await makeUser("phaseb-visitor@example.com", "visitor", "Phase B Visitor");
  adminCookie = await makeSession(adminId);
  reviewerCookie = await makeSession(reviewerId);
  visitorCookie = await makeSession(visitorId);
  songbirdId = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'songbird-seed-co'").first<{ id: number }>())!.id;
  songbirdDomain = (await t.env.DB.prepare("SELECT domain FROM sellers WHERE id = ?").bind(songbirdId).first<{ domain: string }>())!.domain;
  chantillyId = (await t.env.DB.prepare("SELECT id FROM varieties WHERE slug = 'snapdragon-chantilly-light-pink'").first<{ id: number }>())!.id;
}, 180_000);

afterAll(async () => {
  await t.dispose();
});

describe("/me session resolution", () => {
  it("signed-out (no cookie) answers 200 signed_in false", async () => {
    const r = await get("/api/internal/admin/me");
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ signed_in: false });
    expect(r.json.data).not.toHaveProperty("expired");
    expect(r.json.meta!.generated_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("an unknown token answers 200 signed_in false", async () => {
    const r = await get("/api/internal/admin/me", `sf_admin_session=${newSessionToken()}`);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ signed_in: false });
  });

  it("a real session answers 200 signed_in with the viewer", async () => {
    const r = await get("/api/internal/admin/me", adminCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual({ signed_in: true, user: { id: adminId, name: "Phase B Admin", email: "phaseb-admin@example.com", role: "admin" } });
  });

  it("an expired session answers the A3 welcome-back (expired + email, still 200)", async () => {
    const token = newSessionToken();
    const at = new Date(clock.t - 8 * 86_400_000).toISOString();
    await adminRepo.insertAdminSession(t.db, {
      userId: adminId,
      tokenHash: await hashSessionToken(token),
      createdAt: at,
      expiresAt: new Date(Date.parse(at) + 7 * 86_400_000).toISOString(),
      lastSeenAt: at,
    });
    const r = await get("/api/internal/admin/me", `sf_admin_session=${token}`);
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual({ signed_in: false, expired: true, email: "phaseb-admin@example.com" });
  });
});

describe("the gate matrix (stub gate/gateAdmin, pre-effect)", () => {
  it("signed-out on a gated read is 401 signed_out problem+json", async () => {
    const r = await get("/api/internal/admin/home");
    expect(r.status).toBe(401);
    expect(r.json).toMatchObject({ status: 401, code: "signed_out", title: "Unauthorized" });
    expect(r.json.type).toContain("#error-signed_out");
    expect(r.json).not.toHaveProperty("data");
  });

  it("a visitor session on a gated read is 403 no_role with no data", async () => {
    const r = await get("/api/internal/admin/home", visitorCookie);
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "no_role" });
    expect(r.json).not.toHaveProperty("data");
  });

  it("a reviewer on an admin-only action is refused 403 pre-effect (the row is untouched)", async () => {
    const before = await t.env.DB.prepare("SELECT is_small_farm, eligibility FROM sellers WHERE slug = 'songbird-seed-co'").first<Record<string, unknown>>();
    const r = await post("/api/internal/admin/sellers/actions", { action: "classify", seller: "songbird-seed-co", is_small_farm: true }, reviewerCookie);
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "forbidden", detail: "Your reviewer role doesn't include that action." });
    const after = await t.env.DB.prepare("SELECT is_small_farm, eligibility FROM sellers WHERE slug = 'songbird-seed-co'").first<Record<string, unknown>>();
    expect(after).toEqual(before);
  });

  it("a reviewer on the accounts reads gets the accounts refusal (reads included)", async () => {
    const r = await get("/api/internal/admin/accounts", reviewerCookie);
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "forbidden", detail: "Your reviewer role doesn't include account settings." });
  });

  it("an admin key alone decides nothing here: decide without a session is 401 (holds stay UI-only)", async () => {
    const hold = await reviewRepo.insertReviewItem(t.db, {
      type: "duplicate_hold",
      groupKey: "phaseb-key-refusal",
      proposal: { held_name: "Key Refusal", candidate: { variety_id: chantillyId, name: "Chantilly Light Pink" } },
      reason: null,
      confidence: null,
      at: iso(),
    });
    const { token } = await s.auth.mint("phaseb-key", ["admin"]);
    const r = await post("/api/internal/admin/review/decide", { action: "mark_duplicate", kind: "review", id: hold }, undefined, { "X-Admin-Key": token, Authorization: `Bearer ${token}` });
    expect(r.status).toBe(401);
    expect(r.json).toMatchObject({ code: "signed_out" });
    const row = await t.env.DB.prepare("SELECT status FROM review_items WHERE id = ?").bind(hold).first<{ status: string }>();
    expect(row!.status).toBe("pending");
  });
});

describe("sign-in request / verify / sign-out", () => {
  it("request advances unknown emails identically (no code, no mail)", async () => {
    const codesBefore = adminCodes.length;
    const mailsBefore = mails.length;
    const r = await post("/api/internal/admin/sign-in/request", { email: "nobody-phaseb@example.com" });
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual({ delivery: "sent" });
    expect(adminCodes.length).toBe(codesBefore);
    expect(mails.length).toBe(mailsBefore);
  });

  it("verify: a wrong code is 400, the right code sets the Path=/ session cookie plus the legacy Path=/admin clear", async () => {
    const r1 = await post("/api/internal/admin/sign-in/request", { email: "phaseb-reviewer@example.com" });
    expect(r1.json.data).toEqual({ delivery: "sent" });
    const code = lastAdminCode(reviewerId);
    const wrong = await postVerify({ email: "phaseb-reviewer@example.com", code: "000000" });
    expect(wrong.status).toBe(400);
    expect(wrong.json).toMatchObject({ code: "code_incorrect" });
    const r = await postVerify({ email: "phaseb-reviewer@example.com", code });
    expect(r.status).toBe(200);
    const set = r.headers.getSetCookie();
    expect(set).toHaveLength(2);
    const session = set.find((h) => /^sf_admin_session=[^;]+; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/.test(h))!;
    expect(session).toBeDefined();
    expect(set).toContain("sf_admin_session=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
    const me = await get("/api/internal/admin/me", session.split(";")[0]!);
    expect(me.json.data).toMatchObject({ signed_in: true, user: { email: "phaseb-reviewer@example.com", role: "reviewer" } });
  });

  it("verify: a visitor-role account is refused no_role with its name (no session)", async () => {
    await post("/api/internal/admin/sign-in/request", { email: "phaseb-visitor@example.com" });
    const r = await postVerify({ email: "phaseb-visitor@example.com", code: lastAdminCode(visitorId) });
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "no_role" });
    expect(r.json.data).toEqual({ name: "Phase B Visitor", email: "phaseb-visitor@example.com" });
    expect(r.headers.get("set-cookie")).toBeNull();
  });

  it("sign-out drops the session and clears both cookie scopes (Path=/ and the legacy Path=/admin)", async () => {
    const cookie = await makeSession(reviewerId);
    expect((await get("/api/internal/admin/me", cookie)).json.data).toMatchObject({ signed_in: true });
    const r = await post("/api/internal/admin/sign-out", {}, cookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual({ signed_out: true });
    const set = r.headers.getSetCookie();
    expect(set).toContain("sf_admin_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
    expect(set).toContain("sf_admin_session=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
    expect((await get("/api/internal/admin/me", cookie)).json.data).toMatchObject({ signed_in: false });
  });
});

describe("home + review reads", () => {
  it("home carries cards, totals, decisions, wanted and the snapshot band", async () => {
    const r = await get("/api/internal/admin/home", adminCookie);
    expect(r.status).toBe(200);
    const data = r.json.data!;
    expect(data.cards).toHaveLength(4);
    expect(data.cards).toMatchObject([
      { key: "duplicates", href: "/admin/review?queue=duplicates" },
      { key: "sellers", href: "/admin/review?queue=sellers" },
      { key: "listings", href: "/admin/review?queue=listings" },
      { key: "reports", href: "/admin/review?queue=reports" },
    ]);
    expect(typeof data.totalWaiting).toBe("number");
    expect(Array.isArray(data.decisions)).toBe(true);
    expect(Array.isArray(data.wanted)).toBe(true);
    expect((data.snapshot as Record<string, unknown[]>).cards).toHaveLength(4);
  });

  it("home degrades a failed snapshot read to four error cards, with queues intact", async () => {
    const live = ctx.services as Services;
    ctx.services = {
      ...live,
      adminStatistics: { ...live.adminStatistics, snapshot: async () => Promise.reject(new Error("statistics unavailable")) },
    };
    try {
      const r = await get("/api/internal/admin/home", adminCookie);
      expect(r.status).toBe(200);
      const data = r.json.data!;
      const cards = (data.snapshot as { cards: Record<string, unknown>[] }).cards;
      expect(cards).toHaveLength(4);
      expect(cards).toMatchObject([
        { key: "visitors", label: "Visitors", href: "/admin/statistics" },
        { key: "accounts", label: "New accounts", href: "/admin/statistics" },
        { key: "waitlist", label: "Waitlist signups", href: "/admin/statistics?signal=waitlist" },
        { key: "clicks", label: "Clicks to sellers", href: "/admin/statistics?signal=clicks" },
      ]);
      for (const c of cards) {
        expect(c).toMatchObject({ total: null, delta: null, trend: null, thinLine: null, noData: null, error: true });
        expect(c.caption).toEqual(expect.stringContaining("Last 7 days"));
      }
      expect(data.cards).toHaveLength(4);
      expect(typeof data.totalWaiting).toBe("number");
    } finally {
      ctx.services = live;
    }
  });

  it("queue + detail + decided read back a fixture through the stub shapes", async () => {
    const id = await reviewRepo.insertReviewItem(t.db, {
      type: "seller_candidate",
      groupKey: "phaseb-queue-probe.example",
      proposal: { name: "Phase B Probe Farm", website_url: "https://phaseb-queue-probe.example", domain: "phaseb-queue-probe.example" },
      reason: null,
      confidence: null,
      at: iso(),
    });
    const q = await get("/api/internal/admin/review/queue?queue=sellers&show=25", reviewerCookie);
    expect(q.status).toBe(200);
    expect(q.json.data!.rows).toContainEqual({ ref: { kind: "review", id }, type: "seller_candidate", name: "Phase B Probe Farm", facts: "phaseb-queue-probe.example", createdAt: iso(), source: "Found by the hunt" });
    expect(q.json.data!.total).toBeGreaterThanOrEqual(1);
    const d = await get(`/api/internal/admin/review/detail?kind=review&id=${id}`, reviewerCookie);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ type: "seller_candidate", name: "Phase B Probe Farm", website: "https://phaseb-queue-probe.example", domain: "phaseb-queue-probe.example" });
    expect(d.json.data!.rank).toMatchObject({ rank: expect.any(Number), total: expect.any(Number) });
    const bad = await get("/api/internal/admin/review/detail?kind=review&id=999999999", reviewerCookie);
    expect(bad.status).toBe(404);
    const decided = await get("/api/internal/admin/review/decided?queue=sellers&page=1", reviewerCookie);
    expect(decided.status).toBe(200);
    expect(decided.json.data).toMatchObject({ total: expect.any(Number) });
    expect(Array.isArray(decided.json.data!.rows)).toBe(true);
  });
});

describe("decide round trips", () => {
  it("approve_candidate creates the seller and resolves the item", async () => {
    const id = await reviewRepo.insertReviewItem(t.db, {
      type: "seller_candidate",
      groupKey: "phaseb-decide-approve.example",
      proposal: { name: "Phase B Decide Farm", website_url: "https://phaseb-decide-approve.example", domain: "phaseb-decide-approve.example" },
      reason: null,
      confidence: null,
      at: iso(),
    });
    const r = await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id }, adminCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "seller_created" });
    expect(Array.isArray(r.json.data!.revalidate)).toBe(true);
    const row = await t.env.DB.prepare("SELECT status FROM review_items WHERE id = ?").bind(id).first<{ status: string }>();
    expect(row!.status).toBe("approved");
    const seller = await t.env.DB.prepare("SELECT eligibility FROM sellers WHERE domain = 'phaseb-decide-approve.example'").first<{ eligibility: string }>();
    expect(seller!.eligibility).toBe("candidate");
    const again = await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id }, adminCookie);
    expect(again.status).toBe(409);
    expect(again.json).toMatchObject({ code: "already_resolved" });
  });

  it("decline_candidate resolves rejected with the composed reason kept", async () => {
    const id = await reviewRepo.insertReviewItem(t.db, {
      type: "seller_candidate",
      groupKey: "phaseb-decide-decline.example",
      proposal: { name: "Phase B Decline Farm", website_url: "https://phaseb-decide-decline.example", domain: "phaseb-decide-decline.example" },
      reason: null,
      confidence: null,
      at: iso(),
    });
    const r = await post("/api/internal/admin/review/decide", { action: "decline_candidate", kind: "review", id, reason: "Not a seed seller" }, reviewerCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "candidate_declined" });
    const row = await t.env.DB.prepare("SELECT status, reason FROM review_items WHERE id = ?").bind(id).first<{ status: string; reason: string | null }>();
    expect(row).toMatchObject({ status: "rejected", reason: "Not a seed seller" });
  });

  it("mark_duplicate decides a hold ONLY through this path (merged + decision alias)", async () => {
    const held = "Phase B Chantilly Sport";
    const id = await reviewRepo.insertReviewItem(t.db, {
      type: "duplicate_hold",
      groupKey: "phaseb-hold-sport",
      proposal: {
        held_name: held,
        crop: "snapdragon",
        seller_id: songbirdId,
        seller_slug: "songbird-seed-co",
        listing: { productUrl: `https://${songbirdDomain}/p/phaseb-sport`, titleRaw: `${held} Seeds`, availability: "in_stock", checkedAt: iso() },
        candidate: { variety_id: chantillyId, name: "Chantilly Light Pink", slug: "snapdragon-chantilly-light-pink" },
        evidence_quote: "sold side by side",
        hold_reason: "Possible duplicate",
        source: "scout",
      },
      reason: null,
      confidence: null,
      at: iso(),
    });
    const r = await post("/api/internal/admin/review/decide", { action: "mark_duplicate", kind: "review", id }, reviewerCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "duplicate_kept", held_name: held, existing: "Chantilly Light Pink" });
    expect(r.json.data!.revalidate).toContain("/variety/snapdragon-chantilly-light-pink");
    const row = await t.env.DB.prepare("SELECT status FROM review_items WHERE id = ?").bind(id).first<{ status: string }>();
    expect(row!.status).toBe("merged");
    const alias = await t.env.DB.prepare("SELECT source FROM variety_aliases WHERE variety_id = ? AND alias = ?").bind(chantillyId, held).first<{ source: string | null }>();
    expect(alias!.source).toBe("duplicate_decision");
  });

  it("unknown actions and unknown items fail loudly with nothing written", async () => {
    const r = await post("/api/internal/admin/review/decide", { action: "explode", kind: "review", id: 1 }, adminCookie);
    expect(r.status).toBe(400);
    expect(r.json).toMatchObject({ code: "unknown_action" });
    const missing = await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id: 999999999 }, adminCookie);
    expect(missing.status).toBe(404);
    expect(missing.json).toMatchObject({ code: "not_found" });
  });
});

describe("section reads + actions", () => {
  it("sellers list + detail serve the stub shapes", async () => {
    const r = await get("/api/internal/admin/sellers?q=songbird", reviewerCookie);
    expect(r.status).toBe(200);
    expect(r.json.data!.rows).toContainEqual(expect.objectContaining({ slug: "songbird-seed-co", isSmallFarm: expect.any(Boolean), status: expect.any(String), eligibility: expect.any(String), listings: expect.any(Number) }));
    const d = await get("/api/internal/admin/sellers/songbird-seed-co", reviewerCookie);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ slug: "songbird-seed-co", liveListingCount: expect.any(Number) });
    expect(Array.isArray(d.json.data!.notes)).toBe(true);
    const missing = await get("/api/internal/admin/sellers/no-such-seller", reviewerCookie);
    expect(missing.status).toBe(404);
    expect(missing.json).toMatchObject({ code: "seller_not_found" });
  });

  it("classify round trip: the badge write completes a candidate (published named)", async () => {
    const id = await reviewRepo.insertReviewItem(t.db, {
      type: "seller_candidate",
      groupKey: "phaseb-classify.example",
      proposal: { name: "Phase B Classify Farm", website_url: "https://phaseb-classify.example", domain: "phaseb-classify.example" },
      reason: null,
      confidence: null,
      at: iso(),
    });
    await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id }, adminCookie);
    const slug = (await t.env.DB.prepare("SELECT slug FROM sellers WHERE domain = 'phaseb-classify.example'").first<{ slug: string }>())!.slug;
    const r = await post("/api/internal/admin/sellers/actions", { action: "classify", seller: slug, is_small_farm: true }, adminCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "classified", is_small_farm: true, published: "Phase B Classify Farm" });
    const row = await t.env.DB.prepare("SELECT is_small_farm, eligibility FROM sellers WHERE slug = ?").bind(slug).first<{ is_small_farm: number; eligibility: string }>();
    expect(row).toEqual({ is_small_farm: 1, eligibility: "approved" });
  });

  it("add_note works for both roles and files the decider", async () => {
    const r = await post("/api/internal/admin/sellers/actions", { action: "add_note", seller: "songbird-seed-co", body: "Phase B probe note." }, reviewerCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "note_added" });
    expect(r.json.data!.note).toMatchObject({ authorName: "Phase B Reviewer", authorRole: "reviewer", body: "Phase B probe note." });
  });

  it("varieties list + detail + alias round trip", async () => {
    const r = await get("/api/internal/admin/varieties?q=chantilly", reviewerCookie);
    expect(r.status).toBe(200);
    expect(r.json.data!.rows).toContainEqual(expect.objectContaining({ slug: "snapdragon-chantilly-light-pink", crop: "snapdragon", cropCommon: expect.any(String), sellers: expect.any(Number) }));
    const d = await get("/api/internal/admin/varieties/snapdragon-chantilly-light-pink", reviewerCookie);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ slug: "snapdragon-chantilly-light-pink", liveListingCount: expect.any(Number) });
    const add = await post("/api/internal/admin/varieties/actions", { action: "alias_add", variety: "snapdragon-chantilly-light-pink", name: "Phase B Alias" }, adminCookie);
    expect(add.status).toBe(200);
    expect(add.json.data).toMatchObject({ status: "alias_added", alias: "Phase B Alias" });
    expect(add.json.data!.revalidate).toContain("/variety/snapdragon-chantilly-light-pink");
    const stored = await t.env.DB.prepare("SELECT alias FROM variety_aliases WHERE variety_id = ? AND alias = 'Phase B Alias'").bind(chantillyId).first();
    expect(stored).not.toBeNull();
    const remove = await post("/api/internal/admin/varieties/actions", { action: "alias_remove", variety: "snapdragon-chantilly-light-pink", alias: "Phase B Alias" }, adminCookie);
    expect(remove.status).toBe(200);
    expect(remove.json.data).toMatchObject({ status: "alias_removed", alias: "Phase B Alias" });
    const gone = await t.env.DB.prepare("SELECT alias FROM variety_aliases WHERE variety_id = ? AND alias = 'Phase B Alias'").bind(chantillyId).first();
    expect(gone).toBeNull();
  });

  it("listings list + detail + retire/restore round trip", async () => {
    const listing = (await t.env.DB.prepare("SELECT id, variety_id FROM listings WHERE status IN ('published', 'active') AND deleted_at IS NULL LIMIT 1").first<{ id: number; variety_id: number }>())!;
    const r = await get("/api/internal/admin/listings?show=25", reviewerCookie);
    expect(r.status).toBe(200);
    expect((r.json.data!.rows as unknown[]).length).toBeGreaterThan(0);
    const d = await get(`/api/internal/admin/listings/${listing.id}`, reviewerCookie);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ id: listing.id, varietyName: expect.any(String), sellerName: expect.any(String) });
    const retire = await post("/api/internal/admin/listings/actions", { action: "retire", listing: listing.id, reason: "Dead link" }, adminCookie);
    expect(retire.status).toBe(200);
    expect(retire.json.data).toMatchObject({ status: "retired", already_removed: false });
    expect((await t.env.DB.prepare("SELECT status FROM listings WHERE id = ?").bind(listing.id).first<{ status: string }>())!.status).toBe("removed");
    const restore = await post("/api/internal/admin/listings/actions", { action: "restore", listing: listing.id }, adminCookie);
    expect(restore.status).toBe(200);
    expect(restore.json.data).toMatchObject({ status: "restored", restored: true });
    expect((await t.env.DB.prepare("SELECT status FROM listings WHERE id = ?").bind(listing.id).first<{ status: string }>())!.status).toBe("published");
  });

  it("accounts list + detail + role round trip (admin only throughout)", async () => {
    const r = await get("/api/internal/admin/accounts?q=phaseb-visitor", adminCookie);
    expect(r.status).toBe(200);
    expect(r.json.data!.rows).toContainEqual(expect.objectContaining({ id: visitorId, email: "phaseb-visitor@example.com", role: "visitor", waitlists: expect.any(Number) }));
    const d = await get(`/api/internal/admin/accounts/${visitorId}`, adminCookie);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ id: visitorId, email: "phaseb-visitor@example.com", waitlists: expect.any(Number), joinedAt: expect.any(String) });
    const opts = await get("/api/internal/admin/seller-options", adminCookie);
    expect(opts.status).toBe(200);
    expect(opts.json.data).toContainEqual(expect.objectContaining({ slug: "songbird-seed-co" }));
    const target = await makeUser("phaseb-target@example.com", "visitor", "Phase B Target");
    const save = await post("/api/internal/admin/accounts/actions", { action: "role_save", account: target, role: "reviewer" }, adminCookie);
    expect(save.status).toBe(200);
    expect(save.json.data).toMatchObject({ status: "role_changed", name: "Phase B Target", from_role: "visitor", to_role: "reviewer" });
    expect((await accountsRepo.userById(t.db, target))!.role).toBe("reviewer");
    const self = await post("/api/internal/admin/accounts/actions", { action: "role_save", account: adminId, role: "reviewer" }, adminCookie);
    expect(self.status).toBe(403);
    expect(self.json).toMatchObject({ code: "self_role_change" });
    expect((await accountsRepo.userById(t.db, adminId))!.role).toBe("admin");
  });

  it("crops serves the crop vocabulary", async () => {
    const r = await get("/api/internal/admin/crops", reviewerCookie);
    expect(r.status).toBe(200);
    expect(r.json.data).toContainEqual(expect.objectContaining({ slug: "snapdragon", commonName: expect.any(String), varietyCount: expect.any(Number) }));
  });

  it("statistics overview + popularity serve the pinned shapes", async () => {
    const o = await get("/api/internal/admin/statistics/overview?range=7d", reviewerCookie);
    expect(o.status).toBe(200);
    expect(o.json.data!.period).toMatchObject({ words: expect.any(String), caption: expect.stringContaining("Last 7 days") });
    expect(o.json.data!.cards).toHaveLength(4);
    const p = await get("/api/internal/admin/statistics/popularity?range=7d&signal=waitlist&show=10", reviewerCookie);
    expect(p.status).toBe(200);
    expect(p.json.data).toMatchObject({ signal: "waitlist", shown: expect.any(Number), total: expect.any(Number), error: false });
    const v = await get("/api/internal/admin/statistics/popularity?range=7d&signal=views&show=10", reviewerCookie);
    expect(v.status).toBe(200);
    expect(v.json.data).toMatchObject({ signal: "views", title: expect.any(String), valueLabel: expect.any(String) });
  });
});
