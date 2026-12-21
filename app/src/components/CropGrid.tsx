/**
 * The crop-card grid: the card pattern the homepage grid established
 * (painting, name link, Latin line, meta chips — variety count, season,
 * primary role), shared by the surfaces that list crops as cards. The
 * role hub pages render their full matched set through it.
 */
import type { ApiCrop, ApiSeasonClass } from "../data/types";
import { plural, proseCommonName } from "../lib/format";
import { ROLE_LABELS } from "../lib/roles";
import { CropCardImage } from "./CropCardImage";

/** Short season labels for crop-card chips (the long SEASON_LABELS form is for fact lines). */
export const SEASON_SHORT_LABELS: Record<ApiSeasonClass, string> = {
  cool_season_hardy_annual: "Cool-season",
  warm_season_tender_annual: "Warm-season",
};

export function CropGrid({ crops }: { crops: ApiCrop[] }) {
  return (
    <ul className="crop-grid">
      {crops.map((crop) => (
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
  );
}
