/**
 * Wishlist (visitor lists) data + API build — run 1 of 2 (muse-tasks/wishlist-data-build.md).
 *
 * Throwaway D1 + real migrations (Miniflare): migration 0020's tables, the wishlist service
 * (shared merge-chain resolver, atomic caps, deduped counts, batched ready_count) and the 8
 * /api/v1/account/lists… seams. Written FIRST against the unbuilt base (all red: no routes,
 * no tables, no service) and recorded failing before the implementation landed.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";
import type { RuntimeEnv } from "@/lib/api/runtime-env";
import type { UserRow } from "@/lib/repositories/accounts";

const ctx = vi.hoisted(() => ({ services: null as unknown, env: null as unknown }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));
vi.mock("@/lib/api/runtime-env", () => ({ getRuntimeEnv: async () => ctx.env, runtimeEnvFrom: (e: unknown) => e }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createDb } from "@/lib/db/client";
import { createServices } from "@/lib/services";
import { userById } from "@/lib/repositories/accounts";
import { resetTokenBuckets } from "@/lib/api/rate-limit";
import { TURNSTILE_TEST_KEYS } from "@/lib/turnstile";
import { PRIVATE_ACCOUNT_TABLES } from "@/lib/db/schema";
import { readSnapshotRows } from "@/lib/repositories/snapshot";
import * as accountRoute from "@/app/api/v1/account/[[...path]]/route";

const SITE = "https://seeds.hues.flowers";
const DUMMY_TOKEN = "XXXX.DUMMY.TOKEN.XXXX";

let t: TestD1;
let s: Services;
const clock = { t: Date.parse("2026-12-02T10:00:00.000Z") };
const now = () => new Date(clock.t);
const advance = (ms: number) => (clock.t += ms);

const siteverify = vi.fn(async (_u: string | URL | Request, init?: RequestInit) => {
  const f = init!.body as URLSearchParams;
  return Response.json({ success: f.get("secret") === TURNSTILE_TEST_KEYS.secretKey && Boolean(f.get("response")) });
}) as unknown as typeof fetch;

const raw = (sql: string, ...binds: unknown[]) => t.env.DB.prepare(sql).bind(...binds);
const rows = async <T = Record<string, unknown>>(sql: string, ...binds: unknown[]) => (await raw(sql, ...binds).all<T>()).results;

function build(db: TestD1["db"] = t.db) {
  return createServices(db, {
    snapshots: t.env.SNAPSHOTS,
    turnstileSecret: TURNSTILE_TEST_KEYS.secretKey,
    turnstileFetch: siteverify,
    siteUrl: SITE,
    now,
  });
}

type Handler = (req: Request, c: { params: Promise<Record<string, string | string[] | undefined>> }) => Promise<Response>;
let ipN = 0;
async function call(h: Handler, path: string, init: { method?: string; body?: unknown; cookie?: string; ip?: string; headers?: Record<string, string> } = {}) {
  const res = await h(
    new Request(`${SITE}${path}`, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        "cf-connecting-ip": init.ip ?? `198.51.100.${++ipN % 250}`,
        ...(init.cookie ? { Cookie: init.cookie } : {}),
        ...(init.headers ?? {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    }),
    { params: Promise.resolve({}) },
  );
  const json = (await res.json().catch(() => ({}))) as { data?: Record<string, unknown>; code?: string; detail?: string };
  return { status: res.status, headers: res.headers, json };
}
const cookieOf = (r: { headers: Headers }) => /sf_session=([^;]+)/.exec(r.headers.get("set-cookie") ?? "")![0];
const dataOf = <T>(r: { json: { data?: unknown } }) => r.json.data as T;

let emailN = 0;
const signup = (over: Record<string, unknown> = {}) => ({
  name: "Julie Season",
  email: `julie${++emailN}@example.com`,
  phone: `(541) 555-${String(2000 + emailN).slice(-4)}`,
  zip: "97448",
  turnstile_token: DUMMY_TOKEN,
  ...over,
});
async function createUser(over: Record<string, unknown> = {}) {
  const body = signup(over);
  const r = await call(accountRoute.POST, "/api/v1/account", { body });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  const id = (await rows<{ id: number }>("SELECT id FROM users WHERE email = ?", String(body.email).toLowerCase()))[0]!.id;
  return { id, cookie: cookieOf(r), body };
}

interface ListSummary {
  id: number;
  name: string;
  item_count: number;
  ready_count: number;
  updated_at: string;
}
async function mkList(cookie: string, name: string) {
  const r = await call(accountRoute.POST, "/api/v1/account/lists", { body: { name }, cookie });
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  return dataOf<ListSummary>(r);
}
async function addItem(cookie: string, listId: number, variety: string | number) {
  return call(accountRoute.POST, "/api/v1/account/lists/items/add", { body: { list_id: listId, variety }, cookie });
}
/** Service-level access (statement counting runs below HTTP so session reads don't pollute the count). */
const wlSvc = (svc: Services) =>
  (svc as unknown as { wishlists: { lists(u: UserRow): Promise<ListSummary[]> } }).wishlists;

