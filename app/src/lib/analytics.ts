/**
 * Privacy-first, Lighthouse-safe site analytics (Magnolia Click-Tracking's
 * measurement plan): Google Analytics 4 plus the optional Cloudflare Web
 * Analytics beacon. Client-only and tiny — no dependency, no React.
 *
 * Nothing loads unless ALL of these hold:
 *   1. a production build (import.meta.env.PROD),
 *   2. a non-empty VITE_GA_MEASUREMENT_ID (GA) / VITE_CF_ANALYTICS_TOKEN (CF),
 *   3. window.location.hostname === "seeds.hues.flowers",
 *   4. the path is not /admin*.
 * Dev, preview, localhost (Lighthouse CI) and admin therefore never fire a
 * tag. IDs/tokens are build-time Vite public vars; none live in source.
 *
 * Scripts inject on requestIdleCallback (load-event fallback) so they never
 * compete with LCP/TBT. Every event is a no-op during SSR or while disabled.
 * Events carry slugs, counts and coarse states only — never a price, an
 * email, a name, a phone, an account id or a token.
 */

export const ANALYTICS_HOST = "seeds.hues.flowers";
export const GTAG_SRC = "https://www.googletagmanager.com/gtag/js";
export const CF_BEACON_SRC = "https://static.cloudflareinsights.com/beacon.min.js";

export interface AnalyticsEnv {
  prod: boolean;
  gaMeasurementId?: string | undefined;
  cfToken?: string | undefined;
}

type Params = Record<string, string | number | boolean>;
type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/** The build's env (read once; the Vite vars are inlined at build time). */
export function viteAnalyticsEnv(): AnalyticsEnv {
  return {
    prod: import.meta.env.PROD,
    gaMeasurementId: import.meta.env.VITE_GA_MEASUREMENT_ID,
    cfToken: import.meta.env.VITE_CF_ANALYTICS_TOKEN,
  };
}

function clean(v: string | undefined): string {
  return (v ?? "").trim();
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin");
}

/** The shared gate: prod build, the live host, never admin. */
export function analyticsAllowed(env: AnalyticsEnv, loc: { hostname: string; pathname: string }): boolean {
  return env.prod === true && loc.hostname === ANALYTICS_HOST && !isAdminPath(loc.pathname);
}

let gaEnabled = false;
let injectScheduled = false;

/** Test-only: forget the module state between cases. */
export function resetAnalyticsForTests(): void {
  gaEnabled = false;
  injectScheduled = false;
}

function hasScript(doc: Document, src: string): boolean {
  return Array.from(doc.scripts).some((s) => s.src.startsWith(src));
}

