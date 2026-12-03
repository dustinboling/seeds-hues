/**
 * Crops A–Z bar fit at ≥768px (the silently-hidden-Z fix): the keys'
 * `flex: 1 0 44px` floor (26 × 44px = 1,144px) plus the strip's 28px end
 * padding needs ≥1,172px the /crop content column never reaches — the bar
 * overflows by ~one key at every desktop width and Z sits past the right
 * edge with no visible cue. The fix fits the row to its container at
 * ≥768px (keys may shrink, no runway padding, no fade) while the phone
 * (<768px) scroll design stays exactly as shipped. jsdom has no layout
 * engine, so this guard is structural, in the house style of
 * filter-strip-containment.test.ts: it asserts the fit declarations are
 * present in the shipped CSS (comments stripped, media blocks
 * brace-balanced), plus preservation assertions pinning what the fix must
 * not change. The three fit assertions fail on the pre-fix tree; the
 * preservation assertions pass there.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP_ROOT = fileURLToPath(new URL("../..", import.meta.url));

function walk(dir: string, exts: string[], out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      if (entry !== "node_modules") walk(path, exts, out);
    } else if (exts.some((ext) => path.endsWith(ext))) {
      out.push(path);
    }
  }
  return out;
}

/** All shipped stylesheets, comments stripped (same strip as css-coverage). */
function shippedCss(): string {
  const files = [...walk(join(APP_ROOT, "src"), [".css"]), ...walk(join(APP_ROOT, "pages"), [".css"])];
  expect(files.length).toBeGreaterThan(0);
  return files.map((file) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
}

/** Declaration text of every top-level `selector { ... }` block (exact selector). */
function ruleBlocks(css: string, selector: string): string[] {
  const blocks: string[] = [];
  const re = new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{`, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(css)) !== null) {
    // The regex requires `{` right after the selector (modulo whitespace),
    // so longer selectors (.az-key-empty, a.az-key:hover) never match.
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < css.length && depth > 0) {
      if (css[i] === "{") depth += 1;
      else if (css[i] === "}") depth -= 1;
      i += 1;
    }
    blocks.push(css.slice(match.index + match[0].length, i - 1));
  }
  return blocks;
}

/** Every @media block as {query, body}, braces balanced. */
function mediaBlocks(css: string): Array<{ query: string; body: string }> {
  const blocks: Array<{ query: string; body: string }> = [];
  const re = /@media\s*([^{]+)\{/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(css)) !== null) {
    const query = match[1];
    if (query === undefined) continue;
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < css.length && depth > 0) {
      if (css[i] === "{") depth += 1;
      else if (css[i] === "}") depth -= 1;
      i += 1;
    }
    blocks.push({ query: query.trim(), body: css.slice(match.index + match[0].length, i - 1) });
  }
  return blocks;
}

/** The shipped CSS with every @media block removed (base rules only). */
function baseCss(css: string): string {
  let out = "";
  let i = 0;
  const re = /@media\s*[^{]+\{/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(css)) !== null) {
    out += css.slice(i, match.index);
    let depth = 1;
    let j = match.index + match[0].length;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth += 1;
      else if (css[j] === "}") depth -= 1;
      j += 1;
    }
    i = j;
  }
  return out + css.slice(i);
}

function declarations(block: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of block.split(";")) {
    const colon = part.indexOf(":");
    if (colon === -1) continue;
    map.set(part.slice(0, colon).trim().toLowerCase(), part.slice(colon + 1).trim().toLowerCase());
  }
  return map;
}

/** min-width floor of a plain min-width query in px; null otherwise. */
function minWidthFloor(query: string): number | null {
  if (/max-width/i.test(query)) return null;
  const m = query.match(/min-width\s*:\s*([\d.]+)px/i);
  if (!m?.[1]) return null;
  const px = Number(m[1]);
  return Number.isFinite(px) ? px : null;
}

/** `selector` rule blocks living in an exactly-768px min-width query. */
function fitBlocks(css: string, selector: string): string[] {
  return mediaBlocks(css)
    .filter(({ query }) => minWidthFloor(query) === 768)
    .flatMap(({ body }) => ruleBlocks(body, selector));
}

/** flex-shrink the declarations resolve to (null when none is declared). */
function flexShrinkOf(decls: Map<string, string>): number | null {
  const explicit = decls.get("flex-shrink");
  if (explicit !== undefined) {
    const n = Number(explicit);
    return Number.isFinite(n) ? n : null;
  }
  const flex = decls.get("flex");
  if (flex === undefined) return null;
  if (flex === "none") return 0;
  const parts = flex.split(/\s+/).filter(Boolean);
  if (parts.length >= 3) {
    // `flex: <grow> <shrink> <basis>`
    const n = Number(parts[1]);
    return Number.isFinite(n) ? n : null;
  }
  if (parts.length === 2 && parts[1] !== undefined && /^-?[\d.]+$/.test(parts[1])) {
    // `flex: <grow> <shrink>` (a bare-number second value is the shrink).
    return Number(parts[1]);
  }
  // `flex: auto | initial | <grow> | <grow> <basis> | <basis>`: shrink is 1.
  return 1;
}

/** flex-grow the declarations pin (null when cascading from the base rule). */
function flexGrowOf(decls: Map<string, string>): number | null {
  const explicit = decls.get("flex-grow");
  if (explicit !== undefined) {
    const n = Number(explicit);
    return Number.isFinite(n) ? n : null;
  }
  const flex = decls.get("flex");
  if (flex === undefined || flex === "none") return flex === "none" ? 0 : null;
  const first = flex.split(/\s+/).filter(Boolean)[0];
  if (first === undefined || !/^-?[\d.]+$/.test(first)) return null;
  return Number(first);
}

/** flex-basis the declarations pin (null when cascading from the base rule). */
function flexBasisOf(decls: Map<string, string>): string | null {
  const explicit = decls.get("flex-basis");
  if (explicit !== undefined) return explicit;
  const flex = decls.get("flex");
  if (flex === undefined || flex === "none" || flex === "auto" || flex === "initial") return null;
  const parts = flex.split(/\s+/).filter(Boolean);
  if (parts.length >= 3) return parts[2] ?? null;
  if (parts.length === 2 && parts[1] !== undefined && !/^-?[\d.]+$/.test(parts[1])) return parts[1];
  if (parts.length === 1 && parts[0] !== undefined && !/^-?[\d.]+$/.test(parts[0])) return parts[0];
  return null;
}

/** Whether the declarations genuinely disable the ::after fade. */
function fadeDisabled(decls: Map<string, string>): boolean {
  if (decls.get("display") === "none") return true;
  if (decls.get("visibility") === "hidden") return true;
  if (decls.get("opacity") === "0") return true;
  if (decls.get("content") === "none") return true;
  return false;
}

/** Whether the declarations zero the strip's scroll-runway end padding. */
function endPaddingZero(decls: Map<string, string>): boolean {
  const end = decls.get("padding-inline-end");
  if (end !== undefined) return end === "0" || end === "0px";
  const inline = decls.get("padding-inline");
  if (inline !== undefined) {
    const parts = inline.split(/\s+/).filter(Boolean);
    const endPart = parts.length > 1 ? parts[1] : parts[0];
    return endPart === "0" || endPart === "0px";
  }
  return false;
}

describe("crop A–Z bar fit at ≥768px", () => {
  it("lets the keys shrink inside a 768px min-width block", () => {
    const fitting = fitBlocks(shippedCss(), ".az-key").filter((block) => {
      const shrink = flexShrinkOf(declarations(block));
      return shrink !== null && shrink >= 1;
    });
    expect(
      fitting.length,
      "a @media (min-width: 768px) .az-key rule must permit shrink " +
        "(flex shorthand with shrink ≥ 1, or flex-shrink: 1+): the 26 × 44px never-shrink floor " +
        "overflows the content column by ~one key at every desktop width, hiding Z",
    ).toBeGreaterThan(0);
    // Grow retained: wide columns still fill the bar exactly as today, and
    // the basis stays 44px — only the shrink changes.
    for (const block of fitting) {
      const decls = declarations(block);
      const grow = flexGrowOf(decls);
      const basis = flexBasisOf(decls);
      expect(
        grow === null || grow === 1,
        "the fit rule keeps grow at 1 (declare `flex: 1 1 44px`, or cascade grow from the base rule)",
      ).toBe(true);
      expect(
        basis === null || basis === "44px",
        "the fit rule keeps the 44px basis (declare `flex: 1 1 44px`, or cascade it from the base rule)",
      ).toBe(true);
    }
  });

  it("disables the right-edge fade at ≥768px", () => {
    const disabled = fitBlocks(shippedCss(), ".az-sticky::after").filter((block) =>
      fadeDisabled(declarations(block)),
    );
    expect(
      disabled.length,
      "a @media (min-width: 768px) .az-sticky::after rule must disable the fade (e.g. display: none): " +
        "nothing lies beyond the fitted bar, so a fade would falsely imply more content",
    ).toBeGreaterThan(0);
  });

  it("removes the strip's scroll-runway end padding at ≥768px", () => {
    const flush = fitBlocks(shippedCss(), ".az-scroll").filter((block) =>
      endPaddingZero(declarations(block)),
    );
    expect(
      flush.length,
      "a @media (min-width: 768px) .az-scroll rule must zero the end padding: " +
        "the 28px scroll runway would otherwise sit as an empty gap after Z",
    ).toBeGreaterThan(0);
  });

  it("keeps the base key rule unshrinkable (phone scroll design untouched)", () => {
    const blocks = ruleBlocks(baseCss(shippedCss()), ".az-key");
    expect(blocks.length, "the base .az-key rule still exists outside any media block").toBeGreaterThan(0);
    const shrink = flexShrinkOf(declarations(blocks.join(";")));
    expect(shrink, "the base .az-key rule still forbids shrink (flex: 1 0 44px or equivalent)").toBe(0);
  });

  it("preserves the phone strip, fade, key box, and the overflow safety net", () => {
    const base = baseCss(shippedCss());
    const scroll = declarations(ruleBlocks(base, ".az-scroll").join(";"));
    expect(scroll.get("display"), "base .az-scroll stays a flex row").toBe("flex");
    expect(scroll.get("flex-wrap"), "base .az-scroll never wraps").toBe("nowrap");
    expect(
      ["auto", "scroll"],
      "base .az-scroll keeps its own horizontal scroll (the ≥768px safety net)",
    ).toContain(scroll.get("overflow-x"));
    expect(scroll.get("padding-inline-end"), "base .az-scroll keeps the 28px scroll runway").toBe("28px");
    expect(scroll.get("scrollbar-width"), "base .az-scroll keeps its hidden scrollbar").toBe("none");
    expect(scroll.get("touch-action"), "base .az-scroll keeps swipe scroll").toContain("pan-x");
    const fade = declarations(ruleBlocks(base, ".az-sticky::after").join(";"));
    expect(fade.get("width"), "base fade keeps its 24px width").toBe("24px");
    expect(fade.get("content"), "base fade still renders").toBe('""');
    const key = declarations(ruleBlocks(base, ".az-key").join(";"));
    expect(key.get("height"), "key height stays 44px").toBe("44px");
    const sticky = declarations(ruleBlocks(base, ".az-sticky").join(";"));
    expect(sticky.get("padding-block"), "bar padding stays 4px (52px total)").toBe("4px");
    const empty = declarations(ruleBlocks(base, ".az-key-empty").join(";"));
    expect(empty.get("position"), ".az-key-empty keeps position: relative (the sr-only containing block)").toBe(
      "relative",
    );
    // The ≥768px rules add fit only: they must not take the strip's scroll
    // away, resize keys, or restyle the bar box.
    for (const block of fitBlocks(shippedCss(), ".az-scroll")) {
      const overflow = declarations(block).get("overflow-x");
      expect(
        overflow === undefined || overflow === "auto" || overflow === "scroll",
        "the fit rules keep overflow-x: auto on .az-scroll as a safety net",
      ).toBe(true);
    }
    for (const block of fitBlocks(shippedCss(), ".az-key")) {
      expect(declarations(block).has("height"), "the fit rules never resize the 44px key height").toBe(false);
    }
    for (const block of fitBlocks(shippedCss(), ".az-sticky")) {
      const decls = declarations(block);
      expect(
        decls.has("padding-block") || decls.has("padding"),
        "the fit rules never restyle the 52px bar box",
      ).toBe(false);
    }
  });
});
