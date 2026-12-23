import { preloadFaces } from "../src/design-system/fonts";
import { SW_URL, buildRegistrationScript, buildSafari13Script, buildSelfHealScript } from "../src/pwa";
import { APP_SHORT_NAME, ICON_CDN_BASE, THEME_COLOR } from "../src/site";

// https://vike.dev/Head — tags every page carries.
export function Head() {
  return (
    <>
      {/* Safari 13.1 compat (polyfills + flex-gap detection): must run before
          any bundle executes, so it stays the first tag in <head>. */}
      <script dangerouslySetInnerHTML={{ __html: buildSafari13Script() }} />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="color-scheme" content="light" />
      <meta name="theme-color" content={THEME_COLOR} />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content={APP_SHORT_NAME} />
      <link rel="manifest" href="/manifest.webmanifest" />
      {/* Icons are served from the media CDN (ICON_CDN_BASE), not the app
          origin — the manifest stays same-origin, its icons do not. */}
      <link rel="icon" href={`${ICON_CDN_BASE}/hues-icon.svg`} type="image/svg+xml" />
      <link rel="icon" href={`${ICON_CDN_BASE}/hues-icon-192.png`} sizes="192x192" type="image/png" />
      <link rel="apple-touch-icon" href={`${ICON_CDN_BASE}/hues-apple-touch-icon.png`} />
      {preloadFaces().map((face) => (
        <link
          key={face.file}
          rel="preload"
          href={face.file}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      ))}
      {/* The service worker exists only in production builds (built + asserted
          by `npm run build`); registering in dev would 404 against /sw.js. */}
      {import.meta.env.PROD && (
        <script
          data-sw-register={SW_URL}
          dangerouslySetInnerHTML={{ __html: buildRegistrationScript() }}
        />
      )}
      {/* Stale-shell self-heal (2026-12-23): if this shell's hashed CSS
          did not apply (stale HTML against a newer deployment), reload
          once against the live deployment. See src/pwa.ts. */}
      {import.meta.env.PROD && (
        <script data-shell-heal dangerouslySetInnerHTML={{ __html: buildSelfHealScript() }} />
      )}
    </>
  );
}
