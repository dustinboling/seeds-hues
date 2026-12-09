// @vitest-environment jsdom
/**
 * Section-6 hide-behavior gates: H1-H12, H15-H18, the H5/D-H2 dwell boundary,
 * AH3 (transform-only hidden + snap + absolute focus suppression), and AH8
 * (press suppression verbatim). H13/H14/H19 live in tabbar-clearance (grown
 * geometry); travel/contrast halves live in tabbar-contrast.
 *
 * Drive contract (see tabbar-gate-helpers): the hook observes window/document
 * scroll position, settles within one flush, resets runs on route change
 * (H8), and reads keyboard open/close from resize (H12). Every "never hides"
 * test ends with a positive control proving the drive can hide — the control
 * is what fails on the current bar, so no suppression passes vacuously.
 */
import { fireEvent } from "@testing-library/react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Layout from "../../pages/+Layout.js";
import {
  HIDE_TRANSLATE,
  TAB_ORDER,
  advance,
  hideTravelResolves,
  isHidden,
  isShown,
  loadGateStyles,
  navTranslate,
  primaryNav,
  renderBar,
  scrollBy,
  scrollTo,
  shellCss,
  stubMatchMedia,
  stubScrollGeometry,
  tabLinks,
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

/** Max scroll under the default stubbed geometry (4000 - 800). */
const MAX_SCROLL = 3200;

/** Hide from a fresh top arrival; asserts the H1 control inline. */
async function hideFromTop(): Promise<HTMLElement> {
  await scrollTo(600);
  await scrollBy(30);
  const nav = primaryNav();
  expect(isHidden(nav), "positive control: sustained down-scroll hides the bar").toBe(true);
  return nav;
}

describe("H1/H4 run thresholds", () => {
  it("H1 hides on a sustained 24px down-run below the top zone — 23px does not", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(23);
    expect(isShown(primaryNav()), "23px down-run stays shown").toBe(true);
    await scrollBy(1);
    const nav = primaryNav();
    expect(isHidden(nav), "24px down-run hides").toBe(true);
    expect(navTranslate(nav).replace(/\s+/g, "")).toBe(HIDE_TRANSLATE.replace(/\s+/g, ""));
  });

  it("H1b hides on a continuous scroll from the top once past the zone (no teleport)", async () => {
    // §1.2 gates HIDE on current position (y > topZone) with §1.1's
    // unqualified accumulation — a run that opens in the top zone still
    // fires once it carries past it. Origin-gating (refusing every run
    // that opened in-zone) leaves the bar un-hideable in the most common
    // real gesture and contradicts the HIDE table.
    renderBar("/");
    for (let y = 10; y <= 200; y += 10) {
      await scrollTo(y);
    }
    expect(isHidden(primaryNav()), "continuous from-top scroll hides past the zone").toBe(true);
  });

  it("H4 shows eagerly on 12px up from hidden — 10px does not", async () => {
    renderBar("/");
    await hideFromTop();
    await scrollBy(-10);
    expect(isHidden(primaryNav()), "10px up-run stays hidden").toBe(true);
    await scrollBy(-2);
    expect(isShown(primaryNav()), "12px up-run shows").toBe(true);
  });
});

