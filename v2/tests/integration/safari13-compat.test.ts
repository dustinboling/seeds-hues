/**
 * Safari 13.1 regression guard for v2 built output: runs the real
 * `next build`, then scans .next/static CSS/JS for the patterns Safari 13.1
 * cannot handle (mirrors app/tests/build/safari13-compat.test.ts):
 * bare inset shorthands, color-mix()/dvh without a preceding fallback,
 * missing flex-gap fallbacks (authored + Tailwind utility compositions),
 * missing @supports copies for translate/rotate/scale, zero-tolerance JS
 * patterns, and Head polyfill markers in prerendered HTML. Also asserts the
 * PostCSS plugin copy in scripts/ stays byte-identical to the app build's.
 *
 * Two pipeline differences from the app build are handled here without
 * relaxing the intent: Tailwind/minification may emit a color-mix fallback
 * as a preceding same-selector rule paired with an `@supports (color:
 * color-mix(...))` copy (instead of a same-rule duplicate), and Next's
 * shipped runtime contains guarded Object.hasOwn polyfill *definitions*
 * (`Object.hasOwn||...`) that feature-detect safely. Both still require the
 * static fallback / no bare Object.hasOwn calls in our own code.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { beforeAll, describe, expect, it } from "vitest";

const V2_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const STATIC_DIR = join(V2_ROOT, ".next/static");

function walk(dir: string, ext: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, ext, out);
    else if (path.endsWith(ext)) out.push(path);
  }
  return out.sort();
}

const ZERO_TOLERANCE_JS: Array<[string, RegExp]> = [
  ["Object.hasOwn", /Object\.hasOwn\b/g],
  ["structuredClone", /\bstructuredClone\b/g],
  ["Promise.any", /\bPromise\.any\b/g],
  ["logical assignment ??=", /\?\?=/g],
  ["logical assignment ||=", /\|\|=/g],
  ["logical assignment &&=", /&&=/g],
  ["RegExp lookbehind", /\(\?<[=!]/g],
];
/** Dependency runtime internals: allowed only with the Head polyfills. */
const POLYFILLED_JS: Array<[string, RegExp, string]> = [
  [".replaceAll(", /\.replaceAll\(/g, "String.prototype.replaceAll=function"],
  [".at(", /\.at\(/g, "Array.prototype.at=function"],
  ["AbortSignal.timeout", /\bAbortSignal\.timeout\b/g, "AbortSignal.timeout=function"],
];
const VIEWPORT_UNIT = /\d(?:dvh|svh|lvh)\b/;

describe("safari13.1 compat (v2 built output)", () => {
  beforeAll(() => {
    execFileSync("npm", ["run", "build"], {
      cwd: V2_ROOT,
      stdio: "pipe",
      timeout: 480_000,
      env: { ...process.env, NODE_ENV: "production", FORCE_COLOR: "0" },
    });
  }, 500_000);

  it("stays in sync with the app PostCSS plugin copy", () => {
    const mine = readFileSync(join(V2_ROOT, "scripts/safari13-postcss.mjs"), "utf8");
    const appCopy = readFileSync(join(V2_ROOT, "../app/scripts/safari13-postcss.mjs"), "utf8");
    expect(mine).toBe(appCopy);
  });

  it("emitted CSS: no bare inset, fallbacks precede color-mix/dvh, flex-gap + transform copies exist", () => {
    const violations: string[] = [];
    let flexFallbackRules = 0;
    const allCss: string[] = [];
    for (const file of walk(STATIC_DIR, ".css")) {
      const rel = relative(V2_ROOT, file);
      const css = readFileSync(file, "utf8");
      allCss.push(css);
      const root = postcss.parse(css, { from: file });
      root.walkRules((rule) => {
        if (rule.selector.includes(".no-flex-gap")) flexFallbackRules++;
        let skip = false;
        let anc: postcss.Node | undefined = rule.parent;
        while (anc && anc.type !== "root") {
          if (anc.type === "atrule" && /(keyframes|supports)/i.test((anc as postcss.AtRule).name)) skip = true;
          anc = anc.parent;
        }
        if (skip) return;
        const hasIndividual = rule.nodes.some(
          (n) => n.type === "decl" && ["translate", "rotate", "scale"].includes(n.prop.toLowerCase()),
        );
        if (!hasIndividual) return;
        const next = rule.next();
        let ok = false;
        if (next?.type === "atrule" && next.name === "supports") {
          for (const inner of next.nodes ?? []) {
            if (inner.type !== "rule" || inner.selector !== rule.selector) continue;
            if (inner.nodes.some((d) => d.type === "decl" && d.prop.toLowerCase() === "transform")) ok = true;
          }
        }
        if (!ok) violations.push(`${rel} ${rule.selector}: translate/rotate/scale without @supports transform fallback`);
      });
      const seenDecls: Array<{ selector: string; prop: string; value: string }> = [];
      root.walkDecls((decl) => {
        const prop = decl.prop.toLowerCase();
        const declSelector = decl.parent?.type === "rule" ? decl.parent.selector : "";
        const where = `${rel} ${decl.parent?.type === "rule" ? decl.parent.selector : ""} { ${decl.prop} }`;
        if (prop === "inset" || prop === "inset-inline" || prop === "inset-block") {
          violations.push(`${where}: bare inset shorthand`);
          return;
        }
        const rule = decl.parent;
        const earlierSameProp = (test: (value: string) => boolean): boolean => {
          if (rule?.type !== "rule") return false;
          for (const sib of rule.nodes) {
            if (sib === decl) break;
            if (sib.type === "decl" && sib.prop.toLowerCase() === prop && test(sib.value)) return true;
          }
          return false;
        };
        if (decl.value.includes("color-mix(")) {
          let inSupports = false;
          let anc = decl.parent?.parent;
          while (anc && anc.type !== "root") {
            if (anc.type === "atrule" && anc.params.includes("color-mix")) inSupports = true;
            anc = anc.parent;
          }
          // A fallback in an earlier same-selector rule counts too: Tailwind
          // emits some color-mix utilities as base rule + @supports copy,
          // and minification flattens nested @supports into that pair.
          const hasFallback =
            earlierSameProp((v) => !v.includes("color-mix(")) ||
            seenDecls.some(
              (s) => s.selector === declSelector && s.prop === prop && !s.value.includes("color-mix("),
            );
          if (!hasFallback && !(prop.startsWith("--") && inSupports)) {
            violations.push(`${where}: color-mix() without a preceding static fallback`);
          }
        }
        if (VIEWPORT_UNIT.test(decl.value)) {
          if (!earlierSameProp((v) => !VIEWPORT_UNIT.test(v))) {
            violations.push(`${where}: viewport unit without a preceding vh fallback`);
          }
        }
        seenDecls.push({ selector: declSelector, prop, value: decl.value });
      });
    }
    expect(violations).toEqual([]);
    expect(flexFallbackRules).toBeGreaterThan(50);
    expect(allCss.join("\n")).toMatch(/\.no-flex-gap \.flex\.gap-/);
  });

  it("emitted JS: zero-tolerance patterns absent, polyfilled ones only with the Head script", () => {
    const htmlFiles = walk(join(V2_ROOT, ".next/server/app"), ".html");
    const html = htmlFiles.map((f) => readFileSync(f, "utf8")).join("\n");
    expect(html).toContain('className+=" no-flex-gap"');
    for (const [, , marker] of POLYFILLED_JS) {
      expect(html.includes(marker), `missing polyfill marker ${marker}`).toBe(true);
    }
    const violations: string[] = [];
    for (const file of walk(STATIC_DIR, ".js")) {
      const rel = relative(V2_ROOT, file);
      const text = readFileSync(file, "utf8");
      for (const [label, pattern] of ZERO_TOLERANCE_JS) {
        for (const m of text.matchAll(pattern)) {
          if (label === "Object.hasOwn") {
            // Next's shipped runtime carries guarded polyfill definitions
            // (`Object.hasOwn||function...`, `Object.hasOwn||(Object.hasOwn=
            // function...)`): they feature-detect, so Safari 13 takes their
            // fallback branch. Bare calls (our own code) still fail above.
            const i = m.index ?? 0;
            const after = text.slice(i + "Object.hasOwn".length, i + "Object.hasOwn".length + 2);
            const before = text.slice(Math.max(0, i - 3), i);
            if (after === "||" || before === "||(") continue;
          }
          violations.push(`${rel}: ${label} near "${text.slice(Math.max(0, (m.index ?? 0) - 60), (m.index ?? 0) + 60).replace(/\s+/g, " ")}"`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
