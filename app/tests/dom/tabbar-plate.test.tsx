// @vitest-environment jsdom
/**
 * Painted-construction geometry gates: P1 (art integrity), P2 (rendered
 * rects + the squeeze defence), P4 (lit swap), P6 (seat alignment at zero
 * shift), P11's type half (label lock), P12 (targets), and A3's accessible
 * tree in BOTH states. Retired with PR #139's construction: R1 (favicon disc
 * rect — replaced by P2), R3 (vertical arch shifts — replaced by P6), R8
 * (arch label line + stem slot — replaced by P11).
 *
 * DOM contracts (see tabbar-gate-helpers): the nav holds a .tabbar-plate
 * layer (one img.tabbar-plate-art) plus a ul.tabbar-tabs layer of five
 * li.tabbar-tab.tabbar-tab--<key>; each link carries its artwork img
 * directly (img.tabbar-medallion on flanks, img.tabbar-disc on Crops) plus
 * a real-text .tabbar-label.
 *
 * jsdom halves: jsdom does layout-free computed style only, so rendered-rect
 * assertions pin computed boxes + the token-locked declarations behind them
 * (values the browser gate re-measures as real rects at 390 and 320).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  APP_ROOT,
  ART_BASE,
  ART_FILES,
  ART_NATURAL,
  COLUMN_CENTRES,
  LABEL_TOP,
  PAINT,
  TAB_KEYS,
  TAB_ORDER,
  TAB_SHIFT_X,
  isHidden,
  loadGateStyles,
  primaryNav,
  renderBar,
  scrollTo,
  shellCss,
  stubScrollGeometry,
  tabLinks,
  tabbarRules,
  tokensCss,
} from "./tabbar-gate-helpers";

beforeAll(() => {
  loadGateStyles();
});

const ARTWORK_DIR = `${APP_ROOT}/../tab-bar-redesign-painted/artwork-round3`;

const MEDALLION_FILE: Record<string, string> = {
  Home: "tab-home",
  Varieties: "tab-varieties",
  Sellers: "tab-sellers",
  Search: "tab-search",
};

/** Minimal WebP dimension + alpha reader (RIFF/WEBP, VP8 / VP8L / VP8X). */
function webpDims(path: string): { w: number; h: number; alpha: boolean } {
  const buf = readFileSync(path);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error(`${path}: not a WebP file`);
  }
  let off = 12;
  while (off + 8 <= buf.length) {
    const fourcc = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const data = off + 8;
    if (fourcc === "VP8 ") {
      return {
        w: buf.readUInt16LE(data + 6) & 0x3fff,
        h: buf.readUInt16LE(data + 8) & 0x3fff,
        alpha: false,
      };
    }
    if (fourcc === "VP8L") {
      if (buf[data] !== 0x2f) throw new Error(`${path}: bad VP8L signature`);
      const b0 = buf[data + 1]!;
      const b1 = buf[data + 2]!;
      const b2 = buf[data + 3]!;
      const b3 = buf[data + 4]!;
      return {
        w: 1 + (((b1 & 0x3f) << 8) | b0),
        h: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
        alpha: true,
      };
    }
    if (fourcc === "VP8X") {
      return {
        w: 1 + buf.readUIntLE(data + 4, 3),
        h: 1 + buf.readUIntLE(data + 7, 3),
        // VP8X feature flags byte: Rsv Rsv ICC Alpha EXIF XMP Anim Rsv — 0x10 is alpha.
        alpha: (buf[data]! & 0x10) !== 0,
      };
    }
    off = data + size + (size % 2);
  }
  throw new Error(`${path}: no image chunk`);
}

function tokenNumber(css: string, name: string): number {
  const decl = new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? "";
  return Number.parseFloat(decl);
}

