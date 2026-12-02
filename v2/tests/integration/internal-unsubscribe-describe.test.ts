/**
 * Slice 9 Phase B (Deliverable 1): GET /api/internal/unsubscribe/describe on a throwaway
 * seeded D1. A valid variety token names its scope, a valid all token answers without a
 * variety, and every invalid shape (bad signature, malformed, missing) is a 404
 * invalid_token problem — never a 500, never a scope. The read changes nothing.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";

const ctx = vi.hoisted(() => ({ services: null as unknown }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";
import { signUnsubscribe } from "@/lib/accounts";
import * as accountsRepo from "@/lib/repositories/accounts";
import * as wl from "@/lib/repositories/waitlist";
import * as describeRoute from "@/app/api/internal/unsubscribe/describe/route";

const SITE = "https://seeds.hues.flowers";
const UNSUB_KEY = "test-unsubscribe-key-phase-b";

let t: TestD1;
let s: Services;
const clock = { t: Date.parse("2026-11-24T10:00:00.000Z") };
const now = () => new Date(clock.t);

let userId = 0;
let varietyId = 0;
let varietySlug = "";
let varietyName = "";
let lonelyVarietyId = 0;
let validVarietyToken = "";
let lonelyVarietyToken = "";
let validAllToken = "";

async function get(token: string | null) {
  const url = token === null ? `${SITE}/api/internal/unsubscribe/describe` : `${SITE}/api/internal/unsubscribe/describe?token=${encodeURIComponent(token)}`;
  const res = await describeRoute.GET(new Request(url));
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: res.status, headers: res.headers, json };
}

beforeAll(async () => {
  t = await createTestD1();
  s = createServices(t.db, { siteUrl: SITE, unsubscribeKey: UNSUB_KEY, now });
  ctx.services = s;
  const u = await accountsRepo.insertUser(t.db, { email: "describe@example.com", name: "Describe Me", phone: "5415550123", zip: "97448", usdaZone: "8b", role: "visitor" });
  userId = u!.id;
  const v = (await t.env.DB.prepare("SELECT id, slug, variety_name FROM varieties WHERE slug = 'zinnia-dearest-orange-creamsicle'").first<{ id: number; slug: string; variety_name: string }>())!;
  varietyId = v.id;
  varietySlug = v.slug;
  varietyName = v.variety_name;
  const lonely = (await t.env.DB.prepare("SELECT id FROM varieties WHERE slug = 'zinnia-dearest-joanna-lavender-frost'").first<{ id: number }>())!;
  lonelyVarietyId = lonely.id;
  expect(await wl.joinWaitlist(t.db, userId, varietyId, now().toISOString())).toBe(true);
  validVarietyToken = await signUnsubscribe(UNSUB_KEY, { kind: "variety", userId, varietyId });
  lonelyVarietyToken = await signUnsubscribe(UNSUB_KEY, { kind: "variety", userId, varietyId: lonelyVarietyId });
  validAllToken = await signUnsubscribe(UNSUB_KEY, { kind: "all", userId });
}, 180_000);

afterAll(async () => {
  await t.dispose();
});

describe("describe with a valid variety token", () => {
  it("200 with the kind + the waitlist entry's variety name", async () => {
    const r = await get(validVarietyToken);
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ data: { kind: "variety", variety: { name: varietyName, slug: varietySlug } } });
    expect((r.json!.meta as Record<string, unknown>).generated_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(r.headers.get("content-type")).toContain("application/json");
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
});

describe("describe with an entry-less variety scope", () => {
  it("200 with variety null (nothing waited-for, nothing named)", async () => {
    const r = await get(lonelyVarietyToken);
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ data: { kind: "variety", variety: null } });
  });
});

describe("describe with a valid all token", () => {
  it("200 with kind all and no variety", async () => {
    const r = await get(validAllToken);
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ data: { kind: "all", variety: null } });
  });
});

describe("describe with invalid tokens", () => {
  it("a forged signature is 404 invalid_token with no scope", async () => {
    const forged = await signUnsubscribe("wrong-key", { kind: "all", userId });
    const r = await get(forged);
    expect(r.status).toBe(404);
    expect(r.json).toMatchObject({ status: 404, code: "invalid_token" });
    expect(r.json).not.toHaveProperty("data");
  });

  it("malformed tokens are 404 invalid_token, never a 500", async () => {
    for (const bad of ["not-a-token", "u1.v2", `${validAllToken}x`, "u1.all.not-base64!!!`", ""]) {
      const r = await get(bad);
      expect(r.status, bad).toBe(404);
      expect(r.json, bad).toMatchObject({ code: "invalid_token" });
    }
  });

  it("a missing token is 404 invalid_token", async () => {
    const r = await get(null);
    expect(r.status).toBe(404);
    expect(r.json).toMatchObject({ code: "invalid_token" });
  });
});

describe("describe changes nothing", () => {
  it("entries and the opt-out flag are untouched by every read above", async () => {
    const entries = await t.env.DB.prepare("SELECT variety_id FROM waitlist_entries WHERE user_id = ?").bind(userId).all<{ variety_id: number }>();
    expect(entries.results.map((e) => e.variety_id)).toEqual([varietyId]);
    const u = await accountsRepo.userById(t.db, userId);
    expect(u!.notifyOptOut).toBe(false);
  });
});
