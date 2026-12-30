/**
 * The short lesson for each bouquet role, shared by the home tiles, the
 * role pages, the crop finder and the design basics page. "Look for" and
 * the proportions are from floral-design-basics/COPY.md (C-16–C-73).
 */
import type { ApiRoleSlug } from "../data/types";

/**
 * The paintings the role cards use, with their master sizes. A copy of
 * eight rows of crop-heroes.ts (a test holds them equal), so the homepage
 * doesn't ship the table for all 124 crops.
 */
export const ROLE_PICTURES = {
  dahlia: { width: 2400, height: 1600 },
  snapdragon: { width: 2400, height: 1600 },
  zinnia: { width: 2400, height: 1600 },
  feverfew: { width: 2400, height: 1600 },
  bupleurum: { width: 2400, height: 1600 },
  eryngium: { width: 2400, height: 1600 },
  nigella: { width: 2400, height: 1600 },
  "sweet-william": { width: 2400, height: 1600 },
} as const;

export type RolePictureSlug = keyof typeof ROLE_PICTURES;

export interface RoleGuide {
  /** What a florist calls it when ordering. */
  florists: string;
  /** How to recognise it in a bucket of stems. */
  lookFor: string;
  /** How much of a bouquet it makes up. */
  amount: string;
  /** When it goes into the vase. */
  order: string;
  /** The crop whose painting stands for the role. */
  example: RolePictureSlug;
}

export const ROLE_GUIDES: Readonly<Record<ApiRoleSlug, RoleGuide>> = {
  focal: {
    florists: "Focal or form flowers",
    lookFor: "The biggest head in the bucket — a dahlia opened flat and full, wider than your palm.",
    amount: "The fewest stems. Focals, spikes and the airy finish share about a fifth of the bouquet.",
    order: "Third. Place them biggest and lowest near the center, in odd numbers.",
    example: "dahlia",
  },
  spike: {
    florists: "Line flowers",
    lookFor: "Blooms stacked up one tall stem, open at the bottom and still in bud at the tip.",
    amount: "A spike or two for every focal stem.",
    order: "Second. They set the height and the outline that everything else fits inside.",
    example: "snapdragon",
  },
  supporting: {
    florists: "Mass or disk flowers",
    lookFor: "Round, domed faces — smaller than a star, bigger than a filler cluster.",
    amount: "About a third of the bouquet. They carry most of its color.",
    order: "Fourth. Tuck them between the focals in small clusters.",
    example: "zinnia",
  },
  filler: {
    florists: "Filler",
    lookFor: "One stem that branches into a spray of small blooms.",
    amount: "Filler and foliage together make about half of the bouquet.",
    order: "Fifth. It fills the gaps and covers the stems underneath.",
    example: "feverfew",
  },
  foliage: {
    florists: "Greens",
    lookFor: "A stem you would cut for its leaves, not its flowers.",
    amount: "Foliage and filler together make about half of the bouquet.",
    order: "First. It is the frame that holds every stem you add after it.",
    example: "bupleurum",
  },
  texture: {
    florists: "Textural elements",
    lookFor: "A pod, a berry, a seed head or a thistle — a shape you want to touch.",
    amount: "A few stems, counted as part of the filler.",
    order: "Fifth, along with the filler.",
    example: "eryngium",
  },
  "airy-trailing": {
    florists: "Airy accents, and spillers for the ones that trail",
    lookFor: "Thin, wiry stems that float above the rest, or stems that drape over the edge.",
    amount: "Less than about a tenth of the bouquet.",
    order: "Last. Thread them through the top, and let one spill over the rim.",
    example: "nigella",
  },
};
