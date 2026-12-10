/**
 * robots.txt renderer. Posture preserved VERBATIM from the live site (open to
 * search + AI crawlers per the 5.1 ruling — the carried rules below are
 * v2/app/robots.ts's, byte-identical to the live file) plus the plan's Data
 * #1.5 parameter disallows:
 *
 * - sort: the ?sort= key (live on /variety; the in-place layer's ordering)
 * - page-size: the limit key (the API's page-size key — page URLs never
 *   carry it, but a hand-built one must never become crawlable)
 * - session: the session key (no page carries one today; the SPA's future
 *   session keys must never form crawlable URLs)
 *
 * Each pattern names its key specifically (Bea §8.3): no sitemap URL and no
 * canonical in §3–§5 contains one, so no canonical's crawling is blocked —
 * and crucially the patterns never match ?page=, the paginated canonicals'
 * only parameter.
 *
 * Seller-page AI-crawler block (Dustin's 2026-12-10 ruling, O1+O2): GPTBot,
 * OAI-SearchBot and ChatGPT-User are blocked from /seller/ ONLY, on BOTH
 * hosts (apex here + og v2/app/robots.ts); the rest of the site stays open
 * to them — the whole-site block (Option B) was rejected. A group naming a
 * specific bot REPLACES the "*" group for that bot, so each named group
 * repeats every carried + parameter disallow plus /seller/.
 */

export const CARRIED_DISALLOWS = [
  "/go/",
  "/admin",
  "/api/v1/ingest/",
  "/api/v1/admin/",
  "/api/internal/",
  "/api/v1/internal/",
  "/api/v1/account",
  "/account",
  "/unsubscribe",
] as const;

/** The plan Data #1.5 additions — the ONLY permitted diff vs the live file. */
export const PARAMETER_DISALLOWS = ["/*?*sort=*", "/*?*limit=*", "/*?*session=*"] as const;

/**
 * The three OpenAI crawlers blocked from seller pages (2026-12-10 ruling):
 * a GPTBot-only rule would not cover OAI-SearchBot or ChatGPT-User.
 */
export const SELLER_BLOCKED_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User"] as const;

/** The seller-pages path the named groups block (Option A: seller pages ONLY). */
export const SELLER_DISALLOW = "/seller/";

export function renderRobotsTxt(siteUrl: string): string {
  const lines = [
    "User-Agent: *",
    "Allow: /",
    ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`),
    ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`),
    "",
    // One group per named bot (after "*", before Host/Sitemap): /seller/ plus
    // every carried + parameter disallow the "*" group carries.
    ...SELLER_BLOCKED_BOTS.flatMap((bot) => [
      `User-agent: ${bot}`,
      `Disallow: ${SELLER_DISALLOW}`,
      ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`),
      ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`),
      "",
    ]),
    `Host: ${siteUrl}`,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ];
  return lines.join("\n");
}
