import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

/**
 * Canonical §5 GEO: allow search and AI crawlers (be cited); disallow /go/ (click redirects),
 * /admin, the ingest + admin API paths, and the per-user account / alert endpoints (Phase 3). The public /api/ stays crawlable — its responses carry
 * `X-Robots-Tag: noindex` instead.
 *
 * Dustin's 2026-12-11 ruling (GPTBot only; revising the 2026-12-10 O1+O2
 * bot list): GPTBot alone is blocked from /seller/ ONLY (seller pages; the
 * rest of the site stays open to it — no whole-site block), on BOTH hosts
 * (og here and the apex renderer). OAI-SearchBot and ChatGPT-User are
 * deliberately allowed on seller pages again (live search indexing and
 * user-triggered fetching). A rule entry naming a specific bot REPLACES
 * the * entry for that bot, so the GPTBot entry repeats every carried
 * disallow plus /seller/.
 */
export default function robots(): MetadataRoute.Robots {
  const carried = ["/go/", "/admin", "/api/v1/ingest/", "/api/v1/admin/", "/api/internal/", "/api/v1/internal/", "/api/v1/account", "/account", "/unsubscribe"];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: carried },
      { userAgent: "GPTBot", disallow: ["/seller/", ...carried] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
