/**
 * The list-page plate rail (Elena Ruling 1, B-3): the unified card's tier
 * order — variety plate → crop plate → pod placeholder → generic device —
 * resolved with the card's own lib functions (so the rail matches the
 * card the visitor saved from), shown whole (contain) in the fixed
 * breakpoint box, outside the h2's link, decorative (alt="" at every
 * tier — the adjacent h2 names the variety). Terminal groups render no
 * rail (the caller omits it); the 320px drop is CSS (Ada G1).
 */
import { GENERIC_POD_MOTIF, podArtForPlant } from "../../lib/pod-ornaments";
import { seedFormPlateFor } from "../../lib/seed-form-plates";
import { imageUrl } from "../../lib/images";
import type { ApiVarietyListItem } from "../../data/types";

export function WishlistRail({ variety }: { variety: ApiVarietyListItem }) {
  const varietyPlate = variety.media[0]?.url ?? null;
  const cropPlate = seedFormPlateFor(variety.plant.slug)?.path ?? null;
  const plate = varietyPlate ?? cropPlate;
  if (plate) {
    return (
      <span className="wishlist-rail" aria-hidden="true">
        <img src={imageUrl(plate, { width: 240 })} alt="" width={72} height={144} loading="lazy" decoding="async" className="wishlist-rail-img" />
      </span>
    );
  }
  const motif = podArtForPlant(variety.plant.slug)?.motif ?? GENERIC_POD_MOTIF;
  return (
    <span className="wishlist-rail wishlist-rail-deep" aria-hidden="true">
      <img src={imageUrl(motif, { width: 240 })} alt="" width={72} height={144} loading="lazy" decoding="async" className="wishlist-rail-img" />
    </span>
  );
}
