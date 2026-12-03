/**
 * The warmth-alignment contrast table (2026-12-02; Iris/Elena/Ada — record in
 * specialist-consults/warmth-alignment-2026-12-02/). Every row is computed live
 * from the token mirror (theme.seeds.json via tokens.ts) — the committed
 * CONTRAST.md is this module's output, and the freshness test fails if they
 * differ.
 *
 * This delta SUPERSEDES the Q3 ground-delta framing it replaces: the ground
 * columns are now previous ground seeds-ground #f8f6ec → paper-1 #f7f1de (not
 * live paper #f8f1e1 → seeds-ground), and the Q3 scope note ("anything on
 * surface/paper-deep is out of scope: neither side changed") stopped being
 * true the moment this delta shipped, because it changes the surface and the
 * recessed ground themselves. The Q3 table history is preserved in git, not
 * rewritten here.
 *
 * Coverage rule: every text/background pair the warmth delta touches — the
 * eight text slots on the new ground, the new text values on each additional
 * ground they sit on (paper-0, paper-2, accent-ink-tint), the link and
 * accent-ink rows those grounds require, the reverse (light-on-fill) pairs,
 * the line-strong boundary — plus the two composites laid over the ground
 * (translucent tab-bar wash, paper grain), recomputed over paper-1.
 * Untouched pairs (white on danger, petal on petal-tint, anything on leaf-50)
 * stay out of scope: neither side changed.
 *
 * Column semantics: the delta table's old column renders each pair with the
 * CURRENT foreground on the PREVIOUS ground (#f8f6ec) — it isolates what the
 * ground move alone does. The new column is the pair as rendered now. Floors
 * gate the new column only. The additional-grounds table renders single pairs
 * as rendered now.
 */
import { contrastRatio, mixOver } from "./contrast";
import { refValue, sysValue } from "./tokens";

export interface ContrastRow {
  /** Human-readable pair label, e.g. "ink on ground". */
  pair: string;
  /** Foreground variable or description. */
  fg: string;
  /** Background description (old → new). */
  bg: string;
  /** Ratio on the previous ground (seeds-ground #f8f6ec). */
  oldRatio: number;
  /** Ratio on the new ground (paper-1 #f7f1de). */
  newRatio: number;
  /** Required floor, or null for decorative pairs with no requirement. */
  floor: number | null;
  /** Why this floor (WCAG criterion or design rule). */
  floorKind: string;
  note?: string;
}

export interface GroundRow {
  /** Human-readable pair label, e.g. "link on paper-0". */
  pair: string;
  /** Foreground slot and value. */
  fg: string;
  /** Background slot and value. */
  bg: string;
  /** Ratio as rendered now. */
  ratio: number;
  /** Required floor (every additional-ground row carries a floor). */
  floor: number;
  /** Why this floor (WCAG criterion or design rule). */
  floorKind: string;
  note?: string;
}

const OLD_GROUND = refValue("design.seeds-ground");
const NEW_GROUND = sysValue("sys.color.bg");

function textRow(fgName: string, slot: string): ContrastRow {
  const fg = sysValue(slot);
  return {
    pair: `${fgName} on ground`,
    fg: `${slot} ${fg}`,
    bg: `ground ${OLD_GROUND} → ${NEW_GROUND}`,
    oldRatio: contrastRatio(fg, OLD_GROUND),
    newRatio: contrastRatio(fg, NEW_GROUND),
    floor: 4.5,
    floorKind: "WCAG 2.2 AA body text (1.4.3)",
  };
}

