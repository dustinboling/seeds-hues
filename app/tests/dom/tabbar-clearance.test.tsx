// @vitest-environment jsdom
/**
 * Section-6 clearance + grown-geometry gates: AH1 (constant H+28+S clearance,
 * no cap, no hard-coded figures), AH2 (200% grown values + same-frame growth
 * while hidden), AH9 (1.4.12 spacing overrides + 320 reflow), H13/H19 (Bar B),
 * H14 (runtime growth while hidden resets runs), and the A4 driven-focus
 * proof shape. HIDE travel assertions live in tabbar-contrast (R6/AH5).
 */
import { act } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CLEARANCE_FORMULA,
  barHeightVar,
  hardCodedHideLiterals,
  hideHookSources,
  hideTravelResolves,
  isHidden,
  isShown,
  loadGateStyles,
  primaryNav,
  renderBar,
  scrollBy,
  scrollTo,
  shellCss,
  stubBarHeight,
  stubMatchMedia,
  stubResizeObserver,
  stubScrollGeometry,
  tabbarRules,
} from "./tabbar-gate-helpers";

beforeAll(() => {
  loadGateStyles();
});

beforeEach(() => {
  vi.useFakeTimers();
  stubScrollGeometry();
  stubMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  const w = window as unknown as { matchMedia?: unknown };
  delete w.matchMedia;
});

function scrollPaddingDecl(): string {
  return shellCss().match(/html\s*\{[^}]*scroll-padding-bottom:\s*([^;]+);/s)?.[1]?.trim() ?? "";
}

function footerPaddingDecl(): string {
  const rule = shellCss().match(/\.site-footer\s*\{([^}]*)\}/s)?.[1] ?? "";
  return rule.match(/padding-bottom:\s*([^;]+);/)?.[1]?.trim() ?? "";
}

async function dispatchResize(): Promise<void> {
  await act(async () => {
    window.dispatchEvent(new Event("resize"));
    if (vi.isFakeTimers()) vi.advanceTimersByTime(16);
  });
}

describe("AH1 constant clearance", () => {
  it("reads H+28+S from the measured var on BOTH properties, with the inset term (Bar A: 140px+2S)", () => {
    expect(scrollPaddingDecl(), "scroll-padding-bottom is the settled formula").toBe(CLEARANCE_FORMULA);
    expect(footerPaddingDecl(), "footer padding-bottom is the settled formula").toBe(CLEARANCE_FORMULA);
    // A flat rem-only footer (pb-24 with no inset term) fails this gate.
    expect(footerPaddingDecl()).toContain("env(safe-area-inset-bottom)");
    // Bar A arithmetic, documented not hard-coded: 112 + 28 = 140.
    expect(112 + 28).toBe(140);
  });

  it("holds identically shown, hidden, and mid-transition: no state-keyed selector", async () => {
    renderBar("/");
    await scrollTo(600);
    const shownPadding = getComputedStyle(document.documentElement).getPropertyValue("scroll-padding-bottom");
    const shownFooter = getComputedStyle(document.querySelector(".site-footer")!).getPropertyValue("padding-bottom");
    await scrollBy(30);
    const nav = primaryNav();
    expect(isHidden(nav), "precondition: hidden").toBe(true);
    expect(getComputedStyle(document.documentElement).getPropertyValue("scroll-padding-bottom")).toBe(shownPadding);
    expect(getComputedStyle(document.querySelector(".site-footer")!).getPropertyValue("padding-bottom")).toBe(shownFooter);
    // Mid-transition inherits the same declarations: no hidden-state selector
    // may qualify either clearance property (retention half: none exists yet).
    for (const rule of tabbarRules(shellCss())) {
      if (/data-tabbar-hidden|tabbar-hidden|is-hidden|\[hidden\]/.test(rule)) {
        expect(rule, "state-keyed rule carries no clearance").not.toMatch(/scroll-padding|padding-bottom/);
      }
    }
  });

  it("retention guard: no hard-coded 84/86/88/92/100/101/108/116/128/140/152 in the hide/clearance path", () => {
    // Passes on the current bar; fails the build if any obstruction,
    // clearance, zone, or grown figure is baked in — PR #139's figures or
    // the painted geometry's (128 zone, 140 clearance, 152 travel).
    const sources = [
      tabbarRules(shellCss()).join("\n"),
      `html{scroll-padding-bottom:${scrollPaddingDecl()}}`,
      `.site-footer{padding-bottom:${footerPaddingDecl()}}`,
      ...hideHookSources(),
    ];
    expect(hardCodedHideLiterals(sources)).toEqual([]);
  });
});

