/**
 * Slice 8 header suite (unit): the route-class header sets
 * (src/server/headers.ts) — v2's header set ported verbatim (next.config.ts,
 * measured) plus the Slice 8 hardening additions (HSTS, per-class CSP with
 * the Turnstile/analytics/CDN allowlists, stricter admin/API), asserted per
 * route class. The build suite proves the same bytes over the wire.
 */
import { describe, expect, it } from "vitest";
import {
  HSTS_VALUE,
  contentSecurityPolicy,
  CDN_CACHE,
  headersFor,
  mergeHeaders,
  routeClassFor,
  shouldCompress,
  withCdnCache,
  type RouteClass,
} from "../../src/server/headers";

const ALL_CLASSES: RouteClass[] = [
  "public-ssr",
  "prerendered",
  "spa-shell",
  "admin",
  "handler",
  "api",
  "machine-file",
  "static-asset",
  "service-worker",
  "internal",
];

describe("routeClassFor", () => {
  it.each([
    ["/variety/sweet-pea-kings-ransom", "public-ssr"],
    ["/variety", "public-ssr"],
    ["/seller/blue-ridge-seeds", "public-ssr"],
    ["/seller", "public-ssr"],
    ["/crop/sunflower", "public-ssr"],
    ["/series/sunbeam", "public-ssr"],
    ["/state/oregon", "public-ssr"],
    ["/search", "public-ssr"],
  ])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it.each([
    ["/", "prerendered"],
    ["/crop", "prerendered"],
    ["/about", "prerendered"],
    ["/about/data", "prerendered"],
    ["/about/bot", "prerendered"],
    ["/api-docs", "prerendered"],
    ["/privacy", "prerendered"],
    ["/terms", "prerendered"],
    ["/offline", "prerendered"],
  ])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it.each([
    ["/account", "spa-shell"],
    ["/unsubscribe", "spa-shell"],
    ["/report", "spa-shell"],
    ["/add-your-farm", "spa-shell"],
    // Client-navigation data is never stored at any cache layer (F2 rule,
    // load-bearing since the Workers Cache enablement, Slice 2).
    ["/variety.pageContext.json", "spa-shell"],
    ["/index.pageContext.json", "spa-shell"],
    ["/admin.pageContext.json", "spa-shell"],
  ])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it.each([["/admin", "admin"], ["/admin/review", "admin"], ["/admin/sign-in", "admin"]])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it.each([
    ["/go/1", "handler"],
    ["/og/variety/sweet-pea-kings-ransom", "handler"],
    ["/og/site/default", "handler"],
    ["/api/track", "handler"],
    ["/api/client-errors", "handler"],
  ])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it.each([["/api/v1/crops", "api"], ["/api/internal/admin/sellers", "api"]])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it.each([
    ["/robots.txt", "machine-file"],
    ["/sitemap.xml", "machine-file"],
    ["/sitemap-varieties-listed.xml", "machine-file"],
    ["/llms.txt", "machine-file"],
  ])("%s → %s", (path, expected) => {
    expect(routeClassFor(path)).toBe(expected);
  });

  it("classifies the service worker, static assets, health, and internal paths", () => {
    expect(routeClassFor("/sw.js")).toBe("service-worker");
    expect(routeClassFor("/assets/index-abc123.js")).toBe("static-asset");
    expect(routeClassFor("/icons/hues-icon-512.png")).toBe("static-asset");
    expect(routeClassFor("/manifest.webmanifest")).toBe("static-asset");
    expect(routeClassFor("/healthz")).toBe("handler");
    expect(routeClassFor("/internal/revalidate")).toBe("internal");
  });
});

describe("v2 base set, ported verbatim to every class", () => {
  it.each(ALL_CLASSES)("X-Content-Type-Options: nosniff on %s", (routeClass) => {
    expect(headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" })["X-Content-Type-Options"]).toBe(
      "nosniff",
    );
  });

  it.each(ALL_CLASSES)("Referrer-Policy verbatim on %s", (routeClass) => {
    expect(headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" })["Referrer-Policy"]).toBe(
      "strict-origin-when-cross-origin",
    );
  });

  it.each(ALL_CLASSES)("Permissions-Policy verbatim on %s", (routeClass) => {
    expect(headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" })["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    );
  });

  it("HSTS rides every class (the Slice 8 addition — v2 ships none; no preload)", () => {
    expect(HSTS_VALUE).toBe("max-age=31536000; includeSubDomains");
    for (const routeClass of ALL_CLASSES) {
      expect(headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" })["Strict-Transport-Security"]).toBe(
        HSTS_VALUE,
      );
    }
  });
});

