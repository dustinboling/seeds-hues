// @vitest-environment jsdom
/**
 * Section-6 plate + row gates: R1 (disc/artwork), R2 (solid panel), R3 (row +
 * arch carriers + targets), R8 (label line + no-shift activation), the plate
 * link + aria-current contract, A3's accessible tree in BOTH states, the
 * M4-lapsed medallion check, and the plate-art copy (favicon cut, not touch).
 *
 * DOM contracts (see tabbar-gate-helpers): every link carries a
 * `.tabbar-content` wrapper (arch shift) around a 32px `.tabbar-slot` (glyph),
 * the label, and a `.tabbar-stem` slot (flanks); the Crops plate link
 * (`.tabbar-plate`) carries a 56px `.tabbar-disc` with a centred 52px
 * `img.tabbar-disc-img` plus the label under the disc.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  APP_ROOT,
  ARCH_SHIFTS,
  LABEL_TOPS,
  TAB_ORDER,
  isHidden,
  loadGateStyles,
  primaryNav,
  renderBar,
  scrollTo,
  shellCss,
  stubScrollGeometry,
  tabLinks,
} from "./tabbar-gate-helpers";

beforeAll(() => {
  loadGateStyles();
});

/** The shipped favicon cut the plate copies (v2 read-only source; the touch cut differs). */
const PLATE_SHA256 = "9c9bcc861b2e5d03eac7e8d0b23cdd2db903fa6a18927b734f6a936fd7ceed6a";

describe("R3 tab order, row, arch carriers, targets", () => {
  it("orders tabs Home/Varieties/Crops/Sellers/Search (Varieties 2nd, Crops plate 3rd)", () => {
    renderBar("/");
    expect(tabLinks().map((a) => a.textContent)).toEqual([...TAB_ORDER]);
  });

  it("gives every link a content wrapper carrying the static arch shift (+7.1/+3.6/0/+3.6/+7.1)", () => {
    renderBar("/");
    const links = tabLinks();
    expect(links).toHaveLength(5);
    links.forEach((link, i) => {
      const wrap = link.querySelector(".tabbar-content");
      expect(wrap, `${TAB_ORDER[i]} has a content wrapper`).not.toBeNull();
      expect(getComputedStyle(wrap!).getPropertyValue("transform")).toBe(`translateY(${ARCH_SHIFTS[i]}px)`);
    });
    // The shifts live in the stylesheet as static values, not script writes.
    for (const px of [7.1, 3.6]) {
      expect(shellCss()).toContain(`translateY(${px}px)`);
    }
  });

  it("sizes the row min(390px,100%) centred", () => {
    expect(shellCss()).toMatch(/\.tabbar-list\s*\{[^}]*width:\s*min\(390px,\s*100%\)/s);
    expect(shellCss()).toMatch(/\.tabbar-list\s*\{[^}]*margin:\s*0 auto/s);
  });

  it("keeps link hit boxes unshifted, abutting, and >=44x44 (centre extends H+20)", () => {
    renderBar("/");
    for (const link of tabLinks()) {
      expect(link.style.transform, `${link.textContent} unshifted`).toBe("");
      const cs = getComputedStyle(link);
      expect(cs.getPropertyValue("min-height")).toBe("44px");
      expect(cs.getPropertyValue("min-width")).toBe("44px");
    }
    // The centre link extends 20px above the band to contain the disc via
    // flex stretch plus a -20px rise — it must NEVER read the measured bar-H
    // var, which is measured from this nav: a var read feeds layout back into
    // the measurement and ratchets under growth (AH9/H14).
    const plateRule = shellCss().match(/\.tabbar-link\.tabbar-plate\s*\{[^}]*\}/s)?.[0] ?? "";
    expect(plateRule, "plate rule exists").not.toBe("");
    expect(plateRule).toContain("margin-top: -20px");
    expect(plateRule, "no feedback read of the measured var").not.toContain("--tabbar-h");
  });

  it("R3 worst case: the flow-laid stem paints at band-local <=63.1px on outer tabs", () => {
    // Flow construction (Mina §2.4/§2.8): the stem slot sits in-flow below
    // the label — 3 pad + 32 slot + 3 gap + 12 label + 2 gap = 52 — so Bar B
    // growth pushes it down instead of painting through wrapped labels. An
    // absolutely-positioned stem hard-codes the Bar A outcome and overlaps
    // line 2 at 200% text.
    const stemRule = shellCss().match(/^\.tabbar-stem\s*\{([^}]*)\}/ms)?.[1] ?? "";
    expect(stemRule, "stem slot rule exists").not.toBe("");
    expect(stemRule, "stem slot is in-flow, never absolute").not.toMatch(/position\s*:\s*absolute/);
    expect(stemRule).toMatch(/margin(-top)?:\s*2px/);
    expect(stemRule).toMatch(/height:\s*5px/);
    expect(shellCss()).toMatch(/\.tabbar-stem[^{]*\{[^}]*height:\s*3px/s);
    const worstBottom = 3 + 32 + 3 + 12 + 2 + 1 + ARCH_SHIFTS[0]! + 3;
    expect(worstBottom).toBeCloseTo(63.1, 4);
    expect(worstBottom).toBeLessThan(64);
  });

  it("Bar B flow: the wrapper spans the full column and labels wrap inside it", () => {
    // Without a width constraint the content wrapper shrink-wraps (flex
    // item under align-items:center) and single-word labels spill sideways
    // instead of wrapping — the band never grows. align-self:stretch spans
    // the column (no % trip on the R7 unit ban) and overflow-wrap breaks
    // the unspaced words, so 200% text wraps and H grows by the extra line.
    const contentRule = shellCss().match(/^\.tabbar-content\s*\{([^}]*)\}/ms)?.[1] ?? "";
    expect(contentRule, "content wrapper spans the column").toMatch(/align-self:\s*stretch/);
    const labelRule = shellCss().match(/^\.tabbar-label\s*\{([^}]*)\}/ms)?.[1] ?? "";
    expect(labelRule, "labels wrap inside their slot").toMatch(/overflow-wrap:\s*(anywhere|break-word)/);
  });
});

