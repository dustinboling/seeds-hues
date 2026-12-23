// Pure PWA predicates shared by scripts/assert-pwa.mjs (real dist output) and
// tests/unit/pwa.test.ts (fixtures). Each check returns null on success or a
// human-readable failure string — never throws on bad input, so the assertion
// script reports every failure instead of dying on the first.

/** @param {unknown} manifest @param {{name:string;short_name:string;description:string;theme_color:string;background_color:string}} expected */
export function checkManifestJson(manifest, expected) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return "manifest is not a JSON object";
  const get = (key) => (typeof manifest[key] === "string" ? manifest[key] : null);
  for (const key of ["name", "short_name", "description", "theme_color", "background_color"]) {
    if (get(key) !== expected[key]) return `manifest.${key} is ${JSON.stringify(manifest[key])}, want ${JSON.stringify(expected[key])}`;
  }
  for (const [key, want] of [
    ["start_url", "/"],
    ["scope", "/"],
    ["display", "standalone"],
    ["lang", "en-US"],
  ]) {
    if (get(key) !== want) return `manifest.${key} is ${JSON.stringify(manifest[key])}, want ${JSON.stringify(want)}`;
  }
  if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) return "manifest.icons is empty";
  for (const icon of manifest.icons) {
    if (!icon || typeof icon !== "object") return "manifest.icons holds a non-object entry";
    for (const key of ["src", "sizes", "type"]) {
      if (typeof icon[key] !== "string" || icon[key].length === 0)
        return `manifest icon ${JSON.stringify(icon.src)} is missing ${key}`;
    }
  }
  const purposes = manifest.icons.map((icon) => icon.purpose ?? "any");
  if (!purposes.includes("any")) return "manifest.icons has no purpose=any icon";
  if (!purposes.includes("maskable")) return "manifest.icons has no maskable icon";
  return null;
}

/**
 * @param {{icons:Array<{src:string}>}} manifest
 * @param {(sitePath:string)=>boolean} exists
 * @returns {string[]} icon srcs with no emitted file.
 */
export function missingManifestIcons(manifest, exists) {
  return manifest.icons.filter((icon) => !exists(icon.src)).map((icon) => icon.src);
}

/** @param {string} html @param {string} script */
export function htmlHasRegistration(html, script) {
  return html.includes(script) && html.includes('data-sw-register="/sw.js"');
}

/** @param {string} html @param {string} script */
export function htmlHasSelfHeal(html, script) {
  return html.includes(script) && html.includes("data-shell-heal");
}

/** @param {string} html @param {{themeColor:string;preloadHref:string;iconHref:string}} wiring */
export function htmlHasHeadWiring(html, wiring) {
  const needs = [
    '<link rel="manifest" href="/manifest.webmanifest"',
    `<meta name="theme-color" content="${wiring.themeColor}"`,
    `<link rel="preload" href="${wiring.preloadHref}"`,
    `<link rel="icon" href="${wiring.iconHref}"`,
  ];
  return needs.filter((snippet) => !html.includes(snippet));
}

/** @param {string} swText @param {{precachedUrl:string}} shape */
export function swLooksInjected(swText, shape) {
  return (
    swText.includes(shape.precachedUrl) && swText.includes('"revision"') && swText.includes("skipWaiting")
  );
}

/**
 * Network-first navigation strategy, checked on the service-worker SOURCE
 * (src/sw/sw.ts). Two equivalent shapes pass: a NavigationRoute registered
 * BEFORE precacheAndRoute (Workbox matches the earliest route first), or
 * the hand-rolled fetch handler WL-11 requires — a "fetch" listener that
 * checks navigate mode and fetches the network before precache() populates
 * the cache without adding any route of its own. Either way the handler
 * must fetch the network and fall back to the precache via matchPrecache,
 * or navigations answer cache-first again — the deploy-stranding defect
 * this guards. Minified bundle text cannot carry these identifiers, hence
 * the source check here plus the emitted-bundle markers in the build test.
 * @param {string} swSource
 */
export function swLooksNetworkFirst(swSource) {
  if (!swSource.includes("fetch(request)") || !swSource.includes("matchPrecache")) return false;
  const navAt = swSource.indexOf("new NavigationRoute");
  const routePrecacheAt = swSource.indexOf("precacheAndRoute(self.__WB_MANIFEST)");
  if (navAt !== -1 && routePrecacheAt !== -1 && navAt < routePrecacheAt) return true;
  const fetchAt = swSource.indexOf('addEventListener("fetch"');
  const precacheAt = swSource.indexOf("precache(self.__WB_MANIFEST)");
  const navigateAt = swSource.indexOf('"navigate"');
  return (
    fetchAt !== -1 &&
    precacheAt !== -1 &&
    fetchAt < precacheAt &&
    navigateAt !== -1 &&
    navigateAt < swSource.indexOf("fetch(request)")
  );
}
