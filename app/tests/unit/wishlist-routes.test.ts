/**
 * Wishlist route-class tests (WL-11): the lists routes answer no-store (Vike
 * config + the server header class), carry noindex, stay out of sitemaps and
 * the service-worker precache, and keep the generic surface title. Rendered
 * over-the-wire proof is Quinn's build gate; this file pins the app-side
 * wiring those drives depend on.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { headersFor, routeClassFor } from "../../src/server/headers";
import { renderRobotsTxt } from "../../src/data/robots";
import { buildSitemap } from "../../src/data/sitemap";
import type { SyncSnapshotData } from "../../src/data/types";
import listsConfig from "../../pages/account/lists/+config";
import { listsHead } from "../../pages/account/lists/head";
import listDetailConfig from "../../pages/account/lists/@listId/+config";
import { listDetailHead } from "../../pages/account/lists/@listId/head";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));

describe("lists routes are private-class (WL-11)", () => {
  it("route config mirrors /account: prerender off, no-store, generic title", () => {
    for (const config of [listsConfig, listDetailConfig]) {
      expect(config.prerender).toBe(false);
      expect((config.headersResponse as Record<string, string> | undefined)?.["Cache-Control"]).toBe("no-store");
      // Generic = the surface name (house suffix stays); the visitor's list name never reaches the title.
      expect(config.title).toBe("Your wishlists | seeds.hues.flowers");
    }
  });

  it("heads are noindex (the list name never reaches meta)", () => {
    expect(listsHead.robots).toBe("noindex, follow");
    expect(listDetailHead.robots).toBe("noindex, follow");
    expect(listsHead.title).toBe("Your wishlists | seeds.hues.flowers");
    expect(listDetailHead.title).toBe("Your wishlists | seeds.hues.flowers");
  });

  it("server header class is spa-shell (no-store) for the index and any list id", () => {
    expect(routeClassFor("/account/lists")).toBe("spa-shell");
    expect(routeClassFor("/account/lists/12")).toBe("spa-shell");
    expect(routeClassFor("/account/lists/999999")).toBe("spa-shell");
    const headers = headersFor("spa-shell", { status: 200, contentType: "text/html", pathname: "/account/lists/12" });
    expect(headers["Cache-Control"]).toBe("no-store");
  });

  it("sitemaps never emit a lists URL", () => {
    const snapshot = {
      crops: [],
      series: [],
      varieties: [{ id: 1, slug: "lonely-bloom", indexable: true, updated_seq: 3 }],
      sellers: [],
      listings: [],
    } as unknown as SyncSnapshotData;
    const build = buildSitemap({
      siteUrl: "https://seeds.hues.flowers",
      snapshot,
      lastmod: { generated_at: "2026-12-02T00:00:00.000Z", catalog_seq: 1, varieties: {}, sellers: {}, series: {} },
    });
    const everyLoc = [
      ...build.manifest.index.map((u) => u.loc),
      ...Object.values(build.manifest).flatMap((urls) => urls.map((u) => u.loc)),
      build.index,
      ...Object.values(build.files),
    ].join("\n");
    expect(everyLoc).not.toContain("/account");
    expect(everyLoc).not.toContain("lists");
  });

  it("robots disallows /account, which prefix-covers /account/lists", () => {
    const robots = renderRobotsTxt("https://seeds.hues.flowers");
    expect(robots).toContain("Disallow: /account\n");
    // Prefix semantics: the /account line blocks every path beneath it.
    expect("/account/lists/12".startsWith("/account")).toBe(true);
  });

  it("the service worker has no runtime API caching (private data never cached)", () => {
    const sw = readFileSync(`${APP_ROOT}/src/sw/sw.ts`, "utf8");
    expect(sw).not.toMatch(/registerRoute/);
    // Cross-origin image loads must bypass the worker: fetch(request) rejects
    // ERR_FAILED for no-cors images once the worker controls the page.
    expect(sw).toMatch(/new URL\(request\.url\)\.origin !== self\.location\.origin\) return;/);
    expect(sw).not.toContain("/api/v1/account");
    const buildSw = readFileSync(`${APP_ROOT}/scripts/build-sw.mjs`, "utf8");
    expect(buildSw).toContain('"**/*.html"');
    expect(buildSw).not.toContain("account/lists");
  });
});