export function contrastRows(): ContrastRow[] {
  const rows: ContrastRow[] = [
    textRow("ink", "sys.color.text"),
    textRow("pine-2", "sys.color.text-soft"),
    textRow("sage-ink", "sys.color.text-muted"),
    textRow("link", "sys.color.link"),
    textRow("accent-strong", "sys.color.accent-strong"),
    textRow("petal", "sys.color.petal"),
    textRow("accent-ink", "sys.color.accent-ink"),
    textRow("focus", "sys.color.focus"),
  ];

  const lineStrong = sysValue("sys.color.border-strong");
  rows.push({
    pair: "line-strong on ground",
    fg: `sys.color.border-strong ${lineStrong}`,
    bg: `ground ${OLD_GROUND} → ${NEW_GROUND}`,
    oldRatio: contrastRatio(lineStrong, OLD_GROUND),
    newRatio: contrastRatio(lineStrong, NEW_GROUND),
    floor: 3.0,
    floorKind: "WCAG 2.2 AA UI boundary (1.4.11; Ada's floor)",
  });

  const line = sysValue("sys.color.border");
  rows.push({
    pair: "line on ground (decorative)",
    fg: `sys.color.border ${line}`,
    bg: `ground ${OLD_GROUND} → ${NEW_GROUND}`,
    oldRatio: contrastRatio(line, OLD_GROUND),
    newRatio: contrastRatio(line, NEW_GROUND),
    floor: null,
    floorKind: "none — decorative hairline, never carries text",
  });

  // Tab-bar wash: bg-deep at 92% over the ground (THEME-REPORT.md method). The
  // composite moves with both the ground and bg-deep, so the pair is carried
  // for Iris + Ada.
  const washOld = mixOver(sysValue("sys.color.bg-deep"), OLD_GROUND, 0.92);
  const washNew = mixOver(sysValue("sys.color.bg-deep"), NEW_GROUND, 0.92);
  for (const [fgName, slot] of [
    ["text-soft", "sys.color.text-soft"],
    ["accent-strong", "sys.color.accent-strong"],
  ] as const) {
    const fg = sysValue(slot);
    rows.push({
      pair: `${fgName} on tab-bar wash`,
      fg: `${slot} ${fg}`,
      bg: `paper-2 92% over ground (${washOld} → ${washNew})`,
      oldRatio: contrastRatio(fg, washOld),
      newRatio: contrastRatio(fg, washNew),
      floor: 4.5,
      floorKind: "WCAG 2.2 AA body text (1.4.3)",
      note: "ported live tab bar (TabBar); pair carried for the gate",
    });
  }

  // Paper-grain worst case (THEME-REPORT.md method): darkest grain pixel at
  // 6.5% black (13% tile alpha × 0.5 opacity) over the ground, muted text over
  // it. Sage-ink is the faintest approved text value, so its grain row is the
  // one that matters (Ada §7).
  const grainOld = mixOver("#000000", OLD_GROUND, 0.065);
  const grainNew = mixOver("#000000", NEW_GROUND, 0.065);
  const muted = sysValue("sys.color.text-muted");
  rows.push({
    pair: "text-muted on grain-darkened ground (worst case)",
    fg: `sys.color.text-muted ${muted}`,
    bg: `ground + 6.5% black (${grainOld} → ${grainNew})`,
    oldRatio: contrastRatio(muted, grainOld),
    newRatio: contrastRatio(muted, grainNew),
    floor: 4.5,
    floorKind: "WCAG 2.2 AA body text (1.4.3)",
    note: "worst-case grain; flat ground is the row above",
  });

  return rows;
}

function groundRow(fgName: string, fgSlot: string, bgName: string, bgSlot: string): GroundRow {
  const fg = sysValue(fgSlot);
  const bg = sysValue(bgSlot);
  return {
    pair: `${fgName} on ${bgName}`,
    fg: `${fgSlot} ${fg}`,
    bg: `${bgSlot} ${bg}`,
    ratio: contrastRatio(fg, bg),
    floor: 4.5,
    floorKind: "WCAG 2.2 AA body text (1.4.3)",
  };
}

