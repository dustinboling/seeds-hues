/**
 * lib/image-origin: the same URLs lib/images writes, without its key
 * manifest. The manifest weighs about 11 KB on the wire, so it must stay
 * out of the files every page loads.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sizedKey, sizedKeySrcSet } from "../../src/lib/image-origin";
import { imageSrcSet, imageUrl } from "../../src/lib/images";

describe("lib/image-origin", () => {
  it("writes the URLs lib/images writes for a key it maps to itself", () => {
    expect(sizedKey("sellers/us-map-painting.webp", 640)).toBe(imageUrl("/sellers/us-map-painting.webp", { width: 640 }));
    expect(sizedKeySrcSet("sellers/us-map-painting.webp", [640, 1024])).toBe(imageSrcSet("/sellers/us-map-painting.webp", [640, 1024]));
    expect(sizedKey("tabbar/v10/tab-home.webp", 156, "webp")).toBe(
      "https://images.seeds.hues.flowers/cdn-cgi/image/width=156,quality=80,format=webp,fit=scale-down/tabbar/v10/tab-home.webp",
    );
  });

  it.each(["src/components/TabBar.tsx", "pages/seller/index/+Page.tsx", "src/lib/image-origin.ts"])(
    "%s does not pull in the key manifest",
    (file) => {
      expect(readFileSync(join(process.cwd(), file), "utf8")).not.toMatch(/from "[./]*(?:lib\/)?images(?:-data)?"/);
    },
  );
});
