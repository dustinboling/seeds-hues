import { IMAGE_ORIGIN, sizedKeySrcSet } from "../../src/lib/image-origin";
import { pageHead } from "../../src/seo/meta";
import { SITE_DESCRIPTION, SITE_TITLE } from "../../src/site";

/**
 * The Cutting Garden hero painting (2736×912 WebP). The full original on the
 * media host stays the <img> src (the last-resort fallback); what browsers
 * actually load is a sized copy from HOME_HERO_SOURCES below.
 */
export const HOME_HERO_IMAGE_URL = "https://media.hues.flowers/seeds/homepage/hero-cutting-garden-panorama.webp";

/** The same original in the image bucket, where the resizer can reach it (copied 2026-12-30). */
const HOME_HERO_KEY = "homepage/hero-cutting-garden-panorama.webp";

const heroCrop = (width: number, height: number): string =>
  `${IMAGE_ORIGIN}/cdn-cgi/image/width=${width},height=${height},quality=70,format=jpeg,fit=cover/${HOME_HERO_KEY}`;

export interface HeroSource {
  media: string;
  srcSet: string;
  sizes?: string;
}

/**
 * Sized copies of the painting (2026-12-30: the full 1.3 MB file was the
 * largest paint on phones, about 10 s on slow 4G). The band shows the
 * painting at full height and crops the sides (object-fit: cover, centred),
 * so the narrow sources are the same centred crop at the original's full
 * 912 px height. Each crop is wider than the band's own shape at the top of
 * its range (480/528, 639/528, 1023/560), so the browser never cuts into the
 * height and the picture looks the same. If the band's min-height in
 * templates.css (.home-hero) shrinks, widen these crops to match.
 * From 1024px the whole panorama serves: the 592px band needs 1776 CSS px.
 */
export const HOME_HERO_SOURCES: readonly HeroSource[] = [
  { media: "(max-width: 480px)", srcSet: heroCrop(836, 912) },
  { media: "(min-width: 480.02px) and (max-width: 639.98px)", srcSet: heroCrop(1140, 912) },
  { media: "(min-width: 639.99px) and (max-width: 1023.98px)", srcSet: heroCrop(1700, 912) },
  {
    media: "(min-width: 1023.99px)",
    srcSet: sizedKeySrcSet(HOME_HERO_KEY, [1920, 2736]),
    sizes: "(min-width: 1776px) 100vw, 1776px",
  },
];

export const homeHead = pageHead({
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
});
