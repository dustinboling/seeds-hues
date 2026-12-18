/**
 * The homepage garden sections: "Start with the bouquet" role cards, the
 * two season panels, and the "Browse the crops" grid — one client-side
 * interaction over the already-loaded crop list.
 *
 * Floor-then-enhancement (the SearchForm pattern): the server render is
 * complete without JavaScript — role cards are links to /crop and the
 * grid shows the resting top crops. After hydration the cards become
 * in-place toggle buttons (no fetch, no navigation, no URL change):
 * selecting a role filters the grid to crops whose primary OR secondary
 * role matches (the house matching rule), "All roles" (or re-tapping the
 * active role) restores the resting grid. Definitions are verbatim from
 * floral-design-basics/COPY.md (C-116–C-121); counts are primary-role
 * counts computed live — absent entirely when the API predates the role
 * publish (every rolePrimary null), never fabricated.
 */
import { useMemo, useState } from "react";
import type { ApiCrop, ApiRoleSlug, ApiSeasonClass } from "../../data/types";
import { plural, proseCommonName } from "../../lib/format";
import { useHydrated } from "../browse/InPlaceNav";
import { CropCardImage } from "../CropCardImage";

/** The six bouquet roles in filter order, with display names. */
export const ROLE_ORDER: ApiRoleSlug[] = ["focal", "spike", "supporting", "filler", "foliage", "airy-trailing"];

export const ROLE_LABELS: Record<ApiRoleSlug, string> = {
  focal: "Focal",
  spike: "Spike",
  supporting: "Supporting",
  filler: "Filler",
  foliage: "Foliage",
  "airy-trailing": "Airy & trailing",
};

/** One-line role definitions, verbatim from floral-design-basics/COPY.md (C-116–C-121). */
export const ROLE_DEFINITIONS: Record<ApiRoleSlug, string> = {
  focal: "The stars — the big, showy blooms the bouquet is built around.",
  spike: "The tall spires that give a bouquet its height and outline.",
  supporting: "The round, friendly faces that fill out the middle.",
  filler: "The small clustered blooms that tuck into every gap.",
  foliage: "The greenery — the base every bouquet is built on.",
  "airy-trailing": "The wispy finish — and the spillers that drape over the vase's edge.",
};

/** Short season labels for crop-card chips (the long SEASON_LABELS form is for fact lines). */
export const SEASON_SHORT_LABELS: Record<ApiSeasonClass, string> = {
  cool_season_hardy_annual: "Cool-season",
  warm_season_tender_annual: "Warm-season",
};

/** Primary-role crop counts per role, computed from the crop list. Null roles count nowhere. */
export function primaryRoleCounts(crops: ApiCrop[]): Record<ApiRoleSlug, number> {
  const counts: Record<ApiRoleSlug, number> = { focal: 0, spike: 0, supporting: 0, filler: 0, foliage: 0, "airy-trailing": 0 };
  for (const crop of crops) {
    if (crop.rolePrimary) counts[crop.rolePrimary] += 1;
  }
  return counts;
}

/** Highest varietyCount first; ties break by common name A–Z. */
function byVarietyCount(a: ApiCrop, b: ApiCrop): number {
  if (b.varietyCount !== a.varietyCount) return b.varietyCount - a.varietyCount;
  if (a.commonName < b.commonName) return -1;
  if (a.commonName > b.commonName) return 1;
  return 0;
}

/**
 * The grid's crops: the top 6 by variety count, optionally filtered to a
 * role by primary-or-secondary match. Deterministic from the data.
 */
export function topHomeCrops(crops: ApiCrop[], role: ApiRoleSlug | null): ApiCrop[] {
  const matching = role ? crops.filter((c) => c.rolePrimary === role || c.roleSecondary === role) : [...crops];
  return matching.sort(byVarietyCount).slice(0, 6);
}

export function HomeGarden({ crops, plants }: { crops: ApiCrop[]; plants: number }) {
  const hydrated = useHydrated();
  const [role, setRole] = useState<ApiRoleSlug | null>(null);
  const counts = useMemo(() => primaryRoleCounts(crops), [crops]);
  // Counts render only when the data classifies crops at all: an API
  // predating the role publish returns null roles, and the cards then
  // show names and definitions with no fabricated count.
  const hasRoleData = ROLE_ORDER.some((slug) => counts[slug] > 0);
  const visible = useMemo(() => topHomeCrops(crops, hydrated ? role : null), [crops, hydrated, role]);
  const coolCount = crops.filter((c) => c.season_class === "cool_season_hardy_annual").length;
  const warmCount = crops.filter((c) => c.season_class === "warm_season_tender_annual").length;

  const toggleRole = (slug: ApiRoleSlug): void => {
    setRole((current) => (current === slug ? null : slug));
  };

  return (
    <>
      <section aria-labelledby="home-roles-title" className="home-section home-roles">
        <div className="home-section-head">
          <h2 id="home-roles-title">Start with the bouquet</h2>
          {hydrated ? (
            <button
              type="button"
              className="btn btn-secondary home-all-roles"
              aria-pressed={role === null}
              onClick={() => setRole(null)}
            >
              All roles
            </button>
          ) : null}
        </div>
        <p className="home-roles-intro">
          Every bouquet is built around a few focal flowers, filled out with supporting blooms, filler, and greenery.
          Pick a role to filter the crops below.
        </p>
        <ul className="home-role-grid" aria-label="Bouquet roles">
          {ROLE_ORDER.map((slug) => {
            const countText = hasRoleData ? plural(counts[slug], "crop") : null;
            const body = (
              <>
                <span className="home-role-name">{ROLE_LABELS[slug]}</span>
                <span className="home-role-def">{ROLE_DEFINITIONS[slug]}</span>
                {countText ? <span className="home-role-count">{countText}</span> : null}
              </>
            );
            return (
              <li key={slug}>
                {hydrated ? (
                  <button
                    type="button"
                    className="card card-hover home-role-card"
                    aria-pressed={role === slug}
                    onClick={() => toggleRole(slug)}
                  >
                    {body}
                  </button>
                ) : (
                  <a className="card card-hover home-role-card" href="/crop">
                    {body}
                  </a>
                )}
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

      <section aria-labelledby="home-crops-title" className="home-section home-crops">
        <div className="home-section-head">
          <h2 id="home-crops-title">Browse the crops</h2>
          <a className="home-section-link tap" href="/crop">
            Browse all {plural(plants, "crop")} →
          </a>
        </div>
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {role ? `Showing ${ROLE_LABELS[role]} crops.` : "Showing all crops."}
        </p>
        {visible.length === 0 ? (
          <p className="home-crop-count" data-testid="home-crop-empty">
            No crops have this role yet.
          </p>
        ) : (
          <ul className="crop-grid">
            {visible.map((crop) => (
              <li key={crop.slug} className="card card-hover crop-card">
                <CropCardImage media={crop.media} commonName={crop.commonName} />
                <h3>
                  <a href={`/crop/${crop.slug}`} className="crop-card-link">
                    {proseCommonName(crop.commonName)}
                  </a>
                </h3>
                {crop.latinName ? (
                  <p className="crop-card-latin">
                    <i>{crop.latinName}</i>
                  </p>
                ) : null}
                <ul className="home-crop-meta">
                  <li className="home-crop-meta-count">{plural(crop.varietyCount, "variety", "varieties")}</li>
                  {crop.season_class ? <li>{SEASON_SHORT_LABELS[crop.season_class]}</li> : null}
                  {crop.rolePrimary ? <li>{ROLE_LABELS[crop.rolePrimary]}</li> : null}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

