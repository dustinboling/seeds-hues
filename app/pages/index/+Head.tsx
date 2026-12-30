import { SeoHead } from "../../src/seo/SeoHead";
import { HOME_HERO_SOURCES, homeHead } from "./head";

// https://vike.dev/Head — this route's tags render after the global +Head.
// The hero painting is the page's LCP candidate, so it preloads alongside
// the shell's font preload: one preload per sized copy, each behind the
// same media query as its <source>, so exactly one of them downloads.
export function Head() {
  return (
    <>
      <SeoHead tags={homeHead} />
      {HOME_HERO_SOURCES.map((s) => (
        <link key={s.media} rel="preload" as="image" media={s.media} imageSrcSet={s.srcSet} imageSizes={s.sizes} fetchPriority="high" />
      ))}
    </>
  );
}