/** Every additional-ground pair the warmth delta touches (Ada §7). */
export function groundRows(): GroundRow[] {
  return [
    // New text values × paper-0 and paper-2.
    groundRow("ink", "sys.color.text", "paper-0", "sys.color.surface"),
    groundRow("ink", "sys.color.text", "paper-2", "sys.color.bg-deep"),
    groundRow("pine-2", "sys.color.text-soft", "paper-0", "sys.color.surface"),
    groundRow("pine-2", "sys.color.text-soft", "paper-2", "sys.color.bg-deep"),
    groundRow("sage-ink", "sys.color.text-muted", "paper-0", "sys.color.surface"),
    groundRow("sage-ink", "sys.color.text-muted", "paper-2", "sys.color.bg-deep"),
    // Link on every ground it appears on (paper-1 is in the delta table).
    groundRow("link", "sys.color.link", "paper-0", "sys.color.surface"),
    groundRow("link", "sys.color.link", "paper-2", "sys.color.bg-deep"),
    groundRow("link", "sys.color.link", "accent-ink-tint", "sys.color.accent-ink-tint"),
    // Accent-ink text on recessed grounds (paper-1 is in the delta table).
    groundRow("accent-ink", "sys.color.accent-ink", "paper-2", "sys.color.bg-deep"),
    groundRow("accent-ink", "sys.color.accent-ink", "accent-ink-tint", "sys.color.accent-ink-tint"),
    // Reverse pairs: light labels on filled grounds (chips / buttons).
    groundRow("paper-0", "sys.color.surface", "accent-strong", "sys.color.accent-strong"),
    groundRow("paper-0", "sys.color.surface", "accent", "sys.color.accent"),
  ];
}

function renderRatio(ratio: number): string {
  return ratio.toFixed(2);
}

function renderPass(ratio: number, floor: number | null): string {
  if (floor === null) return "n/a (decorative)";
  return ratio >= floor ? "yes" : "NO";
}

/** Render the full committed CONTRAST.md. Deterministic: no timestamps. */
export function renderContrastTable(): string {
  const lines: string[] = [
    `# Contrast table — warmth alignment (previous ground \`${OLD_GROUND}\` → paper-1 \`${NEW_GROUND}\`)`,
    "",
    "Generated from the token mirror (`theme.seeds.json` via `tokens.ts` + `contrast.ts`);",
    "do not edit by hand — run `npm run gen:contrast`. The freshness test",
    "(`tests/unit/contrast.test.ts`) fails if this file differs from the generator output,",
    "and the ratio test cross-checks the generator against THEME-REPORT.md's recorded",
    "ratios before trusting any new-ground number below.",
    "",
    "Scope: every text/background pair the warmth delta touches (see `contrast-table.ts`",
    "for the coverage rule — this delta supersedes the Q3 ground framing).",
    "WCAG 2.x relative-luminance math. Every row must meet its floor: a NO row",
    "is a failed build, not a note.",
    "",
    `| Pair | On previous ground \`${OLD_GROUND}\` | On paper-1 \`${NEW_GROUND}\` | Floor | Pass |`,
    "| --- | --- | --- | --- | --- |",
  ];
  for (const row of contrastRows()) {
    lines.push(
      `| ${row.pair} | ${renderRatio(row.oldRatio)} | ${renderRatio(row.newRatio)} | ${row.floor === null ? "—" : row.floor.toFixed(1)} (${row.floorKind}) | ${renderPass(row.newRatio, row.floor)} |`,
    );
  }
  lines.push(
    "",
    "Additional grounds (pairs as rendered now):",
    "",
    "| Pair | Foreground | Background | Ratio | Floor | Pass |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const row of groundRows()) {
    lines.push(
      `| ${row.pair} | ${row.fg} | ${row.bg} | ${renderRatio(row.ratio)} | ${row.floor.toFixed(1)} (${row.floorKind}) | ${renderPass(row.ratio, row.floor)} |`,
    );
  }
  lines.push(
    "",
    "Notes:",
    "",
    "- The old column renders current foregrounds on the previous ground: it",
    "  isolates the ground move. Floors gate the new column only.",
    "- `text-soft`/`accent-strong` on tab-bar wash: the ported live tab bar (see `TabBar`);",
    "  the composite is carried so Iris + Ada re-verify the exact pair at",
    "  Quinn's gate.",
    "- Grain worst case follows THEME-REPORT.md's method (darkest grain pixel 6.5% black).",
    "- `line on ground` has no floor: the hairline is decorative and never carries text.",
    "- Reverse pairs prove the filled chip/button grounds (paper-0 labels on",
    "  accent-strong and accent); gold fills stay out of normal-text roles (Ada §5).",
    "",
  );
  return lines.join("\n");
}