describe("Content-Security-Policy per class", () => {
  it("every document class carries v2's three directives verbatim", () => {
    for (const routeClass of ["public-ssr", "prerendered", "spa-shell", "admin"] as const) {
      const csp = contentSecurityPolicy(routeClass);
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(csp).toContain("object-src 'none'");
    }
  });

  it("public classes allowlist Turnstile, the analytics beacon, the image CDN, and the media host", () => {
    for (const routeClass of ["public-ssr", "prerendered", "spa-shell"] as const) {
      const csp = contentSecurityPolicy(routeClass);
      expect(csp).toContain("https://challenges.cloudflare.com");
      expect(csp).toContain("https://static.cloudflareinsights.com");
      expect(csp).toContain("https://images.seeds.hues.flowers");
      expect(csp).toContain("https://media.hues.flowers");
      // The app's own scripts (Vike inline payloads) and styles keep working.
      expect(csp).toMatch(/script-src[^;]*'self'[^;]*'unsafe-inline'/);
      expect(csp).toMatch(/style-src[^;]*'self'[^;]*'unsafe-inline'/);
    }
  });

  it("public classes allowlist GA4 (gtag.js + collection) and the CF Web Analytics beacon + RUM endpoint", () => {
    for (const routeClass of ["public-ssr", "prerendered", "spa-shell"] as const) {
      const csp = contentSecurityPolicy(routeClass);
      const script = csp.split("; ").find((d) => d.startsWith("script-src "))!;
      const connect = csp.split("; ").find((d) => d.startsWith("connect-src "))!;
      expect(script).toContain("https://www.googletagmanager.com");
      expect(script).toContain("https://static.cloudflareinsights.com");
      for (const origin of [
        "https://www.google-analytics.com",
        "https://*.google-analytics.com",
        "https://*.analytics.google.com",
        "https://cloudflareinsights.com",
      ]) {
        expect(connect.split(" ")).toContain(origin);
      }
    }
  });

  it("admin CSP is byte-for-byte unchanged by the analytics allowlist (no GA, no CF beacon)", () => {
    expect(contentSecurityPolicy("admin")).toBe(
      "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: https://images.seeds.hues.flowers; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'none'; form-action 'self'; worker-src 'self'",
    );
    const csp = contentSecurityPolicy("admin");
    expect(csp).not.toContain("googletagmanager");
    expect(csp).not.toContain("google-analytics");
    expect(csp).not.toContain("cloudflareinsights");
  });

  it("admin carries the stricter posture: no third-party script, connect, or frame source", () => {
    const csp = contentSecurityPolicy("admin");
    expect(csp).not.toContain("challenges.cloudflare.com");
    expect(csp).not.toContain("static.cloudflareinsights.com");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("https://images.seeds.hues.flowers");
    // The first-party media host is NOT in admin img-src: the PR #140
    // F-4 premise ("no admin surface renders the painted tab bar")
    // holds again since the admin shell split (2026-12-23) — /admin/*
    // renders inside its own layout, never the public one whose tab
    // bar is media-hosted art. (PR #189 let the host in for exactly
    // the span the flow pages rode the shared public layout.)
    expect(csp).not.toContain("https://media.hues.flowers");
  });

  it("api/handler/internal responses carry the tight non-document policy", () => {
    for (const routeClass of ["api", "handler", "internal"] as const) {
      const csp = contentSecurityPolicy(routeClass);
      expect(csp).toContain("default-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
    }
  });
});

describe("withCdnCache", () => {
  const page = headersFor("public-ssr", { status: 200, contentType: "text/html; charset=utf-8" });

  it("gives Cloudflare a form that serves stale while it refreshes, and leaves Cache-Control alone", () => {
    const out = withCdnCache(200, page);
    expect(out["Cloudflare-CDN-Cache-Control"]).toBe("public, max-age=3600, stale-while-revalidate=21600, stale-if-error=21600");
    // Any of these three switches stale serving off.
    expect(CDN_CACHE).not.toMatch(/s-maxage|must-revalidate|proxy-revalidate/);
    expect(out["Cache-Control"]).toBe(page["Cache-Control"]);
  });

  it("never touches a response that set its own policy, a private class, or an error", () => {
    expect(withCdnCache(200, { "Cache-Control": "no-store" })).toEqual({ "Cache-Control": "no-store" });
    expect(withCdnCache(200, { "Cache-Control": "private, max-age=60" })).toEqual({ "Cache-Control": "private, max-age=60" });
    for (const routeClass of ["spa-shell", "admin", "internal", "api", "static-asset", "machine-file"] as const) {
      const own = headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" });
      expect(withCdnCache(200, own), routeClass).toEqual(own);
    }
    for (const status of [301, 404, 410, 500]) {
      const own = headersFor("public-ssr", { status, contentType: "text/html; charset=utf-8" });
      expect(withCdnCache(status, own), String(status)).toEqual(own);
    }
  });
});

describe("Cache-Control per class", () => {
  it("public SSR 200s carry the §9 edge-cache posture exactly", () => {
    expect(headersFor("public-ssr", { status: 200, contentType: "text/html; charset=utf-8" })["Cache-Control"]).toBe(
      "public, s-maxage=3600, stale-while-revalidate=86400",
    );
  });

  it("prerendered documents carry the same posture (they regenerate on invalidation)", () => {
    expect(headersFor("prerendered", { status: 200, contentType: "text/html; charset=utf-8" })["Cache-Control"]).toBe(
      "public, s-maxage=3600, stale-while-revalidate=86400",
    );
  });

  it.each(["spa-shell", "admin", "internal"] as const)("%s 200s are no-store (per-user, per-token, per-session)", (routeClass) => {
    expect(headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" })["Cache-Control"]).toBe("no-store");
  });

  it("errors are no-store on every cacheable class", () => {
    for (const routeClass of ["public-ssr", "prerendered", "spa-shell", "admin"] as const) {
      for (const status of [404, 410, 500]) {
        expect(headersFor(routeClass, { status, contentType: "text/html; charset=utf-8" })["Cache-Control"]).toBe("no-store");
      }
    }
  });

  it("permanent redirects cache an hour; temporary redirects never store", () => {
    expect(headersFor("public-ssr", { status: 301, contentType: null })["Cache-Control"]).toBe("public, max-age=3600");
    expect(headersFor("handler", { status: 302, contentType: null })["Cache-Control"]).toBe("no-store");
    expect(headersFor("admin", { status: 303, contentType: null })["Cache-Control"]).toBe("no-store");
  });

  it("machine files port the live cache lifetimes (robots/sitemap revalidate, llms.txt an hour)", () => {
    expect(headersFor("machine-file", { status: 200, contentType: "text/plain", pathname: "/robots.txt" })["Cache-Control"]).toBe(
      "public, max-age=0, must-revalidate",
    );
    expect(
      headersFor("machine-file", { status: 200, contentType: "application/xml", pathname: "/sitemap.xml" })["Cache-Control"],
    ).toBe("public, max-age=0, must-revalidate");
    expect(headersFor("machine-file", { status: 200, contentType: "text/markdown", pathname: "/llms.txt" })["Cache-Control"]).toBe(
      "public, max-age=3600, stale-while-revalidate=86400",
    );
  });

  it("the service worker carries v2's no-cache pair plus Service-Worker-Allowed", () => {
    const headers = headersFor("service-worker", { status: 200, contentType: "text/javascript" });
    expect(headers["Cache-Control"]).toBe("no-cache, no-store, must-revalidate");
    expect(headers["Service-Worker-Allowed"]).toBe("/");
  });

  it("hashed assets are immutable; unhashed static revalidates hourly", () => {
    expect(
      headersFor("static-asset", { status: 200, contentType: "text/javascript", pathname: "/assets/index-abc123.js" })[
        "Cache-Control"
      ],
    ).toBe("public, max-age=31536000, immutable");
    expect(
      headersFor("static-asset", { status: 200, contentType: "application/manifest+json", pathname: "/manifest.webmanifest" })[
        "Cache-Control"
      ],
    ).toBe("public, max-age=3600, stale-while-revalidate=86400");
  });
});

describe("X-Robots-Tag", () => {
  it("api responses are noindex, /go noindex-nofollow (v2 verbatim)", () => {
    expect(headersFor("api", { status: 200, contentType: "application/json" })["X-Robots-Tag"]).toBe("noindex");
    expect(headersFor("handler", { status: 302, contentType: null, pathname: "/go/1" })["X-Robots-Tag"]).toBe("noindex, nofollow");
  });

  it("admin HTML carries noindex (Bea §6.5); public documents carry no header", () => {
    expect(headersFor("admin", { status: 200, contentType: "text/html; charset=utf-8" })["X-Robots-Tag"]).toBe("noindex");
    expect(headersFor("public-ssr", { status: 200, contentType: "text/html; charset=utf-8" })["X-Robots-Tag"]).toBeUndefined();
    expect(headersFor("prerendered", { status: 200, contentType: "text/html; charset=utf-8" })["X-Robots-Tag"]).toBeUndefined();
  });
});

describe("mergeHeaders + shouldCompress", () => {
  it("merges case-insensitively with the override winning", () => {
    expect(mergeHeaders({ "X-Robots-Tag": "noindex", "Cache-Control": "no-store" }, { "cache-control": "public, max-age=60" })).toEqual(
      { "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=60" },
    );
  });

  it("compresses textual GET/HEAD responses only", () => {
    expect(shouldCompress("text/html; charset=utf-8", "GET")).toBe(true);
    expect(shouldCompress("text/css; charset=utf-8", "HEAD")).toBe(true);
    expect(shouldCompress("application/json; charset=utf-8", "GET")).toBe(true);
    expect(shouldCompress("image/png", "GET")).toBe(false);
    expect(shouldCompress("font/woff2", "GET")).toBe(false);
    expect(shouldCompress("text/html; charset=utf-8", "POST")).toBe(false);
    expect(shouldCompress(null, "GET")).toBe(false);
  });
});

describe("no-price guard over the header sets", () => {
  it("no header value on any class carries a price-shaped string", () => {
    for (const routeClass of ALL_CLASSES) {
      const blob = JSON.stringify(headersFor(routeClass, { status: 200, contentType: "text/html; charset=utf-8" }));
      expect(blob).not.toMatch(/\$\d/);
      expect(blob.toLowerCase()).not.toContain("price");
    }
  });
});
