// @vitest-environment jsdom
/**
 * Painted-construction color + state + token gates: P3 (no CSS-drawn bar),
 * P5 (glow discipline), P7's CSS half (press scale + flourish keyframes),
 * P10 (forced colors, both states), P11's color half (label lock + Ada's
 * floor), the re-derived hide travel (136 + 40 = 176), Bar B fixed art, and
 * the lock-mirroring token aliases. Retired with PR #139's construction:
 * R4 (static halo — replaced by P5), R5 (tint-well press — replaced by P7),
 * A4b (CSS ring), A5-V1/A6-V1 (CSS panel pair — replaced by P3/P10), AH6's
 * bar-side line-strong rule (the panel line is now the locked panel-line
 * token, asserted under P9). Uses the repo's shared contrast math and token
 * resolvers (cf. tests/unit/contrast.test.ts).
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { contrastRatio } from "../../src/design-system/contrast.js";
import { compAliases, compValue, sysValue } from "../../src/design-system/tokens.js";
import {
  APP_ROOT,
  HIDE_TRANSLATE,
  PAINT,
  forcedColorsBlocks,
  hideTravelResolves,
  loadGateStyles,
  primaryNav,
  readAppFile,
  renderBar,
  shellCss,
  tabLinks,
  tabbarRules,
  tokensCss,
} from "./tabbar-gate-helpers";

beforeAll(() => {
  loadGateStyles();
});

const PAPER_1 = "#f7f1de";
const PAPER_DEEP = "#F0E5CB";
const SAGE_INK = "#4e5d47";
const DEEP = "#23362b";

/** jsdom/cssstyle serializes an unset box-shadow as "currentcolor none". */
const UNSET_SHADOW = ["", "none", "currentcolor none"];

/** The `@{name}` block in a stylesheet (brace-balanced, for @keyframes). */
function atBlock(css: string, name: string): string {
  const pattern = new RegExp(`@keyframes\\s+${name}\\s*\\{`, "g");
  const match = pattern.exec(css);
  if (!match) return "";
  const open = match.index + match[0].length - 1;
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth += 1;
    else if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(open, i + 1);
    }
  }
  return "";
}

interface LockEntry {
  $value: string;
}

interface TabbarLock {
  comp: { tabbar: Record<string, LockEntry> };
  tabbar: { lock: Record<string, LockEntry> };
}

function readLock(): TabbarLock {
  return JSON.parse(readFileSync(`${APP_ROOT}/src/design-system/tabbar.lock.json`, "utf8")) as TabbarLock;
}

/** Lock `{sys.color.x}` refs become the CSS `var(--sys-color-x)` form. */
function lockCss(value: string): string {
  return value.replace(/\{([\w.-]+)\}/g, (_, ref: string) => `var(--${ref.replace(/\./g, "-")})`);
}

