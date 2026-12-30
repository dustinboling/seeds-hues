/**
 * Slice 9 Phase B (Deliverable 2): /api/internal/admin/* on a throwaway seeded D1, driven
 * through the real route handlers with real services: the /me resolution from a Cloudflare
 * Access token (verified for real against a test team's keys), the retired sign-in routes, the stub's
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
import { createAccessVerifier } from "@/lib/access-jwt";
import { accessConfig, AUDIENCE, createTestAccess, TEAM_ORIGIN, type TestAccess } from "../helpers/access";
import * as accountsRepo from "@/lib/repositories/accounts";
import * as reviewRepo from "@/lib/repositories/admin";
import * as adminRoute from "@/app/api/internal/admin/[...path]/route";

const SITE = "https://seeds.hues.flowers";

let t: TestD1;
let s: Services;
const clock = { t: Date.parse("2026-11-24T10:00:00.000Z") };
const now = () => new Date(clock.t);
const iso = () => now().toISOString();

let team: TestAccess;

type Handler = (req: Request, c: { params: Promise<Record<string, string | string[] | undefined>> }) => Promise<Response>;

async function call(h: Handler, path: string, init: { body?: unknown; access?: string; headers?: Record<string, string> } = {}) {
  const res = await h(
    new Request(`${SITE}${path}`, {
      method: init.body !== undefined ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(init.access ? { "Cf-Access-Jwt-Assertion": init.access } : {}), ...(init.headers ?? {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    }),
    { params: Promise.resolve({}) },
  );
  const json = (await res.json().catch(() => ({}))) as { data?: Record<string, unknown>; meta?: Record<string, unknown>; code?: string; detail?: string; status?: number; type?: string; title?: string };
  return { status: res.status, headers: res.headers, json };
}
const get = (path: string, access?: string, headers?: Record<string, string>) => call(adminRoute.GET, path, { access, headers });
const post = (path: string, body: unknown, access?: string, headers?: Record<string, string>) => call(adminRoute.POST, path, { body, access, headers });

let adminId = 0;
let reviewerId = 0;
let visitorId = 0;
let adminToken = "";
let reviewerToken = "";
let visitorToken = "";
let songbirdId = 0;
let songbirdDomain = "";
let chantillyId = 0;

async function makeUser(email: string, role: "visitor" | "reviewer" | "admin", name: string): Promise<number> {
  const u = await accountsRepo.insertUser(t.db, { email, name, phone: "5415550123", zip: "97448", usdaZone: "8b", role });
  return u!.id;
}

beforeAll(async () => {
  t = await createTestD1();
  ctx.env = { siteUrl: SITE, corsOrigins: [SITE], rateLimiter: null, limiters: { search: null, reports: null, ingest: null }, snapshots: null, revalidateToken: null } satisfies RuntimeEnv;
  adminId = await makeUser("phaseb-admin@example.com", "admin", "Phase B Admin");
  reviewerId = await makeUser("phaseb-reviewer@example.com", "reviewer", "Phase B Reviewer");
  visitorId = await makeUser("phaseb-visitor@example.com", "visitor", "Phase B Visitor");
  // The Access identities are deliberately NOT the accounts' own emails: the link is by id.
  team = await createTestAccess(now);
  s = createServices(t.db, {
    siteUrl: SITE,
    now,
    access: accessConfig({ "owner@access.example": adminId, "helper@access.example": reviewerId, "visitor@access.example": visitorId, "ghost@access.example": 999_999 }),
    accessVerifier: createAccessVerifier({ teamOrigin: TEAM_ORIGIN, audience: AUDIENCE }, { fetchFn: team.fetchFn, now }),
  });
  ctx.services = s;
  adminToken = await team.token("owner@access.example");
  reviewerToken = await team.token("helper@access.example");
  visitorToken = await team.token("visitor@access.example");
  songbirdId = (await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'songbird-seed-co'").first<{ id: number }>())!.id;
  songbirdDomain = (await t.env.DB.prepare("SELECT domain FROM sellers WHERE id = ?").bind(songbirdId).first<{ domain: string }>())!.domain;
  chantillyId = (await t.env.DB.prepare("SELECT id FROM varieties WHERE slug = 'snapdragon-chantilly-light-pink'").first<{ id: number }>())!.id;
}, 180_000);

afterAll(async () => {
  await t.dispose();
});

describe("/me resolution from the Access token", () => {
  it("no token answers 200 signed_in false", async () => {
    const r = await get("/api/internal/admin/me");
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual({ signed_in: false });
    expect(r.json.meta!.generated_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("a genuine token answers 200 signed_in with the linked account", async () => {
    const r = await get("/api/internal/admin/me", adminToken);
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual({ signed_in: true, user: { id: adminId, name: "Phase B Admin", email: "phaseb-admin@example.com", role: "admin" } });
  });

  it("made-up, forged, wrong-application and expired tokens are all signed out", async () => {
    const forger = await createTestAccess(now);
    const at = Math.floor(clock.t / 1000);
    const bad = [
      "made-up",
      await forger.token("owner@access.example"),
      await team.token("owner@access.example", { aud: ["another-application"] }),
      await team.token("owner@access.example", { exp: at - 1 }),
    ];
    for (const token of bad) {
      expect((await get("/api/internal/admin/me", token)).json.data).toEqual({ signed_in: false });
      expect((await get("/api/internal/admin/home", token)).status).toBe(401);
    }
  });

  it("an unverified email header is not a way in", async () => {
    const r = await get("/api/internal/admin/me", undefined, { "Cf-Access-Authenticated-User-Email": "owner@access.example" });
    expect(r.json.data).toEqual({ signed_in: false });
  });

  it("a genuine identity with no linked account, or a link to a missing one, is signed out", async () => {
    for (const email of ["stranger@access.example", "ghost@access.example"]) {
      expect((await get("/api/internal/admin/me", await team.token(email))).json.data).toEqual({ signed_in: false });
    }
  });

  it("an account's own email never links it: holding the admin account's email opens nothing", async () => {
    expect((await get("/api/internal/admin/me", await team.token("phaseb-admin@example.com"))).json.data).toEqual({ signed_in: false });
  });

  it("unconfigured, the admin lets nobody in", async () => {
    const live = ctx.services;
    ctx.services = createServices(t.db, { siteUrl: SITE, now });
    try {
      expect((await get("/api/internal/admin/home", adminToken)).status).toBe(401);
    } finally {
      ctx.services = live;
    }
  });

  it("a visitor session on the admin's own account opens nothing here", async () => {
    const raw = newSessionToken();
    await accountsRepo.insertSession(t.db, { userId: adminId, tokenHash: await hashSessionToken(raw), createdAt: iso(), expiresAt: new Date(clock.t + 86_400_000).toISOString(), lastSeenAt: iso() });
    expect((await s.accounts.userForSession(raw))?.id).toBe(adminId);
    for (const name of ["sf_session", "sf_admin_session"]) {
      expect((await get("/api/internal/admin/home", undefined, { Cookie: `${name}=${raw}` })).status).toBe(401);
    }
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

  it("a visitor-role account on a gated read is 403 no_role with no data", async () => {
    const r = await get("/api/internal/admin/home", visitorToken);
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "no_role" });
    expect(r.json).not.toHaveProperty("data");
  });

  it("a reviewer on an admin-only action is refused 403 pre-effect (the row is untouched)", async () => {
    const before = await t.env.DB.prepare("SELECT is_small_farm, eligibility FROM sellers WHERE slug = 'songbird-seed-co'").first<Record<string, unknown>>();
    const r = await post("/api/internal/admin/sellers/actions", { action: "classify", seller: "songbird-seed-co", is_small_farm: true }, reviewerToken);
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "forbidden", detail: "Your reviewer role doesn't include that action." });
    const after = await t.env.DB.prepare("SELECT is_small_farm, eligibility FROM sellers WHERE slug = 'songbird-seed-co'").first<Record<string, unknown>>();
    expect(after).toEqual(before);
  });

  it("a reviewer on the accounts reads gets the accounts refusal (reads included)", async () => {
    const r = await get("/api/internal/admin/accounts", reviewerToken);
    expect(r.status).toBe(403);
    expect(r.json).toMatchObject({ code: "forbidden", detail: "Your reviewer role doesn't include account settings." });
  });

  it("an admin key alone decides nothing here: decide without an Access token is 401 (holds stay UI-only)", async () => {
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

describe("the emailed-code sign-in is gone", () => {
  it("its routes answer 404", async () => {
    for (const path of ["sign-in/request", "sign-in/verify", "sign-out"]) {
      const r = await post(`/api/internal/admin/${path}`, { email: "phaseb-admin@example.com", code: "123456" });
      expect(r.status, path).toBe(404);
    }
  });
});

describe("accounts that run the directory are not editable from the public account page", () => {
  it("their email and existence are refused there; a visitor's are not", async () => {
    for (const id of [adminId, reviewerId]) {
      const u = (await accountsRepo.userById(t.db, id))!;
      await expect(s.accounts.changeEmail(u, { email: "moved@example.com" })).rejects.toMatchObject({ status: 403, code: "managed_account" });
      await expect(s.accounts.deleteAccount(u)).rejects.toMatchObject({ status: 403, code: "managed_account" });
      expect((await accountsRepo.userById(t.db, id))!.email).toBe(u.email);
    }
    const visitor = await makeUser("phaseb-mover@example.com", "visitor", "Phase B Mover");
    const row = (await accountsRepo.userById(t.db, visitor))!;
    await expect(s.accounts.changeEmail(row, { email: "phaseb-moved@example.com" })).resolves.toMatchObject({ email: "phaseb-moved@example.com" });
    await expect(s.accounts.deleteAccount(row)).resolves.toEqual({ deleted: true });
  });
});

describe("home + review reads", () => {
  it("home carries cards, totals, decisions, wanted and the snapshot band", async () => {
    const r = await get("/api/internal/admin/home", adminToken);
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
      const r = await get("/api/internal/admin/home", adminToken);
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
    const q = await get("/api/internal/admin/review/queue?queue=sellers&show=25", reviewerToken);
    expect(q.status).toBe(200);
    expect(q.json.data!.rows).toContainEqual({ ref: { kind: "review", id }, type: "seller_candidate", name: "Phase B Probe Farm", facts: "phaseb-queue-probe.example", createdAt: iso(), source: "Found by the hunt" });
    expect(q.json.data!.total).toBeGreaterThanOrEqual(1);
    const d = await get(`/api/internal/admin/review/detail?kind=review&id=${id}`, reviewerToken);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ type: "seller_candidate", name: "Phase B Probe Farm", website: "https://phaseb-queue-probe.example", domain: "phaseb-queue-probe.example" });
    expect(d.json.data!.rank).toMatchObject({ rank: expect.any(Number), total: expect.any(Number) });
    const bad = await get("/api/internal/admin/review/detail?kind=review&id=999999999", reviewerToken);
    expect(bad.status).toBe(404);
    const decided = await get("/api/internal/admin/review/decided?queue=sellers&page=1", reviewerToken);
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
    const r = await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id }, adminToken);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "seller_created" });
    expect(Array.isArray(r.json.data!.revalidate)).toBe(true);
    const row = await t.env.DB.prepare("SELECT status FROM review_items WHERE id = ?").bind(id).first<{ status: string }>();
    expect(row!.status).toBe("approved");
    const seller = await t.env.DB.prepare("SELECT eligibility FROM sellers WHERE domain = 'phaseb-decide-approve.example'").first<{ eligibility: string }>();
    expect(seller!.eligibility).toBe("candidate");
    const again = await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id }, adminToken);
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
    const r = await post("/api/internal/admin/review/decide", { action: "decline_candidate", kind: "review", id, reason: "Not a seed seller" }, reviewerToken);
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
    const r = await post("/api/internal/admin/review/decide", { action: "mark_duplicate", kind: "review", id }, reviewerToken);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "duplicate_kept", held_name: held, existing: "Chantilly Light Pink" });
    expect(r.json.data!.revalidate).toContain("/variety/snapdragon-chantilly-light-pink");
    const row = await t.env.DB.prepare("SELECT status FROM review_items WHERE id = ?").bind(id).first<{ status: string }>();
    expect(row!.status).toBe("merged");
    const alias = await t.env.DB.prepare("SELECT source FROM variety_aliases WHERE variety_id = ? AND alias = ?").bind(chantillyId, held).first<{ source: string | null }>();
    expect(alias!.source).toBe("duplicate_decision");
  });

  it("unknown actions and unknown items fail loudly with nothing written", async () => {
    const r = await post("/api/internal/admin/review/decide", { action: "explode", kind: "review", id: 1 }, adminToken);
    expect(r.status).toBe(400);
    expect(r.json).toMatchObject({ code: "unknown_action" });
    const missing = await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id: 999999999 }, adminToken);
    expect(missing.status).toBe(404);
    expect(missing.json).toMatchObject({ code: "not_found" });
  });
});

describe("section reads + actions", () => {
  it("sellers list + detail serve the stub shapes", async () => {
    const r = await get("/api/internal/admin/sellers?q=songbird", reviewerToken);
    expect(r.status).toBe(200);
    expect(r.json.data!.rows).toContainEqual(expect.objectContaining({ slug: "songbird-seed-co", isSmallFarm: expect.any(Boolean), status: expect.any(String), eligibility: expect.any(String), listings: expect.any(Number) }));
    const d = await get("/api/internal/admin/sellers/songbird-seed-co", reviewerToken);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ slug: "songbird-seed-co", liveListingCount: expect.any(Number) });
    expect(Array.isArray(d.json.data!.notes)).toBe(true);
    const missing = await get("/api/internal/admin/sellers/no-such-seller", reviewerToken);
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
    await post("/api/internal/admin/review/decide", { action: "approve_candidate", kind: "review", id }, adminToken);
    const slug = (await t.env.DB.prepare("SELECT slug FROM sellers WHERE domain = 'phaseb-classify.example'").first<{ slug: string }>())!.slug;
    const r = await post("/api/internal/admin/sellers/actions", { action: "classify", seller: slug, is_small_farm: true }, adminToken);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "classified", is_small_farm: true, published: "Phase B Classify Farm" });
    const row = await t.env.DB.prepare("SELECT is_small_farm, eligibility FROM sellers WHERE slug = ?").bind(slug).first<{ is_small_farm: number; eligibility: string }>();
    expect(row).toEqual({ is_small_farm: 1, eligibility: "approved" });
  });

  it("add_note works for both roles and files the decider", async () => {
    const r = await post("/api/internal/admin/sellers/actions", { action: "add_note", seller: "songbird-seed-co", body: "Phase B probe note." }, reviewerToken);
    expect(r.status).toBe(200);
    expect(r.json.data).toMatchObject({ status: "note_added" });
    expect(r.json.data!.note).toMatchObject({ authorName: "Phase B Reviewer", authorRole: "reviewer", body: "Phase B probe note." });
  });

  it("varieties list + detail + alias round trip", async () => {
    const r = await get("/api/internal/admin/varieties?q=chantilly", reviewerToken);
    expect(r.status).toBe(200);
    expect(r.json.data!.rows).toContainEqual(expect.objectContaining({ slug: "snapdragon-chantilly-light-pink", crop: "snapdragon", cropCommon: expect.any(String), sellers: expect.any(Number) }));
    const d = await get("/api/internal/admin/varieties/snapdragon-chantilly-light-pink", reviewerToken);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ slug: "snapdragon-chantilly-light-pink", liveListingCount: expect.any(Number) });
    const add = await post("/api/internal/admin/varieties/actions", { action: "alias_add", variety: "snapdragon-chantilly-light-pink", name: "Phase B Alias" }, adminToken);
    expect(add.status).toBe(200);
    expect(add.json.data).toMatchObject({ status: "alias_added", alias: "Phase B Alias" });
    expect(add.json.data!.revalidate).toContain("/variety/snapdragon-chantilly-light-pink");
    const stored = await t.env.DB.prepare("SELECT alias FROM variety_aliases WHERE variety_id = ? AND alias = 'Phase B Alias'").bind(chantillyId).first();
    expect(stored).not.toBeNull();
    const remove = await post("/api/internal/admin/varieties/actions", { action: "alias_remove", variety: "snapdragon-chantilly-light-pink", alias: "Phase B Alias" }, adminToken);
    expect(remove.status).toBe(200);
    expect(remove.json.data).toMatchObject({ status: "alias_removed", alias: "Phase B Alias" });
    const gone = await t.env.DB.prepare("SELECT alias FROM variety_aliases WHERE variety_id = ? AND alias = 'Phase B Alias'").bind(chantillyId).first();
    expect(gone).toBeNull();
  });

  it("listings list + detail + retire/restore round trip", async () => {
    const listing = (await t.env.DB.prepare("SELECT id, variety_id FROM listings WHERE status IN ('published', 'active') AND deleted_at IS NULL LIMIT 1").first<{ id: number; variety_id: number }>())!;
    const r = await get("/api/internal/admin/listings?show=25", reviewerToken);
    expect(r.status).toBe(200);
    expect((r.json.data!.rows as unknown[]).length).toBeGreaterThan(0);
    const d = await get(`/api/internal/admin/listings/${listing.id}`, reviewerToken);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ id: listing.id, varietyName: expect.any(String), sellerName: expect.any(String) });
    const retire = await post("/api/internal/admin/listings/actions", { action: "retire", listing: listing.id, reason: "Dead link" }, adminToken);
    expect(retire.status).toBe(200);
    expect(retire.json.data).toMatchObject({ status: "retired", already_removed: false });
    expect((await t.env.DB.prepare("SELECT status FROM listings WHERE id = ?").bind(listing.id).first<{ status: string }>())!.status).toBe("removed");
    const restore = await post("/api/internal/admin/listings/actions", { action: "restore", listing: listing.id }, adminToken);
    expect(restore.status).toBe(200);
    expect(restore.json.data).toMatchObject({ status: "restored", restored: true });
    expect((await t.env.DB.prepare("SELECT status FROM listings WHERE id = ?").bind(listing.id).first<{ status: string }>())!.status).toBe("published");
  });

  it("accounts list + detail + role round trip (admin only throughout)", async () => {
    const r = await get("/api/internal/admin/accounts?q=phaseb-visitor", adminToken);
    expect(r.status).toBe(200);
    expect(r.json.data!.rows).toContainEqual(expect.objectContaining({ id: visitorId, email: "phaseb-visitor@example.com", role: "visitor", waitlists: expect.any(Number) }));
    const d = await get(`/api/internal/admin/accounts/${visitorId}`, adminToken);
    expect(d.status).toBe(200);
    expect(d.json.data).toMatchObject({ id: visitorId, email: "phaseb-visitor@example.com", waitlists: expect.any(Number), joinedAt: expect.any(String) });
    const opts = await get("/api/internal/admin/seller-options", adminToken);
    expect(opts.status).toBe(200);
    expect(opts.json.data).toContainEqual(expect.objectContaining({ slug: "songbird-seed-co" }));
    const target = await makeUser("phaseb-target@example.com", "visitor", "Phase B Target");
    const save = await post("/api/internal/admin/accounts/actions", { action: "role_save", account: target, role: "reviewer" }, adminToken);
    expect(save.status).toBe(200);
    expect(save.json.data).toMatchObject({ status: "role_changed", name: "Phase B Target", from_role: "visitor", to_role: "reviewer" });
    expect((await accountsRepo.userById(t.db, target))!.role).toBe("reviewer");
    const self = await post("/api/internal/admin/accounts/actions", { action: "role_save", account: adminId, role: "reviewer" }, adminToken);
    expect(self.status).toBe(403);
    expect(self.json).toMatchObject({ code: "self_role_change" });
    expect((await accountsRepo.userById(t.db, adminId))!.role).toBe("admin");
  });

  it("crops serves the crop vocabulary", async () => {
    const r = await get("/api/internal/admin/crops", reviewerToken);
    expect(r.status).toBe(200);
    expect(r.json.data).toContainEqual(expect.objectContaining({ slug: "snapdragon", commonName: expect.any(String), varietyCount: expect.any(Number) }));
  });

  it("statistics overview + popularity serve the pinned shapes", async () => {
    const o = await get("/api/internal/admin/statistics/overview?range=7d", reviewerToken);
    expect(o.status).toBe(200);
    expect(o.json.data!.period).toMatchObject({ words: expect.any(String), caption: expect.stringContaining("Last 7 days") });
    expect(o.json.data!.cards).toHaveLength(4);
    const p = await get("/api/internal/admin/statistics/popularity?range=7d&signal=waitlist&show=10", reviewerToken);
    expect(p.status).toBe(200);
    expect(p.json.data).toMatchObject({ signal: "waitlist", shown: expect.any(Number), total: expect.any(Number), error: false });
    const v = await get("/api/internal/admin/statistics/popularity?range=7d&signal=views&show=10", reviewerToken);
    expect(v.status).toBe(200);
    expect(v.json.data).toMatchObject({ signal: "views", title: expect.any(String), valueLabel: expect.any(String) });
  });
});
