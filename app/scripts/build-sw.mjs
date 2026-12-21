// Bundles src/sw/sw.ts with esbuild, then injects the precache manifest with
// Workbox's injectManifest. Runs as `npm run build:sw`, after `vike build`
// (which emits the static root at dist/client).
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { injectManifest } from "workbox-build";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// SW_CLIENT_DIR retargets the SW build (the worker build passes its own
// client output); unset, the main build's dist/client stands as before.
const clientDir = process.env.SW_CLIENT_DIR ? join(root, process.env.SW_CLIENT_DIR) : join(root, "dist/client");
if (!existsSync(clientDir)) {
  throw new Error(`${process.env.SW_CLIENT_DIR ?? "dist/client"} is missing — run the app build first (via \`npm run build\` or \`npm run build:worker\`).`);
}
const swDest = join(clientDir, "sw.js");
buildSync({
  entryPoints: [join(root, "src/sw/sw.ts")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  // Closest esbuild-expressible floor to Safari 13.1: esbuild cannot lower
  // destructuring for target safari13.1 (refuses the build), but es2020
  // still lowers everything Safari 13.1 cannot parse that esbuild knows
  // (logical assignment, optional chaining is kept — 13.1 has it). The
  // safari13 regression guard scans the emitted sw.js for the rest.
  target: "es2020",
  outfile: swDest,
  logLevel: "warning",
});
// Precache: the shell HTML and the manifest. The icon set is NOT
// precached: since 2026-12-20 the icons are served from the media CDN
// (cross-origin URLs cannot enter a glob precache, and the SW never
// intercepts cross-origin requests anyway). HTML here is the
// OFFLINE fallback only — src/sw/sw.ts answers navigations network-first
// from its fetch handler, so a reachable network always yields the current
// deployment's HTML (whose hashed JS/CSS loads on use below).
const { count, size } = await injectManifest({
  swSrc: swDest,
  swDest,
  globDirectory: clientDir,
  globPatterns: ["**/*.html", "manifest.webmanifest"],
});
console.log(`sw.js: precaching ${count} files (${size} bytes)`);
