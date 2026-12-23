/**
 * Service worker (Workbox injectManifest): take control on install, drop
 * outdated precaches, precache the shell (HTML + manifest; the icons are
 * CDN-served since 2026-12-20 and are not precached) — and
 * answer navigations NETWORK-FIRST through a hand-rolled fetch handler.
 *
 * Why network-first (2026-12-18 unstyled-first-load repair): hashed JS/CSS
 * is not precached, and Workers Assets serves only the current deployment,
 * so a precache-first shell from build N references asset hashes that stop
 * resolving the moment build N+1 deploys — returning visitors got a
 * completely unstyled page until they reloaded by hand. Navigations now
 * always fetch the current deployment's HTML while the network answers.
 *
 * Why /offline is the ONLY navigation fallback (2026-12-23): the 2026-12-18
 * repair kept one hole — on navigation network failure it still served the
 * precached copy of the requested page. That shell is exactly as stale as
 * the precache-first one was: once the next deploy deletes its hashed
 * CSS/JS (404 + nosniff), the visitor gets a completely unstyled page
 * (Dustin, 2026-12-23, in-app browser). A precached page shell is therefore
 * never a navigation fallback anymore; network failure answers /offline,
 * full stop. Stale shells that reach a browser by other paths (an older
 * worker generation, an HTTP cache) are covered by the shell's own
 * self-heal script instead (src/pwa.ts buildSelfHealScript), which reloads
 * once against the live deployment. The precache itself stays — /offline
 * is served from it, and non-navigation GETs still match it below.
 *
 * Why hand-rolled instead of Workbox routing: WL-11 pins this source to
 * carry no runtime routing/caching layer, so private responses can never
 * be cached at runtime. This handler stores nothing: navigations go to
 * the network (the /offline precache entry only, on network failure),
 * and any other same-origin GET is answered from the precache when
 * present and from the network otherwise. Cross-origin requests are
 * never intercepted (see the fetch handler).
 */
import { clientsClaim } from "workbox-core";
import { cleanupOutdatedCaches, matchPrecache, precache } from "workbox-precaching";

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const OFFLINE_URL = "/offline/index.html";

// Self-applying updates (mirrors v2's sw.template.js discipline): every build
// produces a new precache revision, the new worker activates immediately, and
// outdated precaches are dropped.
self.addEventListener("install", () => {
  void self.skipWaiting();
});
clientsClaim();
cleanupOutdatedCaches();

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  // Cross-origin requests (image CDN, tab-bar art) are never intercepted:
  // answering them from the worker rejects ERR_FAILED for no-cors image
  // loads once this worker controls the page, blanking late-loading images
  // (2026-12-18). Mirrors the origin guard in v2/scripts/sw.template.js.
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      if (request.mode === "navigate") {
        try {
          return await fetch(request);
        } catch {
          // /offline ONLY (2026-12-23): never the precached copy of the
          // requested page — its hashed assets die with the next deploy,
          // which strands the visitor on an unstyled shell. See header.
          const offline = await matchPrecache(OFFLINE_URL);
          if (offline !== undefined) return offline;
          return Response.error();
        }
      }
      const cached = await matchPrecache(request.url);
      if (cached !== undefined) return cached;
      return fetch(request);
    })(),
  );
});
precache(self.__WB_MANIFEST);