describe("P3 no CSS-drawn bar", () => {
  it("the nav paints nothing: transparent background, no top border", () => {
    renderBar("/");
    const cs = getComputedStyle(primaryNav());
    expect(cs.getPropertyValue("background-color")).toBe("rgba(0, 0, 0, 0)");
    expect(["", "0px"], "no top border (saw border-top-width)").toContain(cs.getPropertyValue("border-top-width"));
    const navRule = shellCss().match(/\.tabbar\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(navRule).not.toMatch(/background\s*:/);
    expect(navRule).not.toMatch(/border(-top)?\s*:/);
  });

  it("disc, medallions, and every wrapper carry no border, shadow, background, or radius", () => {
    renderBar("/");
    const nav = primaryNav();
    for (const img of [nav.querySelector("img.tabbar-disc")!, ...nav.querySelectorAll("img.tabbar-medallion")]) {
      const cs = getComputedStyle(img as HTMLElement);
      expect(cs.getPropertyValue("background-color")).toBe("rgba(0, 0, 0, 0)");
      expect(UNSET_SHADOW, "no shadow on art").toContain(cs.getPropertyValue("box-shadow"));
      expect(["", "0px"], "no border on art").toContain(cs.getPropertyValue("border-top-width"));
    }
    // Stylesheet half: the ONLY background/border in bar rules is the §8.4
    // continuation panel (::after), and no bar rule rounds anything.
    for (const rule of tabbarRules(shellCss())) {
      const selector = rule.slice(0, rule.indexOf("{"));
      if (selector.includes("::after")) continue;
      const body = rule.slice(rule.indexOf("{"));
      expect(body, `no painted panel substitute in ${selector.trim()}`).not.toMatch(/background\s*:/);
      expect(body, `no ring substitute in ${selector.trim()}`).not.toMatch(/border(-top|-radius)?\s*:/);
      expect(body, `no shadow substitute in ${selector.trim()}`).not.toMatch(/box-shadow\s*:/);
      expect(body, `no radius construction in ${selector.trim()}`).not.toMatch(/border-radius\s*:/);
    }
    const barSources = [tabbarRules(shellCss()).join("\n"), readAppFile("src/components/TabBar.tsx")];
    for (const source of barSources) {
      expect(source).not.toMatch(/border-radius:\s*(999px|50%)/);
      expect(source).not.toContain("#F8F1E1");
    }
  });

  it("no inline SVG icons beyond the decorative stitch, and no stem-rule element or class in the component or DOM", () => {
    const component = readAppFile("src/components/TabBar.tsx");
    // The one permitted svg is the decorative stitch layer: aria-hidden, in
    // the plate's own 1170×408 coordinate system, carrying the three stitch
    // paths (single continuous offset rows, STITCH-SPEC v11) and no icon
    // geometry. Any other inline svg fails.
    expect(component.match(/<svg/g), "exactly one inline svg in the component: the stitch").toHaveLength(1);
    expect(component).toContain('viewBox="0 0 1170 408"');
    expect(component).toContain('preserveAspectRatio="none"');
    expect(component).not.toMatch(/from ["']\.\/icons["']/);
    expect(component.toLowerCase()).not.toContain("stem");
    expect(shellCss()).not.toMatch(/\.tabbar-stem/);
    renderBar("/variety");
    const nav = primaryNav();
    const svgs = nav.querySelectorAll("svg");
    expect(svgs, "exactly one svg in the DOM: the stitch layer").toHaveLength(1);
    expect(svgs[0]!.getAttribute("aria-hidden")).toBe("true");
    expect(svgs[0]!.querySelectorAll("path"), "the stitch carries its three paths").toHaveLength(3);
    expect(nav.querySelector(".tabbar-tabs svg"), "no svg inside the tab buttons").toBeNull();
    expect(nav.querySelector("[class*='stem' i]")).toBeNull();
  });
});

describe("P5 glow discipline", () => {
  it.each(["/crop", "/crop/wheat", "/series", "/series/floret-mix"])("the disc glows on %s (data-glow + the lock's drop-shadow)", (route) => {
    renderBar(route);
    const disc = primaryNav().querySelector("img.tabbar-disc") as HTMLElement;
    expect(disc.getAttribute("data-glow")).toBe("true");
    const filter = getComputedStyle(disc).getPropertyValue("filter");
    expect(filter, "glow is a filter, not a shadow").not.toBe("none");
    expect(filter).toContain("9px");
    expect(filter).toMatch(/7d621c|125|0\.49/i);
    expect(shellCss()).toMatch(/\.tabbar-disc\[data-glow\][^{]*\{[^}]*filter:\s*var\(--comp-tabbar-disc-glow\)/s);
  });

  // Exhibition polish (Dustin, 2026-12-27: "polish this up to exhibition
  // quality", nothing flat): the disc and medallions now rest on soft cast
  // shadows, and the ACTIVE flank medallion carries a lamplight halo. The
  // glow flag itself stays Crops-only; depth is paint, never geometry.
  it.each(["/", "/variety/cool-crimson", "/seller/floret", "/state/oregon", "/search"])("the disc rests unglowed but shadowed on %s", (route) => {
    renderBar(route);
    const disc = primaryNav().querySelector("img.tabbar-disc") as HTMLElement;
    expect(disc.hasAttribute("data-glow"), "no glow flag at rest").toBe(false);
    const cs = getComputedStyle(disc);
    expect(cs.getPropertyValue("filter"), "cast shadow at rest").toContain("drop-shadow");
    expect(UNSET_SHADOW, "no box-shadow at rest").toContain(cs.getPropertyValue("box-shadow"));
  });

  it("medallions rest shadowed, the active one haloed; no element in the bar ever has a box-shadow", () => {
    for (const route of ["/", "/variety", "/crop", "/seller", "/search"]) {
      const view = renderBar(route);
      try {
        for (const medallion of primaryNav().querySelectorAll("img.tabbar-medallion")) {
          expect((medallion as HTMLElement).hasAttribute("data-glow")).toBe(false);
          expect(getComputedStyle(medallion as HTMLElement).getPropertyValue("filter")).toContain("drop-shadow");
        }
      } finally {
        view.unmount();
      }
    }
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "no box-shadow anywhere in the bar").not.toMatch(/box-shadow\s*:/);
    }
    expect(atBlock(shellCss(), "seeds-flourish"), "the flourish carries no shadow either").not.toMatch(/box-shadow|filter/);
  });
});

describe("P7 press (CSS half)", () => {
  it("every link presses to scale 0.92 on the house curve; the box never moves", () => {
    const pressedRule = shellCss().match(/\.tabbar-link:active\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(pressedRule, "link :active rule exists").not.toBe("");
    expect(pressedRule).toMatch(/scale:\s*var\(--comp-tabbar-press-scale\)/);
    expect(tokensCss()).toContain("--comp-tabbar-press-scale: 0.92;");
    expect(tokensCss()).toContain("--comp-tabbar-press-duration: 150ms;");
    expect(tokensCss()).toContain("--comp-tabbar-press-ease: cubic-bezier(0.22, 0.9, 0.3, 1);");
    const linkRule = shellCss().match(/\.tabbar-link\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(linkRule).toMatch(/transition:\s*scale\s+var\(--comp-tabbar-press-duration\)\s+var\(--comp-tabbar-press-ease\)/);
    for (const rule of tabbarRules(shellCss())) {
      if (/:(active|hover|focus)|data-active/.test(rule)) {
        expect(rule, "state rules never resize, move, or tint a well").not.toMatch(/transform\s*:|width\s*:|height\s*:|background\s*:/);
      }
    }
  });

  it("seeds-flourish spins standalone rotate/scale (198° + 1.08 at 55%, 360° at 100%), never transform", () => {
    const frames = atBlock(shellCss(), "seeds-flourish");
    expect(frames, "@keyframes seeds-flourish exists").not.toBe("");
    expect(frames).toMatch(/0%\s*\{[^}]*rotate:\s*0deg[^}]*scale:\s*1[^}]*\}/);
    expect(frames).toMatch(/55%\s*\{[^}]*rotate:\s*198deg[^}]*scale:\s*var\(--comp-tabbar-flourish-swell\)[^}]*\}/);
    expect(frames).toMatch(/100%\s*\{[^}]*rotate:\s*360deg[^}]*scale:\s*1[^}]*\}/);
    expect(frames, "the hidden-state transform never fights the flourish").not.toContain("transform");
    expect(tokensCss()).toContain("--comp-tabbar-flourish-duration: 780ms;");
    expect(tokensCss()).toContain("--comp-tabbar-flourish-ease: cubic-bezier(0.25, 0.7, 0.3, 1);");
    expect(tokensCss()).toContain("--comp-tabbar-flourish-swell: 1.08;");
    expect(shellCss()).toMatch(
      /\.tabbar-disc\[data-flourish="true"\][^{]*\{[^}]*animation:\s*seeds-flourish\s+var\(--comp-tabbar-flourish-duration\)\s+var\(--comp-tabbar-flourish-ease\)/s,
    );
  });

  it("reduced motion collapses the press/flourish animation (CSS branch)", () => {
    expect(shellCss()).toMatch(/prefers-reduced-motion[\s\S]{0,400}?transition-duration:\s*0\.01ms/);
    expect(shellCss()).toMatch(/prefers-reduced-motion[\s\S]{0,400}?animation-duration:\s*0\.01ms/);
  });
});