/** Reserved slug pools (mutating tests never share slugs, so catalog mutations can't interfere). */
let pool: string[] = [];
let sourceId = 0;
let sellerId = 0;
const take = (n: number) => {
  const out = pool.slice(0, n);
  pool = pool.slice(n);
  expect(out).toHaveLength(n);
  return out;
};
/** Fresh unlisted slugs by offset (cap tests reuse one range across users — no catalog mutation there). */
async function querySlugs(n: number, offset: number) {
  return (
    await rows<{ slug: string }>(
      `SELECT slug FROM varieties v WHERE status = 'active' AND deleted_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM listings l WHERE l.variety_id = v.id) ORDER BY slug LIMIT ${n} OFFSET ${offset}`,
    )
  ).map((r) => r.slug);
}

beforeAll(async () => {
  t = await createTestD1();
  s = build();
  ctx.services = s;
  ctx.env = {
    siteUrl: SITE,
    corsOrigins: [SITE],
    rateLimiter: null,
    limiters: { search: null, reports: null, ingest: null },
    snapshots: t.env.SNAPSHOTS,
    revalidateToken: null,
    turnstileSecret: TURNSTILE_TEST_KEYS.secretKey,
    turnstileSiteKey: TURNSTILE_TEST_KEYS.siteKey,
    clickSalt: "test",
  } satisfies RuntimeEnv;
  // Unlisted active varieties only: listing state in every test is exactly what the test inserts.
  // take() serves the catalog-mutating tests from the head; cap tests query at offset 150+.
  pool = (await rows<{ slug: string }>(
    `SELECT slug FROM varieties v WHERE status = 'active' AND deleted_at IS NULL
     AND NOT EXISTS (SELECT 1 FROM listings l WHERE l.variety_id = v.id) ORDER BY slug LIMIT 150`,
  )).map((r) => r.slug);
  sourceId = (await rows<{ id: number }>("SELECT id FROM sources LIMIT 1"))[0]!.id;
  sellerId = (await rows<{ id: number }>("SELECT id FROM sellers WHERE eligibility = 'approved' AND status = 'active' AND listing_policy <> 'removed' AND deleted_at IS NULL LIMIT 1"))[0]!.id;
}, 180_000);
afterAll(async () => {
  await t?.dispose();
});
beforeEach(() => resetTokenBuckets());

async function varietyId(slug: string) {
  return (await rows<{ id: number }>("SELECT id FROM varieties WHERE slug = ?", slug))[0]!.id;
}

/** Bulk stored-row fixture (multi-row VALUES in ≤ 20-row statements — D1's 100-bind cap; no .batch, per the guardrail). */
async function bulkInsertItems(listId: number, ids: number[]) {
  const at = now().toISOString();
  for (let i = 0; i < ids.length; i += 20) {
    const chunk = ids.slice(i, i + 20);
    const placeholders = chunk.map(() => "(?, ?, ?, ?)").join(", ");
    const binds = chunk.flatMap((id) => [listId, id, `V${id}`, at]);
    await raw(`INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES ${placeholders}`, ...binds).run();
  }
}

