import type { ApiMedia } from "../../data/types";
import { imageSrcSet, imageUrl } from "../../lib/images";
import { GENERIC_POD_MOTIF, podArtForPlant } from "../../lib/pod-ornaments";
import { seedFormPlateFor } from "../../lib/seed-form-plates";
import { NoIllustrationTag } from "./NoIllustrationTag";
import { VARIETY_PLATE_SIZES, VarietyHeroImage } from "./VarietyHeroImage";

/**
 * The variety page's media slot. It renders in every state, at identical
 * geometry — the asset varies, the slot never does:
 *  1. the variety's own plate (VarietyHeroImage, with its minimal caption);
 *  2. the crop's dried seed-form plate for an unpainted variety, labelled
 *     as the crop in its seed phase — never as the variety's portrait (its
 *     own render path, never the hero's "{variety} — illustration" alt,
 *     and the variety's name appears nowhere in its alt or caption), and
 *     carrying the sewn "No illustration available" label across the
 *     plate (NoIllustrationTag, Dustin 2026-12-20) under the same
 *     condition that selects this tier;
 *  3. the pod-motif device, decorative, where the crop has no seed-form
 *     plate yet (the card lane's tier 3–4 device, at hero geometry).
 * Plates are shown whole (contain), never cropped, at every width.
 */
export function VarietyMediaFigure({
  media,
  label,
  varietyName,
  cropName,
  plantSlug,
}: {
  /** The variety's own plates, media-id order ([] when none). */
  media: ApiMedia[];
  /** "{Variety} {Crop}" — the own plate's portrait label. */
  label: string;
  /** The variety's name — the own plate's minimal caption. */
  varietyName: string;
  /** The crop's prose name — the seed-phase captions' subject. */
  cropName: string;
  /** The crop's slug — the seed-form table and pod-art keys. */
  plantSlug: string;
}) {
  const own = media[0];
  if (own) {
    return <VarietyHeroImage media={own} label={label} caption={`${varietyName} — illustration.`} />;
  }
  const plate = seedFormPlateFor(plantSlug);
  if (plate) {
    return (
      <figure className="variety-hero" data-testid="variety-seed-form">
        <span className="variety-hero-frame">
          {/* A plain <img>: sizing is done by the image CDN's transformations. */}
          <img
            src={imageUrl(plate.path, { width: 1120 })}
            srcSet={imageSrcSet(plate.path, [768, 1120])}
            sizes={VARIETY_PLATE_SIZES}
            alt={`${cropName} with seed pods — generic crop illustration, not the variety`}
            width={1120}
            height={2240}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="variety-hero-img"
          />
          <NoIllustrationTag size="hero" />
        </span>
        <figcaption className="variety-media-caption">
          <span className="variety-media-caption-label">Crop plate — in seed</span>{" "}
          {cropName} with dried seed pods — not this variety.
        </figcaption>
      </figure>
    );
  }
  const motif = podArtForPlant(plantSlug)?.motif ?? GENERIC_POD_MOTIF;
  return (
    <figure className="variety-hero" data-testid="variety-motif">
      {/* A plain <img>: sizing is done by the image CDN's transformations. */}
      <img
        src={imageUrl(motif, { width: 768 })}
        alt=""
        aria-hidden="true"
        data-testid="variety-motif-img"
        width={1120}
        height={2240}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="variety-hero-img"
      />
      <figcaption className="variety-media-caption">
        <span className="variety-media-caption-label">Crop plate — in seed</span>{" "}
        {cropName} seed pods — a placeholder motif, not this variety.
      </figcaption>
    </figure>
  );
}
