import { pageHead } from "../../src/seo/meta";
import { SITE_DESCRIPTION, SITE_TITLE } from "../../src/site";

/**
 * The Cutting Garden hero painting (2736×912 WebP), served direct from the
 * media host — deliberately NOT routed through lib/images: that pipeline
 * rewrites to images.seeds.hues.flowers, where this object does not exist.
 */
export const HOME_HERO_IMAGE_URL = "https://media.hues.flowers/seeds/homepage/hero-cutting-garden-panorama.webp";

export const homeHead = pageHead({
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
  path: "/",
});
