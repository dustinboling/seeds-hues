/**
 * Tranche 2.1 — Token consolidation (SPEC tranche-2 §2).
 *
 * One gate remains after the v2 UI retirement (2026-12-21):
 *
 * Arbitrary-value lint (§2.1.5): walks v2/app, v2/components and v2/lib and
 * fails on the owned families' literal spellings (radius, shadow, breakpoint,
 * spacing and badge/chip color literals), on a bare `shadow` utility, and on
 * the two promoted hexes outside tokens.json. Remaining arbitrary values must
 * each match the explicit per-pattern allowlist below (spec §2.1.5 table, with
 * same-reason entries for values the table implies).
 *
 * The §2.1.1 token-sync gate (tokens.json vs the @theme blocks in
 * v2/app/globals.css) retired with globals.css itself: the stylesheet existed
 * only for the v2 pages, which the apex no longer serves. tokens.json remains
 * the source of truth and is still exercised by the field-state group below.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const WALK_ROOTS = ["app", "components", "lib"] as const;
const SOURCE_EXT = /\.(ts|tsx|css)$/;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const p = join(dir, name);
    if (statSync(join(ROOT, p)).isDirectory()) out.push(...walk(p));
    else if (SOURCE_EXT.test(name)) out.push(p);
  }
  return out;
}


describe("3.3 — field-state token group (FIELD-STATES-DESIGN.md §4)", () => {
  const tokens = JSON.parse(readFileSync(join(ROOT, "design-tokens/tokens.json"), "utf8")) as Record<string, unknown>;

  /** DTCG §4 rows that alias shipped tokens (every color aliases the reference palette). */
  const EXPECTED_ALIASES: Record<string, string> = {
    "component.field.border.resting": "{color.line-strong}",
    "component.field.border.filled": "{color.ink-soft}",
    "component.field.border.error": "{color.warn}",
    "component.field.border.disabled": "{color.line}",
    "component.field.background.resting": "{color.surface}",
    "component.field.background.disabled": "{color.paper}",
    "component.field.text.resting": "{color.ink}",
    "component.field.text.disabled": "{color.muted}",
    "component.field.hint.color": "{color.muted}",
    "component.field.placeholder.color": "{color.muted}",
    "component.field.accent": "{color.leaf}",
    "component.field.error.color": "{color.warn}",
    "component.field.summary.background": "{color.warn-50}",
    "component.field.summary.border": "{color.line-strong}",
    "component.field.summary.radius": "{radius.control}",
    "component.field.summary.padding": "{space.16}",
    "component.field.summary.heading.color": "{color.warn}",
    "component.field.success.icon.color": "{color.leaf}",
    "component.field.option.hover.border": "{color.leaf-600}",
    "component.field.option.selected.border": "{color.leaf}",
    "component.field.option.selected.background": "{color.leaf-50}",
    "component.field.option.selected.text": "{color.leaf}",
  };
  /** DTCG §4 rows that are dimension literals (the design names no reference token for them). */
  const EXPECTED_LITERALS: Record<string, string> = {
    "component.field.error.icon-size": "16px",
    "component.field.error.gap": "6px",
    "component.field.success.icon-size": "20px",
    "component.code-entry.width": "176px",
  };

  function tokenAt(path: string): { value: unknown; cssVariable: unknown; reason: unknown } {
    let node: unknown = tokens;
    for (const key of path.split(".")) {
      if (typeof node !== "object" || node === null || !(key in node)) throw new Error(`tokens.json has no ${path}`);
      node = (node as Record<string, unknown>)[key];
    }
    const record = node as Record<string, unknown>;
    const seeds = ((record["$extensions"] as Record<string, unknown> | undefined)?.["seeds-hues"] ?? {}) as Record<string, unknown>;
    return { value: record["$value"], cssVariable: seeds["cssVariable"], reason: seeds["reason"] };
  }

  it("defines the component.field group and component.code-entry.width at the designed values", () => {
    for (const [path, value] of Object.entries({ ...EXPECTED_ALIASES, ...EXPECTED_LITERALS })) {
      expect(tokenAt(path).value, path).toBe(value);
    }
  });

  it("keeps the whole group documentation-only (the design adds no @theme variables)", () => {
    for (const path of [...Object.keys(EXPECTED_ALIASES), ...Object.keys(EXPECTED_LITERALS)]) {
      const token = tokenAt(path);
      expect(token.cssVariable, `${path} must not claim an @theme variable`).toBeNull();
      expect(typeof token.reason, `${path} must state its consumption`).toBe("string");
    }
  });

  it("introduces no new reference color: every field color aliases the shipped palette", () => {
    for (const [path, value] of Object.entries(EXPECTED_ALIASES)) {
      expect(value, path).toMatch(/^\{(color|radius|space)\./);
    }
    // ...and the reference palette itself is untouched by the group (spot: the aliased targets).
    const color = tokens["color"] as Record<string, { $value: string }>;
    for (const target of ["line-strong", "ink-soft", "warn", "line", "surface", "paper", "ink", "muted", "leaf", "warn-50", "leaf-600", "leaf-50"]) {
      expect(typeof color[target]?.$value, `palette target ${target}`).toBe("string");
    }
  });
});

