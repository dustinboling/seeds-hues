/**
 * The key-authenticated review-reject write on a throwaway D1 (Miniflare):
 * POST /api/v1/admin/review/:id/reject through the real route handler. The reject
 * reason must land in review_items.decision_note (mirroring the admin-panel path
 * and the API-key approve note); rejecting without one keeps today's null note.
 * Duplicate holds stay refused here — this route must never widen what the
 * generic API key can decide.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";
import type { RuntimeEnv } from "@/lib/api/runtime-env";

const ctx = vi.hoisted(() => ({ services: null as unknown, env: null as unknown }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));
vi.mock("@/lib/api/runtime-env", () => ({ getRuntimeEnv: async () => ctx.env }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";
import { resetTokenBuckets } from "@/lib/api/rate-limit";
import { ADMIN_ROUTES } from "@/lib/api/ingest-admin-routes";
import * as adminRoute from "@/app/api/v1/admin/[...path]/route";
import * as reviewRepo from "@/lib/repositories/admin";

let t: TestD1;
let s: Services;
const BASE = "https://seeds.hues.flowers/api/v1";

type Handler = (req: Request, c: { params: Promise<Record<string, string | string[] | undefined>> }) => Promise<Response>;
function call(h: Handler, path: string, init: RequestInit = {}) {
  return h(new Request(`${BASE}${path}`, init), { params: Promise.resolve({}) });
}
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  call(adminRoute.POST as Handler, path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

const NOW = () => new Date().toISOString();

async function pendingCandidate(tag: string): Promise<number> {
  return reviewRepo.insertReviewItem(t.db, {
    type: "seller_candidate",
    groupKey: `reject-${tag}.example`,
    proposal: { name: `Reject Probe ${tag}`, website_url: `https://reject-${tag}.example`, domain: `reject-${tag}.example` },
    reason: null,
    confidence: null,
    at: NOW(),
  });
}

const stored = async (id: number) =>
  (await t.env.DB.prepare("SELECT status, reason, decision_note FROM review_items WHERE id = ?").bind(id).first<{ status: string; reason: string | null; decision_note: string | null }>())!;

beforeAll(async () => {
  t = await createTestD1();
  s = createServices(t.db, { snapshots: t.env.SNAPSHOTS });
  ctx.services = s;
  ctx.env = {
    siteUrl: "https://seeds.hues.flowers",
    corsOrigins: ["https://seeds.hues.flowers"],
    rateLimiter: null,
    limiters: { search: null, reports: null, ingest: null },
    snapshots: t.env.SNAPSHOTS,
    revalidateToken: null,
    turnstileSecret: null,
    clickSalt: "test",
  } satisfies RuntimeEnv;
}, 180_000);

afterAll(async () => {
  await t?.dispose();
});
beforeEach(() => resetTokenBuckets());

describe("registration", () => {
  it("review/:id/reject rides the admin route table beside approve and merge", () => {
    expect(ADMIN_ROUTES.find((r) => r.pattern === "review/:id/reject")).toMatchObject({
      method: "POST",
      scope: "admin",
      bucket: null,
      idempotent: true,
    });
  });
});

describe("route: POST /api/v1/admin/review/:id/reject", () => {
  it("reject with a reason persists it verbatim in decision_note", async () => {
    const admin = await s.auth.mint("reject-reason-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await pendingCandidate("reason");

    const r = await post(`/admin/review/${id}/reject`, { reason: "Not a seed seller — a nursery" }, auth);
    expect(r.status).toBe(200);
    expect(((await r.json()) as { data: Record<string, unknown> }).data).toMatchObject({ id, status: "rejected" });
    expect(await stored(id)).toEqual({ status: "rejected", reason: "Not a seed seller — a nursery", decision_note: "Not a seed seller — a nursery" });
  });

  it("reject with the approve body's note field persists it the same way", async () => {
    const admin = await s.auth.mint("reject-note-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await pendingCandidate("note");

    const r = await post(`/admin/review/${id}/reject`, { note: "Seller confirmed they stay" }, auth);
    expect(r.status).toBe(200);
    expect(await stored(id)).toEqual({ status: "rejected", reason: "Seller confirmed they stay", decision_note: "Seller confirmed they stay" });
  });

  it("when both fields arrive, reason wins", async () => {
    const admin = await s.auth.mint("reject-both-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await pendingCandidate("both");

    const r = await post(`/admin/review/${id}/reject`, { reason: "the reason", note: "the note" }, auth);
    expect(r.status).toBe(200);
    expect((await stored(id)).decision_note).toBe("the reason");
  });

  it("reject without a reason still succeeds with a null note", async () => {
    const admin = await s.auth.mint("reject-plain-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await pendingCandidate("plain");

    const r = await post(`/admin/review/${id}/reject`, {}, auth);
    expect(r.status).toBe(200);
    expect(await stored(id)).toEqual({ status: "rejected", reason: null, decision_note: null });
  });

  it("an empty reason behaves like no reason: null note", async () => {
    const admin = await s.auth.mint("reject-empty-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await pendingCandidate("empty");

    const r = await post(`/admin/review/${id}/reject`, { reason: "" }, auth);
    expect(r.status).toBe(200);
    expect(await stored(id)).toEqual({ status: "rejected", reason: null, decision_note: null });
  });

  it("the body is strict and bounded: over-long or unknown fields are 400 with nothing decided", async () => {
    const admin = await s.auth.mint("reject-body-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await pendingCandidate("body");

    for (const body of [{ reason: "x".repeat(501) }, { note: "x".repeat(501) }, { reason: "x", extra: 1 }]) {
      const r = await post(`/admin/review/${id}/reject`, body, auth);
      expect(r.status).toBe(400);
      expect(await r.json()).toMatchObject({ code: "validation_error" });
    }
    expect(await stored(id)).toEqual({ status: "pending", reason: null, decision_note: null });
  });

  it("still refuses a duplicate hold through the generic key path, reason or not", async () => {
    const admin = await s.auth.mint("reject-hold-admin", ["admin"]);
    const auth = { Authorization: `Bearer ${admin.token}` };
    const id = await reviewRepo.insertReviewItem(t.db, {
      type: "duplicate_hold",
      groupKey: "reject-hold-probe",
      proposal: { held_name: "Reject Hold Probe" },
      reason: "scout:possible_duplicate",
      confidence: null,
      at: NOW(),
    });

    const r = await post(`/admin/review/${id}/reject`, { reason: "not a duplicate" }, auth);
    expect(r.status).toBe(422);
    expect(await r.json()).toMatchObject({ code: "duplicate_hold_ui_only" });
    expect(await stored(id)).toEqual({ status: "pending", reason: "scout:possible_duplicate", decision_note: null });
  });

  it("401 without a key and 403 with the wrong scope decide nothing", async () => {
    const ingest = await s.auth.mint("reject-ingest", ["ingest"]);
    const id = await pendingCandidate("auth");

    const none = await post(`/admin/review/${id}/reject`, { reason: "no key" });
    expect(none.status).toBe(401);
    expect(await none.json()).toMatchObject({ code: "unauthorized" });

    const wrong = await post(`/admin/review/${id}/reject`, { reason: "ingest key" }, { Authorization: `Bearer ${ingest.token}` });
    expect(wrong.status).toBe(403);
    expect(await wrong.json()).toMatchObject({ code: "insufficient_scope" });

    expect(await stored(id)).toEqual({ status: "pending", reason: null, decision_note: null });
  });
});
