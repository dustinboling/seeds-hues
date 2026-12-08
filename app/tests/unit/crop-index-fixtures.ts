/**
 * Shared A–Z crop fixtures: 16 crops exercising every derivation branch —
 * Latin re-keying (Snapdragon→A, Sunflower→H, Pansy→V, Yarrow→A), the
 * hybrid "×" tie-break (Pansy vs Viola), all 6 production fallback crops
 * (null latinName, never invented here), a lowercase genus (case-insensitive
 * sort), and a slash-form common name (prose transform). Common letters:
 * C E L O P S V Y Z. Latin letters: A C E H N O S V Z.
 */
import type { ApiCrop } from "../../src/data/types";

export const crop = (
  slug: string,
  commonName: string,
  latinName: string | null,
  varietyCount = 3,
): ApiCrop => ({
  slug,
  commonName,
  latinName,
  lifeCycle: "Annual",
  season_class: "cool_season_hardy_annual",
  sowing_methods: ["direct_sow"],
  rolePrimary: "filler",
  roleSecondary: null,
  varietyCount,
  varietiesWithSellers: 1,
  lastUpdated: "2026-11-20",
  media: [{ url: `/crop/${slug}.webp` }],
});

/** The 16-crop A–Z derivation fixture (see header for coverage). */
export function azFixtureCrops(): ApiCrop[] {
  return [
    crop("snapdragon", "Snapdragon", "Antirrhinum majus"),
    crop("pansy", "Pansy", "Viola × wittrockiana"),
    crop("viola", "Viola", "Viola cornuta"),
    crop("candytuft", "Candytuft", null),
    crop("clarkia", "Clarkia", null),
    crop("cress", "Cress", null),
    crop("euphorbia", "Euphorbia", null),
    crop("ornamental-grass", "Ornamental Grass", null),
    crop("statice", "Statice", null),
    crop("celosia", "Celosia", "Celosia argentea"),
    crop("sunflower", "Sunflower", "Helianthus annuus"),
    crop("cosmos", "Cosmos", "Cosmos bipinnatus"),
    crop("cornflower", "Cornflower / Bachelor's Buttons", "Centaurea cyanus"),
    crop("yarrow", "Yarrow", "Achillea millefolium"),
    crop("zinnia", "Zinnia", "Zinnia elegans"),
    crop("love-in-a-mist", "Love-in-a-Mist", "nigella damascena"),
  ];
}
