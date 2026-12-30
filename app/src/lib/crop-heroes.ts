/**
 * Crop-page garden-bed hero paintings: static slug → hero manifest.
 *
 * Zero runtime cost by design (Phase 1 spec): the mapping lives in code,
 * resolved with a plain object lookup at render — no D1, no API, no Worker
 * work per page view, at 3 heroes or all 124. The painting itself is one
 * edge-cached image request from our own image zone (lib/images.ts pins
 * format=jpeg + fit=scale-down, so it decodes on Safari 13.1.2 and always
 * shows WHOLE). Stored paths resolve through the image manifest to
 * versioned R2 keys (artwork/crop-heroes/<slug>-v2.webp), never overwritten
 * in place under the zone's 1-year TTL.
 *
 * Adding a tranche = upload versioned masters + manifest entries (v2 table
 * + scripts/sync-image-keys.mjs) + entries here. No component change.
 * Crops without an entry render exactly as before — no placeholder.
 */
export interface CropHero {
  /** Stored image path (lib/images.ts resolves it to the versioned R2 key). */
  path: string;
  /** Master width in px — with height, gives the aspect before load (no CLS). */
  width: number;
  /** Master height in px. */
  height: number;
  /** Alt text naming the crop and the varieties painted, at true relative heights. */
  alt: string;
}

export const CROP_HEROES: Readonly<Record<string, CropHero>> = Object.freeze({
  snapdragon: {
    path: "/artwork/crop-heroes/snapdragon.webp",
    width: 2400,
    height: 1600,
    alt: "Snapdragon garden bed painting — Potomac Appleblossom, Orange Wonder, Madame Butterfly Bronze, and Black Prince snapdragons growing at their true relative heights",
  },
  "sweet-pea": {
    path: "/artwork/crop-heroes/sweet-pea.webp",
    width: 2880,
    height: 1440,
    alt: "Sweet pea garden bed painting — Jilly, Nimbus, and Windsor sweet peas climbing a trellis at their true relative heights",
  },
  zinnia: {
    path: "/artwork/crop-heroes/zinnia.webp",
    width: 2400,
    height: 1600,
    alt: "Zinnia garden bed painting — Benary's Giant Wine, Benary's Giant Orange, Benary's Giant Lime, and Oklahoma Salmon zinnias growing at their true relative heights",
  },
});

/** The hero for a crop slug, or undefined when the crop has none yet. */
export function cropHeroFor(slug: string): CropHero | undefined {
  // hasOwnProperty.call, not Object.hasOwn: Object.hasOwn is missing in Safari 13.
  return Object.prototype.hasOwnProperty.call(CROP_HEROES, slug) ? CROP_HEROES[slug] : undefined;
}
