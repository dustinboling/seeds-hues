/**
 * Contrast verification for the 2026-12-02 warmth alignment (supersedes the
 * Q3 ground-delta verification; the Q3 history below is kept, not rewritten).
 *
 * 1. Oracle check: the generator must reproduce the ratios THEME-REPORT.md and
 *    v2/app/globals.css record for the OLD grounds before any new-ground number
 *    is trusted. Tolerance ±0.06 covers the sources' 1–2 decimal rounding.
 * 2. Floor check: every pair the delta touches still clears its WCAG 2.2 AA
 *    floor on the NEW grounds (paper-1, paper-0, paper-2, tint).
 * 3. Ruled pins: the pre-verified Iris/Ada ratios reproduce exactly — if they
 *    do not, the table is right and the build stops (values are never adjusted
 *    to fit).
 * 4. Freshness: the committed CONTRAST.md is exactly the generator output.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrastRatio, mixOver } from "../../src/design-system/contrast.js";
import {
  contrastRows,
  groundRows,
  renderContrastTable,
} from "../../src/design-system/contrast-table.js";
import { refValue, sysValue } from "../../src/design-system/tokens.js";

const TOLERANCE = 0.06;

const paper = refValue("seeds.paper");
// The recorded ratios below were measured against the LIVE seeds values, so
// the oracle pins the live refs for every slot a later ruling supersedes —
// brief §3 (muted, link, leaf, warn) and the warmth alignment (ink, ink-soft,
// surface, paper-deep) — the oracle validates the contrast math, not the
// landed theme. Unchanged slots resolve via sys.
const liveInk = refValue("seeds.ink");
const liveInkSoft = refValue("seeds.ink-soft");
const liveSurface = refValue("seeds.surface");
const livePaperDeep = refValue("seeds.paper-deep");
const liveMuted = refValue("seeds.muted");
const liveLink = refValue("seeds.link");
const liveLeaf = refValue("seeds.leaf");
const liveWarn = refValue("seeds.warn");

describe("contrast math (oracle: recorded ratios on the old grounds)", () => {
  // [label, fg, bg, recorded ratio, recorded in]
  const recorded: Array<[string, string, string, number, string]> = [
    ["ink on paper", liveInk, paper, 12.68, "THEME-REPORT"],
    ["ink-soft on paper", liveInkSoft, paper, 8.6, "globals.css"],
    ["muted on paper", liveMuted, paper, 5.56, "THEME-REPORT"],
    ["muted on surface", liveMuted, liveSurface, 6.15, "THEME-REPORT"],
    ["muted on paper-deep", liveMuted, livePaperDeep, 5.0, "THEME-REPORT"],
    ["ink-soft on paper-deep", liveInkSoft, livePaperDeep, 7.71, "THEME-REPORT"],
    ["link on paper", liveLink, paper, 7.02, "THEME-REPORT"],
    ["link on paper-deep", liveLink, livePaperDeep, 6.31, "THEME-REPORT"],
    ["leaf on paper", liveLeaf, paper, 9.4, "globals.css"],
    ["white on leaf", "#ffffff", liveLeaf, 10.6, "THEME-REPORT"],
    ["leaf on leaf-50", liveLeaf, sysValue("sys.color.accent-tint"), 8.6, "THEME-REPORT"],
    ["petal on paper", sysValue("sys.color.petal"), paper, 7.2, "globals.css"],
    ["petal on petal-50", sysValue("sys.color.petal"), sysValue("sys.color.petal-tint"), 6.8, "THEME-REPORT"],
    ["warn on paper", liveWarn, paper, 5.1, "globals.css"],
    ["warn on warn-50", liveWarn, sysValue("sys.color.accent-ink-tint"), 4.89, "THEME-REPORT"],
    ["focus on paper", sysValue("sys.color.focus"), paper, 7.39, "THEME-REPORT"],
    ["white on danger", "#ffffff", sysValue("sys.color.danger"), 8.93, "globals.css"],
    // NOTE: THEME-REPORT.md records line-strong on paper as 3.17 / on surface as
    // 3.50, but globals.css (current, post-Ada 2026-11-19) records 3.4 / 3.7 for
    // the current #91825C — the report's pair predates the value. The oracle for
    // line-strong is therefore globals.css, not the report.
    ["line-strong on paper", sysValue("sys.color.border-strong"), paper, 3.4, "globals.css"],
    ["line-strong on surface", sysValue("sys.color.border-strong"), liveSurface, 3.7, "globals.css"],
    ["line-strong on paper-deep", sysValue("sys.color.border-strong"), livePaperDeep, 3.0, "globals.css"],
  ];
  it.each(recorded)("%s reproduces the recorded ratio", (_label, fg, bg, expected, _source) => {
    expect(Math.abs(contrastRatio(fg, bg) - expected)).toBeLessThanOrEqual(TOLERANCE);
  });

  it("reproduces the tab-bar wash composites (7.79 / 8.55)", () => {
    const wash = mixOver(livePaperDeep, paper, 0.92);
    expect(Math.abs(contrastRatio(liveInkSoft, wash) - 7.79)).toBeLessThanOrEqual(TOLERANCE);
    expect(Math.abs(contrastRatio(liveLeaf, wash) - 8.55)).toBeLessThanOrEqual(TOLERANCE);
  });

  it("reproduces the grain worst case (muted 4.81)", () => {
    const grain = mixOver("#000000", paper, 0.065);
    expect(Math.abs(contrastRatio(liveMuted, grain) - 4.81)).toBeLessThanOrEqual(TOLERANCE);
  });
});

describe("warmth alignment (new grounds paper-1 #f7f1de, paper-0, paper-2)", () => {
  it("keeps every delta row at or above its floor", () => {
    const rows = contrastRows();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      if (row.floor === null) continue;
      expect(row.newRatio, `${row.pair}: ${row.newRatio.toFixed(2)} < ${row.floor}`).toBeGreaterThanOrEqual(row.floor);
    }
  });

  it("keeps every additional-ground row at or above its floor", () => {
    const rows = groundRows();
    // 6 text × (paper-0, paper-2) + 3 link + 2 accent-ink + 2 reverse pairs.
    expect(rows).toHaveLength(13);
    for (const row of rows) {
      expect(row.ratio, `${row.pair}: ${row.ratio.toFixed(2)} < ${row.floor}`).toBeGreaterThanOrEqual(row.floor);
    }
  });

  it("reproduces the ruled Iris/Ada ratios (a miss stops the build, never moves a value)", () => {
    // [label, fg slot, bg slot, ruled ratio]
    const ruled: Array<[string, string, string, number]> = [
      ["ink on paper-1", "sys.color.text", "sys.color.bg", 9.3],
      ["pine-2 on paper-1", "sys.color.text-soft", "sys.color.bg", 7.22],
      ["sage-ink on paper-1", "sys.color.text-muted", "sys.color.bg", 6.24],
      ["link on paper-1", "sys.color.link", "sys.color.bg", 5.11],
      ["link on paper-0", "sys.color.link", "sys.color.surface", 5.67],
      ["link on paper-2", "sys.color.link", "sys.color.bg-deep", 4.73],
      ["link on tint", "sys.color.link", "sys.color.accent-ink-tint", 4.95],
      ["accent-ink on paper-2", "sys.color.accent-ink", "sys.color.bg-deep", 4.73],
      ["accent-ink on tint", "sys.color.accent-ink", "sys.color.accent-ink-tint", 4.95],
      ["border-strong on paper-1", "sys.color.border-strong", "sys.color.bg", 3.35],
      ["paper-0 on accent-strong", "sys.color.surface", "sys.color.accent-strong", 10.87],
      ["paper-0 on accent", "sys.color.surface", "sys.color.accent", 6.27],
    ];
    for (const [label, fgSlot, bgSlot, expected] of ruled) {
      const ratio = contrastRatio(sysValue(fgSlot), sysValue(bgSlot));
      expect(Math.abs(ratio - expected), `${label}: got ${ratio.toFixed(2)}, ruled ${expected}`).toBeLessThanOrEqual(
        TOLERANCE,
      );
    }
  });
});

describe("CONTRAST.md", () => {
  it("is exactly the generator output (computed from the actual values)", () => {
    const committed = readFileSync(
      fileURLToPath(new URL("../../src/design-system/CONTRAST.md", import.meta.url)),
      "utf8",
    );
    expect(committed).toBe(renderContrastTable());
  });
});