function onIdle(win: Window, fn: () => void): void {
  const ric = (win as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  if (typeof ric === "function") {
    ric.call(win, fn, { timeout: 4000 });
    return;
  }
  if (win.document.readyState === "complete") win.setTimeout(fn, 1);
  else win.addEventListener("load", () => win.setTimeout(fn, 1), { once: true });
}

function injectScripts(win: Window, gaId: string, cfToken: string): void {
  const doc = win.document;
  if (gaId && !hasScript(doc, GTAG_SRC)) {
    const s = doc.createElement("script");
    s.async = true;
    s.src = GTAG_SRC + "?id=" + encodeURIComponent(gaId);
    doc.head.appendChild(s);
  }
  if (cfToken && !hasScript(doc, CF_BEACON_SRC)) {
    const s = doc.createElement("script");
    s.defer = true;
    s.src = CF_BEACON_SRC;
    s.setAttribute("data-cf-beacon", JSON.stringify({ token: cfToken }));
    doc.body.appendChild(s);
  }
}

/**
 * Turn analytics on for this page load when the gate allows it. Idempotent:
 * safe to call from both onHydrationEnd and every onPageTransitionEnd (a
 * session that starts on /admin and walks to a public page starts here).
 * Returns whether GA events will be sent.
 */
export function initAnalytics(env: AnalyticsEnv = viteAnalyticsEnv(), win: Window | undefined = typeof window === "undefined" ? undefined : window): boolean {
  if (!win) return false;
  if (!analyticsAllowed(env, win.location)) return gaEnabled;
  const gaId = clean(env.gaMeasurementId);
  const cfToken = clean(env.cfToken);
  if (!gaId && !cfToken) return false;
  if (gaId && !gaEnabled) {
    const w = win as AnalyticsWindow;
    w.dataLayer = w.dataLayer ?? [];
    // gtag's documented stub: it must push the arguments object itself.
    w.gtag =
      w.gtag ??
      function gtag() {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
    w.gtag("js", new Date());
    w.gtag("config", gaId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: "SameSite=Lax;Secure",
    });
    gaEnabled = true;
  }
  if (!injectScheduled) {
    injectScheduled = true;
    onIdle(win, () => injectScripts(win, gaId, cfToken));
  }
  return gaEnabled;
}

/** Param names that could ever carry money or a person — dropped defensively. */
const FORBIDDEN_PARAM = /price|cost|amount|currency|email|phone|name|zip|token|user|account|session|password/i;

/**
 * Send one GA event; a no-op on the server, when disabled, or on /admin.
 * GA4 copies location, referrer, and title onto every hit, so each event
 * carries the scrubbed values unless the caller already set them.
 */
export function trackEvent(name: string, params: Params = {}, win: Window | undefined = typeof window === "undefined" ? undefined : window): void {
  if (!win || !gaEnabled || isAdminPath(win.location.pathname)) return;
  const w = win as AnalyticsWindow;
  if (typeof w.gtag !== "function") return;
  const safe: Params = {};
  for (const [k, v] of Object.entries(params)) {
    if (!FORBIDDEN_PARAM.test(k)) safe[k] = v;
  }
  if (params.page_location === undefined) safe.page_location = safePageLocation(win.location.href);
  if (params.page_referrer === undefined) safe.page_referrer = safePageReferrer(win.document.referrer);
  if (params.page_title === undefined) safe.page_title = safePageTitle(win.location.pathname, win.document.title, win.location.href);
  try {
    w.gtag("event", name, safe);
  } catch {
    /* measurement never interferes with the page */
  }
}

/** Query params never forwarded on any page (sign-in codes, unsubscribe tokens, contact fields). */
const SENSITIVE_QUERY = new Set(["token", "code", "email", "phone", "key", "sig", "signature", "session", "t", "id", "verify"]);

/** The bare /search title. Sent for every /search view, and when `q` or the title looks like an email or phone. */
const GENERIC_SEARCH_TITLE = "Search flower seeds";

/**
 * Same email/phone test as `safeSearchTerm`, on the full string (not the
 * 100-character clip) so a long query cannot hide a contact past the cut.
 */
function looksLikeEmailOrPhone(value: string): boolean {
  const t = value.trim().replace(/\s+/g, " ");
  return t.length > 0 && (/@/.test(t) || /\d[\d\s().-]{6,}\d/.test(t));
}

function isSearchPath(pathname: string): boolean {
  return pathname === "/search" || pathname === "/search/";
}

/** Paths whose query strings are dropped whole (per-user / per-token surfaces). */
function dropsAllQuery(pathname: string): boolean {
  return pathname === "/account" || pathname.startsWith("/account/") || pathname === "/unsubscribe" || pathname.startsWith("/unsubscribe/");
}

function queryKeyIsSensitive(url: URL, key: string): boolean {
  if (SENSITIVE_QUERY.has(key.toLowerCase())) return true;
  if (key.toLowerCase() !== "q") return false;
  return url.searchParams.getAll(key).some((value) => looksLikeEmailOrPhone(value));
}

/** The page_location GA sees: no hash, no sensitive params, no email/phone `q`, no query at all on /account* and /unsubscribe. */
export function safePageLocation(href: string): string {
  const url = new URL(href);
  url.hash = "";
  if (dropsAllQuery(url.pathname)) {
    url.search = "";
  } else {
    for (const key of Array.from(url.searchParams.keys())) {
      if (queryKeyIsSensitive(url, key)) url.searchParams.delete(key);
    }
  }
  return url.toString();
}

/**
 * Title GA sees. /search always sends the bare title (`Search: ${q}` is the
 * document title, and that q may be an email or phone the regex misses).
 * Any other page does the same when `q` fails the check or the title itself
 * contains an email or phone.
 */
function safePageTitle(pathname: string, title: string, href: string): string {
  let sensitiveQuery = false;
  try {
    const url = new URL(href);
    sensitiveQuery = Array.from(url.searchParams.keys()).some(
      (key) => key.toLowerCase() === "q" && url.searchParams.getAll(key).some((value) => looksLikeEmailOrPhone(value)),
    );
  } catch {
    sensitiveQuery = false;
  }
  if (isSearchPath(pathname) || sensitiveQuery || looksLikeEmailOrPhone(title)) return GENERIC_SEARCH_TITLE;
  return title;
}

/**
 * Referrer GA sees. Explicit on every event so gtag never reads raw
 * `document.referrer`. Empty and /admin* referrers are blanked; everything
 * else goes through `safePageLocation`.
 */
function safePageReferrer(referrer: string): string {
  const raw = referrer.trim();
  if (!raw) return "";
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "";
  }
  if (isAdminPath(url.pathname)) return "";
  return safePageLocation(url.href);
}

