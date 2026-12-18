/**
 * Service worker (Workbox injectManifest): register, take control on
 * install, drop outdated precaches, precache the shell (HTML + manifest +
 * icons) — and answer navigations NETWORK-FIRST.
 *
 * Why network-first (2026-12-18 unstyled-first-load repair): hashed JS/CSS
 * is not precached, and Workers Assets serves only the current deployment,
 * so a precache-first shell from build N references asset hashes that stop
 * resolving the moment build N+1 deploys — returning visitors got a
 * completely unstyled page until they reloaded by hand. Navigations now
 * always fetch the current deployment's HTML while the network answers;
 * the precache (same page if saved, else /offline) answers only on network
 * failure. This route is registered BEFORE precacheAndRoute so it wins.
 */
import { clientsClaim } from "workbox-core";
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";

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

registerRoute(
  new NavigationRoute(async ({ request }) => {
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
  }),
);
precacheAndRoute(self.__WB_MANIFEST);
