/**
 * Seller-detail wire contract: the backend route's serialized JSON, fed through
 * the STOREFRONT's real parser (app/src/data/api.ts — the module the seller
 * page's SSR read runs). The two trees evolve independently; this test is the
 * pin that keeps their shapes from drifting silently (the deploy gate runs it
 * as part of v2's verify).
 *
 * The incident it exists for (2026-12-23, PR #193): buyerReviews shipped on
 * both sides as "always present, object or null", but seller pages 500ed with
 * `ApiShapeError: seller detail: buyerReviews must be an object or null`
 * because an edge-cached payload from the deploy window predated the field —
 * the key was absent, and the parser treated absence as corruption. The
 * parser now follows its own opt* convention (absent ⇒ null, like every other
 * nullable field); the cases below pin BOTH halves: the backend always emits
 * the key, and the parser accepts the backend's real payloads — present,
 * null, and (deploy-window) absent — while still rejecting wrong-typed values.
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
import * as sellerRoute from "@/app/api/v1/sellers/[slug]/route";
// The storefront's actual API client + parser — the code whose ApiShapeError
// took the seller pages down. Self-contained (type-only imports), imported
// across the tree boundary for this contract test only.
import { ApiShapeError, createCatalogApi } from "../../../app/src/data/api";

let t: TestD1;
let services: Services;
const BASE = "https://seeds.hues.flowers/api/v1";

beforeAll(async () => {
  t = await createTestD1();
  services = createServices(t.db, { snapshots: t.env.SNAPSHOTS });
  ctx.services = services;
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

  // Give one seeded seller (Seed Savers Exchange, which already carries an
  // imported Google rating in the fixture) a curated DavesGarden source row +
  // quote, so its detail payload exercises the full buyerReviews object shape.
  const sse = await t.env.DB.prepare("SELECT id FROM sellers WHERE slug = 'seed-savers-exchange'").first<{ id: number }>();
  if (!sse) throw new Error("seed fixture is missing seed-savers-exchange");
  await t.env.DB.prepare(
    "INSERT INTO seller_review_sources (seller_id, source, percent_positive, positive_count, neutral_count, negative_count, review_count, source_url, checked_date) VALUES (?, 'DavesGarden', 91, 40, 3, 1, 44, 'https://davesgarden.com/products/gwd/c/999/', '2026-12-23')",
  )
    .bind(sse.id)
    .run();
  await t.env.DB.prepare(
    "INSERT INTO seller_review_quotes (seller_id, source, excerpt, author, rating_word, review_date, source_url, fetched_date) VALUES (?, 'DavesGarden', 'Seed arrived fresh and germinated evenly.', 'gardener_j', 'Positive', '2025-04-02', 'https://davesgarden.com/products/gwd/comments.php?compid=999', '2026-12-23')",
  )
    .bind(sse.id)
    .run();
});
afterAll(async () => {
  await t?.dispose();
});
beforeEach(() => resetTokenBuckets());

type Handler = (req: Request, ctx: { params: Promise<Record<string, string | string[] | undefined>> }) => Promise<Response>;

/** The route's raw response text for one seller — the exact bytes the storefront consumes. */
async function routePayloadText(slug: string): Promise<string> {
  const res = await (sellerRoute.GET as Handler)(new Request(`${BASE}/sellers/${slug}`), {
    params: Promise.resolve({ slug }),
  });
  expect(res.status).toBe(200);
  return res.text();
}

/** Run a payload (raw JSON text) through the storefront's real seller-detail read. */
function parseWithStorefront(rawJson: string, slug: string) {
  const api = createCatalogApi({
    baseUrl: BASE,
    paceMs: 0,
    fetchImpl: async () =>
      new Response(rawJson, { status: 200, headers: { "content-type": "application/json" } }),
  });
  return api.getSellerDetail(slug);
}

describe("seller detail: backend payload ↔ storefront parser contract", () => {
  it("a seller with review sources: backend emits buyerReviews as an object, and the storefront parser accepts it verbatim", async () => {
    const text = await routePayloadText("seed-savers-exchange");
    const data = (JSON.parse(text) as { data: Record<string, unknown> }).data;
    expect("buyerReviews" in data).toBe(true);
    const buyerReviews = data.buyerReviews as { sources: unknown[]; quotes: unknown[] };
    expect(Array.isArray(buyerReviews.sources)).toBe(true);
    expect(buyerReviews.sources.length).toBeGreaterThan(0);
    expect(buyerReviews.quotes.length).toBeLessThanOrEqual(3);

    const parsed = await parseWithStorefront(text, "seed-savers-exchange");
    expect(parsed).not.toBeNull();
    expect(parsed!.buyerReviews).toEqual(buyerReviews);
  });

  it("a seller with no review data: backend emits the key with an explicit null (never omitted), and the parser resolves null", async () => {
    const text = await routePayloadText("floret");
    const data = (JSON.parse(text) as { data: Record<string, unknown> }).data;
    expect("buyerReviews" in data).toBe(true);
    expect(data.buyerReviews).toBeNull();

    const parsed = await parseWithStorefront(text, "floret");
    expect(parsed).not.toBeNull();
    expect(parsed!.buyerReviews).toBeNull();
  });

  it("deploy-window payloads (key absent, as the edge cache served on 2026-12-23) parse as null instead of 500ing the page", async () => {
    const text = await routePayloadText("seed-savers-exchange");
    const envelope = JSON.parse(text) as { data: Record<string, unknown> };
    delete envelope.data.buyerReviews;
    const parsed = await parseWithStorefront(JSON.stringify(envelope), "seed-savers-exchange");
    expect(parsed).not.toBeNull();
    expect(parsed!.buyerReviews).toBeNull();

    const envelope2 = JSON.parse(text) as { data: Record<string, unknown> };
    delete envelope2.data.importedRating;
    const parsed2 = await parseWithStorefront(JSON.stringify(envelope2), "seed-savers-exchange");
    expect(parsed2).not.toBeNull();
    expect(parsed2!.importedRating).toBeNull();
  });

  it("present but wrong-typed values still fail closed with ApiShapeError", async () => {
    const text = await routePayloadText("seed-savers-exchange");
    const badReviews = JSON.parse(text) as { data: Record<string, unknown> };
    badReviews.data.buyerReviews = 42;
    await expect(parseWithStorefront(JSON.stringify(badReviews), "seed-savers-exchange")).rejects.toThrow(ApiShapeError);
    await expect(parseWithStorefront(JSON.stringify(badReviews), "seed-savers-exchange")).rejects.toThrow(
      "seller detail: buyerReviews must be an object or null",
    );

    const badRating = JSON.parse(text) as { data: Record<string, unknown> };
    badRating.data.importedRating = "Google";
    await expect(parseWithStorefront(JSON.stringify(badRating), "seed-savers-exchange")).rejects.toThrow(
      "seller detail: importedRating must be an object or null",
    );
  });
});