describe("lists + names (SPEC §6.2–§6.3, WL-8 data half)", () => {
  it("create → 201 with the list; lists read carries it with zero counts", async () => {
    const u = await createUser();
    const list = await mkList(u.cookie, "Fall planting");
    expect(list).toMatchObject({ name: "Fall planting", item_count: 0, ready_count: 0 });
    const r = await call(accountRoute.GET, "/api/v1/account/lists", { cookie: u.cookie });
    expect(r.status).toBe(200);
    expect(dataOf<ListSummary[]>(r)).toEqual([{ ...list }]);
  });

  it("signed-out lists read is 401; names validate (blank/61 chars → 400, 60 ok)", async () => {
    expect((await call(accountRoute.GET, "/api/v1/account/lists")).status).toBe(401);
    const u = await createUser();
    expect((await call(accountRoute.POST, "/api/v1/account/lists", { body: { name: "   " }, cookie: u.cookie })).status).toBe(400);
    expect((await call(accountRoute.POST, "/api/v1/account/lists", { body: { name: "x".repeat(61) }, cookie: u.cookie })).status).toBe(400);
    const ok = await mkList(u.cookie, "y".repeat(60));
    expect(ok.name).toHaveLength(60);
  });

  it("duplicate names collide case-insensitively incl. non-ASCII (C-2: CAFÉ/café)", async () => {
    const u = await createUser();
    await mkList(u.cookie, "Fall planting");
    const dup = await call(accountRoute.POST, "/api/v1/account/lists", { body: { name: "  FALL PLANTING " }, cookie: u.cookie });
    expect(dup.status).toBe(409);
    expect(dup.json.code).toBe("duplicate_list_name");
    expect(dup.json.detail).toContain("Fall planting");
    await mkList(u.cookie, "CAFÉ beds");
    const dup2 = await call(accountRoute.POST, "/api/v1/account/lists", { body: { name: "café beds" }, cookie: u.cookie });
    expect(dup2.status).toBe(409);
    expect(dup2.json.code).toBe("duplicate_list_name");
    // Another account may use the same name (uniqueness is per-visitor).
    const v = await createUser();
    await mkList(v.cookie, "fall PLANTING");
  });

  it("rename: unchanged + case-only succeed and store as typed; another list's name refuses", async () => {
    const u = await createUser();
    const a = await mkList(u.cookie, "fall");
    const b = await mkList(u.cookie, "Spring beds");
    const same = await call(accountRoute.POST, "/api/v1/account/lists/rename", { body: { list_id: a.id, name: "fall" }, cookie: u.cookie });
    expect(same.status, JSON.stringify(same.json)).toBe(200);
    const cased = await call(accountRoute.POST, "/api/v1/account/lists/rename", { body: { list_id: a.id, name: "Fall" }, cookie: u.cookie });
    expect(cased.status).toBe(200);
    expect(dataOf<ListSummary>(cased).name).toBe("Fall");
    const clash = await call(accountRoute.POST, "/api/v1/account/lists/rename", { body: { list_id: a.id, name: "SPRING BEDS" }, cookie: u.cookie });
    expect(clash.status).toBe(409);
    expect(clash.json.code).toBe("duplicate_list_name");
    // The refused rename changed nothing.
    const r = await call(accountRoute.GET, "/api/v1/account/lists/detail?list=" + a.id, { cookie: u.cookie });
    expect(dataOf<{ list: ListSummary }>(r).list.name).toBe("Fall");
    expect(b.id).not.toBe(a.id);
  });

  it("lists read orders updated_at DESC, id DESC (id breaks timestamp ties)", async () => {
    const u = await createUser();
    const frozen = clock.t;
    const first = await mkList(u.cookie, "First");
    const second = await mkList(u.cookie, "Second");
    expect(clock.t).toBe(frozen); // same timestamp → id tiebreak decides
    advance(1000);
    const third = await mkList(u.cookie, "Third");
    const r = await call(accountRoute.GET, "/api/v1/account/lists", { cookie: u.cookie });
    expect(dataOf<ListSummary[]>(r).map((l) => l.id)).toEqual([third.id, second.id, first.id]);
  });

  it("delete removes the list and its items; unknown ids 404 without leaking", async () => {
    const u = await createUser();
    const [v] = take(1);
    const list = await mkList(u.cookie, "Doomed");
    expect((await addItem(u.cookie, list.id, v!)).status).toBe(200);
    const del = await call(accountRoute.POST, "/api/v1/account/lists/delete", { body: { list_id: list.id }, cookie: u.cookie });
    expect(del.status).toBe(200);
    expect(await rows("SELECT id FROM wishlist_lists WHERE id = ?", list.id)).toHaveLength(0);
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", list.id)).toHaveLength(0);
    const gone = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${list.id}`, { cookie: u.cookie });
    expect(gone.status).toBe(404);
    expect(gone.json.code).toBe("list_not_found");
  });
});

describe("name uniqueness under concurrency (F-1 repair: the C-2 unique index is the arbiter)", () => {
  it("two concurrent renames to the same normalized name: exactly one wins, the loser gets duplicate_list_name", async () => {
    const u = await createUser();
    const a = await mkList(u.cookie, "Alpha");
    const b = await mkList(u.cookie, "Beta");
    // Case variants of one normalized name — both racers collide iff normalization agrees.
    const [r1, r2] = await Promise.all([
      call(accountRoute.POST, "/api/v1/account/lists/rename", { body: { list_id: a.id, name: "Same Name" }, cookie: u.cookie }),
      call(accountRoute.POST, "/api/v1/account/lists/rename", { body: { list_id: b.id, name: "SAME NAME" }, cookie: u.cookie }),
    ]);
    expect([r1.status, r2.status].sort(), JSON.stringify([r1.json, r2.json])).toEqual([200, 409]);
    const dup = [r1, r2].filter((r) => r.status === 409);
    expect(dup).toHaveLength(1);
    expect(dup[0]!.json.code).toBe("duplicate_list_name");
    expect(dup[0]!.json.detail).toMatch(/SAME NAME/i);
    expect(await rows("SELECT id FROM wishlist_lists WHERE user_id = ? AND name_normalized = ?", u.id, "same name")).toHaveLength(1);
    expect(await rows("SELECT id FROM wishlist_lists WHERE user_id = ?", u.id)).toHaveLength(2);
  });

  // NOTE (F-1 repair scope): a create-racing-a-rename case was probed at this same Promise.all
  // construction (1v1 and mixed) but the construction does not interleave it — the create's
  // single-statement guarded write serializes before the rename's check lands, so both shapes
  // pass on the unfixed head and prove nothing. The same unique index + translation covers that
  // interleaving (a raced create lands in the classification path via ON CONFLICT DO NOTHING);
  // the rename-loser translation above is the shared machinery both holes close through.
});

describe("ownership + membership seams (SPEC §8.5, §10.2)", () => {
  it("another account's list id answers the no-leak not-found on detail/delete/rename/items", async () => {
    const owner = await createUser();
    const snooper = await createUser();
    const [v] = take(1);
    const list = await mkList(owner.cookie, "Secret Saffron Scheme");
    expect((await addItem(owner.cookie, list.id, v!)).status).toBe(200);
    const detail = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${list.id}`, { cookie: snooper.cookie });
    expect(detail.status).toBe(404);
    expect(detail.json.code).toBe("list_not_found");
    expect(JSON.stringify(detail.json)).not.toContain("Secret Saffron Scheme");
    const del = await call(accountRoute.POST, "/api/v1/account/lists/delete", { body: { list_id: list.id }, cookie: snooper.cookie });
    expect(del.status).toBe(404);
    expect(del.json.code).toBe("list_not_found");
    expect(JSON.stringify(del.json)).not.toContain("Secret Saffron Scheme");
    const ren = await call(accountRoute.POST, "/api/v1/account/lists/rename", { body: { list_id: list.id, name: "Hijacked" }, cookie: snooper.cookie });
    expect(ren.status).toBe(404);
    const add = await addItem(snooper.cookie, list.id, v!);
    expect(add.status).toBe(404);
    expect(add.json.code).toBe("list_not_found");
    const rem = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: v! }, cookie: snooper.cookie });
    expect(rem.status).toBe(404);
    // Nothing changed.
    expect(await rows("SELECT name FROM wishlist_lists WHERE id = ?", list.id)).toMatchObject([{ name: "Secret Saffron Scheme" }]);
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", list.id)).toHaveLength(1);
  });

  it("add of an unknown variety is a problem; add/remove no-ops succeed without bumping updated_at", async () => {
    const u = await createUser();
    const [v] = take(1);
    const list = await mkList(u.cookie, "Basics");
    const before = list.updated_at;
    const unknown = await addItem(u.cookie, list.id, "no-such-variety-zzq");
    expect(unknown.status).toBe(404);
    expect(unknown.json.code).toBe("variety_not_found");
    advance(5000);
    const first = await addItem(u.cookie, list.id, v!);
    expect(first.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(first)).toMatchObject({ list_id: list.id, variety: v, added: true, on_list: true });
    const bumped = (await rows<{ updated_at: string }>("SELECT updated_at FROM wishlist_lists WHERE id = ?", list.id))[0]!.updated_at;
    expect(bumped).not.toBe(before);
    advance(5000);
    const again = await addItem(u.cookie, list.id, v!);
    expect(again.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(again)).toMatchObject({ added: false, on_list: true });
    expect((await rows<{ n: number }>("SELECT count(*) n FROM wishlist_items WHERE list_id = ?", list.id))[0]!.n).toBe(1);
    expect((await rows<{ updated_at: string }>("SELECT updated_at FROM wishlist_lists WHERE id = ?", list.id))[0]!.updated_at).toBe(bumped);
    const noopRem = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: v! }, cookie: u.cookie });
    expect(noopRem.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(noopRem)).toMatchObject({ removed: true, on_list: false });
    const bumped2 = (await rows<{ updated_at: string }>("SELECT updated_at FROM wishlist_lists WHERE id = ?", list.id))[0]!.updated_at;
    expect(bumped2).not.toBe(bumped);
    advance(5000);
    const noopRem2 = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: v! }, cookie: u.cookie });
    expect(noopRem2.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(noopRem2)).toMatchObject({ removed: false, on_list: false });
    expect((await rows<{ updated_at: string }>("SELECT updated_at FROM wishlist_lists WHERE id = ?", list.id))[0]!.updated_at).toBe(bumped2);
  });

  it("add accepts a numeric variety id as well as a slug", async () => {
    const u = await createUser();
    const [v] = take(1);
    const vid = await varietyId(v!);
    const list = await mkList(u.cookie, "Numeric");
    const r = await addItem(u.cookie, list.id, vid);
    expect(r.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(r)).toMatchObject({ list_id: list.id, variety: v, added: true, on_list: true });
    expect(await rows("SELECT variety_id FROM wishlist_items WHERE list_id = ?", list.id)).toMatchObject([{ variety_id: vid }]);
  });

  it("membership: signed-out is { signed_in: false }; signed-in carries ids + deduped summaries in MRU order", async () => {
    const [v, w] = take(2);
    const out = await call(accountRoute.GET, `/api/v1/account/lists/membership?variety=${v}`);
    expect(out.status).toBe(200);
    expect(out.json.data).toEqual({ signed_in: false });
    const u = await createUser();
    const a = await mkList(u.cookie, "A list");
    advance(1000);
    const b = await mkList(u.cookie, "B list");
    expect((await addItem(u.cookie, b.id, v!)).status).toBe(200);
    expect((await addItem(u.cookie, a.id, w!)).status).toBe(200);
    const r = await call(accountRoute.GET, `/api/v1/account/lists/membership?variety=${v}`, { cookie: u.cookie });
    expect(r.status).toBe(200);
    const data = dataOf<{ signed_in: boolean; member_list_ids: number[]; lists: ListSummary[] }>(r);
    expect(data.signed_in).toBe(true);
    expect(data.member_list_ids).toEqual([b.id]);
    // MRU order (b was item-touched after a's creation), deduped counts.
    expect(data.lists.map((l) => l.id)).toEqual([b.id, a.id]);
    expect(data.lists).toMatchObject([
      { id: b.id, name: "B list", item_count: 1, ready_count: 0 },
      { id: a.id, name: "A list", item_count: 1, ready_count: 0 },
    ]);
  });
});

