import type { Config } from "vike/types";
import { listsHead } from "./head";

// The visitor-lists index: the /account rendering class, mirrored — the
// SSR shell only (the signed-out frame — never per-user content),
// client-rendered inside, robots-disallowed, never edge-cached. The
// title is the generic surface name (never the visitor's list name).
const config: Config = {
  prerender: false,
  title: listsHead.title,
  headersResponse: {
    "Cache-Control": "no-store",
  },
};

export default config;
