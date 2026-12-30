/**
 * The homepage garden sections: "Start with the bouquet" role tiles,
 * the zone finder, and the two season panels, rendered from the already-loaded crop list.
 *
 * The role tiles are plain links to the role hub pages (/role/<slug>) —
 * server-rendered and identical after hydration (Dustin, 2026-12-20: the
 * tiles used to filter an in-place crop grid; the grid is gone from the
 * homepage and each role's full set lives on its own page). Counts
 * are primary-role counts computed live — absent entirely when the API
 * predates the role publish (every rolePrimary null), never fabricated.
 */
import { useMemo } from "react";
import type { ApiCrop, ApiRoleSlug } from "../../data/types";
import { plural } from "../../lib/format";
import { proseCommonName } from "../../lib/format";
import { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER } from "../../lib/roles";
import { CourseTeaser } from "../courses/CourseTeaser";
import { CropPicture, RoleCard } from "../role/RoleCard";
import { ZoneStart } from "../zone/ZoneStart";

export { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER };

/** Primary-role crop counts per role, computed from the crop list. Null roles count nowhere. */
export function primaryRoleCounts(crops: ApiCrop[]): Record<ApiRoleSlug, number> {
  const counts: Record<ApiRoleSlug, number> = { focal: 0, spike: 0, supporting: 0, filler: 0, foliage: 0, texture: 0, "airy-trailing": 0 };
  for (const crop of crops) {
    if (crop.rolePrimary) counts[crop.rolePrimary] += 1;
  }
  return counts;
}

/** The role's three most-cataloged crops, by name: "Dahlia, sunflower, peony". */
export function roleExamples(crops: ApiCrop[], role: ApiRoleSlug): string {
  return crops
    .filter((c) => c.rolePrimary === role)
    .sort((a, b) => b.varietyCount - a.varietyCount || a.commonName.localeCompare(b.commonName))
    .slice(0, 3)
    .map((c, i) => (i === 0 ? proseCommonName(c.commonName) : proseCommonName(c.commonName).toLowerCase()))
    .join(", ");
}

export function HomeGarden({ crops }: { crops: ApiCrop[] }) {
  const counts = useMemo(() => primaryRoleCounts(crops), [crops]);
  // Counts render only when the data classifies crops at all: an API
  // predating the role publish returns null roles, and the cards then
  // show names and definitions with no fabricated count.
  const hasRoleData = ROLE_ORDER.some((slug) => counts[slug] > 0);
  const coolCount = crops.filter((c) => c.season_class === "cool_season_hardy_annual").length;
  const warmCount = crops.filter((c) => c.season_class === "warm_season_tender_annual").length;

  return (
    <>
      <section aria-labelledby="home-roles-title" className="home-section home-roles">
        <h2 id="home-roles-title">Start with the bouquet</h2>
        <p className="home-roles-intro">
          It takes more than focal flowers to make a bouquet. Six other kinds of stem go around them. Pick a role to see
          what it does and every crop that plays it.
        </p>
        <ul className="home-role-grid" aria-label="Bouquet roles">
          {ROLE_ORDER.map((slug) => {
            const countText = hasRoleData ? plural(counts[slug], "crop") : null;
            return (
              <li key={slug}>
                <RoleCard role={slug} countText={countText} examples={roleExamples(crops, slug)} />
              </li>
            );
          })}
          <li>
            <a className="card card-hover home-role-card home-role-basics" href="/floral-design-basics">
              <CropPicture slug="sweet-william" />
              <span className="home-role-name">Put it all together</span>
              <span className="home-role-def">
                New to floral design? Learn how much of each to use, the order they go in the vase, and a first bouquet to copy.
              </span>
              <span className="home-role-count">The basics</span>
            </a>
          </li>
        </ul>
      </section>

      <CourseTeaser />

      <ZoneStart />

      <section aria-labelledby="home-season-title" className="home-seasons">
        <h2 id="home-season-title" className="sr-only">
          Browse by season
        </h2>
        <div className="home-season-grid">
          <section className="card home-season-panel" aria-label="Cool-season crops">
            <h3>
              <a className="home-season-link" href="/crop?season=cool">
                Cool-season ({coolCount})
              </a>
            </h3>
            <p>Started early and hardy — sweet pea, snapdragon, larkspur and their kin.</p>
          </section>
          <section className="card home-season-panel" aria-label="Warm-season crops">
            <h3>
              <a className="home-season-link" href="/crop?season=warm">
                Warm-season ({warmCount})
              </a>
            </h3>
            <p>Tender kinds that start after frost — zinnia, celosia, sunflower.</p>
          </section>
        </div>
      </section>
    </>
  );
}