describe("merge-chain resolver + writes (Q-2, C-5/C-6, WL-7 data half)", () => {
  it("add of a merged slug stores the survivor with the survivor's snapshot name", async () => {
    const u = await createUser();
    const [m, s] = take(2);
    const mid = await varietyId(m!);
    const sid = await varietyId(s!);
    await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE id = ?", sid, mid).run();
    const list = await mkList(u.cookie, "Merges");
    const r = await addItem(u.cookie, list.id, m!);
    expect(r.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(r)).toMatchObject({ variety: s, added: true, on_list: true });
    const stored = await rows<Record<string, unknown>>("SELECT variety_id, variety_name FROM wishlist_items WHERE list_id = ?", list.id);
    expect(stored).toHaveLength(1);
    expect(stored[0]!.variety_id).toBe(sid);
    const survivorName = (await rows<{ variety_name: string }>("SELECT variety_name FROM varieties WHERE id = ?", sid))[0]!.variety_name;
    expect(stored[0]!.variety_name).toBe(survivorName);
  });

  it("add of a merged slug whose survivor is a member is an idempotent no-op", async () => {
    const u = await createUser();
    const [m, s] = take(2);
    const mid = await varietyId(m!);
    const sid = await varietyId(s!);
    await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE id = ?", sid, mid).run();
    const list = await mkList(u.cookie, "Merges");
    expect((await addItem(u.cookie, list.id, s!)).status).toBe(200);
    const before = (await rows<{ updated_at: string }>("SELECT updated_at FROM wishlist_lists WHERE id = ?", list.id))[0]!.updated_at;
    advance(5000);
    const r = await addItem(u.cookie, list.id, m!);
    expect(r.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(r)).toMatchObject({ added: false, on_list: true });
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", list.id)).toHaveLength(1);
    expect((await rows<{ updated_at: string }>("SELECT updated_at FROM wishlist_lists WHERE id = ?", list.id))[0]!.updated_at).toBe(before);
  });

  it("remove of a merged group deletes the stored merged row; deduped pair deletes BOTH rows", async () => {
    const u = await createUser();
    const [m, s] = take(2);
    const mid = await varietyId(m!);
    const sid = await varietyId(s!);
    await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE id = ?", sid, mid).run();
    const at = now().toISOString();
    // Stored merged row only (pre-merge save): remove by survivor slug deletes it.
    const solo = await mkList(u.cookie, "Solo");
    await raw("INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES (?, ?, ?, ?)", solo.id, mid, "Merged Ghost", at).run();
    const r1 = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: solo.id, variety: s! }, cookie: u.cookie });
    expect(r1.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(r1)).toMatchObject({ removed: true });
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", solo.id)).toHaveLength(0);
    // Deduped pair (merged row + survivor row rendering as one group): one remove deletes both.
    const duo = await mkList(u.cookie, "Duo");
    await raw("INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES (?, ?, ?, ?)", duo.id, mid, "Merged Ghost", at).run();
    await raw("INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES (?, ?, ?, ?)", duo.id, sid, "Survivor", at).run();
    const r2 = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: duo.id, variety: s! }, cookie: u.cookie });
    expect(r2.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(r2)).toMatchObject({ removed: true });
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", duo.id)).toHaveLength(0);
  });

  it("membership reads a stored merged row as survivor membership; counts dedupe after a merge", async () => {
    const u = await createUser();
    const [m, s] = take(2);
    const mid = await varietyId(m!);
    const sid = await varietyId(s!);
    const list = await mkList(u.cookie, "Dedupe");
    expect((await addItem(u.cookie, list.id, m!)).status).toBe(200);
    // The merge lands after the save: the stored row now resolves to the survivor.
    await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE id = ?", sid, mid).run();
    const mem = await call(accountRoute.GET, `/api/v1/account/lists/membership?variety=${s}`, { cookie: u.cookie });
    expect(dataOf<{ member_list_ids: number[] }>(mem).member_list_ids).toEqual([list.id]);
    const lists = await call(accountRoute.GET, "/api/v1/account/lists", { cookie: u.cookie });
    expect(dataOf<ListSummary[]>(lists)).toMatchObject([{ id: list.id, item_count: 1 }]);
  });

  it("terminal remove by stored variety_id and by item id each delete exactly that row", async () => {
    const u = await createUser();
    const [gone] = take(1);
    const gid = await varietyId(gone!);
    await raw("UPDATE varieties SET deleted_at = ? WHERE id = ?", now().toISOString(), gid).run();
    const at = now().toISOString();
    const list = await mkList(u.cookie, "Terminal");
    await raw("INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES (?, ?, ?, ?)", list.id, gid, "Gone One", at).run();
    await raw("INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES (?, ?, ?, ?)", list.id, 999991, "Gone Two", at).run();
    const itemTwo = (await rows<{ id: number }>("SELECT id FROM wishlist_items WHERE list_id = ? AND variety_id = 999991", list.id))[0]!.id;
    // By stored variety_id (numeric, matching a stored row).
    const r1 = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: String(gid) }, cookie: u.cookie });
    expect(r1.status).toBe(200);
    expect(await rows("SELECT variety_id FROM wishlist_items WHERE list_id = ?", list.id)).toMatchObject([{ variety_id: 999991 }]);
    // By item id (numeric, matching no stored variety_id in the list).
    const r2 = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: itemTwo }, cookie: u.cookie });
    expect(r2.status).toBe(200);
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", list.id)).toHaveLength(0);
  });

  it("BB-1: a numeric that is one row's variety_id and another row's item id resolves as the variety_id", async () => {
    const u = await createUser();
    const list = await mkList(u.cookie, "Collision");
    const at = now().toISOString();
    // Row one: item id 41001, stored variety_id 42001. Row two: item id 42001, stored variety_id 43001.
    await raw("INSERT INTO wishlist_items (id, list_id, variety_id, variety_name, created_at) VALUES (41001, ?, 42001, 'Ghost One', ?)", list.id, at).run();
    await raw("INSERT INTO wishlist_items (id, list_id, variety_id, variety_name, created_at) VALUES (42001, ?, 43001, 'Ghost Two', ?)", list.id, at).run();
    const r = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: 42001 }, cookie: u.cookie });
    expect(r.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(r)).toMatchObject({ removed: true });
    // WL-7's terminal assertion: the intended row, and only that row, is gone.
    expect(await rows("SELECT id, variety_id FROM wishlist_items WHERE list_id = ?", list.id)).toMatchObject([{ id: 42001, variety_id: 43001 }]);
  });
});