describe("P10 forced colors, both states", () => {
  it("shown: real-text labels, Highlight 3px ring, glow gone, no adjustment exemptions", () => {
    const forcedBlock = forcedColorsBlocks(shellCss()).join("\n");
    expect(forcedBlock, "forced-colors block carries bar rules").toContain(".tabbar");
    expect(forcedBlock, "the glow is removed").toMatch(/tabbar-disc\[data-glow\][\s\S]{0,200}?filter:\s*none/);
    expect(forcedBlock, "focus keeps its 3px geometry on Highlight").toMatch(/tabbar-link:focus-visible[\s\S]{0,200}?Highlight/);
    expect(forcedBlock).toMatch(/3px[^;]*Highlight|Highlight[^;]*3px/);
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "no forced-color-adjust:none anywhere bar-side").not.toContain("forced-color-adjust");
    }
    expect(tabbarRules(forcedBlock).join("\n")).not.toContain("forced-color-adjust");
    // Labels are real text, so the system palette renders them at full legibility.
    renderBar("/crop");
    const labels = [...primaryNav().querySelectorAll(".tabbar-label")];
    expect(labels.map((el) => el.textContent)).toEqual(["Home", "Varieties", "Crops", "Sellers", "Search"]);
  });

  it("hidden: the same geometric travel paints no remnant (no paint path in the block)", () => {
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
    // Scope to the bar's own forced-colors rules (the paper-grain body rule
    // is out of scope and legitimately hides itself).
    const forcedBar = tabbarRules(forcedColorsBlocks(shellCss()).join("\n")).join("\n");
    expect(forcedBar, "forced-colors block carries bar rules").toContain(".tabbar");
    expect(forcedBar, "no display/visibility/opacity path in forced colors").not.toMatch(/display\s*:|visibility\s*:|opacity\s*:/);
  });
});