describe("2.1-B — arbitrary-value lint", () => {
  const files = WALK_ROOTS.flatMap((root) => walk(root));
  const contents = new Map<string, string>(files.map((f): [string, string] => [f, readFileSync(join(ROOT, f), "utf8")]));

  // Owned families' literal spellings. The spec's ban list (rounded-[, shadow-[,
  // shadow-xl, shadow-lg, bare shadow, min-[744px], min-[1181px], border-[#,
  // bg-[#) plus the other literals the §2.1.5 table tokenizes: each names a token
  // now, so any remaining literal is drift.
  const BANNED = [
    "rounded-[",
    "shadow-[",
    "shadow-xl",
    "shadow-lg",
    "min-[744px]",
    "min-[1181px]",
    "min-[1024px]",
    "border-[#",
    "bg-[#",
    "pt-[18px]",
    "px-[18px]",
    "mt-[3px]",
    "mt-[9px]",
    "mt-[5px]",
    "min-h-[44px]",
    "min-w-[44px]",
    "border-[1.5px]",
    "border-[rgba(151,134,95,0.45)]",
  ] as const;

  it("finds zero banned literals across app, components and lib", () => {
    for (const [file, content] of contents) {
      for (const literal of BANNED) {
        expect(content, `${file} still contains the banned literal ${literal}`).not.toContain(literal);
      }
    }
  });

  it("keeps the promoted hexes out of sources (tokens.json only)", () => {
    for (const [file, content] of contents) {
      expect(content.toLowerCase(), `${file} still carries a promoted hex literal`).not.toContain("e9dfc2");
      expect(content.toLowerCase(), `${file} still carries a promoted hex literal`).not.toContain("dfe9d6");
    }
    const tokensJson = readFileSync(join(ROOT, "design-tokens/tokens.json"), "utf8");
    for (const hex of ["#E9DFC2", "#DFE9D6"]) {
      expect(tokensJson, `tokens.json no longer promotes ${hex}`).toContain(hex);
    }
  });

  it("finds no bare `shadow` utility (comments excluded)", () => {
    for (const [file, content] of contents) {
      const code = content
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/(^|\s)\/\/[^\r\n]*/g, "$1 ");
      const bare = /(^|[\s"'`({])shadow([\s"'`)};]|$)/.exec(code);
      expect(bare?.[0], `${file} still uses a bare shadow utility`).toBeUndefined();
    }
  });

  // Explicit per-pattern exemptions (spec §2.1.5 allowlist). Every remaining
  // arbitrary value must match one entry; anything else fails as unowned drift.
  // Each entry carries the spec reason it stays literal.
  const ALLOWLIST: { pattern: RegExp; reason: string }[] = [
    { pattern: /^(text|leading|tracking|decoration|underline-offset)-\[/, reason: "Thea's type scale, not tokenized here" },
    { pattern: /^grid-cols-\[/, reason: "Single-use page layout template, no cross-page reuse" },
    { pattern: /^(max-w|min-w|w)-\[/, reason: "Single-surface content measure or layout width tied to its artwork or column" },
    { pattern: /^(max-h|h)-\[/, reason: "Viewport-relative or artwork-tied height, not a scale step" },
    { pattern: /^min-h-\[(?!44px\])/, reason: "Non-target component height (widget reserve, textarea, chip override, skeleton)" },
    { pattern: /^aspect-\[/, reason: "Plate proportion, specified in the art direction" },
    { pattern: /^(align-\[1px\]|size-\[3px\])$/, reason: "Single-component optical value with no second consumer" },
    // (The SmallFarmBadge exemption lived here until item 2.2 tokenized those four
    // literals as component tokens; the exemption is gone with the literals.)
    { pattern: /^border-b-\[3px\]$/, reason: "GuideTabs active-tab indicator; fits no §2.1.5 row, left literal by the value-preserving rule" },
    { pattern: /^border-l-\[3px\]$/, reason: "SearchBox active-row rule (Tranche 3.4 AD-2); fits no §2.1.5 row, left literal by the value-preserving rule" },
    {
      pattern: /^(\[-webkit-overflow-scrolling:touch\]|\[scrollbar-width:none\]|\[&::-webkit-scrollbar\]|has-\[:(checked|focus-visible)\])$/,
      reason: "CSS property setting or state query, not a design value",
    },
    // Tranche 3 §2.7 (Ada A3): the filter strip's inline scroll padding, a spec'd literal
    // beside the strip's other property settings above.
    { pattern: /^\[scroll-padding-inline:3rem\]$/, reason: "Tranche 3 §2.7 A3 strip finish (spec'd literal)" },
  ];

  it("matches every remaining arbitrary value against the allowlist", () => {
    const prefixed = /[A-Za-z][A-Za-z0-9-]*-\[[^\]\r\n"'`]*\]/g;
    // Bare property arbitraries only ([prop:value], [&selector]): the &/name:
    // requirement keeps JS noise (array literals, regex classes, selector
    // strings) out of the scan.
    const bare = /\[(?:&|[A-Za-z-][A-Za-z0-9-]*:)[^\]\r\n]*\]/g;
    const offenders: string[] = [];
    for (const [file, content] of contents) {
      const tokens = [...content.matchAll(prefixed), ...content.matchAll(bare)];
      for (const token of tokens) {
        const text = token[0];
        if (text === undefined) continue;
        if (!ALLOWLIST.some((entry) => entry.pattern.test(text))) {
          offenders.push(`${file}: ${text} (no allowlist entry)`);
        }
      }
    }
    const exemptions = ALLOWLIST.map((entry) => `${String(entry.pattern)} — ${entry.reason}`).join("\n");
    expect(offenders, `unowned arbitrary values:\n${offenders.join("\n")}\nAllowlist:\n${exemptions}`).toHaveLength(0);
  });
});
