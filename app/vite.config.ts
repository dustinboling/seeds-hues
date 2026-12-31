import vike from "vike/plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { machineFilesPlugin } from "./scripts/vite-plugin-machine-files";

/**
 * Small modules that several browsing pages share. Left alone, each becomes
 * its own file of a few hundred bytes whose response headers weigh more than
 * it does, so they ship in groups. A page that needs one module of a group
 * downloads the whole group and what it imports, so keep each group to
 * modules that are used together.
 */
const srcModules = (paths: string, dependency = "(?!)") =>
  new RegExp(`/src/(?:${paths})\\.tsx?$|/node_modules/${dependency}$`);
const SMALL_MODULE_GROUPS = [
  /** On nearly every browsing page. */
  {
    name: "shared",
    test: srcModules("lib/(?:crop-facets|format|jsonld-guard|legacy|life-cycle|roles|use-hydrated)|components/(?:AvailabilityBadge|Breadcrumbs)", "vike-react/dist/hooks/useData\\.js"),
  },
  /** The bouquet, zone and course lessons: the homepage, the crop finder, the role and basics pages. */
  {
    name: "lessons",
    test: srcModules("lib/(?:courses|crop-finder-href|role-guides|zones)|components/(?:courses/CourseList|role/RoleCard|zone/(?:ZipToZone|ZoneStart))"),
  },
];

export default defineConfig({
  plugins: [vike(), react(), machineFilesPlugin()],
  build: {
    // Safari 13.1 floor: lowers syntax deps rely on (logical assignment)
    // that Safari 13.1 cannot parse. Runtime APIs esbuild cannot polyfill
    // are rewritten in source or covered by the Head compat script.
    target: "safari13.1",
    // esbuild (not lightningcss) for CSS: lightningcss drops the authored
    // -webkit-text-size-adjust Safari 13 needs; esbuild keeps it.
    cssMinify: "esbuild",
  },
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            codeSplitting: {
              // Without this a group also swallows its members' imports (React included).
              includeDependenciesRecursively: false,
              groups: SMALL_MODULE_GROUPS,
            },
          },
        },
      },
    },
  },
});
