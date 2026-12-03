/**
 * Filter-UI combined fix, token + CSS level: the repointed selected pair,
 * the four new applied tokens, the arrow/at-end/selected/applied/Clear All
 * rules in the shipped CSS, and the contrast floors the new pairs must
 * clear (computed live from the token mirror, like the contrast suite).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../../src/design-system/contrast.js";
import { compValue, sysValue } from "../../src/design-system/tokens.js";

const TEMPLATES_CSS = fileURLToPath(new URL("../../src/templates.css", import.meta.url));
const TOKENS_CSS = fileURLToPath(new URL("../../src/design-system/tokens.css", import.meta.url));

const templates = readFileSync(TEMPLATES_CSS, "utf8");
const tokensCss = readFileSync(TOKENS_CSS, "utf8");

describe("filter-UI combined fix tokens", () => {
  it("repoints the selected pair at the dark fill + white text (Iris value)", () => {
    expect(compValue("comp.chip.active-background")).toBe("#1B4332");
    expect(compValue("comp.chip.active-background")).toBe(sysValue("sys.color.accent-strong"));
    expect(compValue("comp.chip.active-text")).toBe("#ffffff");
    expect(compValue("comp.chip.active-border")).toBe("#1B4332");
    expect(tokensCss).toContain("--comp-chip-active-background: var(--sys-color-accent-strong)");
    expect(tokensCss).toContain("--comp-chip-active-text: #ffffff;");
  });

  it("carries the four applied tokens (Iris gold family)", () => {
    expect(compValue("comp.chip.applied-background")).toBe(sysValue("sys.color.accent-ink-tint"));
    expect(compValue("comp.chip.applied-background")).toBe("#f7edd3");
    expect(compValue("comp.chip.applied-text")).toBe(sysValue("sys.color.text"));
    expect(compValue("comp.chip.applied-text")).toBe("#2e4438");
    expect(compValue("comp.chip.applied-border")).toBe(sysValue("sys.color.accent-ink"));
    expect(compValue("comp.chip.applied-border")).toBe("#7d621c");
    expect(compValue("comp.chip.applied-hover-background")).toBe(sysValue("sys.color.bg-deep"));
    expect(compValue("comp.chip.applied-hover-background")).toBe("#f1e8cf");
    for (const name of [
      "--comp-chip-applied-background",
      "--comp-chip-applied-text",
      "--comp-chip-applied-border",
      "--comp-chip-applied-hover-background",
    ]) {
      expect(tokensCss.includes(`${name}:`), `missing ${name}`).toBe(true);
    }
  });

  it("clears AA on every new text/background pair", () => {
    // Selected pill: white on the dark fill.
    expect(contrastRatio(compValue("comp.chip.active-text"), compValue("comp.chip.active-background"))).toBeGreaterThanOrEqual(4.5);
    // Count inside a selected pill: accent tint on the dark fill.
    expect(contrastRatio(sysValue("sys.color.accent-tint"), compValue("comp.chip.active-background"))).toBeGreaterThanOrEqual(4.5);
    // Selected + hover: white on the mid leaf.
    expect(contrastRatio(compValue("comp.chip.active-text"), sysValue("sys.color.accent"))).toBeGreaterThanOrEqual(4.5);
    // Applied tag: ink on the gold tint. The warmth alignment's AA-adjusted
    // gold (#7d621c) passes on the tint (4.95) where park gold-ink failed
    // (4.44) — the applied-text role stays ink by design (see the token test
    // above), and the contrast-table accent-ink-on-tint row proves the pair.
    expect(contrastRatio(compValue("comp.chip.applied-text"), compValue("comp.chip.applied-background"))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(sysValue("sys.color.accent-ink"), compValue("comp.chip.applied-background"))).toBeGreaterThanOrEqual(4.5);
    // Remove disc glyph: surface on the gold ink.
    expect(contrastRatio(sysValue("sys.color.surface"), compValue("comp.chip.applied-border"))).toBeGreaterThanOrEqual(4.5);
    // Clear All: link gold on the ground.
    expect(contrastRatio(sysValue("sys.color.link"), sysValue("sys.color.bg"))).toBeGreaterThanOrEqual(4.5);
    // At-end arrow glyph: muted on the button fill.
    expect(contrastRatio(sysValue("sys.color.text-muted"), sysValue("sys.color.surface"))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("filter-UI combined fix CSS", () => {
  it("gives the scrollable strip its own arrow columns (never overlaid)", () => {
    expect(templates).toContain(".filter-strip--scrollable");
    expect(templates).toMatch(/\.filter-strip--scrollable\s*\{[^}]*display:\s*grid[^}]*grid-template-columns:\s*2\.75rem minmax\(0,\s*1fr\) 2\.75rem/s);
    expect(templates).toContain("scroll-padding-inline: 0.375rem");
    expect(templates).not.toContain("scroll-padding-inline: 3rem");
  });

  it("styles the at-end arrow via aria-disabled with the full silhouette (no opacity rule)", () => {
    expect(templates).toContain('[aria-disabled="true"]');
    expect(templates).not.toContain(".filter-strip-btn:disabled");
    expect(templates).not.toMatch(/\.filter-strip-btn[^{]*\{[^}]*opacity:\s*0\.4/s);
    expect(templates).not.toContain("box-shadow:\n    0 1px 3px 0 rgb(0 0 0 / 0.1)");
  });

  it("dresses selected pills with the weight channel + legible count and swatch", () => {
    expect(templates).toMatch(/button\.chip-filter\[aria-pressed="true"\]\s*\{[^}]*font-weight:\s*700/s);
    expect(templates).toContain('[aria-pressed="true"] .chip-count');
    expect(templates).toContain('[aria-pressed="true"] .browse-chip-count');
    expect(templates).toContain('[aria-pressed="true"] .swatch-dot');
    expect(templates).toContain('[aria-pressed="true"]:hover');
  });

  it("dresses applied tags and Clear All as their own controls (never the pill)", () => {
    expect(templates).toMatch(/\.chip-applied\s*\{[^}]*border-radius:\s*8px/s);
    expect(templates).toMatch(/\.chip-applied-x\s*\{[^}]*width:\s*24px/s);
    expect(templates).toMatch(/\.clear-all\s*\{[^}]*text-decoration:\s*underline/s);
    expect(templates).toContain(".applied-filters-label");
  });

  it("covers the forced-colors dress (selected, applied, at-end arrow)", () => {
    expect(templates).toContain("@media (forced-colors: active)");
    expect(templates).toMatch(/@media \(forced-colors: active\)\s*\{[\s\S]*background:\s*Highlight;[\s\S]*color:\s*HighlightText;[\s\S]*border-color:\s*Highlight;/);
    expect(templates).toMatch(/@media \(forced-colors: active\)\s*\{[\s\S]*color:\s*GrayText;/);
  });
});
