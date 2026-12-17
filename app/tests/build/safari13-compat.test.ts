/**
 * Safari 13.1 regression guard: scans the BUILT css/js in dist/client for
 * the patterns Safari 13.1 cannot handle, so they cannot silently return.
 *
 * CSS (scripts/safari13-postcss.mjs + source @supports fallbacks):
 * - bare `inset:`/`inset-inline:`/`inset-block:` shorthands (14.1+) — the
 *   plugin expands them to physical longhands in emitted CSS;
 * - `color-mix()` (16.2+) without a static fallback for the same property
 *   earlier in the rule (custom properties carry the original behind
 *   `@supports (color: color-mix(...))` instead — esbuild drops same-rule
 *   duplicate custom declarations as dead);
 * - `dvh`/`svh`/`lvh` (15.4+) without a preceding `vh` fallback;
 * - `.no-flex-gap` margin fallbacks must exist for the core flex surfaces
 *   (flex `gap` is 14.5+; the Head script adds the class only there);
 * - `translate`/`rotate`/`scale` individual transform properties (14.1+)
 *   must carry an `@supports not` copy folded into `transform` (the tab
 *   medallion/disc centering rides on `translate: -50% 0`).
 *
 * JS (vite `target: safari13.1` + source rewrites + Head polyfills):
 * - zero tolerance: logical assignment (syntax, lowered at build),
 *   `Object.hasOwn`, `structuredClone`, `Promise.any`, RegExp lookbehind;
 * - allowed only via the inline Head polyfills (asserted present in the
 *   built HTML): `.replaceAll(`, `.at(`, `AbortSignal.timeout` — these are
 *   dependency internals (Vike/React) that cannot be rewritten in source.
 *   The service worker has no Head polyfill, so sw.js admits none of them.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { beforeAll, describe, expect, it } from "vitest";
import { runProductionBuild } from "./run-build";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CLIENT_DIR = join(APP_ROOT, "dist/client");

function walk(dir: string, exts: string[], out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry !== "node_modules") walk(path, exts, out);
    } else if (exts.some((ext) => path.endsWith(ext))) {
      out.push(path);
    }
  }
  return out.sort();
}

function contextOf(text: string, index: number): string {
  const start = Math.max(0, index - 60);
  return text.slice(start, index + 60).replace(/\s+/g, " ");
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

const POLYFILLED_JS: Array<[string, RegExp, string]> = [
  [".replaceAll(", /\.replaceAll\(/g, "String.prototype.replaceAll=function"],
  [".at(", /\.at\(/g, "Array.prototype.at=function"],
  ["AbortSignal.timeout", /\bAbortSignal\.timeout\b/g, "AbortSignal.timeout=function"],
];

const VIEWPORT_UNIT = /\d(?:dvh|svh|lvh)\b/;

describe("safari13.1 compat (built output)", () => {
  beforeAll(() => {
    runProductionBuild({ appRoot: APP_ROOT });
  }, 500_000);

  it("emitted CSS: no bare inset shorthands, every color-mix/dvh has a fallback", () => {
    const violations: string[] = [];
    let flexFallbackRules = 0;
    const allCss: string[] = [];
    for (const file of walk(CLIENT_DIR, [".css"])) {
      const rel = relative(APP_ROOT, file);
      const css = readFileSync(file, "utf8");
      allCss.push(css);
      const root = postcss.parse(css, { from: file });
      root.walkRules((rule) => {
        if (rule.selector.includes(".no-flex-gap")) flexFallbackRules++;
        // Individual transform properties need the @supports transform copy
        // immediately after the rule (keyframes/supports bodies exempt).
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
        if (!ok) {
          violations.push(`${rel} ${rule.selector}: translate/rotate/scale without @supports transform fallback`);
        }
      });
      root.walkDecls((decl) => {
        const prop = decl.prop.toLowerCase();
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
          // Custom-property originals moved behind @supports by the plugin
          // are covered by the static fallback in the base rule.
          let inSupports = false;
          let anc = decl.parent?.parent;
          while (anc && anc.type !== "root") {
            if (anc.type === "atrule" && anc.params.includes("color-mix")) inSupports = true;
            anc = anc.parent;
          }
          const hasFallback = earlierSameProp((v) => !v.includes("color-mix("));
          if (!hasFallback && !(prop.startsWith("--") && inSupports)) {
            violations.push(`${where}: color-mix() without a preceding static fallback`);
          }
        }
        if (VIEWPORT_UNIT.test(decl.value)) {
          const hasFallback = earlierSameProp((v) => !VIEWPORT_UNIT.test(v));
          if (!hasFallback) violations.push(`${where}: viewport unit without a preceding vh fallback`);
        }
      });
    }
    expect(violations).toEqual([]);
    // Flex-gap margin fallbacks cover the core surfaces (header, filter UI,
    // pagination): the class only engages where flex gap is missing.
    const joined = allCss.join("\n");
    expect(flexFallbackRules).toBeGreaterThan(100);
    for (const core of [".no-flex-gap .site-header-inner", ".no-flex-gap .filter-strip-list", ".no-flex-gap .pagination-list"]) {
      expect(joined.includes(core), `missing flex-gap fallback for ${core}`).toBe(true);
    }
  });

  it("emitted JS: zero-tolerance patterns absent, polyfilled ones only with the Head script", () => {
    const html = readFileSync(join(CLIENT_DIR, "index.html"), "utf8");
    // The inline compat script ships in every built document.
    expect(html).toContain('className+=" no-flex-gap"');
    for (const [, , marker] of POLYFILLED_JS) {
      expect(html.includes(marker), `missing polyfill marker ${marker}`).toBe(true);
    }

    const violations: string[] = [];
    for (const file of walk(CLIENT_DIR, [".js"])) {
      const rel = relative(APP_ROOT, file);
      const text = readFileSync(file, "utf8");
      const isSw = rel.endsWith("sw.js");
      for (const [label, pattern] of ZERO_TOLERANCE_JS) {
        for (const m of text.matchAll(pattern)) {
          violations.push(`${rel}: ${label} near "${contextOf(text, m.index ?? 0)}"`);
        }
      }
      if (isSw) {
        // No Head polyfills reach the service worker.
        for (const [label, pattern] of POLYFILLED_JS) {
          for (const m of text.matchAll(pattern)) {
            violations.push(`${rel}: ${label} near "${contextOf(text, m.index ?? 0)}"`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