describe("caps (Q-D1, WL-15 data half)", () => {
  it("the 51st list refuses 409 list_limit_reached", async () => {
    const u = await createUser();
    for (let i = 1; i <= 50; i++) await mkList(u.cookie, `Season ${i}`);
    const over = await call(accountRoute.POST, "/api/v1/account/lists", { body: { name: "Season 51" }, cookie: u.cookie });
    expect(over.status).toBe(409);
    expect(over.json.code).toBe("list_limit_reached");
    expect((await rows<{ n: number }>("SELECT count(*) n FROM wishlist_lists WHERE user_id = ?", u.id))[0]!.n).toBe(50);
  });

  it("the 501st item refuses 409 list_item_limit_reached; an idempotent add at 500 still succeeds", async () => {
    const u = await createUser();
    const slugs = await querySlugs(501, 150);
    const list = await mkList(u.cookie, "Full");
    const ids = await Promise.all(slugs.slice(0, 500).map((slug) => varietyId(slug)));
    await bulkInsertItems(list.id, ids);
    const over = await addItem(u.cookie, list.id, slugs[500]!);
    expect(over.status).toBe(409);
    expect(over.json.code).toBe("list_item_limit_reached");
    // Q-D1 rule 4: re-adding an existing member at a full 500 is a success no-op.
    const noop = await addItem(u.cookie, list.id, slugs[0]!);
    expect(noop.status).toBe(200);
    expect(dataOf<Record<string, unknown>>(noop)).toMatchObject({ added: false, on_list: true });
    expect((await rows<{ n: number }>("SELECT count(*) n FROM wishlist_items WHERE list_id = ?", list.id))[0]!.n).toBe(500);
  });

  it("concurrent adds racing past the cap do not overshoot (atomic enforcement)", async () => {
    const u = await createUser();
    const slugs = await querySlugs(25, 150);
    const list = await mkList(u.cookie, "Race");
    // 495 stored rows; 20 parallel adds race for the last 5 slots (5 slugs spare).
    const base = await Promise.all((await querySlugs(495, 175)).map((slug) => varietyId(slug)));
    await bulkInsertItems(list.id, base);
    const racers = slugs.slice(0, 20);
    const results = await Promise.all(racers.map((slug) => addItem(u.cookie, list.id, slug)));
    const ok = results.filter((r) => r.status === 200);
    const capped = results.filter((r) => r.status === 409 && (r.json as { code?: string }).code === "list_item_limit_reached");
    expect(results.map((r) => r.status).sort()).toEqual([...Array(ok.length).fill(200), ...Array(capped.length).fill(409)].sort());
    expect(ok).toHaveLength(5);
    expect(capped).toHaveLength(15);
    expect((await rows<{ n: number }>("SELECT count(*) n FROM wishlist_items WHERE list_id = ?", list.id))[0]!.n).toBe(500);
  });
});