describe("plate link + aria-current", () => {
  it("seats Crops 3rd as the plate link: disc + 52px artwork + label, href /crop", () => {
    renderBar("/");
    const links = tabLinks();
    const plate = links[2]!;
    expect(plate.textContent).toBe("Crops");
    expect(plate.getAttribute("href")).toBe("/crop");
    expect(plate.classList.contains("tabbar-plate")).toBe(true);
    const disc = plate.querySelector(".tabbar-disc");
    expect(disc, "plate carries the disc").not.toBeNull();
    const img = disc!.querySelector("img.tabbar-disc-img");
    expect(img, "disc carries the artwork").not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/brand/sown-seeds-plate.png");
    // Decorative: the visible label names the link, so the art stays silent.
    expect(img!.getAttribute("alt")).toBe("");
    expect(img!.getAttribute("aria-hidden")).toBe("true");
    // Flanks keep SVG glyphs; only the plate carries artwork.
    for (const i of [0, 1, 3, 4]) {
      expect(links[i]!.querySelector("svg"), `${TAB_ORDER[i]} keeps its glyph`).not.toBeNull();
      expect(links[i]!.querySelector("img"), `${TAB_ORDER[i]} carries no artwork`).toBeNull();
    }
  });

  it.each(["/crop", "/crop/wheat", "/series/floret-mix"])("marks the plate link current on %s", (route) => {
    renderBar(route);
    const plate = document.querySelector(".tabbar-plate");
    expect(plate, "plate link exists").not.toBeNull();
    expect(plate!.getAttribute("aria-current")).toBe("page");
  });
});

