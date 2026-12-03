import type { ReactNode } from "react";
import { imageSrcSet, imageUrl } from "../../lib/images";
import type { ApiMedia } from "../../data/types";

/**
 * Hero illustration for a variety page: the first own-work media row, served
 * from our own image CDN through lib/images (never a seller photo, never a
 * hotlink). Ported from v2/components/variety/VarietyHeroImage.tsx. Fixed
 * width/height attributes give the browser the 1:2 aspect ratio before the
 * file arrives, so there is no layout shift.
 */
/** Plate `sizes` for the media slot at every width (phone 224 · mid 240 · iPad 248 · desktop 320). */
export const VARIETY_PLATE_SIZES = "(max-width: 767px) 224px, (max-width: 1023px) 240px, (max-width: 1279px) 248px, 320px";

export function VarietyHeroImage({
  media,
  label,
  testId = "variety-hero",
  caption,
}: {
  media: ApiMedia;
  label: string;
  testId?: string;
  /** Minimal visible caption, rendered in the figure's caption slot. */
  caption?: ReactNode;
}) {
  // Responsive artwork: 768- and 1120-wide transformations of the same
  // original (the hero displays at ≤320 CSS px, so 768 covers 2x DPR; 1120 is the full size).
  const srcSet = imageSrcSet(media.url, [768, 1120]);
  return (
    <figure className="variety-hero" data-testid={testId}>
      {/* A plain <img>: sizing is done by the image CDN's transformations. */}
      <img
        src={imageUrl(media.url, { width: 1120 })}
        srcSet={srcSet}
        sizes={VARIETY_PLATE_SIZES}
        alt={`${label} — illustration`}
        width={1120}
        height={2240}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="variety-hero-img"
      />
      {caption ? <figcaption className="variety-media-caption">{caption}</figcaption> : null}
    </figure>
  );
}
