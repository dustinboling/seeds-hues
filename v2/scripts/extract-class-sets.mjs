/**
 * Extract class-name sets from component string literals for the Safari 13
 * PostCSS plugin's utility flex-gap synthesis (scripts/safari13-postcss.mjs):
 * Tailwind composes flex layout from separate utility classes, so the
 * plugin needs to know which classes co-occur on one element.
 *
 * Regex-based on purpose (no parser deps in the Turbopack config graph):
 * every quoted literal in app/ and components/ .tsx files, split on
 * whitespace. The plugin intersects each set with classes actually present
 * in the built CSS, so non-class strings are inert. Template literals with
 * `${...}` contribute their static tokens (a superset is safe: the plugin
 * requires every class in its synthesized selector to be present on the
 * element, and real elements carry the full literal's classes).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Project root for the walk. Turbopack evaluates the PostCSS config in its
 * own runtime where import.meta.url may not point at the real file, so
 * prefer a cwd that verifiably contains the v2 sources.
 */
function findRoot() {
  const candidates = [];
  try {
    candidates.push(process.cwd());
  } catch {
    // fall through to the import.meta candidate
  }
  try {
    candidates.push(join(dirname(fileURLToPath(import.meta.url)), ".."));
  } catch {
    // fall through to cwd
  }
  for (const c of candidates) {
    if (existsSync(join(c, "app", "layout.tsx")) && existsSync(join(c, "components"))) return c;
  }
  return candidates[0] ?? process.cwd();
}

export function extractClassSets() {
  const root = findRoot();
  const sets = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      if (!entry.endsWith(".tsx")) continue;
      const text = readFileSync(path, "utf8");
      for (const m of text.matchAll(/"([^"\n]{2,})"|'([^'\n]{2,})'|`([^`\n]{2,})`/g)) {
        const s = m[1] ?? m[2] ?? m[3];
        if (s) sets.push(s.split(/\s+/).filter(Boolean));
      }
    }
  };
  walk(join(root, "app"));
  walk(join(root, "components"));
  return sets;
}
