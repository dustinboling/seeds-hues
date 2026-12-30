import { imageSrcSet, imageUrl } from "../lib/images";

/**
 * Decorative horizontal seed-pod scene (stored path /ornaments/bundle-<key>.webp,
 * rendered through lib/images as a 1600-wide (1600×400) scale-down
 * transformation from our own image CDN) used as a section divider.
 * aria-hidden, empty alt, no caption.
 *
 * `transparent` opts the divider into the alpha-preserving PNG delivery
 * (format=png through the resizer instead of the site-wide JPEG pin):
 * for artwork cut out from its painted background, like the homepage's
 * dried sunflower bundle (2026-12-20), which must sit directly on the
 * page ground. The default keeps the JPEG pin every other bundle uses.
 */
export function PodDivider({ bundle, className, transparent }: { bundle: string; className?: string; transparent?: boolean }) {
  return (
    <div aria-hidden="true" data-testid="pod-divider" className={["pod-divider", className].filter(Boolean).join(" ")}>
      {/* A plain <img>: sizing is done by the image CDN's transformations. */}
      <img
        src={imageUrl(bundle, transparent ? { width: 1600, format: "png" } : { width: 1600 })}
        srcSet={imageSrcSet(bundle, [800, 1120, 1600], transparent ? "png" : undefined)}
        sizes="(min-width: 72rem) 72rem, 100vw"
        alt=""
        width={1600}
        height={400}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
