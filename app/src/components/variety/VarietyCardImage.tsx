import { GENERIC_POD_MOTIF, podArtForPlant } from "../../lib/pod-ornaments";
import { imageSrcSet, imageUrl } from "../../lib/images";
import { seedFormPlateFor } from "../../lib/seed-form-plates";
import { NoIllustrationTag } from "./NoIllustrationTag";
import type { ApiMedia } from "../../data/types";

/**
 * Card illustration for the unified variety card (every grid): the art
 * frame resolves the tier order, first hit wins —
 *  1. the variety's own first plate — alt "{varietyName} — illustration";
 *  2. the crop's dried seed-form plate — browse contexts: decorative
 *     (alt="", aria-hidden); shop contexts: "{cropName} with seed pods —
 *     generic crop illustration, not the variety" (Ada's ruling: the
 *     variety name never appears in this alt). This tier also carries
 *     the sewn "No illustration available" label (NoIllustrationTag,
 *     Dustin 2026-12-20) — it renders under the same condition that
 *     selects this tier, so it is gone the moment a variety is painted;
 *  3. the crop's seed-pod device (`podArtForPlant`), decorative;
 *  4. the generic seed-pod device (GENERIC_POD_MOTIF), decorative.
 * The crop's bloom plate is never a card fallback: one variety's bloom
 * misleads on varieties of other colours, while the seed-form plate is
 * colour-neutral (app-only divergence from
 * v2/components/variety/VarietyCardImage.tsx, which keeps the crop plate).
 * Plates render whole (contain-fit on paper, our own image CDN — never
 * cropped, never hotlinked); the fixed aspect reserves the space before
 * the file arrives, so grids have no layout shift. Cards never load the
 * 1120-wide hero size.
 */
export function VarietyCardImage({
  media,
  varietyName,
  cropName,
  plantSlug,
  context = "browse",
}: {
  media: ApiMedia[];
  varietyName: string;
  cropName: string;
  plantSlug?: string;
  context?: "browse" | "shop";
}) {
  const varietyPlate = media[0];
  const plateUrl = varietyPlate?.url ?? seedFormPlateFor(plantSlug)?.path;
  if (plateUrl) {
    const isSeedForm = !varietyPlate;
    const srcSet =
      plateUrl.startsWith("/artwork/") && !plateUrl.startsWith("/artwork/crops/") ? imageSrcSet(plateUrl, [480, 768]) : undefined;
    return (
      <div className="variety-card-image" data-testid="variety-card-image">
        {/* A plain <img>: sizing is done by the image CDN's transformations. */}
        <img
          src={imageUrl(plateUrl, { width: 480 })}
          srcSet={srcSet}
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 22vw"
          alt={
            varietyPlate
              ? `${varietyName} — illustration`
              : context === "shop"
                ? `${cropName} with seed pods — generic crop illustration, not the variety`
                : ""
          }
          aria-hidden={isSeedForm && context !== "shop" ? true : undefined}
          width={480}
          height={960}
          loading="lazy"
          decoding="async"
          style={{ forcedColorAdjust: "none" }}
          className="variety-card-img"
        />
        {isSeedForm ? <NoIllustrationTag size="card" /> : null}
      </div>
    );
  }
  const motif = podArtForPlant(plantSlug)?.motif ?? GENERIC_POD_MOTIF;
  return (
    <div className="variety-card-image variety-card-placeholder" data-testid="variety-card-placeholder">
      <img
        src={imageUrl(motif, { width: 480 })}
        alt=""
        aria-hidden="true"
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
        style={{ forcedColorAdjust: "none" }}
        className="variety-card-img"
      />
    </div>
  );
}
