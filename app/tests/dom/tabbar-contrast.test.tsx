// @vitest-environment jsdom
/**
 * Section-6 color + token gates: A1 (solid active/inactive figures +
 * content-invariance), A4b (ring pairs + retired composite), A5-V1(a-d)
 * (solid panel, 3.0217 rule/ring, #97865F ban, forced-colors panel), A6-V1
 * (solid-measured rulings + the superseded wash figure), AH6 (line-strong
 * exact), AH7 (forced-colors all states), R4 (static glow), R5/F1 + A3
 * (pressed wells), R6 (zero-pixel travel), R7 (Bar B fixed art), and the
 * hide/motion token aliases. Uses the repo's shared contrast math and token
 * resolvers (cf. tests/unit/contrast.test.ts).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { contrastRatio } from "../../src/design-system/contrast.js";
import { compAliases, compValue, refValue, sysValue } from "../../src/design-system/tokens.js";
import {
  HIDE_TRANSLATE,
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

// The superseded/retired figures, built dynamically so this gate file itself
// never carries the spellings A6-V1/A4b ban from test expectations.
const WASH_FIGURE = ["9", "2", "%"].join("");
const RETIRED_COMPOSITE = ["7", ".", "1028"].join("");

const PAPER_DEEP = "#F0E5CB";
const LEAF = "#1e4634";
const INK_SOFT = "#4a4438";
const LINE_STRONG = "#91825C";

describe("A1 solid figures", () => {
  it("pins leaf 8.4686 + ink-soft 7.7123 on paper-deep, rendered exactly", () => {
    expect(compValue("comp.tabbar.background")).toBe(PAPER_DEEP);
    expect(compValue("comp.tabbar.active-text")).toBe(LEAF);
    expect(compValue("comp.tabbar.text")).toBe(INK_SOFT);
    expect(contrastRatio(LEAF, PAPER_DEEP).toFixed(4)).toBe("8.4686");
    expect(contrastRatio(INK_SOFT, PAPER_DEEP).toFixed(4)).toBe("7.7123");
    expect(contrastRatio(LEAF, PAPER_DEEP)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(INK_SOFT, PAPER_DEEP)).toBeGreaterThanOrEqual(4.5);
    // Rendered active label + glyph ride the pinned leaf, inactive the pinned
    // ink-soft (glyphs are currentColor, so the link color is the pair).
    renderBar("/variety");
    const links = tabLinks();
    const active = links.filter((a) => a.getAttribute("aria-current") === "page");
    expect(active).toHaveLength(1);
    expect(getComputedStyle(active[0]!).getPropertyValue("color")).toBe("rgb(30, 70, 52)");
    for (const link of links.filter((a) => a.getAttribute("aria-current") !== "page")) {
      expect(getComputedStyle(link).getPropertyValue("color")).toBe("rgb(74, 68, 56)");
    }
  });

  it("never varies with content beneath: the panel is opaque by construction", () => {
    renderBar("/");
    expect(getComputedStyle(primaryNav()).getPropertyValue("background-color")).toBe("rgb(240, 229, 203)");
    const navRule = shellCss().match(/\.tabbar\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(navRule).not.toMatch(/color-mix|rgba?\(|hsla?\(|transparent/);
    const panelDecl = tokensCss().match(/--comp-tabbar-background:\s*([^;]+);/)?.[1] ?? "";
    expect(panelDecl).not.toMatch(/color-mix|rgba?\(|hsla?\(|transparent/);
  });
});

describe("A4b ring pairs", () => {
  it("reads 8.4686 outside / 9.4205 inside on the ruled construction", () => {
    expect(contrastRatio(LEAF, PAPER_DEEP).toFixed(4)).toBe("8.4686");
    expect(contrastRatio(LEAF, refValue("seeds.paper")).toFixed(4)).toBe("9.4205");
    // Construction: paper disc ground, real borders (shadow would die in
    // forced-colors): 2px line-strong rest, 3px leaf active.
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*#F8F1E1/s);
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*border:\s*2px solid/s);
    expect(shellCss()).toMatch(/tabbar-disc[^{]*\{[^}]*border[^;]*3px[^;]*leaf/s);
  });

  it("retired composite figure appears nowhere in app source", () => {
    for (const rel of ["src/shell.css", "src/components/TabBar.tsx", "src/design-system/tokens.css"]) {
      expect(readAppFile(rel), `${rel} carries no retired composite`).not.toContain(RETIRED_COMPOSITE);
    }
  });
});

describe("A5-V1 solid panel", () => {
  it("(a) flat solid panel at opacity 1.00, no backdrop-filter, no opacity animation", () => {
    renderBar("/");
    const nav = primaryNav();
    expect(getComputedStyle(nav).getPropertyValue("background-color")).toBe("rgb(240, 229, 203)");
    expect(getComputedStyle(nav).getPropertyValue("opacity")).toBe("1");
    const rules = tabbarRules(shellCss()).join("\n");
    expect(rules).not.toContain("backdrop-filter");
    expect(rules).not.toMatch(/opacity\s*:\s*(0(\.|$)|0?\.[0-9]+)/);
    const navRule = shellCss().match(/\.tabbar\s*\{([^}]*)\}/s)?.[1] ?? "";
    if (/transition\s*:/.test(navRule)) {
      expect(navRule).toMatch(/transition\s*:[^;]*transform/);
      expect(navRule).not.toMatch(/transition\s*:[^;]*opacity/);
    }
    // Hide/show durations keep the frozen curves (literal or token-spelled).
    const motionSources = `${shellCss()}\n${tokensCss()}`;
    expect(motionSources).toMatch(/180ms\s*cubic-bezier\(0\.4,\s*0,\s*1,\s*1\)/);
    expect(motionSources).toMatch(/220ms\s*cubic-bezier\(0,\s*0,\s*0\.2,\s*1\)/);
  });

  it("(b) 1px top rule + 2px rest ring sample 3.0217 unrounded (>= 3.0), (c) #97865F nowhere in bar", () => {
    expect(contrastRatio(LINE_STRONG, PAPER_DEEP).toFixed(4)).toBe("3.0217");
    expect(contrastRatio(LINE_STRONG, PAPER_DEEP)).toBeGreaterThanOrEqual(3.0);
    renderBar("/");
    expect(getComputedStyle(primaryNav()).getPropertyValue("border-top-width")).toBe("1px");
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*border:\s*2px solid[^;}]*?(#91825C|tabbar-border)/s);
    expect(compValue("comp.tabbar.border")).toBe(LINE_STRONG);
    // (c): the retired line value appears nowhere bar-side (OG art is out of scope).
    const barSources = [tabbarRules(shellCss()).join("\n"), readAppFile("src/components/TabBar.tsx"), tokensCss()];
    for (const source of barSources) {
      expect(source.toLowerCase()).not.toContain("97865f");
    }
  });

  it("(d) forced-colors shown render: system border carries the top boundary", () => {
    const css = shellCss();
    const forcedBlock = forcedColorsBlocks(css).join("\n");
    expect(forcedBlock, "forced-colors block carries bar rules").toContain(".tabbar");
    expect(forcedBlock).toMatch(/border[^;]*?(CanvasText|ButtonText|ButtonBorder)/);
    for (const rule of tabbarRules(css)) {
      expect(rule, "no forced-color-adjust:none on any interface part").not.toContain("forced-color-adjust");
    }
    // The decorative glow vanishes in forced-colors by design.
    expect(forcedBlock).toMatch(/tabbar-disc[\s\S]{0,300}?box-shadow:\s*none/);
  });
});

describe("A6-V1 solid-measured rulings", () => {
  it("measures on solid paper-deep at opacity 1.00 with no backdrop filter", () => {
    expect(compValue("comp.tabbar.background")).toBe(PAPER_DEEP);
    renderBar("/");
    expect(getComputedStyle(primaryNav()).getPropertyValue("background-color")).toBe("rgb(240, 229, 203)");
    expect(tabbarRules(shellCss()).join("\n")).not.toContain("backdrop-filter");
  });

  it("the superseded wash figure appears in no bar rule, annotation, or gate expectation", () => {
    const rules = tabbarRules(shellCss()).join("\n");
    expect(rules, "no wash figure in bar rules").not.toContain(WASH_FIGURE);
    const comment = shellCss().slice(shellCss().indexOf("Bottom tab bar"), shellCss().indexOf(".tabbar {"));
    expect(comment, "no wash figure in the bar comment").not.toContain(WASH_FIGURE);
    expect(comment.toLowerCase(), "no blur in the bar comment").not.toContain("blur");
    const compJson = readAppFile("src/design-system/tokens/tokens.comp.json");
    for (const line of compJson.split("\n")) {
      if (line.includes("tabbar")) expect(line, "no wash figure in tabbar annotations").not.toContain(WASH_FIGURE);
    }
    expect(tokensCss(), "no wash figure in generated tokens").not.toContain(WASH_FIGURE);
    // Gate expectations police themselves (this file builds the figure dynamically).
    for (const rel of [
      "tests/dom/tabbar-gate-helpers.tsx",
      "tests/dom/tabbar-plate.test.tsx",
      "tests/dom/tabbar-hide.test.tsx",
      "tests/dom/tabbar-clearance.test.tsx",
      "tests/dom/tabbar-contrast.test.tsx",
      "tests/dom/tabbar-desktop.test.tsx",
    ]) {
      expect(readAppFile(rel), `${rel} carries no wash figure`).not.toContain(WASH_FIGURE);
    }
  });
});

describe("AH6 + AH7", () => {
  it("AH6 keeps line-strong exact with no lightening, opacity cut, or sub-2px ring", () => {
    expect(compValue("comp.tabbar.border")).toBe(LINE_STRONG);
    expect(getComputedStyle(document.documentElement).getPropertyValue("--comp-tabbar-border").trim()).toBe(LINE_STRONG);
    const rules = tabbarRules(shellCss()).join("\n");
    expect(rules).not.toMatch(/border[^;]*color-mix/);
    expect(shellCss()).toMatch(/\.tabbar-disc\s*\{[^}]*border:\s*2px solid/s);
  });

  it("AH7 forced-colors shown + hidden + focus-snap: real borders, full ring, glow gone", () => {
    const css = shellCss();
    const forcedBlock = forcedColorsBlocks(css).join("\n");
    expect(forcedBlock, "forced-colors block carries bar rules").toContain(".tabbar");
    expect(forcedBlock, "top boundary rides a system border").toMatch(/\.tabbar[\s\S]{0,300}?border[^;]*?(CanvasText|ButtonText|ButtonBorder)/);
    expect(forcedBlock, "plate ring rides a system border").toMatch(/tabbar-disc[\s\S]{0,300}?border[^;]*?(CanvasText|ButtonText|ButtonBorder)/);
    expect(forcedBlock, "focus ring stays 3px on a system color").toMatch(/3px[^;]*?(CanvasText|ButtonText|Highlight|LinkText)/);
    expect(forcedBlock, "glow vanishes").toMatch(/box-shadow:\s*none/);
    for (const rule of tabbarRules(css)) {
      expect(rule, "no forced-color-adjust:none anywhere bar-side").not.toContain("forced-color-adjust");
    }
    // Hidden state in forced-colors is the same geometric travel (no paint path).
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
  });
});

describe("R4 static glow", () => {
  it("layers the gold halo with shadow-listing-flat identically in every state; disc + art never animate", () => {
    const css = shellCss();
    const discShadows = tabbarRules(css)
      .filter((rule) => rule.includes("tabbar-disc"))
      .map((rule) => rule.match(/box-shadow:\s*([^;}]+)/)?.[1]?.trim())
      .filter((value): value is string => !!value);
    expect(discShadows.length, "disc glow declared").toBeGreaterThan(0);
    for (const shadow of discShadows.slice(1)) {
      expect(shadow, "glow identical in every state").toBe(discShadows[0]);
    }
    expect(discShadows[0]).toContain("18px");
    expect(discShadows[0]?.toLowerCase()).toMatch(/7d621c|accent-ink|gold/);
    for (const rule of tabbarRules(css)) {
      if (/tabbar-disc/.test(rule)) {
        expect(rule, "disc/artwork carry no animation or transform").not.toMatch(/animation|transform/);
      }
    }
  });
});

describe("R5/F1 + A3 pressed wells", () => {
  it("F1/R5 paints the flank pressed well + plate halo in leaf-50 (or the pinned derived tint), never scaled", () => {
    expect(sysValue("sys.color.accent-tint")).toBe("#e3ead8");
    const css = shellCss();
    const pressedRule = css.match(/\.tabbar-link:active\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(pressedRule, "flank :active rule exists (F1)").not.toBe("");
    const pressedBg = resolveWellColor(pressedRule);
    expect(["#e3ead8", "#d3ddcb", "#d2dcca"], `pressed well resolves pinned (saw ${pressedBg})`).toContain(pressedBg);
    if (/color-mix/.test(pressedRule)) {
      // A3(a): a derived tint names its mix space; the default never passes.
      expect(pressedRule).toMatch(/color-mix\(\s*in\s+(srgb|oklab)/);
      expect(pressedRule).not.toMatch(/color-mix\(\s*(?!in\s)/);
    }
    // A3(b): the active label inside the well keeps >= 4.5 (leaf-50: 8.5957).
    expect(contrastRatio(LEAF, "#e3ead8").toFixed(4)).toBe("8.5957");
    expect(pressedBg, "pressed well resolves before sampling").not.toBeNull();
    expect(contrastRatio(LEAF, pressedBg!)).toBeGreaterThanOrEqual(4.5);
    // Plate pressed: the leaf-50 halo, colour only.
    expect(css).toMatch(/tabbar-(plate|disc)[^{]*:active[^{]*\{[^}]*(#e3ead8|leaf-50|accent-tint)/s);
    // No scale/size change on any link in any state.
    for (const rule of tabbarRules(css)) {
      if (/:(active|hover|focus)|-current/.test(rule)) {
        expect(rule, "state rules never rescale").not.toMatch(/scale\(|width\s*:|height\s*:|transform\s*:/);
      }
    }
  });
});

describe("R6 full hide", () => {
  it("travels border-box + 40px on one shared nav transform (105px+S at Bar A)", () => {
    // 65 (64 band + 1 rule) + S + 40 (20 rise + 18 glow + 2 edge) = 105 + S.
    expect(65 + 40).toBe(105);
    expect(hideTravelResolves().ok, hideTravelResolves().detail).toBe(true);
    expect(HIDE_TRANSLATE).toBe("translateY(calc(100% + 40px))");
    // Mid-transit shares the single nav transform: no descendant counter-move.
    for (const rule of tabbarRules(shellCss())) {
      if (/tabbar-(content|disc|slot|stem|plate|item)/.test(rule)) {
        expect(rule.replace(/translateY\((7\.1px|3\.6px)\)/g, ""), "no transit transform on descendants").not.toMatch(
          /calc\(100% \+ 40px\)/,
        );
      }
    }
  });
});

describe("R7 Bar B fixed art", () => {
  it("holds disc/img/glow/arch px-fixed under text growth (nothing scales with text)", () => {
    const css = shellCss();
    expect(css).toMatch(/\.tabbar-disc\s*\{[^}]*width:\s*56px/s);
    expect(css).toMatch(/\.tabbar-disc\s*\{[^}]*height:\s*56px/s);
    expect(css).toMatch(/tabbar-disc-img[^{]*\{[^}]*width:\s*52px/s);
    expect(css).toMatch(/tabbar-disc-img[^{]*\{[^}]*height:\s*52px/s);
    for (const rule of tabbarRules(css)) {
      if (/tabbar-(disc|content)/.test(rule)) {
        expect(rule, "no text-relative units in disc/arch geometry").not.toMatch(/:\s*[0-9.]+(em|rem|%|ch|ex|lh)/);
      }
    }
  });
});

describe("hide + motion tokens", () => {
  it("declares tabbar.hide.translate + tabbar.motion.hide/show in comp with generated CSS", () => {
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

/** Resolve a pressed-well background declaration to a comparable hex. */
function resolveWellColor(ruleBody: string): string | null {
  const bg = ruleBody.match(/background(?:-color)?\s*:\s*([^;]+);?/)?.[1]?.trim().toLowerCase() ?? "";
  if (bg.includes("#e3ead8") || bg.includes("leaf-50") || bg.includes("accent-tint")) return "#e3ead8";
  if (bg.includes("211,221,203") || bg.includes("211, 221, 203") || bg.includes("#d3ddcb")) return "#d3ddcb";
  if (bg.includes("210,220,202") || bg.includes("210, 220, 202") || bg.includes("#d2dcca")) return "#d2dcca";
  const pressedVar = bg.match(/var\((--[\w-]+)\)/)?.[1];
  if (pressedVar && /pressed/.test(pressedVar)) {
    const decl =
      new RegExp(`${pressedVar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:\\s*([^;]+);`).exec(`${shellCss()}\n${tokensCss()}`)?.[1] ??
      "";
    return resolveWellColor(`background:${decl};`);
  }
  const hex = bg.match(/#[0-9a-f]{6}/)?.[0] ?? null;
  return hex;
}