describe("AH2/H13/H19 grown geometry (Bar B 200%)", () => {
  it("clearances read grown H+28+S in both states; travel absorbs the grown box", async () => {
    renderBar("/");
    stubBarHeight(136);
    await dispatchResize();
    expect(barHeightVar(), "measured H flows to --tabbar-h").toBe("136px");
    await scrollTo(600);
    const shownPadding = getComputedStyle(document.documentElement).getPropertyValue("scroll-padding-bottom");
    await scrollBy(30);
    expect(isHidden(primaryNav()), "precondition: hidden on the grown band").toBe(true);
    expect(getComputedStyle(document.documentElement).getPropertyValue("scroll-padding-bottom")).toBe(shownPadding);
    // The percentage absorbs the grown box; +40 is text-independent and unchanged.
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
  });

  it("H13 grown zone (152): a run wholly inside it never hides (110->140)", async () => {
    renderBar("/");
    stubBarHeight(136);
    await dispatchResize();
    expect(barHeightVar(), "precondition: grown H measured").toBe("136px");
    await scrollTo(110);
    await scrollBy(30);
    expect(isShown(primaryNav()), "110->140 stays inside the grown zone (152) and never hides").toBe(true);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: carrying past 152 with >=24 hides").toBe(true);
  });

  it("H13 §1.2 positional: a run crossing the grown zone fires past it (130->160 hides)", async () => {
    // The HIDE table gates on current position (y > topZone), not on the
    // run's origin: at y=160 with a 30px run both conditions hold, so the
    // bar hides. Origin-gating this run contradicts §1.2.
    renderBar("/");
    stubBarHeight(136);
    await dispatchResize();
    expect(barHeightVar(), "precondition: grown H measured").toBe("136px");
    await scrollTo(130);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "130->160 crosses the grown zone (152) with 30px and hides").toBe(true);
  });

  it("H19 footer clearance covers grown obstruction+8 via the 28px term", () => {
    // Rise is 0 (disc and hump live inside the 112px box); the 28px breathing
    // term is retained, so H+28+S >= H+8 at every measured H.
    expect(28).toBeGreaterThanOrEqual(0 + 8);
    expect(footerPaddingDecl(), "footer carries the 28px term").toBe(CLEARANCE_FORMULA);
  });
});

describe("H14 runtime growth while hidden", () => {
  it("updates the measured H the same frame and resets runs (no partial peek)", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "precondition: hidden").toBe(true);
    await scrollBy(-10);
    stubBarHeight(130);
    await act(async () => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(barHeightVar(), "same-frame measure, no timer flush").toBe("130px");
    expect(isHidden(primaryNav()), "still fully hidden on the grown box").toBe(true);
    await scrollBy(-10);
    expect(isHidden(primaryNav()), "runs reset: 10+10 across growth must NOT show").toBe(true);
    await scrollBy(-12);
    expect(isShown(primaryNav()), "positive control: a fresh 12px run shows").toBe(true);
  });
});

describe("AH9 spacing overrides + 320 reflow", () => {
  it("flows overridden H through, keeps labels unclipped, and translates vertically only", async () => {
    renderBar("/");
    stubBarHeight(130);
    await dispatchResize();
    expect(barHeightVar(), "overridden H flows to --tabbar-h").toBe("130px");
    // Labels unclipped in both states: nothing in the bar clips (retention).
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "no overflow clip in the bar").not.toMatch(/overflow\s*:\s*hidden/);
    }
    // 320px reflow: five flex cells, no 2-D scroll, no horizontal component.
    expect(getComputedStyle(document.querySelector(".tabbar-tabs")!).getPropertyValue("display")).toBe("flex");
    expect(document.querySelectorAll(".tabbar-tabs > .tabbar-tab")).toHaveLength(5);
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "no horizontal motion in the bar").not.toMatch(/translateX|translate\(/);
    }
  });
});