describe("ready_count (Q-D2)", () => {
  async function seedListing(varietySlug: string, opts: { status?: string; availability?: string; seller?: number }) {
    const vid = await varietyId(varietySlug);
    const at = now().toISOString();
    const r = await raw(
      "INSERT INTO listings (variety_id, seller_id, source_id, status, availability, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      vid, opts.seller ?? sellerId, sourceId, opts.status ?? "active", opts.availability ?? "in_stock", at, at,
    ).run();
    return Number((r.meta as unknown as { last_row_id: number }).last_row_id);
  }

  it("only visible in-stock listings count; preorder/sold-out/non-visible do not", async () => {
    const u = await createUser();
    const [ins, pre, out, hid] = take(4);
    await seedListing(ins!, { availability: "in_stock" });
    await seedListing(pre!, { availability: "preorder" });
    await seedListing(out!, { availability: "sold_out" });
    // Non-visible in-stock: the seller is unapproved, so no public surface shows the listing.
    const sat = now().toISOString();
    await raw("INSERT INTO sellers (slug, name, type, provenance, eligibility, created_at, updated_at) VALUES (?, ?, 'retail', 'research-candidate', 'candidate', ?, ?)", "hidden-farm-zzq", "Hidden Farm", sat, sat).run();
    const hiddenSeller = (await rows<{ id: number }>("SELECT id FROM sellers WHERE slug = 'hidden-farm-zzq'"))[0]!.id;
    await seedListing(hid!, { availability: "in_stock", seller: hiddenSeller });
    const list = await mkList(u.cookie, "Stocks");
    for (const slug of [ins, pre, out, hid]) expect((await addItem(u.cookie, list.id, slug!)).status).toBe(200);
    const r = await call(accountRoute.GET, "/api/v1/account/lists", { cookie: u.cookie });
    expect(dataOf<ListSummary[]>(r)).toMatchObject([{ id: list.id, item_count: 4, ready_count: 1 }]);
    const detail = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${list.id}`, { cookie: u.cookie });
    expect(dataOf<{ list: ListSummary }>(detail).list).toMatchObject({ item_count: 4, ready_count: 1 });
  });

  it("two lists sharing varieties agree with each other and with the detail read", async () => {
    const u = await createUser();
    const [a, b, c] = take(3);
    await seedListing(a!, { availability: "in_stock" });
    const one = await mkList(u.cookie, "One");
    const two = await mkList(u.cookie, "Two");
    for (const slug of [a, b, c]) expect((await addItem(u.cookie, one.id, slug!)).status).toBe(200);
    for (const slug of [a, b]) expect((await addItem(u.cookie, two.id, slug!)).status).toBe(200);
    const r = await call(accountRoute.GET, "/api/v1/account/lists", { cookie: u.cookie });
    const byId = new Map(dataOf<ListSummary[]>(r).map((l) => [l.id, l]));
    expect(byId.get(one.id)).toMatchObject({ item_count: 3, ready_count: 1 });
    expect(byId.get(two.id)).toMatchObject({ item_count: 2, ready_count: 1 });
    for (const id of [one.id, two.id]) {
      const d = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${id}`, { cookie: u.cookie });
      expect(dataOf<{ list: ListSummary }>(d).list).toMatchObject(byId.get(id)!);
    }
  });

  it("the batched shape holds: statement count does not grow with list count", async () => {
    const [a, b, c] = take(3);
    // One user with 1 list, one with 6 — the same 3 distinct varieties in every list.
    const solo = await createUser();
    const soloList = await mkList(solo.cookie, "Solo");
    for (const slug of [a, b, c]) expect((await addItem(solo.cookie, soloList.id, slug!)).status).toBe(200);
    const multi = await createUser();
    for (let i = 0; i < 6; i++) {
      const l = await mkList(multi.cookie, `Multi ${i}`);
      for (const slug of [a, b, c]) expect((await addItem(multi.cookie, l.id, slug!)).status).toBe(200);
    }
    const counter = { n: 0 };
    const counting = new Proxy(t.env.DB, {
      get(target, prop, receiver) {
        if (prop === "prepare") {
          const orig = Reflect.get(target, prop, receiver) as (...args: unknown[]) => unknown;
          return (...args: unknown[]) => {
            counter.n++;
            return orig(...args);
          };
        }
        const v = Reflect.get(target, prop, receiver) as unknown;
        return typeof v === "function" ? (v as (...a: never[]) => unknown).bind(target) : v;
      },
    });
    const cs = build(createDb(counting as unknown as D1Database));
    const soloRow = (await userById(t.db, solo.id))!;
    const multiRow = (await userById(t.db, multi.id))!;
    counter.n = 0;
    const soloLists = await wlSvc(cs).lists(soloRow);
    const soloStatements = counter.n;
    counter.n = 0;
    const multiLists = await wlSvc(cs).lists(multiRow);
    const multiStatements = counter.n;
    expect(soloLists).toHaveLength(1);
    expect(multiLists).toHaveLength(6);
    expect(multiStatements).toBe(soloStatements);
  });
});

