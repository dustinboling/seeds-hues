/**
 * Slice 0 on a throwaway D1 (Miniflare): roles + the role audit trail, and the dashboard's
 * queue counts + recent decisions. Who gets in (Cloudflare Access) is covered by
 * unit/access-jwt.test.ts and integration/internal-admin.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices, type Services } from "@/lib/services";
import * as accountsRepo from "@/lib/repositories/accounts";
import * as adminRepo from "@/lib/repositories/admin-auth";
import * as reviewRepo from "@/lib/repositories/admin";
import * as farmRepo from "@/lib/repositories/farm-submissions";
import { ServiceError } from "@/lib/services/ingest";

const SITE = "https://seeds.hues.flowers";

let t: TestD1;
let s: Services;
const clock = { t: Date.parse("2026-11-21T10:00:00.000Z") };
const now = () => new Date(clock.t);
const advance = (ms: number) => {
  clock.t += ms;
};
let extraId = 0;

async function makeUser(email: string, role: "visitor" | "reviewer" | "admin", name: string): Promise<number> {
  const u = await accountsRepo.insertUser(t.db, { email, name, phone: "5415550123", zip: "97448", usdaZone: "8b", role });
  return u!.id;
}

beforeAll(async () => {
  t = await createTestD1({ seed: false });
  s = createServices(t.db, { siteUrl: SITE, now });
  extraId = await makeUser("extra@example.com", "visitor", "Ex Tra");
}, 180_000);

afterAll(async () => {
  await t.dispose();
});

describe("roles resolve server-side; changes append the audit trail", () => {
  it("defaults to visitor; setAccountRole records from/to/actor in order", async () => {
    await expect(s.adminAuth.roleOf(extraId)).resolves.toBe("visitor");
    await expect(s.adminAuth.setAccountRole(extraId, "reviewer", "Ann Admin")).resolves.toEqual({ user_id: extraId, from_role: "visitor", to_role: "reviewer" });
    await expect(s.adminAuth.roleOf(extraId)).resolves.toBe("reviewer");
    await s.adminAuth.setAccountRole(extraId, "admin", "Ann Admin");
    const trail = await adminRepo.roleAuditFor(t.db, extraId);
    expect(trail.map((r) => [r.actor, r.fromRole, r.toRole])).toEqual([
      ["Ann Admin", "reviewer", "admin"],
      ["Ann Admin", "visitor", "reviewer"],
    ]);
  });

  it("unknown roles and accounts are refused", async () => {
    await expect(s.adminAuth.setAccountRole(extraId, "superadmin", "Ann Admin")).rejects.toBeInstanceOf(ServiceError);
    await expect(s.adminAuth.setAccountRole(999999, "admin", "Ann Admin")).rejects.toMatchObject({ status: 404 });
  });
});

describe("dashboard home reads the existing queues", () => {
  it("queue cards carry real counts + oldest age; duplicates honestly read zero", async () => {
    const at = (daysAgo: number) => new Date(clock.t - daysAgo * 86_400_000).toISOString();
    const item = (type: "seller_candidate" | "listing_match" | "new_variety" | "seller_correction" | "removal", daysAgo: number) =>
      reviewRepo.insertReviewItem(t.db, { type, groupKey: `${type}-${daysAgo}`, proposal: {}, reason: null, confidence: null, at: at(daysAgo) });
    await item("seller_candidate", 6);
    await item("seller_candidate", 1);
    await item("listing_match", 2);
    await item("new_variety", 3);
    await item("seller_correction", 4);
    await item("removal", 5);
    await farmRepo.insertFarmSubmission(t.db, {
      farmName: "Test Farm",
      contactName: "F Ann",
      contactEmail: "fann@example.com",
      city: "Springfield",
      state: "OR",
      website: "https://example.com",
      growsText: "grows",
      varietiesText: "v",
      authorized: true,
      businessPhone: "5415550199",
      turnstile: "dev_bypass",
      createdAt: at(0),
    });
    const { cards, totalWaiting } = await s.adminAuth.queueCards();
    const byKey = new Map(cards.map((c) => [c.key, c]));
    expect(byKey.get("duplicates")).toMatchObject({ count: 0, oldest: null });
    expect(byKey.get("sellers")).toMatchObject({ count: 3, oldest: at(6) });
    expect(byKey.get("listings")).toMatchObject({ count: 2, oldest: at(3) });
    expect(byKey.get("reports")).toMatchObject({ count: 2, oldest: at(5) });
    expect(totalWaiting).toBe(7);
    for (const c of cards) expect(c.href).toBe("/admin/review");
  });

  it("recent decisions merge queue outcomes with the role trail, newest first", async () => {
    advance(1000);
    const id = await reviewRepo.insertReviewItem(t.db, { type: "seller_candidate", groupKey: "decided-1", proposal: {}, reason: null, confidence: null, at: now().toISOString() });
    await reviewRepo.resolveReviewItem(t.db, id, "approved", now().toISOString());
    const decisions = await s.adminAuth.recentDecisions(6);
    expect(decisions[0]?.text).toBe(`Approved seller candidate #${id}`);
    expect(decisions.map((d) => d.text)).toContain("Ann Admin changed extra@example.com from Reviewer to Admin");
    const ats = decisions.map((d) => d.at);
    expect([...ats].sort().reverse()).toEqual(ats);
  });
});
