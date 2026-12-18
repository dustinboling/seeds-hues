/**
 * Gate-covered build proof: runs the real `npm run build` (vike build +
 * Workbox injectManifest + the post-build PWA proof) and asserts the key
 * artifacts exist. The post-build script already proves the details — a red
 * proof fails the build, which fails this test.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runProductionBuild } from "./run-build";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));

describe("production build", () => {
  it(
    "builds, emits the SW, and passes the post-build PWA proof",
    // Must clear the 480s build budget inside runProductionBuild.
    { timeout: 500_000 },
    () => {
      runProductionBuild({ appRoot: APP_ROOT });
      for (const rel of [
        "dist/client/sw.js",
        "dist/client/index.html",
        "dist/client/manifest.webmanifest",
      ]) {
        expect(existsSync(`${APP_ROOT}/${rel}`), `${rel} emitted`).toBe(true);
      }
      // One document language, one viewport (vike-react's default viewport is
      // suppressed in +config; a regression would emit a duplicate tag).
      const html = readFileSync(`${APP_ROOT}/dist/client/index.html`, "utf8");
      expect(html).toContain('<html lang="en-US"');
      expect(html.match(/<meta name="viewport"/g)).toHaveLength(1);
      // Network-first navigations (2026-12-18 repair): the emitted worker
      // carries the navigate-mode route and its precache/offline fallback;
      // the shell carries the one-time controllerchange reload complement.
      // (The strategy's registration order is pinned on the SW source by
      // scripts/assert-pwa.mjs; minification strips identifiers here.)
      const sw = readFileSync(`${APP_ROOT}/dist/client/sw.js`, "utf8");
      expect(sw).toContain('"navigate"');
      expect(sw).toContain("/offline/index.html");
      expect(html).toContain("controllerchange");
    },
  );
});