/** page_view — from Vike's onHydrationEnd (first load) and onPageTransitionEnd (client navigations). */
export function trackPageView(win: Window | undefined = typeof window === "undefined" ? undefined : window, env: AnalyticsEnv = viteAnalyticsEnv()): void {
  if (!win) return;
  initAnalytics(env, win);
  trackEvent(
    "page_view",
    {
      page_location: safePageLocation(win.location.href),
      page_title: safePageTitle(win.location.pathname, win.document.title, win.location.href),
      page_referrer: safePageReferrer(win.document.referrer),
    },
    win,
  );
}

export function trackVarietyView(p: { varietySlug: string; cropSlug: string; sellerCount: number }): void {
  trackEvent("variety_view", { variety_slug: p.varietySlug, crop_slug: p.cropSlug, seller_count: p.sellerCount, has_sellers: p.sellerCount > 0 });
}

/**
 * A search term is free text: anything that looks like an email or a
 * phone number is never sent, and terms are clipped to 100 characters.
 */
export function safeSearchTerm(term: string): string | null {
  const t = term.trim().replace(/\s+/g, " ").slice(0, 100);
  if (!t || looksLikeEmailOrPhone(t)) return null;
  return t.toLowerCase();
}

export function trackDirectorySearch(term: string, resultCount: number): void {
  const searchTerm = safeSearchTerm(term);
  if (searchTerm === null) return;
  trackEvent("directory_search", { search_term: searchTerm, result_count: resultCount });
}

export function trackFilterApply(filterType: string, filterValue: string | null | boolean): void {
  trackEvent("filter_apply", { filter_type: filterType, filter_value: filterValue === null ? "all" : String(filterValue) });
}

export interface OutboundShopClick {
  listingId: number | string;
  varietySlug: string;
  cropSlug: string;
  sellerSlug: string;
  stockStatus: string;
}

export function trackOutboundShopClick(p: OutboundShopClick): void {
  trackEvent("outbound_shop_click", {
    listing_id: String(p.listingId),
    variety_slug: p.varietySlug,
    crop_slug: p.cropSlug,
    seller_slug: p.sellerSlug,
    stock_status: p.stockStatus,
    transport_type: "beacon",
  });
}

export type WaitlistChannel = "email" | "sms" | "account";

/** Fired only after the server confirmed the join. */
export function trackWaitlistJoin(p: { varietySlug: string; cropSlug: string; channel: WaitlistChannel }): void {
  trackEvent("waitlist_join", { variety_slug: p.varietySlug, crop_slug: p.cropSlug, channel: p.channel });
}
