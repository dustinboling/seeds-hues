/**
 * Site constants for the new app tree. Names, description, and URLs port
 * verbatim from v2/lib/config.ts; THEME_COLOR/BACKGROUND_COLOR take the warmed
 * ground per the 2026-12-02 warmth alignment (Iris Q1 — supersedes Dustin's Q3
 * seeds-ground; PWA theme-color follows the ground).
 */
export const SITE_URL = "https://seeds.hues.flowers";
export const SITE_NAME = "seeds.hues.flowers";
export const SITE_DESCRIPTION =
  "Discover cut flower varieties, learn the basics, and see which US farms and seed companies sell each one — stock as last seen, the date checked, and a direct link to the seller.";
export const APP_NAME = "seeds.hues.flowers — The Flower Seed Directory";
export const APP_SHORT_NAME = "The Flower Seed Directory";
export const SITE_TITLE = "seeds.hues.flowers — Discover Cut Flower Seed, and Where to Buy It";
export const PAGE_SIZE = 24;
/**
 * The crop browse window (the /crop index): the whole catalog on one
 * page.
 */
export const CROP_BROWSE_LIMIT = 500;
export const BOT_USER_AGENT = "HuesSeedFinderBot/1.0 (+https://seeds.hues.flowers/about/bot)";
export const BOT_NAME = "HuesSeedFinderBot";
export const THEME_COLOR = "#f7f1de";
export const BACKGROUND_COLOR = "#f7f1de";
export const OWNER_SITE_URL = "https://hues.flowers";
/**
 * The PWA/app icon set lives on the media CDN (Dustin, 2026-12-20), not
 * the app origin: media.hues.flowers serves it with the long immutable
 * caching the rest of the media library carries. The path is versioned —
 * a redesigned icon set ships as v2 alongside, never overwritten in
 * place. Source files of record live in app/assets/icons/.
 */
export const ICON_CDN_BASE = "https://media.hues.flowers/seeds/icons/v1";
export const TRADEMARK_DISCLAIMER =
  "Variety and cultivar names are trademarks of their respective owners. seeds.hues.flowers is an independent directory, not affiliated with or endorsed by any listed seller.";
export const CONFLICT_OF_INTEREST =
  "Hues Floral Park grows flowers and buys seed from some listed sellers. Sellers do not pay for placement.";
