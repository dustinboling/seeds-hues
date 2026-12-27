// @vitest-environment jsdom
/**
 * Painted-construction behavior gates: P7's component half (Crops flourish
 * on press + reduced-motion suppression), P9 (wide continuation panel),
 * P13 (WCAG 1.4.12 spacing overrides), and P14 (no-JS / prerendered HTML
 * carries lit art, glow, and aria-current per route). P7's CSS half lives
 * in tabbar-contrast.test.tsx; H16's no-JS visibility proxy stays in
 * tabbar-hide.test.tsx.
 *
 * jsdom halves throughout: layout-free computed style plus stylesheet and
 * markup assertions; Quinn's gate re-measures real rects, samples the
 * mid-flourish rotate/scale, and screenshots the wings in a browser.
 */
import { fireEvent } from "@testing-library/react";
import { act } from "react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import Layout from "../../pages/+Layout.js";
import { compValue } from "../../src/design-system/tokens.js";
import {
  ART_BASE,
  CLEARANCE_FORMULA,
  LABEL_TOP,
  PAINT,
  barHeightVar,
  loadGateStyles,
  primaryNav,
  renderBar,
  shellCss,
  stubBarHeight,
  stubMatchMedia,
  tabLinks,
  tabbarRules,
  tokensCss,
} from "./tabbar-gate-helpers";

beforeAll(() => {
  loadGateStyles();
});

beforeEach(() => {
  stubMatchMedia(false);
});

afterEach(() => {
  const w = window as unknown as { matchMedia?: unknown };
  delete w.matchMedia;
});

/** Settle one animation frame (the flourish re-arms in rAF). Real timers: jsdom fires ~16ms. */
async function flushFrame(): Promise<void> {
  await act(async () => {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  });
}

async function dispatchResize(): Promise<void> {
  await act(async () => {
    window.dispatchEvent(new Event("resize"));
  });
}

function cropsLink(): HTMLAnchorElement {
  return tabLinks().find((a) => a.textContent === "Crops")!;
}

describe("P7 press (component half: the Crops flourish)", () => {
  it("pressing Crops runs one flourish: data-flourish arms in rAF, transform stays none", async () => {
    renderBar("/crop");
    const link = cropsLink();
    const disc = () => primaryNav().querySelector("img.tabbar-disc") as HTMLElement;
    expect(disc().hasAttribute("data-flourish"), "no flourish before press").toBe(false);
    fireEvent.click(link);
    await flushFrame();
    expect(disc().getAttribute("data-flourish")).toBe("true");
    // The flourish animates standalone rotate/scale: transform never engages,
    // so the hidden-state transform can never fight it.
    expect(getComputedStyle(disc()).getPropertyValue("transform")).toBe("none");
    // An active, pressed Crops disc spins AND glows (the two compose).
    expect(disc().getAttribute("data-glow")).toBe("true");
    expect(getComputedStyle(disc()).getPropertyValue("filter")).not.toBe("none");
  });

  it("re-pressing restarts the flourish; other tabs never flourish", async () => {
    renderBar("/");
    fireEvent.click(cropsLink());
    await flushFrame();
    const disc = () => primaryNav().querySelector("img.tabbar-disc") as HTMLElement;
    expect(disc().getAttribute("data-flourish")).toBe("true");
    fireEvent.click(cropsLink());
    await flushFrame();
    expect(disc().getAttribute("data-flourish"), "re-press re-arms").toBe("true");
    for (const link of tabLinks().filter((a) => a.textContent !== "Crops")) {
      fireEvent.click(link);
      await flushFrame();
    }
    expect(primaryNav().querySelectorAll("[data-flourish]").length, "only the disc ever flourishes").toBe(1);
  });

  it("under reduced motion the flourish never runs (press still activates the link)", async () => {
    stubMatchMedia(true);
    renderBar("/crop");
    const link = cropsLink();
    let activations = 0;
    link.addEventListener("click", () => {
      activations += 1;
    });
    fireEvent.click(link);
    await flushFrame();
    expect(primaryNav().querySelector("[data-flourish]"), "no flourish flag under reduced motion").toBeNull();
    expect(activations, "the press still activates").toBe(1);
  });
});

