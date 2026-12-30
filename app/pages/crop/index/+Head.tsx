import { useData } from "vike-react/useData";
import { SeoHead } from "../../../src/seo/SeoHead";
import type { Data } from "./+data";
import { finderActive } from "../../../src/lib/crop-finder";
import { cropIndexHead } from "./head";

// https://vike.dev/Head — data-driven head (useData works in +Head: Vike
// renders Head inside the page context). <title> and og:title come from
// the route's static `title` setting (identical in both modes); SeoHead
// carries the per-mode rest (Latin adds noindex, canonical stays /crop).
export function Head() {
  const { sort, finder } = useData<Data>();
  return <SeoHead tags={cropIndexHead(sort, finderActive(finder))} />;
}
