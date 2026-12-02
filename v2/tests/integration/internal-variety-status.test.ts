/**
 * Slice 9 Phase C fix: GET /api/internal/variety-status/[slug] in v2.
 *
 * The converted app resolves an API-404 variety slug through this mount at the API origin
 * (the app's internalBase); v2 never had it, so the lookup 404'd, the fail-closed client
 * threw, and /variety/<unknown|soft-deleted|merged> 500'd. This pins the mount's contract —
 * the exact ApiVarietyStatus shape the app's parseVarietyStatus validates and its own
 * app-side mount (app/src/server/variety-status.ts) implements:
 *
 *   always 200 {status, merged_into}; status is active | merged | unknown only.
 *   absent, soft-deleted, draft/discontinued, and merged-with-unresolvable-target slugs
 *   are all the unknown class; merged names a live survivor's slug or it is unknown too
 *   (a merged answer without a valid target would 500 the app's lookup, so the mount
 *   never emits {merged, null} or any non-contract status).
 *
 * Sibling precedent: v2/app/api/internal/seller-status/[slug]/route.ts (thin shell over
 * the catalog service; no-store + noindex + JSON; invalid slug shapes answer the
 * not-found body with a 200).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Services } from "@/lib/services";

const ctx = vi.hoisted(() => ({ services: null as unknown }));
vi.mock("@/lib/services/context", () => ({ getServices: async () => ctx.services }));

import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";
import * as varietyStatusRoute from "@/app/api/internal/variety-status/[slug]/route";

const SITE = "https://seeds.hues.flowers";

const ACTIVE = "sweet-pea-kings-ransom";
const ABSENT = "definitely-not-a-variety-xyz";
const SOFT_DELETED = "zinnia-dearest-bubblegum";
const MERGED = "zinnia-dearest-sunset";
const MERGED_DELETED_TARGET = "zinnia-dearest-kaleidoscope";
const MERGED_DRAFT_TARGET = "zinnia-dearest-tabita";
const DRAFT_TARGET = "zinnia-dearest-ellie";
const SOFT_DELETED_MERGE = "zinnia-dawn-creek-pastels";
const DRAFT = "zinnia-dearest-joanna-lavender-frost";
const DISCONTINUED = "zinnia-dearest-orange-creamsicle";

let t: TestD1;
let s: Services;

async function get(slug: string) {
  const res = await varietyStatusRoute.GET(new Request(`${SITE}/api/internal/variety-status/${slug}`), {
    params: Promise.resolve({ slug }),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: res.status, headers: res.headers, json };
}

function expectLookupHeaders(headers: Headers) {
  expect(headers.get("content-type")).toContain("application/json");
  expect(headers.get("cache-control")).toBe("no-store");
  expect(headers.get("x-robots-tag")).toBe("noindex");
}

beforeAll(async () => {
  t = await createTestD1();
  s = createServices(t.db, { siteUrl: SITE });
  ctx.services = s;
  const raw = (sql: string, ...binds: unknown[]) => t.env.DB.prepare(sql).bind(...binds);
  const idOf = async (slug: string) => (await raw("SELECT id FROM varieties WHERE slug = ?", slug).first<{ id: number }>())!.id;
  const deletedAt = "2026-12-01T00:00:00.000Z";
  const survivorId = await idOf(ACTIVE);
  // Soft-deleted slugs are the unknown class, whatever their status.
  await raw("UPDATE varieties SET deleted_at = ? WHERE slug = ?", deletedAt, SOFT_DELETED).run();
  await raw("UPDATE varieties SET status = 'merged', merged_into_id = ?, deleted_at = ? WHERE slug = ?", survivorId, deletedAt, SOFT_DELETED_MERGE).run();
  // A merged row resolving to a live survivor.
  await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE slug = ?", survivorId, MERGED).run();
  // Merged rows whose targets are not live: a soft-deleted row and a draft row.
  await raw("UPDATE varieties SET status = 'draft' WHERE slug = ?", DRAFT_TARGET).run();
  await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE slug = ?", await idOf(SOFT_DELETED), MERGED_DELETED_TARGET).run();
  await raw("UPDATE varieties SET status = 'merged', merged_into_id = ? WHERE slug = ?", await idOf(DRAFT_TARGET), MERGED_DRAFT_TARGET).run();
  // Non-public statuses are the unknown class.
  await raw("UPDATE varieties SET status = 'draft' WHERE slug = ?", DRAFT).run();
  await raw("UPDATE varieties SET status = 'discontinued' WHERE slug = ?", DISCONTINUED).run();
}, 180_000);

afterAll(async () => {
  await t.dispose();
});

describe("GET /api/internal/variety-status/[slug]", () => {
  it("answers active for a live active row", async () => {
    const r = await get(ACTIVE);
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ status: "active", merged_into: null });
    expectLookupHeaders(r.headers);
  });

  it("answers unknown for an absent slug (the rehearsal's 404 case)", async () => {
    const r = await get(ABSENT);
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ status: "unknown", merged_into: null });
    expectLookupHeaders(r.headers);
  });

  it("answers unknown for soft-deleted slugs, whatever their status", async () => {
    for (const slug of [SOFT_DELETED, SOFT_DELETED_MERGE]) {
      const r = await get(slug);
      expect(r.status, slug).toBe(200);
      expect(r.json, slug).toEqual({ status: "unknown", merged_into: null });
      expectLookupHeaders(r.headers);
    }
  });

  it("resolves a merged row to its live survivor's slug", async () => {
    const r = await get(MERGED);
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ status: "merged", merged_into: ACTIVE });
    expectLookupHeaders(r.headers);
  });

  it("answers unknown when the merge target is soft-deleted or a draft (never {merged, null})", async () => {
    for (const slug of [MERGED_DELETED_TARGET, MERGED_DRAFT_TARGET]) {
      const r = await get(slug);
      expect(r.status, slug).toBe(200);
      expect(r.json, slug).toEqual({ status: "unknown", merged_into: null });
      expectLookupHeaders(r.headers);
    }
  });

  it("answers unknown for draft and discontinued rows", async () => {
    for (const slug of [DRAFT, DRAFT_TARGET, DISCONTINUED]) {
      const r = await get(slug);
      expect(r.status, slug).toBe(200);
      expect(r.json, slug).toEqual({ status: "unknown", merged_into: null });
    }
  });

  it("answers the unknown body (still 200) for invalid slug shapes", async () => {
    for (const slug of ["Sweet-Pea", "has space", "-leading", "trailing-", "UPPER", "x".repeat(161)]) {
      const r = await get(slug);
      expect(r.status, slug).toBe(200);
      expect(r.json, slug).toEqual({ status: "unknown", merged_into: null });
      expectLookupHeaders(r.headers);
    }
  });
});

describe("catalog.varietyStatus (the service behind the mount)", () => {
  it("classifies every fixture class the route serves", async () => {
    await expect(s.catalog.varietyStatus(ACTIVE)).resolves.toEqual({ status: "active", mergedInto: null });
    await expect(s.catalog.varietyStatus(ABSENT)).resolves.toEqual({ status: "unknown", mergedInto: null });
    await expect(s.catalog.varietyStatus(SOFT_DELETED)).resolves.toEqual({ status: "unknown", mergedInto: null });
    await expect(s.catalog.varietyStatus(MERGED)).resolves.toEqual({ status: "merged", mergedInto: ACTIVE });
    await expect(s.catalog.varietyStatus(MERGED_DELETED_TARGET)).resolves.toEqual({ status: "unknown", mergedInto: null });
    await expect(s.catalog.varietyStatus(MERGED_DRAFT_TARGET)).resolves.toEqual({ status: "unknown", mergedInto: null });
    await expect(s.catalog.varietyStatus(DRAFT)).resolves.toEqual({ status: "unknown", mergedInto: null });
  });
});