describe("P11 label lock (color half)", () => {
  it("rest labels ride sage-ink, active deep — weight steps with color, never color alone", () => {
    expect(compValue("comp.tabbar.label.inactive")).toBe(SAGE_INK);
    expect(compValue("comp.tabbar.label.active")).toBe(DEEP);
    expect(sysValue("sys.color.text-muted")).toBe(SAGE_INK);
    expect(sysValue("sys.color.text-strong")).toBe(DEEP);
    renderBar("/variety");
    const links = tabLinks();
    const active = links.filter((a) => a.getAttribute("aria-current") === "page");
    expect(active).toHaveLength(1);
    expect(getComputedStyle(active[0]!.querySelector(".tabbar-label")!).getPropertyValue("color")).toBe("rgb(35, 54, 43)");
    for (const link of links.filter((a) => a.getAttribute("aria-current") !== "page")) {
      const label = link.querySelector(".tabbar-label") as HTMLElement;
      expect(getComputedStyle(label).getPropertyValue("color")).toBe("rgb(78, 93, 71)");
      // Grayscale survival: the inactive/active step is weight AND color.
      expect(getComputedStyle(label).getPropertyValue("font-weight")).toBe("500");
    }
    expect(getComputedStyle(active[0]!.querySelector(".tabbar-label")!).getPropertyValue("font-weight")).toBe("600");
  });

  it("Ada's floor: both pairs pass 4.5:1 on paper-1 and on paper-deep, unrounded values recorded", () => {
    expect(contrastRatio(SAGE_INK, PAPER_1).toFixed(4)).toBe("6.2374");
    expect(contrastRatio(SAGE_INK, PAPER_DEEP).toFixed(4)).toBe("5.6280");
    expect(contrastRatio(DEEP, PAPER_1).toFixed(4)).toBe("11.3779");
    expect(contrastRatio(DEEP, PAPER_DEEP).toFixed(4)).toBe("10.2662");
    for (const [fg, bg] of [[SAGE_INK, PAPER_1], [SAGE_INK, PAPER_DEEP], [DEEP, PAPER_1], [DEEP, PAPER_DEEP]] as const) {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
    // Rendered ground: the continuation panel is paper-1, the painting's tone.
    expect(compValue("comp.tabbar.panel")).toBe(PAPER_1);
  });
});

describe("hide travel (re-derived: 136 + 40 = 176)", () => {
  it("travels border-box + 40px on one shared nav transform (176px+S at Bar A)", () => {
    // 136 plate + S + 40 = 176 + S: the hump lives inside the box, so the
    // percentage absorbs the whole assembly with no painted remnant.
    expect(PAINT.plateHeight + 40).toBe(176);
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
    expect(HIDE_TRANSLATE).toBe("translateY(calc(100% + 40px))");
    // One shared transform: no descendant counter-moves, mid-transit included.
    for (const rule of tabbarRules(shellCss())) {
      const selector = rule.slice(0, rule.indexOf("{"));
      if (/\.tabbar\[data-tabbar-hidden/.test(selector)) continue;
      expect(rule, `no transit travel on ${selector.trim()}`).not.toContain("calc(100% + 40px)");
    }
  });
});

describe("Bar B fixed art", () => {
  it("holds disc/medallion/plate boxes px-locked under text growth (nothing scales with text)", () => {
    for (const [token, px] of [
      ["--comp-tabbar-disc-size", PAINT.discSize],
      ["--comp-tabbar-disc-top", PAINT.discTop],
      ["--comp-tabbar-medallion-size", PAINT.medallionSize],
      ["--comp-tabbar-medallion-top", PAINT.medallionTop],
      ["--comp-tabbar-plate-width", PAINT.plateWidth],
      ["--comp-tabbar-plate-height", PAINT.plateHeight],
    ] as const) {
      expect(tokensCss()).toContain(`${token}: ${px}px;`);
    }
    for (const rule of tabbarRules(shellCss())) {
      const selector = rule.slice(0, rule.indexOf("{"));
      if (!/tabbar-(disc|medallion|plate-art)/.test(selector)) continue;
      const body = rule.slice(rule.indexOf("{"));
      // Width/height read px tokens; the only % is the 50% centering left
      // (max-width is the none exemption, not a size — lookbehind skips it).
      for (const decl of [...body.matchAll(/(?<![\w-])(width|height)\s*:\s*([^;]+);/g)]) {
        expect(decl[2], `${selector.trim()} ${decl[1]} is token-locked`).toMatch(/var\(--comp-tabbar-[\w-]+\)/);
        expect(decl[2]).not.toMatch(/[0-9.]+(em|rem|%|ch|ex|lh)/);
      }
      expect(body).not.toMatch(/[0-9.]+(em|rem|ch|ex|lh|cqw)/);
    }
  });
});

describe("painted tokens mirror the lock", () => {
  // Spec §9: lock entry → comp alias. Every value LOCKED; the build consumes
  // tokens, never loose values.
  const MAP: Array<[group: "lock" | "comp", key: string, alias: string]> = [
    ["lock", "plate-width", "comp.tabbar.plate.width"],
    ["lock", "plate-height", "comp.tabbar.plate.height"],
    ["lock", "panel-top", "comp.tabbar.panel.top"],
    ["lock", "disc-size", "comp.tabbar.disc.size"],
    ["lock", "disc-top", "comp.tabbar.disc.top"],
    ["lock", "medallion-size", "comp.tabbar.medallion.size"],
    ["lock", "medallion-top", "comp.tabbar.medallion.top"],
    ["lock", "label-top", "comp.tabbar.label.top"],
    ["lock", "column-width", "comp.tabbar.column.width"],
    ["lock", "shift-home", "comp.tabbar.shift.home"],
    ["lock", "shift-varieties", "comp.tabbar.shift.varieties"],
    ["lock", "shift-disc", "comp.tabbar.shift.disc"],
    ["lock", "shift-sellers", "comp.tabbar.shift.sellers"],
    ["lock", "shift-search", "comp.tabbar.shift.search"],
    ["lock", "press-scale", "comp.tabbar.press.scale"],
    ["lock", "press-duration", "comp.tabbar.press.duration"],
    ["lock", "press-ease", "comp.tabbar.press.ease"],
    ["lock", "flourish-duration", "comp.tabbar.flourish.duration"],
    ["lock", "flourish-ease", "comp.tabbar.flourish.ease"],
    ["lock", "flourish-swell", "comp.tabbar.flourish.swell"],
    ["comp", "label-inactive", "comp.tabbar.label.inactive"],
    ["comp", "label-active", "comp.tabbar.label.active"],
    ["comp", "label-face", "comp.tabbar.label.face"],
    ["comp", "label-size", "comp.tabbar.label.size"],
    ["comp", "label-leading", "comp.tabbar.label.leading"],
    ["comp", "label-tracking", "comp.tabbar.label.tracking"],
    ["comp", "label-weight", "comp.tabbar.label.weight"],
    ["comp", "label-weight-active", "comp.tabbar.label.weight.active"],
    ["comp", "disc-glow", "comp.tabbar.disc.glow"],
    ["comp", "panel", "comp.tabbar.panel"],
    ["comp", "panel-line", "comp.tabbar.panel.line"],
    ["comp", "disc-max-width", "comp.tabbar.disc.max.width"],
    ["comp", "medallion-max-width", "comp.tabbar.medallion.max.width"],
  ];

  it("the app carries the lock byte-identical as the component's governing record", () => {
    const appLock = readFileSync(`${APP_ROOT}/src/design-system/tabbar.lock.json`, "utf8");
    const specLock = readFileSync(`${APP_ROOT}/../tab-bar-redesign-painted/tabbar.lock.json`, "utf8");
    expect(appLock).toBe(specLock);
  });

  it("every §9 alias resolves to its lock value, symbolic over sys where the lock binds sys", () => {
    const lock = readLock();
    const css = tokensCss();
    for (const [group, key, alias] of MAP) {
      const entry = group === "lock" ? lock.tabbar.lock[key] : lock.comp.tabbar[key];
      expect(entry, `lock entry ${group}.${key} exists`).toBeDefined();
      const cssVar = `--${alias.replace(/\./g, "-")}`;
      const bareRef = /^\{([\w.-]+)\}$/.exec(entry!.$value)?.[1];
      if (bareRef) {
        // The lock binds a sys token: comp stays symbolic, resolving to it.
        expect(compValue(alias), `${alias} resolves to ${bareRef}`).toBe(sysValue(bareRef));
        expect(css, `${cssVar} stays symbolic`).toContain(`${cssVar}: var(--${bareRef.replace(/\./g, "-")})`);
      } else {
        const expected = lockCss(entry!.$value);
        expect(compValue(alias), `${alias} carries the lock value`).toBe(expected);
        expect(css, `${cssVar} generated`).toContain(`${cssVar}: ${expected};`);
      }
    }
  });
});

describe("retired bar tokens + retained aliases", () => {
  it("retires the PR #139 bar tokens from the bar's use (background/border/text/active-text)", () => {
    for (const alias of ["comp.tabbar.background", "comp.tabbar.border", "comp.tabbar.text", "comp.tabbar.active-text"]) {
      expect(compAliases(), `${alias} retired`).not.toContain(alias);
      expect(tokensCss(), `--${alias.replace(/\./g, "-")} retired`).not.toContain(`--${alias.replace(/\./g, "-")}:`);
    }
    for (const rule of tabbarRules(shellCss())) {
      expect(rule, "no retired token in bar rules").not.toMatch(/--comp-tabbar-(background|border|text|active-text)\b/);
    }
    expect(() => compValue("comp.tabbar.background")).toThrow();
  });

  it("keeps the admin tab dot on its petal token (out of the bar's scope)", () => {
    expect(compAliases()).toContain("comp.tabbar.dot");
    expect(compValue("comp.tabbar.dot")).toBe(sysValue("sys.color.petal"));
    expect(tokensCss()).toContain("--comp-tabbar-dot:");
  });

  it("retains tabbar.hide.translate + tabbar.motion.hide/show in comp with generated CSS", () => {
    expect(compAliases()).toContain("comp.tabbar.hide.translate");
    expect(compValue("comp.tabbar.hide.translate")).toBe("translateY(calc(100% + 40px))");
    expect(compAliases()).toContain("comp.tabbar.motion.hide");
    expect(compAliases()).toContain("comp.tabbar.motion.show");
    expect(compValue("comp.tabbar.motion.hide")).toMatch(/180ms\s*cubic-bezier\(0\.4,\s*0,\s*1,\s*1\)/);
    expect(compValue("comp.tabbar.motion.show")).toMatch(/220ms\s*cubic-bezier\(0,\s*0,\s*0\.2,\s*1\)/);
    expect(tokensCss()).toContain("--comp-tabbar-hide-translate:");
    expect(tokensCss()).toContain("--comp-tabbar-motion-hide:");
    expect(tokensCss()).toContain("--comp-tabbar-motion-show:");
  });
});
