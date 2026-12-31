/**
 * "Finish the bouquet" on a crop page: one row per other bouquet role with
 * crops to grow beside this one (lib/bouquet.ts). The onward path from a
 * flower someone already knows to the ones they don't.
 */
import type { BouquetFacts } from "../../lib/bouquet";
import { proseCommonName } from "../../lib/format";
import { ROLE_DEFINITIONS, ROLE_LABELS } from "../../lib/roles";
import { cropFinderHref } from "../../lib/crop-finder-href";

const SEASON_WORDS = { cool_season_hardy_annual: "cool-season", warm_season_tender_annual: "warm-season" } as const;

export function BouquetCompanions({ bouquet, cropName }: { bouquet: BouquetFacts; cropName: string }) {
  if (bouquet.role === null || bouquet.companions.length === 0) return null;
  const season = bouquet.season ? SEASON_WORDS[bouquet.season] : null;
  const seasonParam = bouquet.season === "cool_season_hardy_annual" ? "cool" : bouquet.season ? "warm" : null;
  return (
    <section className="bouquet-mates" aria-labelledby="bouquet-mates-title">
      <h2 id="bouquet-mates-title" className="bouquet-mates-title">
        Finish the bouquet
      </h2>
      <p className="bouquet-mates-intro">
        {proseCommonName(cropName)} plays the {ROLE_LABELS[bouquet.role].toLowerCase()} role. These{season ? ` ${season}` : ""} crops play
        the others.
      </p>
      <dl className="bouquet-mates-list">
        {bouquet.companions.map((row) => (
          <div key={row.role} className="bouquet-mates-row">
            <dt>
              <a href={cropFinderHref({ role: row.role, season: seasonParam })}>{ROLE_LABELS[row.role]}</a>
              <span className="bouquet-mates-def">{ROLE_DEFINITIONS[row.role]}</span>
            </dt>
            <dd>
              {row.crops.map((c) => (
                <a key={c.slug} className="bouquet-mates-crop" href={`/crop/${c.slug}`}>
                  {proseCommonName(c.name)}
                </a>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
