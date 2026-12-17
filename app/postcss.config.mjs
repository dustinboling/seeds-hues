import safari13 from "./scripts/safari13-postcss.mjs");

// Safari 13.1 fallbacks for shipped CSS (see scripts/safari13-postcss.mjs).
const config = { plugins: [safari13()] };

export default config;