describe("detail read (SPEC §10.2)", () => {
  interface DetailItem {
    id: number;
    variety_id: number;
    variety_name: string;
    terminal: boolean;
    variety: { slug: string; varietyName: string } | null;
    listings: { id: number; availability: string; seller: { slug: string } }[];
    on_waitlist: boolean;
  }
  interface Detail {
    list: ListSummary;
    items: DetailItem[];
  }

  it("resolved items carry the variety summary, in-stock-first listings, stored ids and waitlist state", async () => {
    const u = await createUser();
    const [listed, bare, joined] = take(3);
    // Two listings on one variety: sold-out from one seller, in-stock from another → in-stock first.
    const listedId = await varietyId(listed!);
    const lat = now().toISOString();
    await raw("INSERT INTO listings (variety_id, seller_id, source_id, status, availability, product_url, created_at, updated_at) VALUES (?, ?, ?, 'active', 'sold_out', 'https://a.example/p', ?, ?)", listedId, sellerId, sourceId, lat, lat).run();
    const seller2 = (await rows<{ id: number }>("SELECT id FROM sellers WHERE id <> ? AND eligibility = 'approved' AND status = 'active' AND listing_policy <> 'removed' AND deleted_at IS NULL LIMIT 1", sellerId))[0]!.id;
    await raw("INSERT INTO listings (variety_id, seller_id, source_id, status, availability, product_url, created_at, updated_at) VALUES (?, ?, ?, 'active', 'in_stock', 'https://b.example/p', ?, ?)", listedId, seller2, sourceId, lat, lat).run();
    // joined: zero listings, on the visitor's waiting list via the shipped seam.
    const join = await call(accountRoute.POST, "/api/v1/account/waitlist/join", { body: { variety: joined }, cookie: u.cookie });
    expect(join.status, JSON.stringify(join.json)).toBe(200);
    const list = await mkList(u.cookie, "Detail");
    for (const slug of [listed, bare, joined]) expect((await addItem(u.cookie, list.id, slug!)).status).toBe(200);
    const r = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${list.id}`, { cookie: u.cookie });
    expect(r.status).toBe(200);
    const detail = dataOf<Detail>(r);
    expect(detail.list).toMatchObject({ id: list.id, item_count: 3, ready_count: 1 });
    expect(detail.items).toHaveLength(3);
    const bySlug = new Map(detail.items.map((i) => [i.variety!.slug, i]));
    const li = bySlug.get(listed!)!;
    expect(li.terminal).toBe(false);
    expect(li.variety_id).toBe(listedId);
    expect(typeof li.id).toBe("number");
    expect(li.listings.map((l) => l.availability)).toEqual(["in_stock", "sold_out"]);
    expect(li.on_waitlist).toBe(false);
    expect(bySlug.get(bare!)!.on_waitlist).toBe(false);
    expect(bySlug.get(joined!)!.on_waitlist).toBe(true);
    expect(bySlug.get(joined!)!.listings).toEqual([]);
    // No price anywhere in this build's payloads.
    expect(JSON.stringify(r.json)).not.toMatch(/price/i);
  });

  it("terminal items render the snapshot name with no variety, no listings, Remove only (stored ids carried)", async () => {
    const u = await createUser();
    const [gone] = take(1);
    const gid = await varietyId(gone!);
    await raw("UPDATE varieties SET deleted_at = ? WHERE id = ?", now().toISOString(), gid).run();
    const list = await mkList(u.cookie, "Terminal detail");
    const at = now().toISOString();
    await raw("INSERT INTO wishlist_items (list_id, variety_id, variety_name, created_at) VALUES (?, ?, ?, ?)", list.id, gid, "Snapshot Name", at).run();
    const r = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${list.id}`, { cookie: u.cookie });
    const detail = dataOf<Detail>(r);
    expect(detail.items).toHaveLength(1);
    expect(detail.items[0]).toMatchObject({ variety_id: gid, variety_name: "Snapshot Name", terminal: true, variety: null, listings: [], on_waitlist: false });
    expect(typeof detail.items[0]!.id).toBe("number");
    // The carried stored variety_id is a working Remove path.
    const rem = await call(accountRoute.POST, "/api/v1/account/lists/items/remove", { body: { list_id: list.id, variety: detail.items[0]!.variety_id }, cookie: u.cookie });
    expect(rem.status).toBe(200);
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", list.id)).toHaveLength(0);
  });

  it("merged items render as the survivor and dedupe against a directly saved survivor", async () => {
    const u = await createUser();
    const [m, s] = take(2);
    const mid = await varietyId(m!);
    const sid = await varietyId(s!);
    const list = await mkList(u.cookie, "Survivor");
    expect((await addItem(u.cookie, list.id, m!)).status).toBe(200);
    await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE id = ?", sid, mid).run();
    expect((await addItem(u.cookie, list.id, s!)).status).toBe(200);
    // Two stored rows, one rendered group (deduped by resolved identity).
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", list.id)).toHaveLength(2);
    const r = await call(accountRoute.GET, `/api/v1/account/lists/detail?list=${list.id}`, { cookie: u.cookie });
    const detail = dataOf<Detail>(r);
    expect(detail.list.item_count).toBe(1);
    expect(detail.items).toHaveLength(1);
    expect(detail.items[0]!.variety!.slug).toBe(s);
    expect(detail.items[0]!.terminal).toBe(false);
  });
});

