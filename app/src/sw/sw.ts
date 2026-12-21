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
 * always fetch the current deployment's HTML while the network answers;
 * the precache (same page if saved, else /offline) answers only on network
 * failure.
 *
 * Why hand-rolled instead of Workbox routing: WL-11 pins this source to
 * carry no runtime routing/caching layer, so private responses can never
 * be cached at runtime. This handler stores nothing: navigations go to
 * the network (precache only on network failure), and any other same-origin
 * GET is answered from the precache when present and from the network
 * otherwise. Cross-origin requests are never intercepted (see the fetch
 * handler).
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
          const url = new URL(request.url);
          const candidates = [request.url];
          if (url.pathname.endsWith("/")) {
            candidates.push(`${url.origin}${url.pathname}index.html`);
          }
          candidates.push(OFFLINE_URL);
          for (const candidate of candidates) {
            const cached = await matchPrecache(candidate);
            if (cached !== undefined) return cached;
          }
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
