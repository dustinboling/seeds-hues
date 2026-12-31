/**
 * The bouquet roles: the canonical slug set, display labels, and one-line
 * definitions. The teaching notes live in role-guides.ts, so pages that
 * only name a role don't ship them. The six original definitions are from
 * floral-design-basics/COPY.md (C-16–C-58); Texture was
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
