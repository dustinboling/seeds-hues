# Slice 9 Phase C fix — prerendered pages must serve at their canonical slash-less URL

## Why (measured at the Phase C rehearsal, 2026-12-01)

Production v2 serves every page at its canonical slash-less URL (200) and
308-redirects the slash form to it (`/crop/` → `/crop`). The converted app
does the opposite for PRERENDERED pages only: the Worker entry's asset step
(`app/server/worker-handler.ts`, the `deps.assets.fetch(request)` block)
passes the ASSETS binding's directory redirect straight through, so:

| URL | v2 (production) | app (rehearsal) |
|---|---|---|
| /crop | 200 | 307 → /crop/ (200 there; canonical still says /crop) |
| /about | 200 | 307 → /about/ |
| /about/data | 200 | 307 → /about/data/ |
| /about/bot | 200 | 307 → /about/bot/ |
| /privacy | 200 | 307 → /privacy/ |
| /terms | 200 | 307 → /terms/ |
| /crop/ | 308 → /crop | 200 |

SSR pages (/variety, /seller, detail pages) are unaffected — they serve
200 directly. Bea's §8.2 parity contract (same indexable set, canonical
URLs answering their own content, redirects one-hop to the same targets)
fails on this class. This is a cutover STOP until fixed and re-measured.

## The change (app/ only)

In the Worker entry's static-asset step (and the Node serve harness's
equivalent path in `app/server/serve.ts`, if it shares the behavior —
check and keep the two entries behaviorally identical, as everywhere else
in this codebase):

1. When the ASSETS binding answers a GET/HEAD request for a slash-less
   path with a redirect whose Location is exactly that path plus a
   trailing slash (the directory-form redirect), re-fetch the slash form
   from the binding internally and answer THAT response (status 200,
   its headers and body) through the normal `respond()` path at the
   ORIGINAL slash-less URL. The client never sees the redirect.
2. When a request arrives FOR the slash form of a page that exists in
   slash-less form (i.e. the binding would serve `<path>/index.html`),
   answer a one-hop 301 to the slash-less canonical URL instead of
   serving the duplicate. (v2 uses 308; the app's existing canonical
   redirects — e.g. trailing-slash detail pages — use 301; stay with
   the app's 301.) Careful: this must not slash-redirect real directory
   asset paths that are only ever slash-form (none are known — assets
   are files; if the binding 404s the slash-less probe, fall through to
   today's behavior).
3. The homepage is the root path and is untouched. Real files (paths
   with an extension, .pageContext.json, /sw.js, icons, fonts) are
   untouched. The PR #90 filtered-request bypass
   (`shouldBypassStaticAsset`) keeps its exact behavior and precedence.
4. Enumerate the affected prerendered routes from the build's page set
   in your accounting (expected at least: /crop, /about, /about/data,
   /about/bot, /privacy, /terms) — the fix must be generic over the
   mechanism, not a per-path list.

## Tests first (starting red)

In the worker test harness, stub the ASSETS binding to mimic the real
binding's directory behavior (slash-less directory request → 307 to the
slash form; slash form → 200 with the page body; unknown → 404) and pin:

- GET /crop (prerendered, slash-less) → 200, the page body, NO Location
  header (fails on today's tree: 307 passes through).
- GET /crop/ → 301, Location the slash-less URL.
- GET / (root) and a real file path (e.g. /sw.js or an icon) → unchanged.
- A filtered homepage request still bypasses to the renderer (the
  PR #90 behavior — existing tests cover it; keep them green).
- The preview shield still applies on the internally-refetched answer
  (x-robots-tag present when preview is set) — the answer goes through
  `respond()`, so pin it.

## Verify

Full `npm run verify` in app/ green, the new tests proven starting-red
against the starting tree in your accounting, and your accounting names
the prerendered routes you enumerated and the serve.ts verdict (shared
fix or not-needed with the reason).
