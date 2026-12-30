/**
 * Crop-page garden-bed hero painting, at the top of the crop page above
 * the title/facts header. Renders only for crops with a hero in the static
 * manifest (lib/crop-heroes.ts); hero-less crops get null and their page is
 * byte-identical to before — no placeholder, no hole.
 *
 * The painting always shows WHOLE: lib/images.ts pins fit=scale-down, the
 * img scales proportionally (width/height attributes carry the aspect, so
 * no CLS and no fixed height), and the desktop cap is a max-width on the
 * figure — scale-down, never crop. Eager + fetchPriority high: it is the
 * page's LCP candidate where it exists.
 */
import { cropHeroFor } from "../../lib/crop-heroes";
import { imageSrcSet, imageUrl } from "../../lib/images";

/** Hero slot widths: full content width to the 56rem (896px) desktop cap. */
export const CROP_HERO_SIZES = "(max-width: 927px) calc(100vw - 2rem), 896px";

export function CropHero({ slug }: { slug: string }) {
  const hero = cropHeroFor(slug);
  if (!hero) return null;
  return (
    <figure className="crop-hero" data-testid="crop-hero">
      <img
        src={imageUrl(hero.path, { width: 1200 })}
        srcSet={imageSrcSet(hero.path, [768, 1200, 1600])}
        sizes={CROP_HERO_SIZES}
        alt={hero.alt}
        width={hero.width}
        height={hero.height}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="crop-hero-img"
      />
    </figure>
  );
}