describe("privacy (WL-11 data half)", () => {
  it("both tables are private: absent from the snapshot, sync snapshot and sync changes", async () => {
    expect(PRIVATE_ACCOUNT_TABLES).toContain("wishlist_lists");
    expect(PRIVATE_ACCOUNT_TABLES).toContain("wishlist_items");
    const u = await createUser({ name: "Wishlist Sentinel" });
    const [v] = take(1);
    const list = await mkList(u.cookie, "Sentinel Wishlist Zzqx");
    expect((await addItem(u.cookie, list.id, v!)).status).toBe(200);
    const snap = await readSnapshotRows(t.db);
    expect(Object.keys(snap)).not.toContain("wishlist_lists");
    expect(Object.keys(snap)).not.toContain("wishlist_items");
    const outputs = [JSON.stringify(snap), JSON.stringify(await s.sync.snapshot()), JSON.stringify(await s.sync.changes(0, 1000))];
    for (const out of outputs) {
      for (const needle of ["Sentinel Wishlist Zzqx", "wishlist_lists", "wishlist_items"]) {
        expect(out, needle).not.toContain(needle);
      }
    }
    expect(list.id).toBeGreaterThan(0);
  });

  it("account deletion removes the visitor's lists + items and nothing else's", async () => {
    const doomed = await createUser();
    const spared = await createUser();
    const [a, b] = take(2);
    const l1 = await mkList(doomed.cookie, "Doomed list");
    expect((await addItem(doomed.cookie, l1.id, a!)).status).toBe(200);
    const l2 = await mkList(spared.cookie, "Spared list");
    expect((await addItem(spared.cookie, l2.id, b!)).status).toBe(200);
    const del = await call(accountRoute.POST, "/api/v1/account/delete", { body: { confirm: "DELETE" }, cookie: doomed.cookie });
    expect(del.status).toBe(200);
    expect(await rows("SELECT id FROM wishlist_lists WHERE user_id = ?", doomed.id)).toHaveLength(0);
    expect(await rows("SELECT i.id FROM wishlist_items i JOIN wishlist_lists l ON l.id = i.list_id WHERE l.user_id = ?", doomed.id)).toHaveLength(0);
    expect(await rows("SELECT id FROM wishlist_lists WHERE id = ?", l2.id)).toHaveLength(1);
    expect(await rows("SELECT id FROM wishlist_items WHERE list_id = ?", l2.id)).toHaveLength(1);
  });
});
