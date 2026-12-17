/**
 * Safari 13.1 regression guard for v2 built output: runs the real
 * `next build`, then scans .next/static CSS/JS for the patterns Safari 13.1
 * cannot handle (mirrors app/tests/build/safari13-compat.test.ts):
 * bare inset shorthands, color-mix()/dvh without a preceding fallback,
 * missing flex-gap fallbacks (authored + Tailwind utility compositions),
 * missing @supports copies for translate/rotate/scale, zero-tolerance JS
 * patterns, and Head polyfill markers in prerendered HTML. Also asserts the
 * PostCSS plugin copy in scripts/ stays byte-identical to the app build's,
 * that the two flex-gap detection snippet copies (lib/safari13.ts and
 * ../app/src/pwa.ts) stay byte-identical, and — the negative case the
 * PR #156 gate F1 defect slipped past — that the shipped detection, run
 * in a real Chromium, leaves `no-flex-gap` OFF where flex gap works and
 * engages it only when the measurement fails.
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
import { createServer } from "node:http";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { beforeAll, describe, expect, it } from "vitest";
import { buildSafari13Script as appSafari13Script } from "../../../app/src/pwa";
import { buildSafari13Script as v2Safari13Script } from "../../lib/safari13";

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

  it("snippet copies stay byte-identical (app/src/pwa.ts vs lib/safari13.ts)", () => {
    expect(appSafari13Script()).toBe(v2Safari13Script());
  });

  it("flex-gap detection in a real browser: off where flex gap works, on when the measurement fails", async (ctx) => {
    // The negative case PR #156's guards missed (gate F1): they asserted
    // the class-adding marker exists in built HTML, never that the class
    // stays OFF in a gap-capable browser — while the shipped detection
    // measured in <head> (never laid out, scrollHeight always 0) and so
    // engaged the margin fallbacks in EVERY browser. This case runs the
    // shipped snippet, inlined in <head> exactly as the layouts ship it,
    // in a real Chromium. Playwright is an optional peer in this tree:
    // where no browser is installed the case skips rather than failing
    // the whole guard, but wherever Chromium is present it is a hard
    // assertion.
    let chromium: typeof import("playwright").chromium | undefined;
    try {
      ({ chromium } = await import("playwright"));
    } catch {
      chromium = undefined;
    }
    if (!chromium) {
      ctx.skip();
      return;
    }
    let browser: import("playwright").Browser;
    try {
      browser = await chromium.launch({ args: ["--no-sandbox"] });
    } catch {
      ctx.skip();
      return;
    }
    const htmlFor = (script: string) =>
      `<!doctype html><html><head><script>${script}</` + `script></head><body><p>probe</p></body></html>`;
    const pages: Record<string, string> = {
      "/app": htmlFor(appSafari13Script()),
      "/v2": htmlFor(v2Safari13Script()),
    };
    const server = createServer((req, res) => {
      res.writeHead(200, { "content-type": "text/html" });
      res.end(pages[req.url ?? ""] ?? pages["/v2"]);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    const base = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;
    try {
      for (const path of Object.keys(pages)) {
        // Gap-capable browser: the class must stay OFF, and the detection
        // must remove its test element afterwards.
        const page = await browser.newPage();
        await page.goto(base + path, { waitUntil: "load" });
        const modern = await page.evaluate(() => ({
          className: document.documentElement.className,
          strayDivs: document.body.querySelectorAll("div").length,
        }));
        expect(modern.className, `${path}: no-flex-gap must not engage in a gap-capable browser`).not.toContain(
          "no-flex-gap",
        );
        expect(modern.strayDivs, `${path}: detection must remove its test element`).toBe(0);
        await page.close();
        // Measurement forced to fail (flex gap genuinely unavailable):
        // the class MUST engage so the margin fallbacks apply.
        const noGapPage = await browser.newPage();
        await noGapPage.addInitScript(() => {
          Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
            configurable: true,
            get() {
              return 0;
            },
          });
        });
        await noGapPage.goto(base + path, { waitUntil: "load" });
        const noGapClass = await noGapPage.evaluate(() => document.documentElement.className);
        expect(noGapClass, `${path}: no-flex-gap must engage when the measurement fails`).toContain("no-flex-gap");
        await noGapPage.close();
      }
    } finally {
      await browser.close();
      server.close();
    }
  }, 120_000);
});
