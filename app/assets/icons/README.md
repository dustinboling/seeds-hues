# App icons — source of record

These are the source files for the PWA/app icon set. They are **not**
served by the app: since 2026-12-20 the icons are served from the media
CDN at `https://media.hues.flowers/seeds/icons/v1/` (R2 bucket
`hues-media`, keys `seeds/icons/v1/<filename>`), with the CDN's long
immutable caching. The web app manifest (which stays same-origin at
`/manifest.webmanifest`), the `<link rel="icon">` / `apple-touch-icon`
tags in `pages/+Head.tsx`, and the Organization logo in
`src/seo/jsonld.ts` all point at the CDN URLs (`ICON_CDN_BASE` in
`src/site.ts`).

To ship a redesigned set: upload the new files under a NEW versioned
prefix (`seeds/icons/v2/`), bump `ICON_CDN_BASE` and the manifest icon
srcs to match, and keep these sources in step. Never overwrite a live
version in place — installed PWAs and browser caches hold the old URLs.