describe("P9 wide continuation", () => {
  it("the plate layer carries the always-rendered paper panel from the 47px line down", () => {
    const afterRule = shellCss().match(/\.tabbar-plate::after\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(afterRule, ".tabbar-plate::after rule exists").not.toBe("");
    expect(afterRule).toContain('content: ""');
    expect(afterRule).toMatch(/position:\s*absolute/);
    expect(afterRule).toMatch(/inset-inline:\s*0/);
    expect(afterRule).toMatch(/bottom:\s*0/);
    expect(afterRule).toMatch(/top:\s*var\(--comp-tabbar-panel-top\)/);
    expect(afterRule).toMatch(/background:\s*var\(--comp-tabbar-panel\)/);
    // No top border on the panel (Dustin, 2026-12-21): the locked 1px
    // panel-line drew a continuous hairline along the stitch rows. The
    // panel-line token stays in the lock; the bar no longer paints it.
    expect(afterRule).not.toMatch(/border-top\s*:/);
    expect(tokensCss()).toContain("--comp-tabbar-panel-top: 47px;");
    expect(tokensCss()).toContain("--comp-tabbar-panel: var(--sys-color-bg)");
    expect(compValue("comp.tabbar.panel")).toBe("#f7f1de");
    expect(compValue("comp.tabbar.panel.line")).toBe("color-mix(in srgb, var(--sys-color-border) 60%, transparent)");
  });

  it("the plate art stays 390 wide and centred; the zone above 47 outside it is transparent", () => {
    renderBar("/");
    const artRule = shellCss().match(/\.tabbar-plate-art\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(artRule).toMatch(/width:\s*var\(--comp-tabbar-plate-width\)/);
    expect(artRule).toMatch(/margin:\s*0 auto/);
    const plate = primaryNav().querySelector(".tabbar-plate") as HTMLElement;
    expect(getComputedStyle(plate).getPropertyValue("background-color"), "plate layer paints nothing itself").toBe(
      "rgba(0, 0, 0, 0)",
    );
    const plateRule = shellCss().match(/\.tabbar-plate\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(plateRule, "plate layer rule exists").not.toBe("");
    expect(plateRule).not.toMatch(/background\s*:/);
    // At ≤390 the opaque plate spans the full width, so the wings show no
    // panel at Bar A; beyond 390 the panel shows past the centred plate.
    expect(tokensCss()).toContain(`--comp-tabbar-plate-width: ${PAINT.plateWidth}px;`);
    expect(artRule).toMatch(/max-width:\s*100%/);
  });

  it("under Bar B growth the strip below the 136px painting is paper panel, never stretched art", () => {
    // The layer spans the nav's full height (top-anchored, bottom: 0), so
    // the full-height panel backs the grown strip automatically at every
    // width — and fills the safe-area strip below the painting, which an
    // env(safe-area-inset-bottom) inset used to leave transparent, with
    // page content showing beneath the bar (Dustin, 2026-12-21).
    const plateRule = shellCss().match(/\.tabbar-plate\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(plateRule).toMatch(/top:\s*0/);
    expect(plateRule).toMatch(/bottom:\s*0/);
    const artRule = shellCss().match(/\.tabbar-plate-art\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(artRule, "art never stretches vertically").toMatch(/height:\s*var\(--comp-tabbar-plate-height\)/);
    expect(artRule).not.toMatch(/height:\s*100%/);
    expect(artRule).not.toMatch(/bottom:\s*0/);
  });
});

describe("P13 WCAG 1.4.12 spacing overrides", () => {
  it("labels wrap inside their column instead of clipping sideways", () => {
    const labelRule = shellCss().match(/\.tabbar-label\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(labelRule, "labels wrap inside their slot").toMatch(/overflow-wrap:\s*(anywhere|break-word)/);
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "nothing in the bar clips an overridden label").not.toMatch(/overflow\s*:\s*hidden/);
      expect(rule, "no ellipsis clips an overridden label").not.toMatch(/text-overflow\s*:/);
    }
  });

  it("the line-height override fits the label band (112 + 18 = 130 ≤ 136) and the seat never moves", () => {
    expect(tokensCss()).toContain(`--comp-tabbar-label-top: ${LABEL_TOP}px;`);
    expect(tokensCss()).toContain("--comp-tabbar-label-size: 12px;");
    // 1.5 × 12px = 18px of line box in the band (112–136; label-top lowered
    // 110 -> 112 with the 52px medallions, Dustin 2026-12-26).
    expect(LABEL_TOP + 1.5 * 12).toBe(130);
    expect(130).toBeLessThanOrEqual(136);
    renderBar("/");
    for (const link of tabLinks()) {
      const label = link.querySelector(".tabbar-label") as HTMLElement;
      label.style.lineHeight = "1.5";
      label.style.letterSpacing = "0.12em";
      label.style.wordSpacing = "0.16em";
      expect(getComputedStyle(link).getPropertyValue("padding-top"), "the label seat never moves").toBe(`${LABEL_TOP}px`);
    }
  });

  it("clearance still reads measured-H + 28 + S under overridden growth", async () => {
    renderBar("/");
    stubBarHeight(130);
    await dispatchResize();
    expect(barHeightVar(), "overridden H flows to --tabbar-h").toBe("130px");
    expect(shellCss()).toContain(`scroll-padding-bottom: ${CLEARANCE_FORMULA}`);
    expect(shellCss()).toContain(`padding-bottom: ${CLEARANCE_FORMULA}`);
  });
});

describe("P14 no-JS / prerender", () => {
  const shell = async (route: string): Promise<string> => {
    const { renderToString } = await import("react-dom/server");
    return renderToString(
      <VikeReactProviderPageContext pageContext={{ urlOriginal: route, urlPathname: route } as PageContext}>
        <Layout>
          <h1>Page</h1>
        </Layout>
      </VikeReactProviderPageContext>,
    );
  };

  const navHtml = (html: string): string => html.match(/<nav[^>]*aria-label="Primary"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";

  it.each(["/", "/crop", "/variety/cool-crimson", "/series/floret-mix", "/state/oregon"])(
    "prerenders %s visible: no hide transform, no flourish, five usable links",
    async (route) => {
      const html = await shell(route);
      const navTag = html.match(/<nav[^>]*aria-label="Primary"[^>]*>/)?.[0] ?? "";
      expect(navTag, `${route} serves the Primary nav without JS`).not.toBe("");
      expect(navTag, `${route} carries no transform without JS`).not.toMatch(/transform|data-tabbar-hidden/);
      expect(navHtml(html), `${route} never prerenders a flourish`).not.toContain("data-flourish");
      const links = [...navHtml(html).matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
        href: (m[1] ?? "").match(/href="([^"]+)"/)?.[1] ?? "",
        label: (m[2] ?? "").replace(/<[^>]+>/g, "").trim(),
      }));
      expect(links.map((l) => l.label)).toEqual(["Home", "Varieties", "Crops", "Sellers", "Search"]);
      expect(links.map((l) => l.href)).toEqual(["/", "/variety", "/crop", "/seller", "/search"]);
    },
  );

  it("prerenders the right aria-current, lit art, and glow per route (first paint, pre-hydration)", async () => {
    const currentOf = async (route: string): Promise<string[]> => {
      const links = [...navHtml(await shell(route)).matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
      return links
        .filter((m) => (m[1] ?? "").includes('aria-current="page"'))
        .map((m) => (m[2] ?? "").replace(/<[^>]+>/g, "").trim());
    };
    expect(await currentOf("/")).toEqual(["Home"]);
    expect(await currentOf("/variety/cool-crimson")).toEqual(["Varieties"]);
    expect(await currentOf("/crop")).toEqual(["Crops"]);
    expect(await currentOf("/series/floret-mix")).toEqual(["Crops"]);
    expect(await currentOf("/state/oregon")).toEqual(["Sellers"]);

    const imgsOf = async (route: string): Promise<string[]> => {
      const nav = navHtml(await shell(route));
      return [...nav.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>/g)].map((m) => m[1] ?? "");
    };
    // Lit swap is in the markup: Home lit on /, rest everywhere on /crop.
    expect(await imgsOf("/")).toContain(`${ART_BASE}/tab-home-lit.webp`);
    expect(await imgsOf("/variety/cool-crimson")).toContain(`${ART_BASE}/tab-varieties-lit.webp`);
    const cropImgs = await imgsOf("/crop");
    expect(cropImgs.filter((src) => src.endsWith("-lit.webp"))).toEqual([]);
    // Glow is in the markup on Crops routes only.
    expect(navHtml(await shell("/crop"))).toContain("data-glow");
    expect(navHtml(await shell("/series/floret-mix"))).toContain("data-glow");
    expect(navHtml(await shell("/"))).not.toContain("data-glow");
    expect(navHtml(await shell("/variety/cool-crimson"))).not.toContain("data-glow");
  });
});
