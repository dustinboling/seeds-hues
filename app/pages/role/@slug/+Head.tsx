import { useData } from "vike-react/useData";
import { SeoHead } from "../../../src/seo/SeoHead";
import type { Data } from "./+data";
import { roleHead } from "./head";

// https://vike.dev/Head — data-driven head (useData works in +Head: Vike
// renders Head inside the page context). <title> and og:title render here
// because the title is per-role (no static `title` setting); SeoHead
// carries the rest.
export function Head() {
  const { hub } = useData<Data>();
  const tags = roleHead({ role: hub.role, cropCount: hub.cropCount, varietyCount: hub.varietyCount });
  return (
    <>
      <title>{tags.title}</title>
      <meta property="og:title" content={tags.og.title} />
      <SeoHead tags={tags} />
    </>
  );
}
