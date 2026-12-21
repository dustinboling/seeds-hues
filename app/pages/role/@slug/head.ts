import { plural } from "../../../src/lib/format";
import { ROLE_DEFINITIONS, ROLE_LABELS } from "../../../src/lib/roles";
import type { ApiRoleSlug } from "../../../src/data/types";
import { pageHead, type HeadTags } from "../../../src/seo/meta";

export interface RoleHeadFacts {
  role: ApiRoleSlug;
  cropCount: number;
  varietyCount: number;
}

/**
 * The role hub's head tags (Dustin, 2026-12-20): label + live counts in
 * the series hub's title pattern, the role's own definition line leading
 * the description, self-canonical, always indexable. OG is the inherited
 * default site card, like the series hub.
 */
export function roleTitle(facts: RoleHeadFacts): string {
  const label = ROLE_LABELS[facts.role];
  return `${label} Role — ${plural(facts.cropCount, "Crop", "Crops")}, ${plural(facts.varietyCount, "Variety", "Varieties")}`;
}

export function roleDescription(facts: RoleHeadFacts): string {
  const label = ROLE_LABELS[facts.role];
  return `${ROLE_DEFINITIONS[facts.role]} The directory catalogs ${plural(facts.cropCount, "crop")} and ${plural(facts.varietyCount, "variety", "varieties")} carrying the ${label} role.`;
}

export function roleHead(facts: RoleHeadFacts): HeadTags {
  return pageHead({
    title: roleTitle(facts),
    description: roleDescription(facts),
    path: `/role/${facts.role}`,
  });
}
