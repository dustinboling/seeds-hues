// @vitest-environment jsdom
/**
 * GA4 + Cloudflare Web Analytics helper (src/lib/analytics.ts): the
 * four-condition gate, idle-time single injection, the privacy-first gtag
 * config, the event payloads, and the no-PII / no-price guards.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CF_BEACON_SRC,
  GTAG_SRC,
  analyticsAllowed,
  initAnalytics,
  resetAnalyticsForTests,
  safePageLocation,
  safeSearchTerm,
  trackDirectorySearch,
  trackEvent,
  trackFilterApply,
  trackOutboundShopClick,
  trackPageView,
  trackVarietyView,
  trackWaitlistJoin,
  type AnalyticsEnv,
} from "../../src/lib/analytics";

const PROD: AnalyticsEnv = { prod: true, gaMeasurementId: "G-TEST000000", cfToken: "cf-test-token" };

type FakeWin = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };

/** A window stand-in with a controllable location and a synchronous idle callback. */
function fakeWindow(href: string, opts: { idle?: boolean } = {}): { win: FakeWin; idle: Array<() => void>; loadListeners: Array<() => void> } {
  const url = new URL(href);
  const idle: Array<() => void> = [];
  const loadListeners: Array<() => void> = [];
  const win = {
    location: { hostname: url.hostname, pathname: url.pathname, href: url.href },
    document,
    setTimeout: (fn: () => void) => {
      fn();
      return 0;
    },
    addEventListener: (type: string, fn: () => void) => {
      if (type === "load") loadListeners.push(fn);
    },
    ...(opts.idle === false ? {} : { requestIdleCallback: (fn: () => void) => idle.push(fn) }),
  } as unknown as FakeWin;
  return { win, idle, loadListeners };
}

function gtagCalls(win: FakeWin): unknown[][] {
  return (win.dataLayer ?? []).map((args) => Array.from(args as ArrayLike<unknown>));
}

function scripts(src: string): HTMLScriptElement[] {
  return Array.from(document.scripts).filter((s) => s.src.startsWith(src));
}

function setReferrer(value: string): void {
  Object.defineProperty(document, "referrer", { configurable: true, get: () => value });
}

