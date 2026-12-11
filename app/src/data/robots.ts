/**
 * robots.txt renderer. Posture preserved VERBATIM from the live site (open to
 * search + AI crawlers per the 5.1 ruling — the carried rules below are
 * v2/app/robots.ts's, byte-identical to the live file) plus the plan's Data
 * #1.5 parameter disallows, plus Dustin's 2026-12-10 ruling: GPTBot,
 * OAI-SearchBot and ChatGPT-User are blocked from /seller/ ONLY (seller pages;
 * the rest of the site stays open to them — no whole-site block), on BOTH
 * hosts (apex here and og's v2/app/robots.ts). A group naming a specific bot
 * REPLACES the * group for that bot, so each named bot's group repeats every
 * carried disallow plus /seller/:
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
 * only parameter. Build tests diff this output against the live file and fail
 * on anything but the three parameter lines and the three seller-block groups.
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
 * Bots blocked from seller pages only (Dustin's 2026-12-10 ruling, O1+O2).
 * Each gets its own group repeating every carried + parameter disallow plus
 * /seller/ — never a bare `Disallow: /` (whole-site block rejected).
 */
export const SELLER_BLOCKED_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User"] as const;

export function renderRobotsTxt(siteUrl: string): string {
  const lines = [
    "User-Agent: *",
    "Allow: /",
    ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`),
    ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`),
    "",
    ...SELLER_BLOCKED_BOTS.flatMap((bot) => [
      `User-Agent: ${bot}`,
      "Disallow: /seller/",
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