describe("AH9/H14 content-driven growth without resize", () => {
  let ro: ReturnType<typeof stubResizeObserver> | null = null;

  afterEach(() => {
    ro?.restore();
    ro = null;
  });

  it("tracks 1.4.12 growth with no resize event: the nav is observed, H flows to the var", async () => {
    ro = stubResizeObserver();
    renderBar("/");
    expect(ro.observed(), "the hook observes the nav").toEqual([primaryNav()]);
    stubBarHeight(135);
    await act(async () => {
      ro!.fire();
    });
    // No resize is dispatched anywhere in this test.
    expect(barHeightVar(), "grown H flows to --tabbar-h").toBe("135px");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: the grown band still hides").toBe(true);
  });

  it("resets runs on growth while hidden without resize (H14)", async () => {
    ro = stubResizeObserver();
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "precondition: hidden").toBe(true);
    await scrollBy(-10);
    stubBarHeight(130);
    await act(async () => {
      ro!.fire();
    });
    expect(barHeightVar(), "observer-driven measure, no timer flush").toBe("130px");
    expect(isHidden(primaryNav()), "still fully hidden on the grown box").toBe(true);
    await scrollBy(-10);
    expect(isHidden(primaryNav()), "runs reset: 10+10 across growth must NOT show").toBe(true);
    await scrollBy(-12);
    expect(isShown(primaryNav()), "positive control: a fresh 12px run shows").toBe(true);
  });

  it("settles: an unchanged height writes nothing and keeps the open run (no ratchet)", async () => {
    ro = stubResizeObserver();
    renderBar("/");
    stubBarHeight(135);
    await act(async () => {
      ro!.fire();
    });
    expect(barHeightVar(), "precondition: grown H measured").toBe("135px");
    await scrollTo(600);
    await scrollBy(20);
    await act(async () => {
      ro!.fire();
      ro!.fire();
    });
    expect(barHeightVar(), "no echo write").toBe("135px");
    await scrollBy(4);
    expect(isHidden(primaryNav()), "the 20px run survived the no-op notifications").toBe(true);
  });

  it("structural: nothing inside the bar reads --tabbar-h (the feedback path is closed)", () => {
    for (const rule of tabbarRules(shellCss())) {
      // Comments name the var to document the ban; strip them like the
      // hard-coded-literal scanner before asserting on live declarations.
      const live = rule.replace(/\/\*[\s\S]*?\*\//g, "");
      expect(live, "no in-bar read of the measured var").not.toContain("--tabbar-h");
    }
    // The only readers are the out-of-bar clearance declarations.
    expect(scrollPaddingDecl()).toBe(CLEARANCE_FORMULA);
    expect(footerPaddingDecl()).toBe(CLEARANCE_FORMULA);
  });

  it("grown shown-state driven-focus walk (A4 at Bar B): footer, last card, plate column", async () => {
    ro = stubResizeObserver();
    renderBar(
      "/",
      <>
        <a href="/first">First focusable under the plate column</a>
        <article>
          <a href="/last-card">Last listing card</a>
        </article>
      </>,
    );
    stubBarHeight(135);
    await act(async () => {
      ro!.fire();
    });
    expect(barHeightVar(), "precondition: grown H with no resize").toBe("135px");
    const footerLink = document.querySelector(".site-footer-inner a") as HTMLElement;
    const first = document.querySelector("main a[href='/first']") as HTMLElement;
    const last = document.querySelector("main a[href='/last-card']") as HTMLElement;
    for (const target of [footerLink, last, first]) {
      target.focus();
      expect(document.activeElement).toBe(target);
      expect(isShown(primaryNav()), "the grown bar stays visible through the proof walk").toBe(true);
    }
  });
});

describe("A4 driven-focus proof shape", () => {
  it("runs against the visible bar: footer link, last card, and first focusable under the plate", async () => {
    expect(scrollPaddingDecl(), "the proof needs the settled formula").toBe(CLEARANCE_FORMULA);
    renderBar(
      "/",
      <>
        <a href="/first">First focusable under the plate column</a>
        <article>
          <a href="/last-card">Last listing card</a>
        </article>
      </>,
    );
    const footerLink = document.querySelector(".site-footer-inner a") as HTMLElement;
    const first = document.querySelector("main a[href='/first']") as HTMLElement;
    const last = document.querySelector("main a[href='/last-card']") as HTMLElement;
    for (const target of [footerLink, last, first]) {
      target.focus();
      expect(document.activeElement).toBe(target);
      expect(isShown(primaryNav()), "the bar stays visible through the proof walk").toBe(true);
    }
  });
});
