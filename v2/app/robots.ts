import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

/**
 * The nine disallows the "*" group carries (byte-identical to the live file; the apex
 * renderer's CARRIED_DISALLOWS are these plus its parameter lines).
 */
const CARRIED_DISALLOWS = [
  "/go/",
  "/admin",
  "/api/v1/ingest/",
  "/api/v1/admin/",
  "/api/internal/",
  "/api/v1/internal/",
  "/api/v1/account",
  "/account",
  "/unsubscribe",
];

/**
 * Seller-page AI-crawler block (Dustin's 2026-12-10 ruling, O1+O2): GPTBot,
 * OAI-SearchBot and ChatGPT-User are blocked from /seller/ ONLY, on BOTH hosts
 * (og here + apex app/src/data/robots.ts); the rest of the site stays open to
 * them — the whole-site block (Option B) was rejected. A group naming a
 * specific bot REPLACES the "*" group for that bot, so the named entry repeats
 * every carried disallow plus /seller/.
 */
const SELLER_BLOCKED_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User"];

/**
 * Canonical §5 GEO: allow search and AI crawlers (be cited); disallow /go/ (click redirects),
 * /admin, the ingest + admin API paths, and the per-user account / alert endpoints (Phase 3). The public /api/ stays crawlable — its responses carry
 * `X-Robots-Tag: noindex` instead.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: CARRIED_DISALLOWS },
      // One entry naming all three bots: Next renders one group with three
      // User-agent lines above the same disallow set (equivalent per-bot effect).
      { userAgent: SELLER_BLOCKED_BOTS, disallow: ["/seller/", ...CARRIED_DISALLOWS] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
