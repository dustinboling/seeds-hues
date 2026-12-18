/**
 * Regression guard for the 2026-12-18 unstyled-first-load repair: the
 * production worker build (`npm run build:worker`) must emit exactly ONE
 * stylesheet per logical file into dist-worker/client, and every
 * prerendered document must link each logical stylesheet at most once.
 *
 * Before the fix, the ssr and worker Vite environments processed the same
 * CSS sources through a different pipeline than the client environment,
 * so their content hashes differed; Vike's assets-manifest merge then
 * moved the server variants into the client output alongside the client
 * set, and every page linked both sets.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { BUILD_TIMEOUT_MS, runCommandOrThrow } from "./run-build";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CLIENT_DIR = join(APP_ROOT, "dist-worker/client");

function walk(dir: string, ext: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, ext, out);
    else if (path.endsWith(ext)) out.push(path);
  }
  return out.sort();
}

/**
 * Logical stylesheet name: the emitted basename with its content hashes
 * stripped (`src_shell-c7509e49.1_DYLZS3.css` -> `src_shell.css`).
 */
function logicalName(href: string): string {
  const base = href.split("?")[0]!.split("/").at(-1)!;
  return base
    .replace(/-[A-Za-z0-9_]+(?=\.)/, "")
    .replace(/\.[A-Za-z0-9_-]+(?=\.css$)/, "");
}

describe("worker build: one stylesheet set per page", () => {
  beforeAll(() => {
    // Scrub the Vitest marker vars: with VITEST set, the Cloudflare Vite
    // plugin takes its test-environment path and the worker build cannot
    // resolve Vike's server entry (verified 2026-12-18). The child build
    // must see the same environment as a plain terminal `npm run
    // build:worker`.
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "production", FORCE_COLOR: "0" };
    delete env.VITEST;
    delete env.VITEST_POOL_ID;
    runCommandOrThrow("npm", ["run", "build:worker"], {
      cwd: APP_ROOT,
      timeoutMs: BUILD_TIMEOUT_MS,
      env,
      label: "npm run build:worker",
    });
  }, 500_000);

  it(
    "links no logical stylesheet twice in any prerendered document",
    { timeout: 500_000 },
    () => {
      const htmlFiles = walk(CLIENT_DIR, ".html");
      expect(htmlFiles.length, "prerendered HTML emitted").toBeGreaterThan(0);
      const violations: string[] = [];
      for (const file of htmlFiles) {
        const html = readFileSync(file, "utf8");
        const hrefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map(
          (m) => m[1]!,
        );
        // Attribute order varies by emitter; also catch href-before-rel.
        if (hrefs.length === 0) {
          for (const m of html.matchAll(/<link[^>]+href="([^"]+\.css)"[^>]*>/g)) {
            if (/rel="stylesheet"/.test(m[0]!)) hrefs.push(m[1]!);
          }
        }
        const seen = new Map<string, string>();
        for (const href of hrefs) {
          const logical = logicalName(href);
          const prior = seen.get(logical);
          if (prior !== undefined) {
            violations.push(
              `${relative(APP_ROOT, file)}: ${logical} linked twice (${prior} and ${href})`,
            );
          } else {
            seen.set(logical, href);
          }
        }
      }
      expect(violations).toEqual([]);
    },
  );

  it(
    "emits exactly one file per logical stylesheet in the client assets",
    { timeout: 500_000 },
    () => {
      const cssFiles = walk(join(CLIENT_DIR, "assets"), ".css");
      expect(cssFiles.length, "client CSS emitted").toBeGreaterThan(0);
      const byLogical = new Map<string, string[]>();
      for (const file of cssFiles) {
        const logical = logicalName(file);
        byLogical.set(logical, [...(byLogical.get(logical) ?? []), relative(APP_ROOT, file)]);
      }
      const duplicates: string[] = [];
      for (const [logical, files] of byLogical) {
        if (files.length > 1) duplicates.push(`${logical}: ${files.join(", ")}`);
      }
      expect(duplicates).toEqual([]);
    },
  );
});
