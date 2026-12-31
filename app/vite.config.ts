import vike from "vike/plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { machineFilesPlugin } from "./scripts/vite-plugin-machine-files";

/**
 * Small modules that several browsing pages share. Left alone, each becomes
 * its own file of a few hundred bytes whose response headers weigh more than
 * it does, so they ship as one file. Keep this to small, widely used modules:
 * every page that needs one of them downloads them all, and what they import,
 * so nothing here may import the picture tables (lib/images.ts).
 */
const SHARED_SMALL_MODULES =
  /\/src\/(?:lib\/(?:crop-facets|crop-finder-href|courses|format|jsonld-guard|legacy|life-cycle|query-params|role-guides|roles|use-hydrated|zones)|components\/(?:AvailabilityBadge|Breadcrumbs|courses\/CourseList|zone\/ZipToZone))\.tsx?$/;

/** The picture tables, with the small components that only pages with pictures use. */
const PICTURE_MODULES = /\/src\/(?:lib\/(?:images|images-data)|components\/(?:CropCardImage|PodDivider|role\/RoleCard))\.tsx?$/;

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
              groups: [
                { name: "shared", test: SHARED_SMALL_MODULES },
                { name: "pictures", test: PICTURE_MODULES },
              ],
            },
          },
        },
      },
    },
  },
});
