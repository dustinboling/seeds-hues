import { fileURLToPath } from "node:url";
import safari13 from "./scripts/safari13-postcss.mjs";
import { extractClassSets } from "./scripts/extract-class-sets.mjs";

// Safari 13.1 fallbacks for shipped CSS (shared plugin with the app build —
// scripts/safari13-postcss.mjs is byte-identical to app/scripts/... and the
// safari13 guard test asserts they stay in sync; Turbopack confines this
// config's import graph to the v2 root, hence the in-root copy). Runs after
// Tailwind so utility-generated color-mix()/inset: are covered; Tailwind
// stays a string entry because importing @tailwindcss/postcss here pulls
// its native lightningcss addon into Turbopack's config graph, which
// refuses non-JS chunks.
const config = {
  plugins: [
    "@tailwindcss/postcss",
    safari13({
      tokens: [fileURLToPath(new URL("./app/globals.css", import.meta.url))],
      utilityClassSets: extractClassSets(),
    }),
  ],
};

export default config;