describe("H2/P8 rigid unit", () => {
  it("moves the nav as one unit: one shared transform, no child delta, opacity untouched", async () => {
    // Stylesheet half: the ONLY transform in tabbar rules is the hide travel
    // on the nav — no descendant gains a transit transform of its own. (The
    // zero seat shifts ride the standalone `translate` property, the press
    // rides standalone `scale`, the flourish rides standalone rotate/scale.)
    const transforms = tabbarRules(shellCss())
      .flatMap((rule) => [...rule.matchAll(/transform\s*:\s*([^;}]+)/g)].map((m) => (m[1] ?? "").trim()));
    expect(transforms.length, "the hide travel is declared").toBeGreaterThan(0);
    for (const t of transforms) {
      expect(
        t.replace(/\s+/g, "") === HIDE_TRANSLATE.replace(/\s+/g, "") || /translateY\(var\(--[\w-]+\)\)/.test(t),
        `transit-safe transform: ${t}`,
      ).toBe(true);
    }
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
    // Standalone-property discipline: shifts are zero tokens, art centering
    // is the -50% x-translate, scale appears only on :active press.
    for (const rule of tabbarRules(shellCss())) {
      const selector = rule.slice(0, rule.indexOf("{"));
      for (const decl of [...rule.matchAll(/(?:^|;|\{)\s*translate\s*:\s*([^;}]+)/g)]) {
        const value = (decl[1] ?? "").trim();
        expect(
          value === "-50% 0" || /var\(--comp-tabbar-shift-[a-z]+\)/.test(value),
          `${selector.trim()} translate is a zero shift or the art centering (saw ${value})`,
        ).toBe(true);
      }
      if (!/:active/.test(selector)) {
        expect(rule, `${selector.trim()} carries no scale outside press`).not.toMatch(/(?:^|;|\{)\s*scale\s*:/);
      }
      expect(rule, `${selector.trim()} carries no rotate outside keyframes`).not.toMatch(/(?:^|;|\{)\s*rotate\s*:/);
    }

    // Runtime half: only the nav carries a transform when hidden; plate,
    // disc, medallion, and label transforms are none in BOTH states (P8).
    renderBar("/");
    const assertNoonElseTransforms = (nav: HTMLElement, state: string): void => {
      for (const el of [...nav.querySelectorAll("*")] as HTMLElement[]) {
        expect(el.style.transform, `${state}: <${el.tagName.toLowerCase()}> carries no transit transform`).toBe("");
        expect(
          getComputedStyle(el).getPropertyValue("transform"),
          `${state}: <${el.tagName.toLowerCase()}> computes no transform`,
        ).toBe("none");
      }
      expect(nav.style.opacity, `${state}: opacity untouched`).toBe("");
    };
    assertNoonElseTransforms(primaryNav(), "shown");
    assertNoonElseTransforms(await hideFromTop(), "hidden");
  });
});

describe("H3 no flutter", () => {
  it("holds steady through +-3px oscillation and 20/20/20 reversals", async () => {
    renderBar("/");
    await scrollTo(600);
    for (let i = 0; i < 20; i++) {
      await scrollBy(3);
      await scrollBy(-3);
      await advance(250);
      expect(isShown(primaryNav()), `steady after oscillation pair ${i + 1}`).toBe(true);
    }
    await scrollBy(20);
    expect(isShown(primaryNav())).toBe(true);
    await scrollBy(-20);
    expect(isShown(primaryNav())).toBe(true);
    await scrollBy(20);
    expect(isShown(primaryNav()), "20/20/20 never flips").toBe(true);
    await scrollBy(4);
    expect(isHidden(primaryNav()), "positive control: the 24px run still hides").toBe(true);
  });
});

describe("H5/D-H2 dwell boundary", () => {
  it("150ms + 12px does NOT fire; past 220ms the same 12px fires", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "precondition: hidden").toBe(true);
    await advance(150);
    await scrollBy(-12);
    expect(isHidden(primaryNav()), "150ms + 12px stays hidden").toBe(true);
    await advance(100);
    await scrollBy(5);
    await scrollBy(-12);
    expect(isShown(primaryNav()), "past 220ms the 12px run shows").toBe(true);
  });

  it("a 2x yank fires immediately, any time in dwell (24 up / 48 down)", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "precondition: hidden").toBe(true);
    await scrollBy(-24);
    expect(isShown(primaryNav()), "24px up-yank shows inside dwell").toBe(true);
    await scrollBy(48);
    expect(isHidden(primaryNav()), "48px down-yank hides inside dwell").toBe(true);
  });
});

