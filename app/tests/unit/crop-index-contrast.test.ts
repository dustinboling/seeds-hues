/**
 * Crop A–Z contrast floors (Elena §7, binding): every ruled text/boundary
 * pair measured with the repo's own WCAG math — no estimated ratio ships
 * uncomputed. The new on-accent token equals the surface value by ruling.
 */
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../../src/design-system/contrast";
import { sysValue } from "../../src/design-system/tokens";

describe("crop A–Z contrast floors", () => {
  it("defines --sys-color-on-accent as the surface value", () => {
    expect(sysValue("sys.color.on-accent")).toBe(sysValue("sys.color.surface"));
    expect(sysValue("sys.color.on-accent")).toBe("#fffdf4");
  });

  it("holds on-accent text on the active pill fill at ≥4.5:1 (est. ~6.3)", () => {
    const ratio = contrastRatio(sysValue("sys.color.on-accent"), sysValue("sys.color.accent"));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("holds on-accent text on the current-key fill at ≥4.5:1 (est. ~10)", () => {
    const ratio = contrastRatio(sysValue("sys.color.on-accent"), sysValue("sys.color.accent-strong"));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("holds empty-letter glyphs on the bar surface at ≥4.5:1 (est. ~7)", () => {
    const ratio = contrastRatio(sysValue("sys.color.text-muted"), sysValue("sys.color.surface"));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("holds resting key links on the bar surface at ≥4.5:1", () => {
    const ratio = contrastRatio(sysValue("sys.color.link"), sysValue("sys.color.surface"));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("holds the inactive pill border on the surface at ≥3:1 (est. ~3.9)", () => {
    const ratio = contrastRatio(sysValue("sys.color.border-field"), sysValue("sys.color.surface"));
    expect(ratio).toBeGreaterThanOrEqual(3);
  });

  it("holds the bar's bottom border on the bar surface at ≥3:1", () => {
    const ratio = contrastRatio(sysValue("sys.color.border-strong"), sysValue("sys.color.surface"));
    expect(ratio).toBeGreaterThanOrEqual(3);
  });

  it("holds muted group counts on the page ground at ≥4.5:1", () => {
    const ratio = contrastRatio(sysValue("sys.color.text-muted"), sysValue("sys.color.bg"));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("holds the gold letter on the page ground at ≥3:1 (26px display type)", () => {
    const ratio = contrastRatio(sysValue("sys.color.accent-ink"), sysValue("sys.color.bg"));
    expect(ratio).toBeGreaterThanOrEqual(3);
  });
});
