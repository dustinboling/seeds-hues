/**
 * The bouquet roles: the canonical slug set, display labels, one-line
 * definitions, and the short teaching notes the role pages and the design
 * basics page share. The six original definitions and "look for" notes are
 * from floral-design-basics/COPY.md (C-16–C-58, C-62–C-73); Texture was
 * added on Dec 30, 2026, after checking the set against how growers and
 * florists teach it. Consumers: the homepage role tiles (links to
 * /role/<slug>), the role hub pages, the crop finder, the sitemap, and the
 * role route resolver — one list, so the surfaces never drift.
 */
import type { ApiRoleSlug } from "../data/types";

export const ROLE_ORDER: readonly ApiRoleSlug[] = ["focal", "spike", "supporting", "filler", "foliage", "texture", "airy-trailing"];

export const ROLE_LABELS: Readonly<Record<ApiRoleSlug, string>> = {
  focal: "Focal",
  spike: "Spike",
  supporting: "Supporting",
  filler: "Filler",
  foliage: "Foliage",
  texture: "Texture",
  "airy-trailing": "Airy & trailing",
};

export const ROLE_DEFINITIONS: Readonly<Record<ApiRoleSlug, string>> = {
  focal: "The stars — the big, showy blooms the bouquet is built around.",
  spike: "The tall spires that give a bouquet its height and outline.",
  supporting: "The round, friendly faces that fill out the middle.",
  filler: "The small clustered blooms that tuck into every gap.",
  foliage: "The greenery — the base every bouquet is built on.",
  texture: "The pods, berries, seed heads and thistles that make people look twice.",
  "airy-trailing": "The wispy finish — and the spillers that drape over the vase's edge.",
};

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
  example: string;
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

/** True when the value is one of the role slugs (route validation). */
export function isRoleSlug(value: string): value is ApiRoleSlug {
  return (ROLE_ORDER as readonly string[]).includes(value);
}

/**
 * The house matching rule (Dustin, 2026-12-21): a crop carries a role only
 * as its PRIMARY classification. A secondary ("also serves") tag does not
 * put the crop on that role's hub — hub membership matches the homepage
 * tiles' primary-role counts exactly.
 */
export function cropCarriesRole(crop: { rolePrimary: ApiRoleSlug | null; roleSecondary: ApiRoleSlug | null }, role: ApiRoleSlug): boolean {
  return crop.rolePrimary === role;
}
