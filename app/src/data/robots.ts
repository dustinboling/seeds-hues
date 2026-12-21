/**
 * robots.txt renderer. Posture preserved VERBATIM from the live site (open to
 * search + AI crawlers per the 5.1 ruling — the carried rules below are
 * v2/app/robots.ts's, byte-identical to the live file) plus the plan's Data
 * #1.5 parameter disallows, plus Dustin's 2026-12-11 ruling (revising the
 * 2026-12-10 O1+O2 amendment's bot list): GPTBot alone is blocked from
 * /seller/ ONLY (seller pages; the rest of the site stays open to it — no
 * whole-site block), on BOTH hosts (apex here and og's v2/app/robots.ts).
 * OAI-SearchBot and ChatGPT-User are deliberately allowed on seller pages
 * again (live search indexing and user-triggered fetching). A group naming
 * a specific bot REPLACES the * group for that bot, so the GPTBot group
 * repeats every carried disallow plus /seller/:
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
 * on anything but the sanctioned additions: the three parameter lines, the
 * GPTBot seller-block group, and (2026-12-20, performance Slice 4) the
 * facet-combination lines documented at FACET_COMBINATION_DISALLOWS below.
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
 * Facet-combination disallows (performance Slice 4, 2026-12-20 audit gap 4):
 * GPTBot alone made ~63% of apex requests, much of it walking the faceted
 * browse space, whose parameter combinations are effectively infinite
 * (6 facet keys across /variety and the seller shops). For each facet key P
 * two patterns block P whenever it shares a query string with ANY other
 * parameter — P not last (`P=*&`) or P not first (`&P=*`) — while a
 * single-facet URL (`?season=…` alone), clean pagination (`?page=` alone),
 * and every clean catalog URL stay crawlable. The catalog itself is NOT
 * restricted: no facet key is ever blocked on its own. Same group-repeat
 * rule as the parameter disallows: the GPTBot group repeats these too.
 */
export const FACET_PARAMS = ["crop", "season", "method", "life_cycle", "color_family", "small_farm"] as const;

export const FACET_COMBINATION_DISALLOWS = FACET_PARAMS.flatMap((p) => [`/*?*${p}=*&`, `/*?*&${p}=*`]);

/**
 * Bots blocked from seller pages only (Dustin's 2026-12-11 ruling,
 * superseding 2026-12-10 O1+O2 for the bot list; hosts and seller-only
 * scope unchanged). Each listed bot gets its own group repeating every
 * carried + parameter disallow plus /seller/ — never a bare `Disallow: /`
 * (whole-site block rejected).
 */
export const SELLER_BLOCKED_BOTS = ["GPTBot"] as const;

export function renderRobotsTxt(siteUrl: string): string {
  const lines = [
    "User-Agent: *",
    "Allow: /",
    ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`),
    ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`),
    ...FACET_COMBINATION_DISALLOWS.map((d) => `Disallow: ${d}`),
    "",
    ...SELLER_BLOCKED_BOTS.flatMap((bot) => [
      `User-Agent: ${bot}`,
      "Disallow: /seller/",
      ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`),
      ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`),
      ...FACET_COMBINATION_DISALLOWS.map((d) => `Disallow: ${d}`),
      "",
    ]),
    `Host: ${siteUrl}`,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ];
  return lines.join("\n");
}
