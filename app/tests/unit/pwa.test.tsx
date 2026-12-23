/**
 * PWA unit proofs: the registration snippet both the shell and the build
 * assertion share, the +Head wiring (rendered server-side), the manifest's
 * validity against site.ts, and the assertion predicates on fixtures.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Head } from "../../pages/+Head.js";
import { preloadFaces } from "../../src/design-system/fonts.js";
import { sysValue } from "../../src/design-system/tokens.js";
import { SW_URL, buildRegistrationScript, buildSelfHealScript } from "../../src/pwa.js";
import {
  APP_NAME,
  APP_SHORT_NAME,
  BACKGROUND_COLOR,
  ICON_CDN_BASE,
  SITE_DESCRIPTION,
  THEME_COLOR,
} from "../../src/site.js";
import {
  checkManifestJson,
  htmlHasHeadWiring,
  htmlHasRegistration,
  htmlHasSelfHeal,
  missingManifestIcons,
  swLooksInjected,
  swLooksNetworkFirst,
} from "../../scripts/pwa-assertions.mjs";

const PUBLIC = fileURLToPath(new URL("../../public", import.meta.url));

describe("SW registration snippet", () => {
  it("is the exact script the shell inlines and the build assertion matches", () => {
    expect(SW_URL).toBe("/sw.js");
    // Includes the one-time controllerchange reload (2026-12-18 repair):
    // a complement to network-first navigations, guarded to pages that
    // already had a controller so first installs never reload.
    expect(buildRegistrationScript()).toBe(
      'if("serviceWorker" in navigator){' +
        "var hadController=!!navigator.serviceWorker.controller;var reloading=false;" +
        'navigator.serviceWorker.addEventListener("controllerchange",function(){' +
        "if(hadController&&!reloading){reloading=true;window.location.reload();}});" +
        'window.addEventListener("load",function(){' +
        'navigator.serviceWorker.register("/sw.js").catch(function(){})' +
        "})}",
    );
  });
});

describe("shell self-heal snippet", () => {
  it("is the exact script the shell inlines and the build assertion matches", () => {
    // The probe value is the sys.color.bg ground as getComputedStyle
    // serializes it — derived from the token in src/pwa.ts, pinned here so
    // the script and its proof cannot drift apart.
    const ground = "rgb(247, 241, 222)";
    expect(sysValue("sys.color.bg")).toBe("#f7f1de");
    expect(buildSelfHealScript()).toBe(
      "(function(){" +
        'var KEY="shell-css-heal",PARAM="__shell_css_heal";' +
        "function stored(){try{return window.sessionStorage.getItem(KEY);}catch(e){return null;}}" +
        'function store(){try{window.sessionStorage.setItem(KEY,"1");}catch(e){}}' +
        "function clear(){try{window.sessionStorage.removeItem(KEY);}catch(e){}}" +
        'function busted(){return window.location.search.indexOf(PARAM+"=")!==-1;}' +
        "function strip(){" +
        'var parts=window.location.search.replace(/^\\?/,"").split("&");var kept=[];' +
        'for(var i=0;i<parts.length;i++){if(parts[i]&&parts[i].indexOf(PARAM+"=")!==0)kept.push(parts[i]);}' +
        'try{window.history.replaceState(window.history.state,"",window.location.pathname+(kept.length?"?"+kept.join("&"):"")+window.location.hash);}catch(e){}}' +
        "function check(){" +
        'if(window.location.pathname.indexOf("/offline")===0)return;' +
        'var bg="";try{bg=window.getComputedStyle(document.documentElement).backgroundColor;}catch(e){}' +
        `if(bg==="${ground}"){clear();if(busted())strip();return;}` +
        "if(stored()||busted())return;" +
        "store();" +
        'var sep=window.location.search?"&":"?";' +
        'window.location.replace(window.location.pathname+window.location.search+sep+PARAM+"="+new Date().getTime()+window.location.hash);}' +
        'if(document.readyState==="complete"){check();}else{window.addEventListener("load",check);}' +
        "})()",
    );
  });

  it("stays ES5 (inline scripts bypass the bundler's Safari 13 lowering)", () => {
    const script = buildSelfHealScript();
    for (const banned of ["=>", "const ", "let ", "`", "?.", "??", "Object.hasOwn", "structuredClone", "Promise.any"]) {
      expect(script).not.toContain(banned);
    }
  });
});

describe("service worker source", () => {
  const swSource = readFileSync(fileURLToPath(new URL("../../src/sw/sw.ts", import.meta.url)), "utf8");

  it("answers navigations network-first (WL-11 shape)", () => {
    expect(swLooksNetworkFirst(swSource)).toBe(true);
  });

  it("falls back to /offline ONLY on navigation failure — never a precached page shell (2026-12-23)", () => {
    expect(swSource).toContain("matchPrecache(OFFLINE_URL)");
    // The pre-fix candidate walk (request.url, then path index.html) is gone.
    expect(swSource).not.toContain("candidates");
    expect(swSource).not.toContain("matchPrecache(candidate)");
  });
});

describe("+Head", () => {
  const head = renderToString(<Head />);

  it("carries the manifest, theme-color, icons, and font preload", () => {
    expect(head).toContain('<link rel="manifest" href="/manifest.webmanifest"');
    expect(head).toContain(`<meta name="theme-color" content="${THEME_COLOR}"`);
    expect(head).toContain(`<link rel="icon" href="${ICON_CDN_BASE}/hues-icon.svg"`);
    expect(head).toContain(`<link rel="apple-touch-icon" href="${ICON_CDN_BASE}/hues-apple-touch-icon.png"`);
    const [preload] = preloadFaces();
    expect(head).toContain(`<link rel="preload" href="${preload?.file}"`);
    expect(head).toContain('name="viewport"');
    expect(head).toContain('name="color-scheme" content="light"');
  });

  it("omits the SW script outside production builds (no /sw.js in dev)", () => {
    expect(import.meta.env.PROD).toBe(false);
    expect(head).not.toContain("serviceWorker");
    expect(head).not.toContain("data-shell-heal");
  });
});

describe("manifest.webmanifest", () => {
  const manifest = JSON.parse(readFileSync(`${PUBLIC}/manifest.webmanifest`, "utf8")) as unknown;

  it("matches site.ts and the PWA contract", () => {
    expect(
      checkManifestJson(manifest, {
        name: APP_NAME,
        short_name: APP_SHORT_NAME,
        description: SITE_DESCRIPTION,
        theme_color: THEME_COLOR,
        background_color: BACKGROUND_COLOR,
      }),
    ).toBeNull();
  });

  it("follows the warmed ground", () => {
    // Warmth alignment 2026-12-02 (Iris Q1): the ground — and the PWA colors
    // that follow it — moved from seeds-ground #f8f6ec to park paper-1.
    expect(THEME_COLOR).toBe("#f7f1de");
    expect(BACKGROUND_COLOR).toBe("#f7f1de");
    expect(THEME_COLOR).toBe(sysValue("sys.color.bg"));
  });

  it("names only icons served from the media CDN, matching the assets/icons sources", () => {
    // Since 2026-12-20 the icons are served from media.hues.flowers
    // (ICON_CDN_BASE); the manifest's srcs are absolute CDN URLs whose
    // basenames must match the source files of record in assets/icons.
    const assetsDir = fileURLToPath(new URL("../../assets/icons", import.meta.url));
    const missing = missingManifestIcons(
      manifest as { icons: Array<{ src: string }> },
      (src) => src.startsWith(`${ICON_CDN_BASE}/`) && existsSync(`${assetsDir}/${src.split("/").pop()}`),
    );
    expect(missing).toEqual([]);
  });
});

describe("assertion predicates on fixtures", () => {
  const goodManifest = {
    name: "n",
    short_name: "s",
    description: "d",
    theme_color: "#f8f6ec",
    background_color: "#f8f6ec",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "en-US",
    icons: [
      { src: "/i/any.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/i/mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  const expected = {
    name: "n",
    short_name: "s",
    description: "d",
    theme_color: "#f8f6ec",
    background_color: "#f8f6ec",
  };

  it("accepts a valid manifest, rejects drift", () => {
    expect(checkManifestJson(goodManifest, expected)).toBeNull();
    expect(checkManifestJson({ ...goodManifest, theme_color: "#f8f1e1" }, expected)).toContain("theme_color");
    expect(checkManifestJson({ ...goodManifest, icons: [] }, expected)).toContain("icons");
    expect(checkManifestJson(null, expected)).toContain("not a JSON object");
  });

  it("lists missing icon files", () => {
    expect(missingManifestIcons(goodManifest, () => true)).toEqual([]);
    expect(missingManifestIcons(goodManifest, (src) => src !== "/i/mask.png")).toEqual(["/i/mask.png"]);
  });

  it("detects the registration code in shell HTML", () => {
    const script = buildRegistrationScript();
    const html = `<html><head><script data-sw-register="/sw.js">${script}</script></head></html>`;
    expect(htmlHasRegistration(html, script)).toBe(true);
    expect(htmlHasRegistration("<html></html>", script)).toBe(false);
  });

  it("detects the self-heal code in shell HTML", () => {
    const script = buildSelfHealScript();
    const html = `<html><head><script data-shell-heal>${script}</script></head></html>`;
    expect(htmlHasSelfHeal(html, script)).toBe(true);
    expect(htmlHasSelfHeal("<html></html>", script)).toBe(false);
    expect(htmlHasSelfHeal(`<html><head><script>${script}</script></head></html>`, script)).toBe(false);
  });

  it("lists missing head wiring", () => {
    const wiring = { themeColor: "#f8f6ec", preloadHref: "/fonts/f.woff2", iconHref: "https://media.hues.flowers/seeds/icons/v1/hues-icon.svg" };
    const html =
      '<link rel="manifest" href="/manifest.webmanifest"/>' +
      '<meta name="theme-color" content="#f8f6ec"/>' +
      '<link rel="preload" href="/fonts/f.woff2"/>' +
      '<link rel="icon" href="https://media.hues.flowers/seeds/icons/v1/hues-icon.svg"/>';
    expect(htmlHasHeadWiring(html, wiring)).toEqual([]);
    expect(htmlHasHeadWiring("<html></html>", wiring)).toHaveLength(4);
  });

  it("recognizes an injected service worker", () => {
    const injected = `precacheAndRoute(self.__WB_MANIFEST=[{"url":"manifest.webmanifest","revision":"abc"}]);self.skipWaiting()`;
    expect(swLooksInjected(injected, { precachedUrl: "manifest.webmanifest" })).toBe(true);
    expect(swLooksInjected("precacheAndRoute(self.__WB_MANIFEST)", { precachedUrl: "manifest.webmanifest" })).toBe(
      false,
    );
  });

  it("recognizes network-first navigations registered ahead of the precache", () => {
    const networkFirst = [
      "registerRoute(new NavigationRoute(async ({ request }) => {",
      "  try { return await fetch(request); } catch { return matchPrecache(request.url); }",
      "}));",
      "precacheAndRoute(self.__WB_MANIFEST);",
    ].join("\n");
    expect(swLooksNetworkFirst(networkFirst)).toBe(true);
    // Precache-first (the pre-repair skeleton) must not pass.
    const precacheOnly = "precacheAndRoute(self.__WB_MANIFEST);";
    expect(swLooksNetworkFirst(precacheOnly)).toBe(false);
    // Registered after precacheAndRoute, the precache route still wins.
    const wrongOrder = [
      "precacheAndRoute(self.__WB_MANIFEST);",
      "registerRoute(new NavigationRoute(async ({ request }) => fetch(request)));",
      "matchPrecache(request.url);",
    ].join("\n");
    expect(swLooksNetworkFirst(wrongOrder)).toBe(false);
  });
});
