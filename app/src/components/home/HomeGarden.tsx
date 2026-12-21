/**
 * The homepage garden sections: "Start with the bouquet" role tiles and
 * the two season panels, rendered from the already-loaded crop list.
 *
 * The role tiles are plain links to the role hub pages (/role/<slug>) —
 * server-rendered and identical after hydration (Dustin, 2026-12-20: the
 * tiles used to filter an in-place crop grid; the grid is gone from the
 * homepage and each role's full set lives on its own page). Definitions
 * are verbatim from floral-design-basics/COPY.md (C-116–C-121); counts
 * are primary-role counts computed live — absent entirely when the API
 * predates the role publish (every rolePrimary null), never fabricated.
 */
import { useMemo } from "react";
import type { ApiCrop, ApiRoleSlug } from "../../data/types";
import { plural } from "../../lib/format";
import { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER } from "../../lib/roles";

export { ROLE_DEFINITIONS, ROLE_LABELS, ROLE_ORDER };

/** Primary-role crop counts per role, computed from the crop list. Null roles count nowhere. */
export function primaryRoleCounts(crops: ApiCrop[]): Record<ApiRoleSlug, number> {
  const counts: Record<ApiRoleSlug, number> = { focal: 0, spike: 0, supporting: 0, filler: 0, foliage: 0, "airy-trailing": 0 };
  for (const crop of crops) {
    if (crop.rolePrimary) counts[crop.rolePrimary] += 1;
  }
  return counts;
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
          Every bouquet is built around a few focal flowers, filled out with supporting blooms, filler, and greenery.
          Pick a role to see the crops that play it.
        </p>
        <ul className="home-role-grid" aria-label="Bouquet roles">
          {ROLE_ORDER.map((slug) => {
            const countText = hasRoleData ? plural(counts[slug], "crop") : null;
            return (
              <li key={slug}>
                <a className="card card-hover home-role-card" href={`/role/${slug}`}>
                  <span className="home-role-name">{ROLE_LABELS[slug]}</span>
                  <span className="home-role-def">{ROLE_DEFINITIONS[slug]}</span>
                  {countText ? <span className="home-role-count">{countText}</span> : null}
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="home-season-title" className="home-seasons">
        <h2 id="home-season-title" className="sr-only">
          Browse by season
        </h2>
        <div className="home-season-grid">
          <section className="card home-season-panel" aria-label="Cool-season crops">
            <h3>
              <a className="home-season-link" href="/variety?season=cool">
                Cool-season ({coolCount})
              </a>
            </h3>
            <p>Started early and hardy — sweet pea, snapdragon, larkspur and their kin.</p>
          </section>
          <section className="card home-season-panel" aria-label="Warm-season crops">
            <h3>
              <a className="home-season-link" href="/variety?season=warm">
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
