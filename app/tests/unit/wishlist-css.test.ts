/**
 * Wishlist stylesheet assertions (Mina §12 + Ada floor, static half): the
 * wishlist CSS carries the geometry, dresses, and floor rules the design
 * fixes — reserved boxes, slot sizes, rail bands + the 320px drop, skeletons
 * static, tabular counts, wrap-only names, errors on surface, the
 * forced-colors outline. Rendered measurement is Quinn's build gate; this
 * file pins the values those drives measure.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(fileURLToPath(new URL("../../src/wishlist.css", import.meta.url)), "utf8");

/** The declaration block(s) for a selector, concatenated. */
function rulesFor(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...CSS.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))].map((m) => m[1]!);
  expect(matches.length, `${selector} has a rule`).toBeGreaterThan(0);
  return matches.join("\n");
}

describe("wishlist.css — save block (§1, WL-2/ADA-12)", () => {
  it("reserved summary box: 0.5rem gap + 1.25rem min-height floor (72px block with the 44px button)", () => {
    const rules = rulesFor(".save-summary");
    expect(rules).toMatch(/margin-top:\s*0\.5rem/);
    expect(rules).toMatch(/min-height:\s*1\.25rem/);
    expect(rules).not.toMatch(/^\s*height:/m);
    expect(rules).not.toMatch(/white-space:\s*nowrap/);
    expect(rules).not.toMatch(/ellipsis|line-clamp/);
  });

  it("saved dress at tint chroma (Iris: tint, never a filled green)", () => {
    const rules = rulesFor(".save-control-saved");
    expect(rules).toMatch(/background:\s*var\(--sys-color-accent-tint\)/);
    expect(rules).toMatch(/border-color:\s*var\(--sys-color-accent-strong\)/);
    expect(rules).toMatch(/color:\s*var\(--sys-color-accent-strong\)/);
  });

  it("the C-2 line wraps unbroken names in place (G4 — the 60-char case grows, never scrolls)", () => {
    expect(rulesFor(".save-summary")).toMatch(/overflow-wrap:\s*anywhere/);
  });
});

describe("wishlist.css — picker (§2, WL-2/ADA-1)", () => {
  it("rows: 64px floor, hairline-separated, pressed dress on the row", () => {
    expect(rulesFor(".picker-row")).toMatch(/min-height:\s*64px/);
    expect(CSS).toMatch(/\.picker-rows\s*>\s*li\s*\+\s*li\s*\{[^}]*border-top:/);
    expect(rulesFor(".picker-row-pressed")).toMatch(/background:\s*var\(--sys-color-accent-tint\)/);
  });

  it("fixed slots: 20px check, 3.25rem state word, 52px view slot with a filled 44px link", () => {
    expect(rulesFor(".picker-check")).toMatch(/width:\s*20px/);
    expect(rulesFor(".picker-state")).toMatch(/min-width:\s*3\.25rem/);
    expect(rulesFor(".picker-view-slot")).toMatch(/width:\s*52px/);
    const link = rulesFor(".picker-view-link");
    expect(link).toMatch(/width:\s*100%/);
    expect(link).toMatch(/min-height:\s*44px/);
  });

  it("counts are tabular-nums in their own line box (Q-6, no layout shift)", () => {
    expect(rulesFor(".picker-row-count")).toMatch(/font-variant-numeric:\s*tabular-nums/);
  });

  it("picker rows, teaching, and status render in the UI face (Source Sans 3, §8)", () => {
    for (const selector of [".picker-rows", ".picker-teaching", ".picker-status"]) {
      expect(rulesFor(selector), selector).toMatch(/"Source Sans 3"/);
    }
  });

  it("sticky head + sticky create footer with A6 scroll-padding on the sheet", () => {
    const footer = rulesFor(".picker-footer");
    expect(footer).toMatch(/position:\s*sticky/);
    expect(footer).toMatch(/bottom:\s*0/);
    expect(footer).toMatch(/background:\s*var\(--sys-color-surface\)/);
    expect(CSS).toMatch(/scroll-padding-bottom:\s*1[24]rem/);
  });

  it("no new tokens: every var() resolves to a shipped sys/comp token or stack", () => {
    const vars = [...CSS.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]!);
    expect(vars.length).toBeGreaterThan(0);
    for (const v of vars) {
      expect(v.startsWith("--sys-color-") || v.startsWith("--comp-"), v).toBe(true);
    }
    expect(CSS).not.toMatch(/--wishlist/);
  });
});

