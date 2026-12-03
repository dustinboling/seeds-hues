/**
 * Brand script logo (gold-ink fix): `HuesLogo` renders the master artwork
 * INLINE — the main site's own mechanism (inline `<svg>`, one `<path
 * fill="currentColor">`, confirmed against hues.flowers' served header) — so
 * the script draws in the ruled accent-ink token through `color`, exactly
 * like the "Seed Directory" wordmark beside it. The public asset stays the
 * master of record: LG-1 reads it at test time so the inline copy can never
 * silently drift. Every test below fails on the pre-fix tree for the reason
 * named (base renders `<img src="/brand/hues-logo.svg">`, whose hard-coded
 * #2E4438 fill no CSS can reach).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HuesLogo } from "../../src/components/HuesLogo.js";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SHELL_CSS = fileURLToPath(new URL("../../src/shell.css", import.meta.url));
const MASTER_SVG = fileURLToPath(new URL("../../public/brand/hues-logo.svg", import.meta.url));
const THIS_TEST = "tests/unit/brand-logo.test.tsx";
const SYNC_SCRIPT = "scripts/sync-theme-assets.mjs";

const shell = readFileSync(SHELL_CSS, "utf8");
const master = readFileSync(MASTER_SVG, "utf8");

/** Every `{ ... }` body for an exact selector, in source order (header-identity style). */
function blocks(css: string, selector: string): string[] {
  const out: string[] = [];
  const pattern = new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`, "g");
  for (const match of css.matchAll(pattern)) {
    if (match[1] !== undefined) out.push(match[1]);
  }
  return out;
}

/** Values of one `prop: value;` declaration across rule bodies, in order. */
function declarations(bodies: string[], prop: string): string[] {
  const out: string[] = [];
  const pattern = new RegExp(`${prop}\\s*:\\s*([^;]+);`, "g");
  for (const body of bodies) {
    for (const match of body.matchAll(pattern)) {
      if (match[1] !== undefined) out.push(match[1].trim());
    }
  }
  return out;
}

/** First `attr="value"` on the first `<tag ...>` in a markup string. */
function attr(markup: string, tag: string, name: string): string | undefined {
  return markup.match(new RegExp(`<${tag}\\b[^>]*?${name}="([^"]*)"`, "s"))?.[1];
}

/** Files under `dir` (relative posix paths) whose text contains `needle`. */
function filesContaining(dir: string, needle: string): string[] {
  const TEXT_EXTS = new Set([".ts", ".tsx", ".mts", ".mjs", ".js", ".cjs", ".css", ".html", ".json", ".jsonc", ".md"]);
  const SKIP_DIRS = new Set(["node_modules", "dist", "dist-server", "dist-worker", "coverage"]);
  const hits: string[] = [];
  const walk = (abs: string): void => {
    for (const entry of readdirSync(abs, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(join(abs, entry.name));
      } else if ([...TEXT_EXTS].some((ext) => entry.name.endsWith(ext))) {
        const file = join(abs, entry.name);
        if (readFileSync(file, "utf8").includes(needle)) {
          hits.push(relative(APP_ROOT, file).split(sep).join("/"));
        }
      }
    }
  };
  walk(dir);
  return hits.sort();
}

const masterD = attr(master, "path", "d");
const masterViewBox = attr(master, "svg", "viewBox");
expect(masterD, "master asset carries no path d").toBeDefined();
expect(masterViewBox, "master asset carries no svg viewBox").toBeDefined();

describe("LG-1 inline + provenance lock", () => {
  const html = renderToStaticMarkup(createElement(HuesLogo, { className: "site-logo" }));

  it("renders an inline <svg>, not an <img> (base: <img>)", () => {
    expect(html).toContain("<svg");
    expect(html, "an <img>'s internal fill cannot be reached by CSS").not.toContain("<img");
  });

  it("paints the path with currentColor (base: no path at all)", () => {
    const [path] = html.match(/<path\b[^>]*>/g) ?? [];
    expect(path).toBeDefined();
    expect(path).toContain('fill="currentColor"');
  });

  it("path data is byte-identical to the master asset at test time (base: no path)", () => {
    expect(attr(html, "path", "d")).toBe(masterD);
  });

  it("keeps the master's viewBox and the 121x39 intrinsic size (base: no viewBox)", () => {
    expect(attr(html, "svg", "viewBox")).toBe(masterViewBox);
    expect(attr(html, "svg", "width")).toBe("121");
    expect(attr(html, "svg", "height")).toBe("39");
  });

  it("stays decorative: aria-hidden, unfocusable, className passthrough (base: no aria-hidden)", () => {
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
    expect(attr(html, "svg", "class")).toBe("site-logo");
  });

  it("emits no image preload (base: React 19 hoists one for the non-lazy <img>)", () => {
    expect(html).not.toContain('as="image"');
  });
});

describe("LG-2 token color", () => {
  it(".site-logo draws in accent-ink (base: declares no color)", () => {
    expect(declarations(blocks(shell, ".site-logo"), "color")).toEqual(["var(--sys-color-accent-ink)"]);
  });

  it(".site-footer-logo draws in accent-ink (base: declares no color)", () => {
    expect(declarations(blocks(shell, ".site-footer-logo"), "color")).toEqual(["var(--sys-color-accent-ink)"]);
  });

  it("neither logo block carries a hex literal (token references only)", () => {
    for (const selector of [".site-logo", ".site-footer-logo"]) {
      for (const body of blocks(shell, selector)) {
        expect(body, `${selector} carries a hex literal`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      }
    }
  });
});

describe("LG-3 no image consumer left", () => {
  it("no file under src renders or preloads the logo image (base: HuesLogo.tsx does)", () => {
    expect(filesContaining(join(APP_ROOT, "src"), "brand/hues-logo.svg")).toEqual([]);
  });

  it("the only remaining references under app/ are the sync script and this test (base: + HuesLogo.tsx)", () => {
    expect(filesContaining(APP_ROOT, "brand/hues-logo.svg")).toEqual([SYNC_SCRIPT, THIS_TEST].sort());
  });
});