describe("R1 disc + artwork geometry", () => {
  it("renders a true 56x56 disc seated 20px above the band", () => {
    renderBar("/");
    const disc = document.querySelector(".tabbar-disc") as HTMLElement | null;
    expect(disc, "disc exists").not.toBeNull();
    const cs = getComputedStyle(disc!);
    expect(cs.getPropertyValue("width")).toBe("56px");
    expect(cs.getPropertyValue("height")).toBe("56px");
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*top:\s*-20px/s);
  });

  it("centres a true 52x52 tile in the disc with the fitted-artwork max-width exemption", () => {
    renderBar("/");
    const img = document.querySelector(".tabbar-disc img") as HTMLElement | null;
    expect(img, "artwork exists").not.toBeNull();
    const cs = getComputedStyle(img!);
    expect(cs.getPropertyValue("width")).toBe("52px");
    expect(cs.getPropertyValue("height")).toBe("52px");
    expect(shellCss()).toMatch(/\.tabbar-disc[^{]*\{[^}]*display:\s*(grid|flex)/s);
    expect(shellCss()).toMatch(/\.tabbar-disc[^{]*\{[^}]*(place-items:\s*center|align-items:\s*center)/s);
    // The global img max-width rule must not shrink the fitted tile.
    expect(shellCss()).toMatch(/tabbar-disc[\s\S]{0,160}?max-width:\s*none/);
  });

  it("copies the shipped favicon cut (not the touch cut) into app/", () => {
    const platePath = `${APP_ROOT}/public/brand/sown-seeds-plate.png`;
    expect(existsSync(platePath), "app/public/brand/sown-seeds-plate.png exists").toBe(true);
    const sha = createHash("sha256").update(readFileSync(platePath)).digest("hex");
    expect(sha).toBe(PLATE_SHA256);
  });
});

describe("R2 solid panel", () => {
  it("paints flat solid paper-deep at opacity 1, no backdrop-filter, 1px line-strong rule", () => {
    renderBar("/");
    const nav = primaryNav();
    const cs = getComputedStyle(nav);
    expect(cs.getPropertyValue("background-color")).toBe("rgb(240, 229, 203)");
    expect(cs.getPropertyValue("opacity")).toBe("1");
    const backdrop = cs.getPropertyValue("backdrop-filter");
    expect(backdrop === "" || backdrop === "none", `no backdrop-filter (saw ${JSON.stringify(backdrop)})`).toBe(true);
    expect(cs.getPropertyValue("border-top-width")).toBe("1px");
    expect(cs.getPropertyValue("border-top-color")).toBe("rgb(145, 130, 92)");
    // Stylesheet half: the panel declaration is solid (no color-mix/alpha),
    // and no tabbar rule carries any backdrop-filter (the header's is out of scope).
    const tabbarRules = [...shellCss().matchAll(/([^{}]*tabbar[^{}]*)\{([^{}]*)\}/g)].map((m) => m[0]).join("\n");
    expect(tabbarRules).not.toContain("backdrop-filter");
    const navRule = shellCss().match(/\.tabbar\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(navRule).not.toMatch(/color-mix|rgba?\(|hsla?\(|transparent|opacity\s*:/);
  });
});

describe("R8 label line + no-shift activation", () => {
  it("lands labels on 45.1/41.6/38/41.6/45.1 (38px flow line + arch shift)", () => {
    // Flow construction: 3px wrapper pad + 32px slot + 3px gap = 38px line.
    expect(shellCss()).toMatch(/\.tabbar-content[^{]*\{[^}]*padding-top:\s*3px/s);
    expect(shellCss()).toMatch(/\.tabbar-slot[^{]*\{[^}]*width:\s*32px/s);
    expect(shellCss()).toMatch(/\.tabbar-slot[^{]*\{[^}]*height:\s*32px/s);
    renderBar("/");
    for (const link of tabLinks()) {
      const slot = link.querySelector(".tabbar-slot") as HTMLElement | null;
      expect(slot, `${link.textContent} has a 32px slot`).not.toBeNull();
      expect(getComputedStyle(slot!).getPropertyValue("width")).toBe("32px");
    }
    TAB_ORDER.forEach((_label, i) => {
      expect(3 + 32 + 3 + ARCH_SHIFTS[i]!).toBeCloseTo(LABEL_TOPS[i]!, 4);
    });
  });

  it("reserves the 5px stem slot on every flank and paints the rule active-only", () => {
    renderBar("/variety");
    const links = tabLinks();
    [0, 1, 3, 4].forEach((i) => {
      const stem = links[i]!.querySelector(".tabbar-stem") as HTMLElement | null;
      expect(stem, `${TAB_ORDER[i]} reserves the stem slot`).not.toBeNull();
      expect(getComputedStyle(stem!).getPropertyValue("height")).toBe("5px");
    });
    // The active flank paints 28x3 r4; inactive flanks paint nothing.
    const activeStem = getComputedStyle(links[1]!.querySelector(".tabbar-stem")!);
    expect(activeStem.getPropertyValue("background-color")).toBe("rgb(30, 70, 52)");
    const idleStem = getComputedStyle(links[0]!.querySelector(".tabbar-stem")!);
    expect(["rgba(0, 0, 0, 0)", "transparent"]).toContain(idleStem.getPropertyValue("background-color"));
    expect(shellCss()).toMatch(/\.tabbar-stem[^{]*\{[^}]*width:\s*28px/s);
    expect(links[2]!.querySelector(".tabbar-stem"), "no stem rule on the plate (the ring is its marker)").toBeNull();
  });

  it("moves no label, glyph, or rule when any flank activates", () => {
    for (const route of ["/", "/variety", "/seller", "/search"]) {
      const view = renderBar(route);
      const links = tabLinks();
      const current = links.filter((a) => a.getAttribute("aria-current") === "page");
      expect(current).toHaveLength(1);
      for (const link of links) {
        const cs = getComputedStyle(link);
        expect(cs.getPropertyValue("min-height")).toBe("44px");
        // The plate carries artwork (not a glyph) and no stem (its ring is the
        // marker); flanks carry the glyph plus the reserved stem slot.
        if (link.textContent === "Crops") {
          expect(link.querySelector(".tabbar-disc img"), "plate artwork survives activation").not.toBeNull();
          expect(link.querySelector(".tabbar-stem"), "still no stem on the plate").toBeNull();
        } else {
          const glyph = link.querySelector("svg");
          expect(glyph, `${link.textContent} glyph survives activation`).not.toBeNull();
          expect(link.querySelector(".tabbar-stem"), `${link.textContent} stem slot survives`).not.toBeNull();
        }
      }
      view.unmount();
    }
    // The current-link rule changes paint only: no box or position properties.
    const currentRule = shellCss().match(/\.tabbar-link-current\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(currentRule).not.toMatch(/width|height|margin|padding|transform|position/);
  });
});

describe("A3 accessible tree in both states", () => {
  it("names five links in order with exactly one aria-current while SHOWN", () => {
    renderBar("/variety");
    const nav = primaryNav();
    expect(nav.tagName.toLowerCase()).toBe("nav");
    const links = tabLinks(nav);
    expect(links.map((a) => a.textContent)).toEqual([...TAB_ORDER]);
    expect(links.map((a) => a.getAttribute("aria-current") ?? null)).toEqual([null, "page", null, null, null]);
  });

  it("keeps the identical tree while HIDDEN (names + aria-current, no aria-hidden/inert)", async () => {
    vi.useFakeTimers();
    try {
      stubScrollGeometry();
      renderBar("/variety");
      await scrollTo(600);
      await scrollTo(600 + 30);
      const nav = primaryNav();
      expect(isHidden(nav), "precondition: the drive hides the bar").toBe(true);
      const links = tabLinks(nav);
      expect(links.map((a) => a.textContent)).toEqual([...TAB_ORDER]);
      expect(links.map((a) => a.getAttribute("aria-current") ?? null)).toEqual([null, "page", null, null, null]);
      expect(nav.getAttribute("aria-label")).toBe("Primary");
      expect(nav.hasAttribute("aria-hidden")).toBe(false);
      expect(nav.hasAttribute("inert")).toBe(false);
      for (const link of links) {
        expect(link.hasAttribute("aria-hidden")).toBe(false);
        expect(link.getAttribute("tabindex")).toBeNull();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("M4 lapsed: medallion out, three-seeds art in", () => {
  it("carries no medallion anywhere in the bar", () => {
    renderBar("/");
    expect(document.querySelector("[class*='medallion' i]")).toBeNull();
    expect(shellCss()).not.toMatch(/medallion/i);
    expect(readFileSync(`${APP_ROOT}/src/components/TabBar.tsx`, "utf8")).not.toMatch(/medallion/i);
  });
});