describe("H6 zones", () => {
  it("forces visible at y=0 and anywhere in the top zone (y <= H+16 = 128)", async () => {
    renderBar("/");
    await scrollTo(50);
    await scrollBy(30);
    expect(isShown(primaryNav()), "30px run inside the top zone never hides").toBe(true);
    // Discriminating drive for the re-derived zone: 126 sits past PR #139's
    // 100px zone but inside the painted 128px zone (112 + 0 + 16).
    await scrollTo(96);
    await scrollBy(30);
    expect(isShown(primaryNav()), "96->126 stays inside the re-derived zone (128) and never hides").toBe(true);
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: the same run hides below the zone").toBe(true);
    await scrollTo(0);
    expect(isShown(primaryNav()), "y=0 forces visible immediately").toBe(true);
  });

  it("forces visible in the bottom zone after a hard fling, settling exactly once", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "precondition: hidden mid-page").toBe(true);
    for (let y = 800; y < MAX_SCROLL; y += 200) {
      await scrollTo(y);
    }
    await scrollTo(MAX_SCROLL - 1);
    expect(isShown(primaryNav()), "bottom zone forces visible").toBe(true);
    await advance(500);
    await scrollBy(1);
    expect(isShown(primaryNav()), "settled: no flop after the fling").toBe(true);
  });

  it("never hides on short pages (maxScroll <= top zone)", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: tall page hides").toBe(true);
    const { cleanup } = await import("@testing-library/react");
    cleanup();
    stubScrollGeometry({ scrollHeight: 850, clientHeight: 800, innerHeight: 800 });
    renderBar("/");
    await scrollTo(0);
    await scrollBy(50);
    expect(isShown(primaryNav()), "short page keeps its navigation").toBe(true);
  });
});

describe("H7 rubber-band", () => {
  it("never hides on overscroll, with no double-flip either end", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: hides first").toBe(true);
    await advance(250);
    await scrollBy(-12);
    expect(isShown(primaryNav()), "precondition: shown again").toBe(true);
    await scrollTo(-10);
    expect(isShown(primaryNav()), "top overscroll never hides").toBe(true);
    await scrollTo(MAX_SCROLL + 20);
    expect(isShown(primaryNav()), "bottom overscroll never hides").toBe(true);
    await scrollTo(600);
    await scrollBy(24);
    expect(isHidden(primaryNav()), "runs stay sane after overshoot").toBe(true);
  });
});

describe("H8 arrival resets runs", () => {
  it("client navigation arrives visible with reset runs (20px after must NOT hide)", async () => {
    const view = renderBar("/");
    await scrollTo(600);
    await scrollBy(20);
    expect(isShown(primaryNav()), "20px partial run stays shown").toBe(true);
    view.rerender(
      <VikeReactProviderPageContext pageContext={{ urlOriginal: "/variety", urlPathname: "/variety" } as PageContext}>
        <Layout>
          <h1>Arrived</h1>
        </Layout>
      </VikeReactProviderPageContext>,
    );
    expect(isShown(primaryNav()), "arrival is visible").toBe(true);
    await scrollBy(20);
    expect(isShown(primaryNav()), "20px after arrival must NOT hide (runs reset, not 40)").toBe(true);
    await scrollBy(24);
    expect(isHidden(primaryNav()), "positive control: the drive still hides after arrival").toBe(true);
  });
});

describe("H9 jumps reset runs", () => {
  it("anchor/find jumps (|d| > 300) never hide and reset runs", async () => {
    // find-in-page UI is not scriptable; the shared mechanism is the jump path.
    renderBar("/");
    await scrollTo(600);
    await scrollBy(20);
    await scrollTo(1200);
    expect(isShown(primaryNav()), "the +600 jump never hides").toBe(true);
    await scrollBy(20);
    expect(isShown(primaryNav()), "20px after the jump must NOT hide (runs reset, not 40)").toBe(true);
    await scrollBy(24);
    expect(isHidden(primaryNav()), "positive control: the drive still hides after the jump").toBe(true);
  });
});

