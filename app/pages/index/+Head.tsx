import { SeoHead } from "../../src/seo/SeoHead";
import { HOME_HERO_IMAGE_URL, homeHead } from "./head";

// https://vike.dev/Head — this route's tags render after the global +Head.
// The hero painting is the page's LCP candidate, so it preloads alongside
// the shell's font preload (direct media URL, never the image pipeline).
export function Head() {
  return (
    <>
      <SeoHead tags={homeHead} />
      <link rel="preload" as="image" href={HOME_HERO_IMAGE_URL} fetchPriority="high" />
    </>
  );
}
