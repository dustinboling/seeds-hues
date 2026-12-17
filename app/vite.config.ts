import vike from "vike/plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { machineFilesPlugin } from "./scripts/vite-plugin-machine-files";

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
});
