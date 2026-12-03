/**
 * Dried seed-form plates, keyed by crop slug — the pilot set (breadseed
 * poppy, nigella, snapdragon, sunflower, zinnia), following the
 * state-plates.ts precedent shape. The R2 originals are the final .webp
 * files themselves (identity keys). A crop absent from this table has no
 * seed-form plate — that absence is the single source of truth for whether
 * the variety page's media slot shows one.
 */

export type SeedFormPlateArt = {
  /** Stored image path; rendered only through lib/images imageUrl(). */
  path: `/artwork/seed-form/${string}.webp`;
};

export const SEED_FORM_PLATES: Readonly<Record<string, SeedFormPlateArt>> = {
  "breadseed-poppy": { path: "/artwork/seed-form/breadseed-poppy.webp" },
  nigella: { path: "/artwork/seed-form/nigella.webp" },
  snapdragon: { path: "/artwork/seed-form/snapdragon.webp" },
  sunflower: { path: "/artwork/seed-form/sunflower.webp" },
  zinnia: { path: "/artwork/seed-form/zinnia.webp" },
};

/** The seed-form plate for a crop slug, or null when that crop has none (own keys only). */
export function seedFormPlateFor(slug: string | null | undefined): SeedFormPlateArt | null {
  return slug && Object.hasOwn(SEED_FORM_PLATES, slug) ? SEED_FORM_PLATES[slug]! : null;
}