describe("H10 focus return", () => {
  it("snaps hidden->visible on focus of any of the 5 incl. the plate, focus unmoved", async () => {
    renderBar("/");
    const links = tabLinks();
    expect(links).toHaveLength(5);
    for (let i = 0; i < links.length; i++) {
      if (i > 0) await advance(250);
      await scrollTo(600);
      await scrollBy(30);
      const nav = primaryNav();
      expect(isHidden(nav), `precondition: hidden before focusing ${TAB_ORDER[i]}`).toBe(true);
      const link = tabLinks(nav)[i]!;
      link.focus();
      fireEvent.focusIn(link);
      const after = primaryNav();
      expect(isShown(after), `${TAB_ORDER[i]} focus shows the bar`).toBe(true);
      const inlineNone = after.style.transition.includes("none");
      const inlineDuration = after.style.transitionDuration;
      const computedDuration = getComputedStyle(after).getPropertyValue("transition-duration");
      const snapped =
        inlineNone ||
        (inlineDuration !== "" && Number.parseFloat(inlineDuration) <= 0.01) ||
        (computedDuration !== "" && Number.parseFloat(computedDuration) <= 0.01);
      expect(snapped, `${TAB_ORDER[i]} focus snaps (transition suppressed)`).toBe(true);
      expect(document.activeElement, "focus stays on the tab").toBe(link);
    }
  });

  it("renders the full 3px focus ring with nothing clipping it", () => {
    // Retention: the global 3px ring already ships; the bar must not clip it.
    expect(shellCss()).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px solid/s);
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "no overflow clip on nav/row/cells").not.toMatch(/overflow\s*:\s*hidden/);
    }
  });
});

describe("H11 focus suppression", () => {
  it("suppresses hide absolutely while focus is in the nav, with a 500ms grace after", async () => {
    renderBar("/");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: unfocused scroll hides").toBe(true);
    await advance(250);
    await scrollBy(-12);
    expect(isShown(primaryNav()), "precondition: shown again").toBe(true);
    tabLinks()[0]!.focus();
    fireEvent.focusIn(tabLinks()[0]!);
    await scrollBy(30);
    expect(isShown(primaryNav()), "focus in nav suppresses hide absolutely").toBe(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
    document.body.focus();
    await advance(400);
    await scrollBy(30);
    expect(isShown(primaryNav()), "400ms after focusin the grace still holds").toBe(true);
    await advance(200);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "past 500ms the run hides again").toBe(true);
  });

  it("suppresses hide while typing in the /search text field", async () => {
    renderBar("/search", <input type="search" aria-label="Search seeds" />);
    await scrollTo(600);
    const field = document.querySelector("input[type='search']") as HTMLElement;
    field.focus();
    fireEvent.focusIn(field);
    await scrollBy(30);
    expect(isShown(primaryNav()), "text entry suppresses hide").toBe(true);
    field.blur();
    document.body.focus();
    await advance(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "positive control: the drive hides once entry ends").toBe(true);
  });
});

describe("H12 keyboard", () => {
  it("treats keyboard open as no-flip/no-accumulation; the first scroll after close starts fresh", async () => {
    renderBar("/");
    await scrollTo(600);
    Object.defineProperty(window, "innerHeight", { configurable: true, get: () => 400 });
    window.dispatchEvent(new Event("resize"));
    await scrollBy(20);
    await scrollBy(20);
    expect(isShown(primaryNav()), "scrolls during keyboard open never flip").toBe(true);
    Object.defineProperty(window, "innerHeight", { configurable: true, get: () => 800 });
    window.dispatchEvent(new Event("resize"));
    await scrollBy(20);
    expect(isShown(primaryNav()), "nothing accumulated across the keyboard session").toBe(true);
    await scrollBy(24);
    expect(isHidden(primaryNav()), "positive control: the drive hides after close").toBe(true);
  });
});

describe("H16 no-JS", () => {
  it("renders visible with no transform and every route served (SSR is the no-JS proxy)", async () => {
    // Effects never run server-side, so renderToString is exactly the no-JS DOM.
    const { renderToString } = await import("react-dom/server");
    const shell = (route: string) =>
      renderToString(
        <VikeReactProviderPageContext pageContext={{ urlOriginal: route, urlPathname: route } as PageContext}>
          <Layout>
            <h1>Page</h1>
          </Layout>
        </VikeReactProviderPageContext>,
      );
    for (const route of ["/", "/crop", "/variety", "/seller", "/search"]) {
      const html = shell(route);
      const navTag = html.match(/<nav[^>]*aria-label="Primary"[^>]*>/)?.[0] ?? "";
      expect(navTag, `${route} serves the Primary nav without JS`).not.toBe("");
      expect(navTag, `${route} carries no transform without JS`).not.toMatch(/transform|hidden/);
    }
    const navHtml = shell("/").match(/<nav[^>]*aria-label="Primary"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    const links = [...navHtml.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
      href: (m[1] ?? "").match(/href="([^"]+)"/)?.[1] ?? "",
      label: (m[2] ?? "").replace(/<[^>]+>/g, "").trim(),
    }));
    expect(links.map((l) => l.label), "SSR order pre-hydration").toEqual([...TAB_ORDER]);
    expect(links.map((l) => l.href)).toEqual(["/", "/variety", "/crop", "/seller", "/search"]);
  });
});

