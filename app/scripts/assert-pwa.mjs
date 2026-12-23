// Post-build PWA proof (runs as `postbuild`, and therefore inside every
// `npm run build`, including the build test in the verify gate). Fails the
// build unless: the SW is emitted with an injected precache manifest, the
// SW source registers network-first navigations ahead of the precache, the
// manifest icons all point at the media-CDN icon set, and the shell HTML
// carries the registration code, the stale-shell self-heal code, and the
// manifest/theme-color/preload wiring.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSync } from "esbuild";
import {
  checkManifestJson,
  htmlHasHeadWiring,
  htmlHasRegistration,
  htmlHasSelfHeal,
  missingManifestIcons,
  swLooksInjected,
  swLooksNetworkFirst,
} from "./pwa-assertions.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = join(root, "dist/client");

const dir = mkdtempSync(join(tmpdir(), "assert-pwa-"));
let values;
try {
  const outfile = join(dir, "entry.cjs");
  buildSync({
    entryPoints: [join(root, "scripts/entries/assert-pwa.entry.ts")],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile,
    logLevel: "warning",
  });
  values = await import(pathToFileURL(outfile).href);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

const failures = [];
const read = (rel) => {
  const path = join(clientDir, rel);
  if (!existsSync(path)) {
    failures.push(`${rel} was not emitted`);
    return null;
  }
  return readFileSync(path, "utf8");
};

// 1. The service worker is emitted with an injected precache manifest.
const swText = read("sw.js");
if (swText !== null && !swLooksInjected(swText, { precachedUrl: "manifest.webmanifest" })) {
  failures.push("sw.js has no injected precache manifest (want precache entries + skipWaiting)");
}

// 1b. Navigations are network-first (2026-12-18 repair): the source's fetch
// handler must fetch the network for navigations and fall back to the
// precache only on failure, ahead of the precache call.
const swSource = readFileSync(join(root, "src/sw/sw.ts"), "utf8");
if (!swLooksNetworkFirst(swSource)) {
  failures.push(
    "src/sw/sw.ts does not answer navigations network-first before precache() (want navigate-mode fetch(request) + matchPrecache fallback)",
  );
}

// 2. The manifest is emitted, valid, and its icons point at the CDN set.
const manifestText = read("manifest.webmanifest");
if (manifestText !== null) {
  let manifest = null;
  try {
    manifest = JSON.parse(manifestText);
  } catch {
    failures.push("manifest.webmanifest is not valid JSON");
  }
  if (manifest !== null) {
    const problem = checkManifestJson(manifest, {
      name: values.APP_NAME,
      short_name: values.APP_SHORT_NAME,
      description: values.SITE_DESCRIPTION,
      theme_color: values.THEME_COLOR,
      background_color: values.BACKGROUND_COLOR,
    });
    if (problem) failures.push(problem);
    else {
      // Icons are CDN-served (2026-12-20), not emitted: every src must be
      // an absolute URL under the versioned media-CDN icon prefix.
      const offCdn = missingManifestIcons(manifest, (src) => src.startsWith(`${values.ICON_CDN_BASE}/`));
      for (const src of offCdn) failures.push(`manifest icon ${src} is not served from ${values.ICON_CDN_BASE}`);
    }
  }
}

// 3. The shell HTML carries the registration code, the stale-shell
// self-heal code (2026-12-23), and the head wiring.
const html = read("index.html");
if (html !== null) {
  const script = values.buildRegistrationScript();
  if (!htmlHasRegistration(html, script)) {
    failures.push("index.html does not contain the SW registration code");
  }
  if (!htmlHasSelfHeal(html, values.buildSelfHealScript())) {
    failures.push("index.html does not contain the stale-shell self-heal code");
  }
  const [preload] = values.preloadFaces();
  const missingWiring = htmlHasHeadWiring(html, {
    themeColor: values.THEME_COLOR,
    preloadHref: preload.file,
    iconHref: `${values.ICON_CDN_BASE}/hues-icon.svg`,
  });
  for (const snippet of missingWiring) failures.push(`index.html is missing: ${snippet}`);
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`PWA proof FAILED: ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    "PWA proof passed: sw.js emitted + injected, navigations network-first, manifest + icons valid, shell carries registration + self-heal",
  );
}
