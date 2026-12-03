import type { Config } from "vike/types";
import { listDetailHead } from "./head";

// One list page: the /account rendering class, mirrored — the SSR shell
// only (the signed-out frame — never per-user content), client-rendered
// inside, robots-disallowed, never edge-cached. The title is the generic
// surface name (never the visitor's list name, before or after a rename).
const config: Config = {
  prerender: false,
  title: listDetailHead.title,
  headersResponse: {
    "Cache-Control": "no-store",
  },
};

export default config;