describe("H15/AH4 reduced motion", () => {
  it("still flips, instantly, consulting matchMedia for the script-driven branch", async () => {
    const mm = stubMatchMedia(true);
    renderBar("/");
    expect(mm).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    await scrollTo(600);
    await scrollBy(30);
    expect(isHidden(primaryNav()), "hide still fires under reduced motion").toBe(true);
    const inlineNone = primaryNav().style.transition.includes("none");
    const inlineDuration = primaryNav().style.transitionDuration;
    expect(
      inlineNone || (inlineDuration !== "" && Number.parseFloat(inlineDuration) <= 0.01),
      "script branch resolves to <=0.01ms or none",
    ).toBe(true);
    await advance(250);
    await scrollBy(-12);
    expect(isShown(primaryNav()), "show still fires under reduced motion").toBe(true);
    // CSS branch retention: the shipped global rule already pins 0.01ms.
    expect(shellCss()).toMatch(/prefers-reduced-motion[\s\S]{0,400}?transition-duration:\s*0\.01ms/);
  });

  it("focus-forced shows snap instantly at every motion setting", async () => {
    for (const reduce of [false, true]) {
      const { cleanup } = await import("@testing-library/react");
      cleanup();
      stubMatchMedia(reduce);
      renderBar("/");
      await scrollTo(600);
      await scrollBy(30);
      expect(isHidden(primaryNav()), `precondition hidden (reduce=${reduce})`).toBe(true);
      const link = tabLinks()[2]!;
      link.focus();
      fireEvent.focusIn(link);
      expect(isShown(primaryNav()), `focus snaps shown (reduce=${reduce})`).toBe(true);
    }
  });
});

describe("H17 no write on non-flip frames", () => {
  it("writes nothing on small scrolls; flips write the transform and nothing structural", async () => {
    renderBar("/");
    const nav = primaryNav();
    const records: MutationRecord[] = [];
    const observer = new MutationObserver((batch) => records.push(...batch));
    observer.observe(nav, { attributes: true, childList: true, subtree: true, attributeOldValue: true });
    await scrollTo(600);
    for (let i = 0; i < 6; i++) {
      await scrollBy(3);
      await scrollBy(-3);
    }
    expect(records, "no DOM write on non-flip frames").toHaveLength(0);
    await scrollBy(30);
    expect(isHidden(nav), "positive control: the flip lands").toBe(true);
    observer.disconnect();
    expect(records.length, "the flip writes").toBeGreaterThan(0);
    for (const record of records) {
      expect(record.type, "flips never restructure").toBe("attributes");
      expect(["style", "class", "data-tabbar-hidden"], `flip writes ${record.attributeName}`).toContain(record.attributeName);
    }
  });
});

describe("H18 inner scrollers", () => {
  it("ignores scrolls from nested scrollers without poisoning runs", async () => {
    renderBar(
      "/",
      <div data-testid="inner" style={{ overflow: "auto", height: "100px" }}>
        <div style={{ height: "500px" }}>tall</div>
      </div>,
    );
    await scrollTo(600);
    await scrollBy(20);
    const inner = document.querySelector("[data-testid='inner']") as HTMLElement;
    inner.scrollTop = 100;
    fireEvent.scroll(inner);
    inner.scrollTop = 200;
    fireEvent.scroll(inner);
    expect(isShown(primaryNav()), "inner scrolls never flip").toBe(true);
    await scrollBy(4);
    expect(isHidden(primaryNav()), "positive control: the outer 24px run still hides").toBe(true);
  });
});