beforeEach(() => {
  resetAnalyticsForTests();
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  document.title = "";
  setReferrer("");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("analytics gate", () => {
  it("requires prod, the live host, and a non-admin path", () => {
    const loc = { hostname: "seeds.hues.flowers", pathname: "/variety/x" };
    expect(analyticsAllowed(PROD, loc)).toBe(true);
    expect(analyticsAllowed({ ...PROD, prod: false }, loc)).toBe(false);
    expect(analyticsAllowed(PROD, { ...loc, hostname: "localhost" })).toBe(false);
    expect(analyticsAllowed(PROD, { ...loc, hostname: "preview.seeds.hues.flowers" })).toBe(false);
    expect(analyticsAllowed(PROD, { ...loc, pathname: "/admin" })).toBe(false);
    expect(analyticsAllowed(PROD, { ...loc, pathname: "/admin/sellers" })).toBe(false);
  });

  it("is a no-op without a window (SSR)", () => {
    expect(initAnalytics(PROD, undefined)).toBe(false);
    expect(() => trackEvent("page_view", {}, undefined)).not.toThrow();
  });

  it("loads nothing in dev, on other hosts, on /admin, or with empty vars", () => {
    for (const [env, href] of [
      [{ ...PROD, prod: false }, "https://seeds.hues.flowers/"],
      [PROD, "http://localhost:3000/"],
      [PROD, "https://seeds.hues.flowers/admin/review"],
      [{ prod: true, gaMeasurementId: "  ", cfToken: "" }, "https://seeds.hues.flowers/"],
      [{ prod: true }, "https://seeds.hues.flowers/"],
    ] as const) {
      resetAnalyticsForTests();
      const { win, idle } = fakeWindow(href);
      expect(initAnalytics(env, win)).toBe(false);
      expect(win.gtag).toBeUndefined();
      expect(idle).toHaveLength(0);
    }
    expect(document.scripts).toHaveLength(0);
  });
});

describe("script injection", () => {
  it("configures gtag privacy-first and injects both scripts once, at idle time", () => {
    const { win, idle } = fakeWindow("https://seeds.hues.flowers/");
    expect(initAnalytics(PROD, win)).toBe(true);
    // Nothing injected until the browser is idle.
    expect(document.scripts).toHaveLength(0);
    const config = gtagCalls(win).find((c) => c[0] === "config");
    expect(config).toEqual([
      "config",
      "G-TEST000000",
      { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_flags: "SameSite=Lax;Secure" },
    ]);
    idle.forEach((fn) => fn());
    const ga = scripts(GTAG_SRC);
    expect(ga).toHaveLength(1);
    expect(ga[0]!.async).toBe(true);
    expect(ga[0]!.src).toBe(GTAG_SRC + "?id=G-TEST000000");
    const cf = scripts(CF_BEACON_SRC);
    expect(cf).toHaveLength(1);
    expect(cf[0]!.defer).toBe(true);
    expect(JSON.parse(cf[0]!.getAttribute("data-cf-beacon")!)).toEqual({ token: "cf-test-token" });

    // Repeat inits (every page transition) never duplicate config or scripts.
    initAnalytics(PROD, win);
    initAnalytics(PROD, win);
    idle.forEach((fn) => fn());
    expect(gtagCalls(win).filter((c) => c[0] === "config")).toHaveLength(1);
    expect(scripts(GTAG_SRC)).toHaveLength(1);
    expect(scripts(CF_BEACON_SRC)).toHaveLength(1);
  });

  it("falls back to the load event without requestIdleCallback", () => {
    const { win, loadListeners } = fakeWindow("https://seeds.hues.flowers/", { idle: false });
    Object.defineProperty(document, "readyState", { value: "loading", configurable: true });
    initAnalytics(PROD, win);
    expect(document.scripts).toHaveLength(0);
    expect(loadListeners).toHaveLength(1);
    loadListeners[0]!();
    expect(scripts(GTAG_SRC)).toHaveLength(1);
    Object.defineProperty(document, "readyState", { value: "complete", configurable: true });
  });

  it("CF beacon alone loads without GA (no gtag defined, events stay no-ops)", () => {
    const { win, idle } = fakeWindow("https://seeds.hues.flowers/");
    expect(initAnalytics({ prod: true, cfToken: "cf-test-token" }, win)).toBe(false);
    idle.forEach((fn) => fn());
    expect(scripts(CF_BEACON_SRC)).toHaveLength(1);
    expect(scripts(GTAG_SRC)).toHaveLength(0);
    expect(win.gtag).toBeUndefined();
  });
});

describe("events", () => {
  function enabled(href = "https://seeds.hues.flowers/variety/kings-ransom"): FakeWin {
    const { win } = fakeWindow(href);
    initAnalytics(PROD, win);
    vi.stubGlobal("window", win);
    return win;
  }
  afterEach(() => vi.unstubAllGlobals());

  function events(win: FakeWin): unknown[][] {
    return gtagCalls(win).filter((c) => c[0] === "event");
  }

  it("is a no-op before analytics is enabled", () => {
    const { win } = fakeWindow("https://seeds.hues.flowers/");
    vi.stubGlobal("window", win);
    trackVarietyView({ varietySlug: "a", cropSlug: "b", sellerCount: 1 });
    expect(win.dataLayer).toBeUndefined();
  });

  it("sends the planned payloads", () => {
    const win = enabled();
    const page = { page_location: "https://seeds.hues.flowers/variety/kings-ransom", page_referrer: "", page_title: "" };
    trackVarietyView({ varietySlug: "kings-ransom", cropSlug: "sweet-pea", sellerCount: 0 });
    trackDirectorySearch("  Sweet  Pea ", 12);
    trackFilterApply("color", "pink");
    trackFilterApply("smallFarm", null);
    trackOutboundShopClick({ listingId: 42, varietySlug: "kings-ransom", cropSlug: "sweet-pea", sellerSlug: "floret", stockStatus: "in_stock" });
    trackWaitlistJoin({ varietySlug: "kings-ransom", cropSlug: "sweet-pea", channel: "sms" });
    expect(events(win)).toEqual([
      ["event", "variety_view", { variety_slug: "kings-ransom", crop_slug: "sweet-pea", seller_count: 0, has_sellers: false, ...page }],
      ["event", "directory_search", { search_term: "sweet pea", result_count: 12, ...page }],
      ["event", "filter_apply", { filter_type: "color", filter_value: "pink", ...page }],
      ["event", "filter_apply", { filter_type: "smallFarm", filter_value: "all", ...page }],
      [
        "event",
        "outbound_shop_click",
        { listing_id: "42", variety_slug: "kings-ransom", crop_slug: "sweet-pea", seller_slug: "floret", stock_status: "in_stock", transport_type: "beacon", ...page },
      ],
      ["event", "waitlist_join", { variety_slug: "kings-ransom", crop_slug: "sweet-pea", channel: "sms", ...page }],
    ]);
  });

  it("drops price- and PII-shaped params defensively", () => {
    const win = enabled();
    trackEvent("x", { price: 4.95, email: "a@b.co", phone_number: "555", user_id: "7", token: "t", seller_slug: "ok" });
    expect(events(win)).toEqual([
      [
        "event",
        "x",
        { seller_slug: "ok", page_location: "https://seeds.hues.flowers/variety/kings-ransom", page_referrer: "", page_title: "" },
      ],
    ]);
  });

  it("filter_apply scrubs an email search query from the automatic page fields", () => {
    document.title = "Search: willa@example.com | seeds.hues.flowers";
    setReferrer("https://seeds.hues.flowers/search?q=willa%40example.com&page=2");
    const win = enabled("https://seeds.hues.flowers/search?q=willa%40example.com");
    trackFilterApply("color", "pink");
    expect(events(win)).toEqual([
      [
        "event",
        "filter_apply",
        {
          filter_type: "color",
          filter_value: "pink",
          page_location: "https://seeds.hues.flowers/search",
          page_referrer: "https://seeds.hues.flowers/search?page=2",
          page_title: "Search flower seeds",
        },
      ],
    ]);
  });

  it("never sends from /admin even after enabling on a public page", () => {
    const win = enabled();
    (win.location as { pathname: string }).pathname = "/admin/review";
    trackFilterApply("color", "pink");
    expect(events(win)).toHaveLength(0);
  });

  it("page_view strips sensitive params and drops /account query strings", () => {
    const { win } = fakeWindow("https://seeds.hues.flowers/account/lists/3?email=a%40b.co&code=123456#x");
    document.title = "Your lists";
    trackPageView(win, PROD);
    expect(events(win)).toEqual([
      ["event", "page_view", { page_location: "https://seeds.hues.flowers/account/lists/3", page_title: "Your lists", page_referrer: "" }],
    ]);
  });

  it("page_view strips email and phone search queries and sends a generic title", () => {
    document.title = "Search: willa@example.com | seeds.hues.flowers";
    const email = fakeWindow("https://seeds.hues.flowers/search?q=willa%40example.com");
    trackPageView(email.win, PROD);
    expect(events(email.win)).toEqual([
      ["event", "page_view", { page_location: "https://seeds.hues.flowers/search", page_title: "Search flower seeds", page_referrer: "" }],
    ]);

    resetAnalyticsForTests();
    document.title = "Search: 541-555-0100 | seeds.hues.flowers";
    const phone = fakeWindow("https://seeds.hues.flowers/search?q=541-555-0100");
    trackPageView(phone.win, PROD);
    expect(events(phone.win)).toEqual([
      ["event", "page_view", { page_location: "https://seeds.hues.flowers/search", page_title: "Search flower seeds", page_referrer: "" }],
    ]);
  });

  it("page_view scrubs an email search query out of the referrer", () => {
    const { win } = fakeWindow("https://seeds.hues.flowers/variety/kings-ransom");
    document.title = "King's Ransom";
    setReferrer("https://seeds.hues.flowers/search?q=willa%40example.com&page=2");
    trackPageView(win, PROD);
    expect(events(win)).toEqual([
      [
        "event",
        "page_view",
        {
          page_location: "https://seeds.hues.flowers/variety/kings-ransom",
          page_title: "King's Ransom",
          page_referrer: "https://seeds.hues.flowers/search?page=2",
        },
      ],
    ]);
  });

  it("page_view blanks an /admin referrer", () => {
    const { win } = fakeWindow("https://seeds.hues.flowers/variety/kings-ransom");
    document.title = "King's Ransom";
    setReferrer("https://seeds.hues.flowers/admin/review?q=willa%40example.com");
    trackPageView(win, PROD);
    expect(events(win)).toEqual([
      [
        "event",
        "page_view",
        { page_location: "https://seeds.hues.flowers/variety/kings-ransom", page_title: "King's Ransom", page_referrer: "" },
      ],
    ]);
  });

  it("page_view keeps a normal search query", () => {
    document.title = "Search: zinnia | seeds.hues.flowers";
    const { win } = fakeWindow("https://seeds.hues.flowers/search?q=zinnia&page=2");
    trackPageView(win, PROD);
    expect(events(win)).toEqual([
      [
        "event",
        "page_view",
        {
          page_location: "https://seeds.hues.flowers/search?q=zinnia&page=2",
          page_title: "Search flower seeds",
          page_referrer: "",
        },
      ],
    ]);
  });

  it("page_view never fires on /admin", () => {
    const { win } = fakeWindow("https://seeds.hues.flowers/admin");
    trackPageView(win, PROD);
    expect(win.dataLayer).toBeUndefined();
  });
});

describe("privacy helpers", () => {
  it("safePageLocation keeps browse params, strips secrets, drops whole queries on per-user pages", () => {
    expect(safePageLocation("https://seeds.hues.flowers/variety?color=pink&token=abc&page=2")).toBe("https://seeds.hues.flowers/variety?color=pink&page=2");
    expect(safePageLocation("https://seeds.hues.flowers/unsubscribe?t=abc&v=x")).toBe("https://seeds.hues.flowers/unsubscribe");
    expect(safePageLocation("https://seeds.hues.flowers/account?waitlist=verify")).toBe("https://seeds.hues.flowers/account");
    expect(safePageLocation("https://seeds.hues.flowers/search?q=willa%40example.com&page=2")).toBe("https://seeds.hues.flowers/search?page=2");
    expect(safePageLocation("https://seeds.hues.flowers/search?q=541-555-0100")).toBe("https://seeds.hues.flowers/search");
    expect(safePageLocation("https://seeds.hues.flowers/search?q=zinnia&page=2")).toBe("https://seeds.hues.flowers/search?q=zinnia&page=2");
  });

  it("safeSearchTerm never forwards emails or phone numbers", () => {
    expect(safeSearchTerm("willa@example.com")).toBeNull();
    expect(safeSearchTerm("call 541-555-0100")).toBeNull();
    expect(safeSearchTerm("   ")).toBeNull();
    expect(safeSearchTerm("Café au Lait")).toBe("café au lait");
    expect(safeSearchTerm("x".repeat(150))).toHaveLength(100);
  });
});