describe("wishlist.css — list page (§5, B-3 rail, WL-5/WL-9)", () => {
  it("48rem column; summary tabular; ordering under summary; honesty last", () => {
    expect(rulesFor(".wishlist-list")).toMatch(/max-width:\s*48rem/);
    expect(rulesFor(".wishlist-summary")).toMatch(/font-variant-numeric:\s*tabular-nums/);
    expect(rulesFor(".wishlist-ordering")).toMatch(/margin-top:\s*0\.5rem/);
    expect(rulesFor(".wishlist-honesty")).toMatch(/margin-top:\s*0\.625rem/);
  });

  it("rail bands 112×56 → 128×64 → 144×72, contain, never cropped", () => {
    const base = rulesFor(".wishlist-rail");
    expect(base).toMatch(/width:\s*56px/);
    expect(base).toMatch(/height:\s*112px/);
    expect(base).toMatch(/border-radius:\s*8px/);
    expect(CSS).toMatch(/min-width:\s*768px[\s\S]*?\.wishlist-rail\s*\{[^}]*width:\s*64px[^}]*height:\s*128px/);
    expect(CSS).toMatch(/min-width:\s*1024px[\s\S]*?\.wishlist-rail\s*\{[^}]*width:\s*72px[^}]*height:\s*144px/);
    expect(rulesFor(".wishlist-rail-img")).toMatch(/object-fit:\s*contain/);
    expect(CSS).not.toMatch(/object-fit:\s*cover/);
  });

  it("Ada G1 hard rule: at 320px the rail does not render", () => {
    expect(CSS).toMatch(/max-width:\s*320px[\s\S]*?\.wishlist-rail\s*\{[^}]*display:\s*none/);
  });

  it("2rem group rhythm; anchored notice in-flow at the group's own step", () => {
    expect(rulesFor(".wishlist-group")).toMatch(/margin-top:\s*2rem/);
    const notice = rulesFor(".wishlist-notice");
    expect(notice).toMatch(/min-height:\s*2\.75rem/);
    expect(notice).toMatch(/margin-top:\s*2rem/);
    expect(notice).not.toMatch(/position:\s*(fixed|sticky|absolute)/);
    expect(notice).not.toMatch(/background:|border:|box-shadow:/);
  });

  it("heading rhythm is exact: summary/ordering/honesty carry no bottom margin past their steps", () => {
    for (const selector of [".wishlist-summary", ".wishlist-ordering", ".wishlist-honesty"]) {
      expect(rulesFor(selector), selector).toMatch(/margin-bottom:\s*0/);
    }
  });

  it("group header text keeps the 68px text block: crop/Latin/terminal carry no trailing margin", () => {
    for (const selector of [".wishlist-group-crop", ".wishlist-group-latin", ".wishlist-terminal-statement"]) {
      expect(rulesFor(selector), selector).toMatch(/margin-bottom:\s*0/);
    }
  });

  it("the crop line renders in the UI face (Source Sans 3; Latin keeps its serif italic, §8)", () => {
    expect(rulesFor(".wishlist-group-crop")).toMatch(/"Source Sans 3"/);
  });

  it("the notice wraps at the squeeze (Undo below the text) and wraps unbroken names (G4)", () => {
    expect(rulesFor(".wishlist-notice")).toMatch(/flex-wrap:\s*wrap/);
    expect(rulesFor(".wishlist-notice-text")).toMatch(/overflow-wrap:\s*anywhere/);
  });

  it("no danger red anywhere on wishlist surfaces (Iris)", () => {
    expect(CSS).not.toContain("--sys-color-danger");
    expect(CSS).not.toMatch(/#8[fF]1[dD]12/);
  });
});

describe("wishlist.css — index, account, skeletons, floor", () => {
  it("index grid 1/2/3 columns; empty art at the shipped 220px presentation", () => {
    expect(rulesFor(".wishlist-grid")).toMatch(/grid-template-columns:\s*1fr/);
    expect(CSS).toMatch(/min-width:\s*768px[\s\S]*?\.wishlist-grid\s*\{[^}]*repeat\(2/);
    expect(CSS).toMatch(/min-width:\s*1024px[\s\S]*?\.wishlist-grid\s*\{[^}]*repeat\(3/);
    expect(rulesFor(".wishlist-empty-art")).toMatch(/height:\s*220px/);
    expect(rulesFor(".wishlist-status")).toMatch(/min-height:\s*2\.75rem/);
  });

  it("index cards stack name over counts (top-aligned composition, §3.2)", () => {
    expect(rulesFor(".wishlist-card-name")).toMatch(/display:\s*block/);
    expect(rulesFor(".wishlist-card-counts")).toMatch(/display:\s*block/);
  });

  it("skeletons are static bg-deep blocks (no animation anywhere in this sheet)", () => {
    expect(rulesFor(".wishlist-skel-line")).toMatch(/background:\s*var\(--sys-color-bg-deep\)/);
    expect(CSS).not.toMatch(/@keyframes/);
    expect(CSS).not.toMatch(/animation:/);
  });

  it("wrap-only names (G3/G4): overflow-wrap anywhere, no truncation, on every name surface", () => {
    for (const selector of [".picker-row-name", ".wishlist-card-name", ".wishlist-row-name", ".wishlist-title", ".wishlist-group-name"]) {
      expect(rulesFor(selector)).toMatch(/overflow-wrap:\s*anywhere/);
    }
    expect(CSS).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(CSS).not.toMatch(/line-clamp/);
  });

  it("forced-colors: pressed rows + saved button take the Highlight outline (Ada (i))", () => {
    expect(CSS).toMatch(/@media\s*\(forced-colors:\s*active\)[\s\S]*?\.picker-row-pressed\s*\{[^}]*outline:\s*2px solid Highlight/);
    expect(CSS).toMatch(
      /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.save-control-saved\s*\{[^}]*outline:\s*2px solid Highlight/,
    );
  });

  it("the notice focus landing is never suppressed (Ada floor condition 1)", () => {
    // The only outline declarations in this sheet are the forced-colors Highlight rules above.
    const uncommented = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
    const outlines = [...uncommented.matchAll(/outline\s*:[^\n;]*;/g)].map((m) => m[0]);
    expect(outlines.length).toBeGreaterThan(0);
    for (const line of outlines) {
      expect(line).toContain("Highlight");
    }
  });
});
