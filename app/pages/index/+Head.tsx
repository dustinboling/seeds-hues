import { SeoHead } from "../../src/seo/SeoHead";
import { homeHead } from "./head";

// https://vike.dev/Head — this route's tags render with the global +Head.
// No preload for the hero painting: these tags come before the viewport meta,
// so a preload's media query is matched against a phone's 980 px default
// width and the phone fetches the tablet copy as well as its own. The hero
// <picture> is in the first few KB of the page, where the browser finds it
// about as early (fetchPriority="high").
export function Head() {
  return <SeoHead tags={homeHead} />;
}