describe("AH5 full hide", () => {
  it("clears the viewport completely at Bar A: hump inside the box, zero remnant, 0px obstruction", async () => {
    // Re-derived geometry, documented not hard-coded: 112 (plate, hump and
    // disc inside) + S + 40 = 152 + S of travel, so the full assembly clears
    // the viewport with no painted remnant.
    expect(112 + 40).toBe(152);
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
    renderBar("/");
    const nav = await hideFromTop();
    expect(navTranslate(nav).replace(/\s+/g, "")).toBe(HIDE_TRANSLATE.replace(/\s+/g, ""));
    // Zero-remnant proxy in jsdom: the single shared transform carries the
    // whole box (100% of border-box + 40), no child counter-moves, and the
    // translated box keeps no hit-testable region inside the viewport —
    // paint-level zero-pixel sampling is the browser half of this gate.
    for (const el of [...nav.querySelectorAll("*")] as HTMLElement[]) {
      expect(el.style.transform, `<${el.tagName.toLowerCase()}> carries no counter-transform`).toBe("");
    }
    expect(nav.style.opacity).toBe("");
  });
});

describe("AH3 transform-only hidden", () => {
  it("changes the transform and nothing else across the flip", async () => {
    renderBar("/");
    await scrollTo(600);
    const nav = primaryNav();
    const before = snapshotHiddenSensitive(nav);
    await scrollBy(30);
    expect(isHidden(nav), "precondition: hidden").toBe(true);
    const after = snapshotHiddenSensitive(nav);
    expect(after).toEqual(before);
    expect(nav.getAttribute("aria-label"), "landmark stays Primary").toBe("Primary");
  });

  it("focus-forced show moves no focus and announces nothing", async () => {
    renderBar("/");
    const nav = await hideFromTop();
    const live = document.querySelector("[role='status']");
    const link = tabLinks(nav)[1]!;
    link.focus();
    fireEvent.focusIn(link);
    expect(isShown(primaryNav()), "focus shows the bar").toBe(true);
    expect(document.activeElement, "focus unmoved").toBe(link);
    expect(live?.textContent ?? "", "no live-region announcement").toBe("");
  });
});

describe("AH8 press suppression", () => {
  it("holds a qualifying scroll motionless while the pointer is down on a flank tab — and on the disc", async () => {
    for (const index of [0, 2]) {
      const { cleanup } = await import("@testing-library/react");
      cleanup();
      renderBar("/");
      await scrollTo(600);
      await scrollBy(30);
      expect(isHidden(primaryNav()), "positive control: hides first").toBe(true);
      await advance(250);
      await scrollBy(-12);
      const nav = primaryNav();
      expect(isShown(nav), "precondition: shown again").toBe(true);
      const link = tabLinks(nav)[index]!;
      fireEvent.pointerDown(link);
      await scrollBy(40);
      expect(isShown(primaryNav()), `${TAB_ORDER[index]} hold blocks the 40px scroll`).toBe(true);
      fireEvent.pointerUp(link);
      await scrollBy(24);
      expect(isHidden(primaryNav()), "release re-earns the run").toBe(true);
    }
  });

  it("a tap begun and released on a stationary tab activates that tab and no other destination", async () => {
    renderBar("/");
    await scrollTo(600);
    const links = tabLinks();
    const counts = links.map((link) => {
      let count = 0;
      link.addEventListener("click", () => {
        count += 1;
      });
      return () => count;
    });
    const target = links[3]!;
    fireEvent.pointerDown(target);
    fireEvent.pointerUp(target);
    fireEvent.click(target);
    counts.forEach((read, i) => {
      expect(read(), `${TAB_ORDER[i]} activations`).toBe(i === 3 ? 1 : 0);
    });
    expect(isShown(primaryNav()), "the stationary tap flips nothing").toBe(true);
    await scrollBy(24);
    expect(isHidden(primaryNav()), "positive control: the tap poisons no runs").toBe(true);
  });
});

function snapshotHiddenSensitive(nav: HTMLElement): string {
  const parts = [nav, ...tabLinks(nav)].map((el) =>
    [
      el.getAttribute("inert"),
      el.getAttribute("aria-hidden"),
      (el as HTMLElement).style.visibility,
      (el as HTMLElement).style.display,
      el.getAttribute("tabindex"),
    ].join("|"),
  );
  return parts.join(";");
}