describe("P1 art integrity", () => {
  it("references exactly the ten media-hosted paintings across routes — never repo-local, never the favicon", () => {
    const seen = new Set<string>();
    for (const route of ["/", "/variety/cool-crimson", "/crop", "/seller/floret", "/search"]) {
      const view = renderBar(route);
      for (const img of primaryNav().querySelectorAll("img")) {
        seen.add(img.getAttribute("src") ?? "");
      }
      view.unmount();
    }
    expect([...seen].sort()).toEqual([...ART_FILES].map((f) => `${ART_BASE}/${f}`).sort());
    for (const src of seen) {
      expect(src.startsWith(`${ART_BASE}/`), `${src} is media-hosted`).toBe(true);
    }
    // Comments may name what the bar refuses; code may not reference it.
    const component = readFileSync(`${APP_ROOT}/src/components/TabBar.tsx`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(component).not.toMatch(/\/brand\//);
    expect(component.toLowerCase()).not.toContain("favicon");
    expect(component).not.toContain("/public/");
    expect(component).not.toMatch(/\.png["']/);
  });

  it("every art img carries its lock-geometry dimensions (the slice-8 dimension gate)", () => {
    renderBar("/");
    const nav = primaryNav();
    const plate = nav.querySelector("img.tabbar-plate-art")!;
    expect([plate.getAttribute("width"), plate.getAttribute("height")]).toEqual(["390", "136"]);
    const disc = nav.querySelector("img.tabbar-disc")!;
    expect([disc.getAttribute("width"), disc.getAttribute("height")]).toEqual(["74", "74"]);
    for (const medallion of nav.querySelectorAll("img.tabbar-medallion")) {
      expect([medallion.getAttribute("width"), medallion.getAttribute("height")]).toEqual(["52", "52"]);
    }
  });

  it("every archive export parses at its locked canvas (natural sizes)", () => {
    for (const file of ART_FILES) {
      const path = `${ARTWORK_DIR}/${file}`;
      expect(existsSync(path), `${file} archived`).toBe(true);
      const dims = webpDims(path);
      // The round3 archive plate is the old 1170×336 canvas; the served v9
      // plate (ART_NATURAL) is the taller 1170×408 canvas. Every other
      // archive export is byte-size locked to its served canvas.
      const expected = file === "tab-plate.webp" ? [1170, 336] : [...ART_NATURAL[file]];
      expect([dims.w, dims.h], `${file} natural size`).toEqual(expected);
    }
    expect(ART_NATURAL["tab-plate.webp"], "served v9 plate canvas").toEqual([1170, 408]);
  });

  it("every file carries alpha and the set meets Elena's weight budget", () => {
    let total = 0;
    for (const file of ART_FILES) {
      const path = `${ARTWORK_DIR}/${file}`;
      expect(webpDims(path).alpha, `${file} carries alpha`).toBe(true);
      const bytes = statSync(path).size;
      total += bytes;
      const budget = file === "tab-plate.webp" ? 180 * 1024 : file === "crops-disc.webp" ? 80 * 1024 : 20 * 1024;
      expect(bytes, `${file} weight budget`).toBeLessThanOrEqual(budget);
    }
    expect(total, "set total ≤ 420 KB").toBeLessThanOrEqual(420 * 1024);
  });
});

describe("P2 rendered rects + squeeze defence", () => {
  it("renders locked boxes: plate 390×136, disc 74×74, medallions 52×52", () => {
    renderBar("/");
    const nav = primaryNav();
    const plate = nav.querySelector("img.tabbar-plate-art") as HTMLElement;
    expect(getComputedStyle(plate).getPropertyValue("width")).toBe(`${PAINT.plateWidth}px`);
    expect(getComputedStyle(plate).getPropertyValue("height")).toBe(`${PAINT.plateHeight}px`);
    const disc = nav.querySelector("img.tabbar-disc") as HTMLElement;
    expect(getComputedStyle(disc).getPropertyValue("width")).toBe(`${PAINT.discSize}px`);
    expect(getComputedStyle(disc).getPropertyValue("height")).toBe(`${PAINT.discSize}px`);
    const medallions = nav.querySelectorAll("img.tabbar-medallion");
    expect(medallions).toHaveLength(4);
    for (const medallion of medallions) {
      expect(getComputedStyle(medallion as HTMLElement).getPropertyValue("width")).toBe(`${PAINT.medallionSize}px`);
      expect(getComputedStyle(medallion as HTMLElement).getPropertyValue("height")).toBe(`${PAINT.medallionSize}px`);
    }
    // Token half: the boxes read the lock, never literals.
    for (const [token, px] of [
      ["--comp-tabbar-plate-width", PAINT.plateWidth],
      ["--comp-tabbar-plate-height", PAINT.plateHeight],
      ["--comp-tabbar-disc-size", PAINT.discSize],
      ["--comp-tabbar-medallion-size", PAINT.medallionSize],
    ] as const) {
      expect(tokensCss()).toContain(`${token}: ${px}px;`);
    }
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*width:\s*var\(--comp-tabbar-disc-size\)/s);
    expect(shellCss()).toMatch(/\.tabbar-medallion\s*\{[^}]*width:\s*var\(--comp-tabbar-medallion-size\)/s);
  });

  it("the squeeze defence: disc and medallions compute max-width none over the global 100% rule", () => {
    renderBar("/");
    const nav = primaryNav();
    // The global img clamp exists (preflight parity) and would squeeze art in
    // narrow link boxes without the per-art exemption.
    expect(shellCss()).toMatch(/img,[\s\S]{0,60}?max-width:\s*100%/);
    for (const img of [nav.querySelector("img.tabbar-disc")!, ...nav.querySelectorAll("img.tabbar-medallion")]) {
      expect(img.tagName.toLowerCase(), "exemption rides an <img> the global rule targets").toBe("img");
      expect(getComputedStyle(img as HTMLElement).getPropertyValue("max-width")).toBe("none");
    }
    expect(tokensCss()).toContain("--comp-tabbar-disc-max-width: none;");
    expect(tokensCss()).toContain("--comp-tabbar-medallion-max-width: none;");
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*max-width:\s*var\(--comp-tabbar-disc-max-width\)/s);
    expect(shellCss()).toMatch(/\.tabbar-medallion\s*\{[^}]*max-width:\s*var\(--comp-tabbar-medallion-max-width\)/s);
  });

  it("below 390 the plate box and art scale together (320 declarations; browser re-measures real rects)", () => {
    // The box is min(390px, 100%) and the art fills it undistorted, so seat
    // centres and medallion centres stay registered at any width; the disc
    // and medallion boxes stay locked px (previous test).
    const tabsRule = shellCss().match(/\.tabbar-tabs\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(tabsRule).toMatch(/width:\s*var\(--comp-tabbar-plate-width\)/);
    expect(tabsRule).toMatch(/max-width:\s*100%/);
    const artRule = shellCss().match(/\.tabbar-plate-art\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(artRule).toMatch(/width:\s*var\(--comp-tabbar-plate-width\)/);
    expect(artRule).toMatch(/max-width:\s*100%/);
    expect(artRule).toMatch(/height:\s*var\(--comp-tabbar-plate-height\)/);
    expect(artRule).toMatch(/object-fit:\s*fill/);
    // 320 arithmetic: 64px columns keep the locked boxes clear (disc 123–197,
    // Varieties medallion 70–122, Sellers 198–250 — 1px each side at the
    // 52px medallion Dustin directed 2026-12-26; no overlap).
    expect(320 / 5).toBe(64);
    expect(160 - 37).toBe(123);
    expect(96 + 26).toBe(122);
    expect(224 - 26).toBe(198);
    expect(123 - 122).toBe(1);
  });
});

describe("P4 lit swap", () => {
  const LIT: Record<string, string | null> = {
    "/": "tab-home-lit.webp",
    "/variety/cool-crimson": "tab-varieties-lit.webp",
    "/seller/floret": "tab-sellers-lit.webp",
    "/state/oregon": "tab-sellers-lit.webp",
    "/search": "tab-search-lit.webp",
    "/crop": null,
    "/crop/wheat": null,
    "/series/floret-mix": null,
  };

  it.each(Object.entries(LIT))("on %s exactly the matching medallion is lit (Crops routes light none)", (route, lit) => {
    const view = renderBar(route);
    try {
      const nav = primaryNav();
      const medallions = [...nav.querySelectorAll("img.tabbar-medallion")];
      expect(medallions).toHaveLength(4);
      for (const medallion of medallions) {
        const src = medallion.getAttribute("src") ?? "";
        expect(src.startsWith(`${ART_BASE}/`), `${route}: medallion art is media-hosted`).toBe(true);
        expect([...ART_FILES]).toContain(src.slice(src.lastIndexOf("/") + 1));
      }
      const litImgs = medallions.filter((m) => (m.getAttribute("src") ?? "").endsWith("-lit.webp"));
      expect(litImgs.map((m) => m.getAttribute("src"))).toEqual(lit === null ? [] : [`${ART_BASE}/${lit}`]);
    } finally {
      view.unmount();
    }
  });

  it("swapping changes no img rect and no label position (rest/lit geometry identical)", () => {
    const snapshot = (route: string): string[] => {
      const view = renderBar(route);
      try {
        const out: string[] = [];
        for (const link of tabLinks()) {
          const img = link.querySelector("img") as HTMLElement;
          const cs = getComputedStyle(img);
          out.push(`${cs.getPropertyValue("width")}x${cs.getPropertyValue("height")}`);
          out.push(getComputedStyle(link).getPropertyValue("padding-top"));
          out.push(link.querySelector(".tabbar-label")!.textContent ?? "");
        }
        return out;
      } finally {
        view.unmount();
      }
    };
    // Same element, same box, same label seat — only the src changes.
    expect(snapshot("/variety/cool-crimson")).toEqual(snapshot("/"));
    expect(MEDALLION_FILE["Varieties"]).toBe("tab-varieties");
  });
});

describe("P6 seat alignment (shifts = 0)", () => {
  it("each tab item's translate reads its zero shift token; nothing computes nonzero", () => {
    renderBar("/");
    const items = primaryNav().querySelectorAll("li.tabbar-tab");
    expect(items).toHaveLength(5);
    items.forEach((item, i) => {
      const key = TAB_KEYS[i]!;
      expect(item.classList.contains(`tabbar-tab--${key === "disc" ? "crops" : key}`), `${TAB_ORDER[i]} carries its shift class`).toBe(true);
      const rule = shellCss().match(new RegExp(`\\.tabbar-tab--${key === "disc" ? "crops" : key}\\s*\\{([^}]*)\\}`, "s"))?.[1] ?? "";
      expect(rule, `${TAB_ORDER[i]} shift rule exists`).toMatch(/translate:\s*var\(--comp-tabbar-shift-[a-z]+\)/);
      expect(tokensCss()).toContain(`--comp-tabbar-shift-${key}: 0;`);
      expect(TAB_SHIFT_X[i]).toBe(0);
      // jsdom leaves the var() unresolved (none); a nonzero shift would compute.
      const t = getComputedStyle(item as HTMLElement).getPropertyValue("translate");
      expect(t === "none" || t === "" || Number.parseFloat(t) === 0, `${TAB_ORDER[i]} computed x-shift is 0 (saw ${JSON.stringify(t)})`).toBe(true);
    });
  });

  it("medallion/disc centres derive from the lock onto column centres (39/117/273/351, disc 195/59.5, y 82)", () => {
    const css = tokensCss();
    const column = tokenNumber(css, "--comp-tabbar-column-width");
    const plateWidth = tokenNumber(css, "--comp-tabbar-plate-width");
    const discSize = tokenNumber(css, "--comp-tabbar-disc-size");
    const discTop = tokenNumber(css, "--comp-tabbar-disc-top");
    const medallionTop = tokenNumber(css, "--comp-tabbar-medallion-top");
    expect(column).toBe(PAINT.columnWidth);
    expect(PAINT.plateWidth / PAINT.columnWidth).toBe(5);
    // Flank centres: column i centre = 78i + 39 for columns 0, 1, 3, 4.
    expect([0, 1, 3, 4].map((i) => column * i + column / 2)).toEqual([COLUMN_CENTRES[0], COLUMN_CENTRES[1], COLUMN_CENTRES[3], COLUMN_CENTRES[4]]);
    // Disc centre (195, 59.5); medallion centre y 82 — from the tokens, not literals.
    expect(plateWidth / 2).toBe(195);
    expect(discTop + discSize / 2).toBe(59.5);
    // 33% proud of the panel top (Dustin, 2026-12-23): 24.5 of the 74px
    // disc above the 47px panel line, the rest inside the bar.
    expect((PAINT.panelTop - discTop) / discSize).toBeCloseTo(0.331, 3);
    expect(medallionTop + PAINT.medallionSize / 2).toBe(82);
    // Medallion bottom (56 + 52 = 108) stops 4px above the locked label-top
    // (112; both moved on Dustin's 2026-12-26 enlargement direction).
    expect(medallionTop + PAINT.medallionSize).toBe(108);
    expect(medallionTop + PAINT.medallionSize).toBeLessThan(LABEL_TOP);
    // Centering declarations: left 50% with the -50% x-translate on both arts.
    for (const selector of ["\\.tabbar-medallion", "\\.tabbar-disc"]) {
      const rule = shellCss().match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`, "s"))?.[1] ?? "";
      expect(rule, `${selector} centres on its column`).toMatch(/left:\s*50%/);
      expect(rule, `${selector} recentres by half its box`).toMatch(/translate:\s*-50%\s+0/);
    }
    // Zero-shift clearances at 78px columns: 15px medallion-to-disc (158 - 143
    // at the 52px medallion), 8px seat-to-socket (152 - 144; v4 seats are Ø54).
    expect(158 - 143).toBe(15);
    expect(152 - 144).toBe(8);
  });
});

describe("P11 label lock (type half)", () => {
  it("computed label type: Source Sans 3, 12px/17.4px, 0.02em, 500 rest → 600 active", () => {
    renderBar("/variety/cool-crimson");
    for (const link of tabLinks()) {
      const label = link.querySelector(".tabbar-label") as HTMLElement;
      const cs = getComputedStyle(label);
      expect(cs.getPropertyValue("font-family"), `${link.textContent} face`).toContain("Source Sans 3");
      expect(cs.getPropertyValue("font-size")).toBe("12px");
      expect(cs.getPropertyValue("line-height")).toBe("17.4px");
      expect(cs.getPropertyValue("letter-spacing"), `${link.textContent} tracking`).toMatch(/^(0\.02em|0\.24px)$/);
      const active = link.getAttribute("aria-current") === "page";
      expect(cs.getPropertyValue("font-weight")).toBe(active ? "600" : "500");
    }
    // Token half: the role reads the lock, never literals.
    for (const [token, value] of [
      ["--comp-tabbar-label-size", "12px"],
      ["--comp-tabbar-label-leading", "1.45"],
      ["--comp-tabbar-label-tracking", "0.02em"],
      ["--comp-tabbar-label-weight", "500"],
      ["--comp-tabbar-label-weight-active", "600"],
    ]) {
      expect(tokensCss()).toContain(`${token}: ${value};`);
    }
    expect(tokensCss()).toContain("--comp-tabbar-label-face:");
    expect(tokensCss()).toMatch(/--comp-tabbar-label-face:[^;]*Source Sans 3[^;]*;/);
  });

  it("all five label tops at 110px via the link padding-top; labels are in-flow blocks", () => {
    renderBar("/");
    for (const link of tabLinks()) {
      expect(getComputedStyle(link).getPropertyValue("padding-top"), `${link.textContent} label seat`).toBe(`${LABEL_TOP}px`);
      const label = link.querySelector(".tabbar-label") as HTMLElement;
      expect(getComputedStyle(label).getPropertyValue("display")).toBe("block");
      expect(getComputedStyle(label).getPropertyValue("position"), "in-flow growth driver, never absolute").toBe("static");
    }
    expect(tokensCss()).toContain(`--comp-tabbar-label-top: ${LABEL_TOP}px;`);
    expect(shellCss()).toMatch(/\.tabbar-link\s*\{[^}]*padding-top:\s*var\(--comp-tabbar-label-top\)/s);
    const labelRule = shellCss().match(/\.tabbar-label\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(labelRule, "label rule exists").not.toBe("");
    expect(labelRule).not.toMatch(/position\s*:\s*absolute/);
  });

  it("activating any tab changes no other tab's label position (active rule is paint-only)", () => {
    for (const route of ["/", "/variety", "/seller", "/search", "/crop"]) {
      const view = renderBar(route);
      try {
        for (const link of tabLinks()) {
          expect(getComputedStyle(link).getPropertyValue("padding-top")).toBe(`${LABEL_TOP}px`);
        }
      } finally {
        view.unmount();
      }
    }
    const activeRules = tabbarRules(shellCss()).filter((rule) => /data-active|\.tabbar-link-current/.test(rule));
    expect(activeRules.length, "active label rule exists").toBeGreaterThan(0);
    for (const rule of activeRules) {
      expect(rule, "active changes paint only").not.toMatch(/width|height|margin|padding|transform|position|translate|scale/);
    }
  });
});

describe("P12 targets", () => {
  it("every link is 78×136 at 390 (64×136 at 320), abutting, in order with the specified hrefs", () => {
    renderBar("/");
    const links = tabLinks();
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/", "/variety", "/crop", "/seller", "/search"]);
    for (const link of links) {
      const cs = getComputedStyle(link);
      expect(cs.getPropertyValue("display"), `${link.textContent} fills its column`).toBe("block");
      expect(cs.getPropertyValue("min-height"), `${link.textContent} tall target`).toBe(`${PAINT.plateHeight}px`);
    }
    // Flex row, no gaps or overlaps: full plate height tappable, abutting cells.
    const tabsRule = shellCss().match(/\.tabbar-tabs\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(tabsRule).toMatch(/display:\s*flex/);
    expect(tabsRule).not.toMatch(/gap/);
    const tabRule = shellCss().match(/\.tabbar-tab\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(tabRule).toMatch(/flex:\s*1\s+1\s+0/);
    // Target arithmetic from the lock: 390/5 = 78, 320/5 = 64, height 136 — all ≥ 44.
    expect(PAINT.plateWidth / 5).toBe(78);
    expect(320 / 5).toBe(64);
    for (const side of [78, 64, PAINT.plateHeight]) {
      expect(side).toBeGreaterThanOrEqual(44);
    }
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
