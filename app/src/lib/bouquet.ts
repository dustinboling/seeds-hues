/**
 * What a crop does in a bouquet, and what to grow beside it: for each of
 * the other roles, the most-cataloged crops of the same season class. A
 * crop with no season class recorded gets companions from every season,
 * and the page then makes no claim about season.
 */
import type { ApiCrop, ApiRoleSlug, ApiSeasonClass } from "../data/types";
import { ROLE_ORDER } from "./roles";

export interface BouquetFacts {
  role: ApiRoleSlug | null;
  also: ApiRoleSlug | null;
  /** The season every companion shares with the crop; null when none is recorded. */
  season: ApiSeasonClass | null;
  companions: { role: ApiRoleSlug; crops: { slug: string; name: string }[] }[];
}

const PER_ROLE = 3;

export function bouquetFactsFor(slug: string, crops: ApiCrop[]): BouquetFacts {
  const crop = crops.find((c) => c.slug === slug);
  if (!crop?.rolePrimary) return { role: null, also: null, season: null, companions: [] };
  const season = crop.season_class;
  const companions = ROLE_ORDER.filter((role) => role !== crop.rolePrimary)
    .map((role) => ({
      role,
      crops: crops
        .filter((c) => c.rolePrimary === role && (season === null || c.season_class === season))
        .sort((a, b) => b.varietyCount - a.varietyCount || a.commonName.localeCompare(b.commonName))
        .slice(0, PER_ROLE)
        .map((c) => ({ slug: c.slug, name: c.commonName })),
    }))
    .filter((row) => row.crops.length > 0);
  return { role: crop.rolePrimary, also: crop.roleSecondary, season, companions };
}
