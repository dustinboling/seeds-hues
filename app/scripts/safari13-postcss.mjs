/**
 * Safari 13.1 compatibility transforms for shipped CSS (built CSS only;
 * sources stay modern). Safari 13.1 lacks: the `inset` shorthand (14.1+),
 * `color-mix()` (16.2+), flexbox `gap` (14.5+; grid gap is fine), the
 * `dvh` viewport units (15.4+), and the individual transform properties
 * `translate`/`rotate`/`scale` (14.1+). Every transform is cascade-safe in modern
 * browsers: longhands replace the shorthand 1:1, fallbacks are inserted
 * BEFORE the modern declaration (same property, so the modern value still
 * wins where supported), and flex-gap margins are gated on the
 * `.no-flex-gap` class the inline Head script adds only where flex gap is
 * actually missing. Aspect-ratio fallbacks live in the source stylesheets
 * under `@supports not (aspect-ratio: 1/1)`.
 *
 * The regression guard (tests/build/safari13-compat.test.ts) scans the
 * built CSS/JS for these patterns so they cannot silently come back.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";

/** Split on whitespace at paren depth 0 (keeps var()/calc() intact). */
function splitTopLevel(value) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const ch of value.trim()) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (depth === 0 && /\s/.test(ch)) {
      if (cur) parts.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur) parts.push(cur);
  return parts;
}

/** Split on commas at paren depth 0. */
function splitCommas(value) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  return parts.map((p) => p.trim());
}

// ---------------------------------------------------------------- tokens

let tokenCache = null;

function loadTokenMap(files) {
  const key = files.join("\n");
  if (tokenCache && tokenCache.key === key) return tokenCache.map;
  const map = new Map();
  for (const file of files) {
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;]+?)\s*(?=;)/g)) {
      map.set(m[1], m[2].trim());
    }
  }
  tokenCache = { key, map };
  return map;
}

/** Parse a concrete color token to { r, g, b, a }; null when not concrete. */
function parseColor(token) {
  const t = token.trim().toLowerCase();
  if (t === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hex = /^#([0-9a-f]{3,8})$/.exec(t);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length === 6 || h.length === 8) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
      };
    }
    return null;
  }
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(t);
  if (rgb) {
    return { r: +rgb[1], g: +rgb[2], b: +rgb[3], a: rgb[4] === undefined ? 1 : +rgb[4] };
  }
  return null;
}

/** Resolve a color expression (hex, transparent, var(--token)…) to {r,g,b,a}. */
function resolveColor(token, tokenMap, depth = 0) {
  const direct = parseColor(token.trim());
  if (direct) return direct;
  const varMatch = /^var\(\s*(--[\w-]+)\s*(?:,[\s\S]*)?\)$/.exec(token.trim());
  if (varMatch && depth < 8) {
    const raw = tokenMap.get(varMatch[1]);
    if (raw !== undefined) return resolveColor(raw, tokenMap, depth + 1);
  }
  return null;
}

function formatColor({ r, g, b, a }) {
  const R = Math.round(r);
  const G = Math.round(g);
  const B = Math.round(b);
  if (a >= 0.999) return `rgb(${R}, ${G}, ${B})`;
  const A = Math.round(a * 100) / 100;
  return `rgba(${R}, ${G}, ${B}, ${A})`;
}

// -------------------------------------------------------------- color-mix

/** One side of a color-mix(): a color token plus optional percentage. */
function parseMixSide(part) {
  const tokens = splitTopLevel(part);
  let pct = null;
  let colorTokens = tokens;
  const last = tokens[tokens.length - 1];
  if (tokens.length > 1 && /^-?[\d.]+%$/.test(last)) {
    pct = parseFloat(last);
    colorTokens = tokens.slice(0, -1);
  }
  return { color: colorTokens.join(" "), pct };
}

/**
 * Static fallback for one color-mix() body. Both colors static → the exact
 * premultiplied mix as rgb()/rgba() (comma syntax: Safari 13 parses neither
 * `color-mix` nor space-separated rgb()). A mix against transparency keeps
 * the solid color at the mix alpha. An unresolvable color falls back to that
 * solid token itself (nearest solid token).
 */
function colorMixFallback(inner, tokenMap) {
  const parts = splitCommas(inner);
  if (parts.length !== 3 || !/^in\s+[\w-]+$/.test(parts[0])) return null;
  const A = parseMixSide(parts[1]);
  const B = parseMixSide(parts[2]);
  const colorA = resolveColor(A.color, tokenMap);
  if (!colorA) return A.color;
  const colorB = resolveColor(B.color, tokenMap);
  if (!colorB) return formatColor(colorA);
  let pA = A.pct;
  let pB = B.pct;
  if (pA === null && pB === null) {
    pA = 50;
    pB = 50;
  } else if (pA === null) {
    pA = 100 - pB;
  } else if (pB === null) {
    pB = 100 - pA;
  }
  const sum = pA + pB;
  if (sum <= 0) return formatColor(colorA);
  const wA = pA / sum;
  const wB = pB / sum;
  const a = colorA.a * wA + colorB.a * wB;
  const channel = (caa, cbb) =>
    a > 0 ? (caa * colorA.a * wA + cbb * colorB.a * wB) / a : 0;
  return formatColor({
    r: channel(colorA.r, colorB.r),
    g: channel(colorA.g, colorB.g),
    b: channel(colorA.b, colorB.b),
    a,
  });
}

/** Replace every color-mix() in a value with its static fallback. */
function replaceColorMix(value, tokenMap) {
  let out = "";
  let rest = value;
  let changed = false;
  for (;;) {
    const start = rest.indexOf("color-mix(");
    if (start === -1) {
      out += rest;
      break;
    }
    let depth = 0;
    let end = -1;
    for (let i = start + "color-mix".length; i < rest.length; i++) {
      if (rest[i] === "(") depth++;
      if (rest[i] === ")") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) {
      out += rest;
      break;
    }
    const inner = rest.slice(start + "color-mix(".length, end);
    const fallback = colorMixFallback(inner, tokenMap);
    if (fallback === null) {
      out += rest.slice(0, end + 1);
    } else {
      out += rest.slice(0, start) + fallback;
      changed = true;
    }
    rest = rest.slice(end + 1);
  }
  return changed ? out : value;
}

// ------------------------------------------------------------------- inset

const INSET_LONGHANDS = {
  inset: ["top", "right", "bottom", "left"],
  "inset-inline": ["left", "right"],
  "inset-block": ["top", "bottom"],
};

/** Expand inset shorthands to physical longhands (Safari 13 parses those). */
function expandInset(decl) {
  const props = INSET_LONGHANDS[decl.prop];
  const values = splitTopLevel(decl.value);
  if (!props || values.length === 0 || values.length > props.length) return;
  let sides;
  if (props.length === 4) {
    sides =
      values.length === 1
        ? [values[0], values[0], values[0], values[0]]
        : values.length === 2
          ? [values[0], values[1], values[0], values[1]]
          : values.length === 3
            ? [values[0], values[1], values[2], values[1]]
            : values;
  } else {
    sides = values.length === 1 ? [values[0], values[0]] : values;
  }
  props.forEach((prop, i) => {
    const clone = decl.clone({ prop, value: sides[i] });
    decl.before(clone);
  });
  decl.remove();
}

// --------------------------------------------------------------- flex gap

const CHAIN_SEP = "\u0001";

function chainOf(node) {
  const parts = [];
  let p = node.parent;
  while (p && p.type !== "root") {
    if (p.type === "atrule") parts.unshift(`${p.name}:${p.params}`);
    p = p.parent;
  }
  return parts.join(CHAIN_SEP);
}

function prefixChains(chain) {
  if (!chain) return [""];
  const segs = chain.split(CHAIN_SEP);
  const out = [""];
  for (let i = 1; i <= segs.length; i++) out.push(segs.slice(0, i).join(CHAIN_SEP));
  return out;
}

function newFlexState() {
  return {
    displayFlex: undefined,
    direction: undefined,
    wrap: undefined,
    gapRow: undefined,
    gapCol: undefined,
    // Author margins on the container itself (last value wins): the wrap
    // compensation margin skips a side only when a non-zero author margin
    // already owns it (an author `margin: 0` must not block compensation).
    marginTop: undefined,
    marginRight: undefined,
    marginBottom: undefined,
    marginLeft: undefined,
    lastNode: null,
  };
}

/** Merge a (possibly inherited) state: later defined fields win. */
function mergeFlexState(into, from) {
  if (!from) return into;
  for (const k of [
    "displayFlex",
    "direction",
    "wrap",
    "gapRow",
    "gapCol",
    "marginTop",
    "marginRight",
    "marginBottom",
    "marginLeft",
  ]) {
    if (from[k] !== undefined) into[k] = from[k];
  }
  if (from.lastNode) into.lastNode = from.lastNode;
  return into;
}

/** True when an author container margin owns the side (blocks compensation). */
function marginBlocksCompensation(v) {
  if (v === undefined) return false;
  const t = v.trim().toLowerCase();
  return t !== "auto" && usableGap(t);
}

function sameFlexState(a, b) {
  return (
    a.displayFlex === b.displayFlex &&
    a.direction === b.direction &&
    a.wrap === b.wrap &&
    a.gapRow === b.gapRow &&
    a.gapCol === b.gapCol
  );
}

/** A gap value that actually spaces (not unset / normal / zero). */
function usableGap(v) {
  if (v === undefined) return false;
  const t = v.trim();
  return t !== "" && t.toLowerCase() !== "normal" && !/^0(\.0+)?[a-z%]*$/i.test(t);
}

/** Negative of a gap value for the container compensation margin. */
function negateGap(v) {
  const t = v.trim();
  if (t.startsWith("-")) return null;
  if (/^[\d.]+[a-z%]*$/i.test(t)) return `-${t}`;
  return `calc(${t} * -1)`;
}

function fallbackSelector(selector) {
  const s = selector.trim();
  if (/^(html|:root)(?=[\s>+~:.#]|$|\[)/.test(s)) {
    return s.replace(/^(html|:root)/, "html.no-flex-gap");
  }
  return `.no-flex-gap ${s}`;
}

/**
 * Margin-technique rules for one effective flex container, or [] when the
 * container needs no fallback. Nowrap containers space via `> * + *`
 * (later author child margins still override — emitted right after the
 * container rule). Wrapping containers space every item and pull the
 * container back by the gap (skipped per-side where the author already
 * sets that container margin).
 */
function flexFallbackRules(selector, eff) {
  if (eff.displayFlex !== true) return [];
  if (selector.includes("::") || selector.startsWith(".no-flex-gap")) return [];
  const dir = (eff.direction || "row").trim().toLowerCase();
  const reverse = dir.endsWith("-reverse");
  const horizontal = dir.startsWith("row");
  const wrap = eff.wrap === "wrap" || eff.wrap === "wrap-reverse";
  const mainGap = horizontal ? eff.gapCol : eff.gapRow;
  const crossGap = horizontal ? eff.gapRow : eff.gapCol;
  const base = fallbackSelector(selector);
  const rules = [];
  const siblingProp = horizontal
    ? reverse
      ? "margin-right"
      : "margin-left"
    : reverse
      ? "margin-bottom"
      : "margin-top";
  if (!wrap) {
    if (usableGap(mainGap)) {
      rules.push({ kind: "sibling", selector: `${base} > * + *`, decls: [[siblingProp, mainGap.trim()]] });
    }
    return rules;
  }
  const childDecls = [];
  const containerDecls = [];
  // Wrapping main axis: trailing margin per item (physical side opposite
  // main-start), container pulled back by the same amount per axis.
  const mainProp = horizontal
    ? reverse
      ? "margin-left"
      : "margin-right"
    : reverse
      ? "margin-top"
      : "margin-bottom";
  const SIDE_KEY = {
    "margin-left": "marginLeft",
    "margin-right": "marginRight",
    "margin-top": "marginTop",
    "margin-bottom": "marginBottom",
  };
  if (usableGap(mainGap)) {
    childDecls.push([mainProp, mainGap.trim()]);
    if (!marginBlocksCompensation(eff[SIDE_KEY[mainProp]])) {
      const neg = negateGap(mainGap);
      if (neg) containerDecls.push([mainProp, neg]);
    }
  }
  // Cross axis: bottom (row wrap) or right (column wrap) margin per item.
  const crossProp = horizontal ? "margin-bottom" : "margin-right";
  if (usableGap(crossGap)) {
    childDecls.push([crossProp, crossGap.trim()]);
    const crossSide = horizontal ? "marginBottom" : "marginRight";
    if (!marginBlocksCompensation(eff[crossSide])) {
      const neg = negateGap(crossGap);
      if (neg) containerDecls.push([crossProp, neg]);
    }
  }
  if (childDecls.length) rules.push({ kind: "children", selector: `${base} > *`, decls: childDecls });
  if (containerDecls.length) rules.push({ kind: "container", selector: base, decls: containerDecls });
  return rules;
}

/**
 * Partial flex state contributed by one declaration (display/direction/
 * wrap/gap/margin), or null when the declaration is irrelevant. Shared by
 * the authored-selector pass and the utility class-set pass.
 */
function flexPartialFromDecl(decl) {
  const prop = decl.prop.toLowerCase();
  const value = decl.value.trim();
  const isFlex =
    prop === "display" ||
    prop === "flex-direction" ||
    prop === "flex-wrap" ||
    prop === "gap" ||
    prop === "row-gap" ||
    prop === "column-gap";
  const isMargin =
    prop === "margin" ||
    prop === "margin-top" ||
    prop === "margin-right" ||
    prop === "margin-bottom" ||
    prop === "margin-left" ||
    prop === "margin-inline" ||
    prop === "margin-inline-start" ||
    prop === "margin-inline-end" ||
    prop === "margin-block" ||
    prop === "margin-block-start" ||
    prop === "margin-block-end";
  if (!isFlex && !isMargin) return null;
  const st = newFlexState();
  if (prop === "display") st.displayFlex = value === "flex" || value === "inline-flex";
  else if (prop === "flex-direction") st.direction = value.toLowerCase();
  else if (prop === "flex-wrap") st.wrap = value.toLowerCase();
  else if (prop === "gap") {
    const parts = splitTopLevel(value);
    if (parts.length === 1) {
      st.gapRow = parts[0];
      st.gapCol = parts[0];
    } else if (parts.length >= 2) {
      st.gapRow = parts[0];
      st.gapCol = parts[1];
    }
  } else if (prop === "row-gap") st.gapRow = value;
  else if (prop === "column-gap") st.gapCol = value;
  else if (prop === "margin") {
    const mv = splitTopLevel(value);
    if (mv.length === 1) {
      st.marginTop = st.marginRight = st.marginBottom = st.marginLeft = mv[0];
    } else if (mv.length === 2) {
      st.marginTop = st.marginBottom = mv[0];
      st.marginRight = st.marginLeft = mv[1];
    } else if (mv.length === 3) {
      st.marginTop = mv[0];
      st.marginRight = mv[1];
      st.marginBottom = mv[2];
    } else if (mv.length >= 4) {
      st.marginTop = mv[0];
      st.marginRight = mv[1];
      st.marginBottom = mv[2];
      st.marginLeft = mv[3];
    }
  } else if (prop === "margin-top") st.marginTop = value;
  else if (prop === "margin-right") st.marginRight = value;
  else if (prop === "margin-bottom") st.marginBottom = value;
  else if (prop === "margin-left") st.marginLeft = value;
  else if (prop === "margin-inline") {
    const mv = splitTopLevel(value);
    st.marginLeft = mv[0];
    st.marginRight = mv.length > 1 ? mv[1] : mv[0];
  } else if (prop === "margin-inline-start") st.marginLeft = value;
  else if (prop === "margin-inline-end") st.marginRight = value;
  else if (prop === "margin-block") {
    const mv = splitTopLevel(value);
    st.marginTop = mv[0];
    st.marginBottom = mv.length > 1 ? mv[1] : mv[0];
  } else if (prop === "margin-block-start") st.marginTop = value;
  else if (prop === "margin-block-end") st.marginBottom = value;
  return { state: st, isFlex };
}

/** Insert grouped fallback rules immediately after their anchor nodes. */
function insertGroupedRules(byNode) {
  for (const [node, rules] of byNode) {
    for (let i = rules.length - 1; i >= 0; i--) {
      const rule = postcss.rule({ selector: rules[i].selector });
      for (const [prop, value] of rules[i].decls) {
        rule.append(postcss.decl({ prop, value }));
      }
      node.after(rule);
    }
  }
}

function addFlexFallbacks(root) {
  const contexts = new Map(); // chain -> Map<selector, state>
  const ensure = (chain, selector) => {
    if (!contexts.has(chain)) contexts.set(chain, new Map());
    const bySel = contexts.get(chain);
    if (!bySel.has(selector)) bySel.set(selector, newFlexState());
    return bySel.get(selector);
  };
  root.walkRules((rule) => {
    const chain = chainOf(rule);
    let selectors;
    try {
      selectors = rule.selectors;
    } catch {
      selectors = [rule.selector];
    }
    rule.walkDecls((decl) => {
      const partial = flexPartialFromDecl(decl);
      if (!partial) return;
      for (const selector of selectors) {
        const st = ensure(chain, selector.trim());
        if (partial.isFlex) st.lastNode = rule;
        mergeFlexState(st, partial.state);
      }
    });
  });

  const effectiveFor = (chain, selector) => {
    const eff = newFlexState();
    for (const prefix of prefixChains(chain)) {
      mergeFlexState(eff, contexts.get(prefix)?.get(selector));
    }
    return eff;
  };

  // Group emissions by insertion node (the last contributing rule).
  const byNode = new Map();
  for (const [chain, bySel] of contexts) {
    const parentChain = chain ? chain.split(CHAIN_SEP).slice(0, -1).join(CHAIN_SEP) : null;
    for (const selector of bySel.keys()) {
      const eff = effectiveFor(chain, selector);
      if (!eff.lastNode) continue;
      if (parentChain !== null) {
        const parentEff = effectiveFor(parentChain, selector);
        // Unchanged from the parent context: the parent fallback covers it.
        if (parentEff.displayFlex !== undefined && sameFlexState(eff, parentEff)) continue;
      }
      // Insert into this context's own contributing rule when it changed
      // something there; otherwise inherited rules were already emitted at
      // the parent context.
      const own = bySel.get(selector);
      const node = own.lastNode || eff.lastNode;
      const emissions = [];
      // The parent context's fallback still applies at this width: reset
      // exactly the margins it set before applying this context's own.
      // (Covers direction flips and flex→grid/display-off switches.)
      if (parentChain !== null) {
        const parentEff = effectiveFor(parentChain, selector);
        if (parentEff.displayFlex === true) {
          for (const pr of flexFallbackRules(selector, parentEff)) {
            emissions.push({
              kind: pr.kind,
              selector: pr.selector,
              decls: pr.decls.map(([p]) => [p, "0"]),
            });
          }
        }
      }
      emissions.push(...flexFallbackRules(selector, eff));
      for (const r of emissions) {
        if (!byNode.has(node)) byNode.set(node, []);
        byNode.get(node).push(r);
      }
    }
  }
  insertGroupedRules(byNode);
}

// ------------------------------------------------ utility-class flex gap

/**
 * Utility-framework compositions (Tailwind): display/direction/wrap/gap
 * arrive as separate single-class rules, so the same-selector pass cannot
 * pair them. When `utilityClassSets` is provided (class-name sets extracted
 * from component string literals by the build config), synthesize the
 * fallback per co-occurring set: the effective flex state merges the set's
 * class rules in document order (cascade order) per breakpoint context,
 * reusing the authored pass's emission and reset logic.
 */
function unescapeClassSelector(selector) {
  const t = selector.trim();
  if (!t.startsWith(".")) return null;
  const body = t.slice(1);
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === ":" || ch === ">" || ch === "+" || ch === "~" || ch === "," || ch === "[" || /\s/.test(ch)) {
      return null;
    }
  }
  return body.replace(/\\(.)/g, "$1");
}

function addUtilityFlexFallbacks(root, classSets) {
  if (!classSets?.length) return;
  const byChain = new Map(); // chain -> Map token -> {selectorText, entries}
  let order = 0;
  root.walkRules((rule) => {
    let anc = rule.parent;
    let skip = false;
    while (anc && anc.type !== "root") {
      if (anc.type === "atrule") {
        const name = anc.name.toLowerCase();
        if (name === "supports" || name.endsWith("keyframes")) skip = true;
      }
      anc = anc.parent;
    }
    if (skip) return;
    const token = unescapeClassSelector(rule.selector);
    if (!token) return;
    const chain = chainOf(rule);
    if (!byChain.has(chain)) byChain.set(chain, new Map());
    const byToken = byChain.get(chain);
    if (!byToken.has(token)) byToken.set(token, { selectorText: rule.selector.trim(), entries: [] });
    const rec = byToken.get(token);
    rule.walkDecls((decl) => {
      const partial = flexPartialFromDecl(decl);
      if (!partial) return;
      const s = partial.state;
      const relevant =
        s.displayFlex !== undefined ||
        s.direction !== undefined ||
        s.wrap !== undefined ||
        s.gapRow !== undefined ||
        s.gapCol !== undefined ||
        s.marginTop !== undefined ||
        s.marginRight !== undefined ||
        s.marginBottom !== undefined ||
        s.marginLeft !== undefined;
      if (relevant) rec.entries.push({ order: order++, node: rule, partial: s });
    });
  });
  const flexTokens = new Set();
  const relevantTokens = new Set();
  const selectorTextByToken = new Map();
  const baseOrder = new Map();
  for (const [chain, byToken] of byChain) {
    for (const [token, rec] of byToken) {
      if (!selectorTextByToken.has(token)) selectorTextByToken.set(token, rec.selectorText);
      for (const e of rec.entries) {
        relevantTokens.add(token);
        const s = e.partial;
        if (s.displayFlex !== undefined || s.gapRow !== undefined || s.gapCol !== undefined) flexTokens.add(token);
        if (chain === "" && !baseOrder.has(token)) baseOrder.set(token, e.order);
      }
    }
  }
  const seen = new Set();
  const candidates = [];
  for (const rawSet of classSets) {
    // Trim to flex-relevant classes: shorter selectors, same effective state.
    const toks = [...new Set(rawSet.filter((t) => relevantTokens.has(t)))];
    if (toks.length < 2 || !toks.some((t) => flexTokens.has(t))) continue;
    const key = [...toks].sort().join(" ");
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push(toks);
  }
  if (!candidates.length) return;
  const effectiveForSet = (toks, chain) => {
    const eff = newFlexState();
    for (const prefix of prefixChains(chain)) {
      const byToken = byChain.get(prefix);
      if (!byToken) continue;
      const entries = [];
      for (const tok of toks) {
        const rec = byToken.get(tok);
        if (rec) entries.push(...rec.entries);
      }
      entries.sort((a, b) => a.order - b.order);
      for (const e of entries) mergeFlexState(eff, e.partial);
    }
    return eff;
  };
  const lastNodeForSet = (toks, chain) => {
    const byToken = byChain.get(chain);
    if (!byToken) return null;
    let best = null;
    let bestOrder = -1;
    for (const tok of toks) {
      const rec = byToken.get(tok);
      if (!rec) continue;
      for (const e of rec.entries) {
        if (e.order > bestOrder) {
          bestOrder = e.order;
          best = e.node;
        }
      }
    }
    return best;
  };
  const byNode = new Map();
  for (const toks of candidates) {
    const sorted = [...toks].sort(
      (a, b) => (baseOrder.get(a) ?? Infinity) - (baseOrder.get(b) ?? Infinity) || (a < b ? -1 : 1),
    );
    const selector = sorted.map((t) => selectorTextByToken.get(t)).join("");
    for (const chain of byChain.keys()) {
      const eff = effectiveForSet(toks, chain);
      if (eff.displayFlex === undefined && eff.gapRow === undefined && eff.gapCol === undefined) continue;
      const parentChain = chain ? chain.split(CHAIN_SEP).slice(0, -1).join(CHAIN_SEP) : null;
      if (parentChain !== null) {
        const parentEff = effectiveForSet(toks, parentChain);
        if (parentEff.displayFlex !== undefined && sameFlexState(eff, parentEff)) continue;
      }
      const node = lastNodeForSet(toks, chain);
      if (!node) continue;
      const emissions = [];
      if (parentChain !== null) {
        const parentEff = effectiveForSet(toks, parentChain);
        if (parentEff.displayFlex === true) {
          for (const pr of flexFallbackRules(selector, parentEff)) {
            emissions.push({ kind: pr.kind, selector: pr.selector, decls: pr.decls.map(([p]) => [p, "0"]) });
          }
        }
      }
      emissions.push(...flexFallbackRules(selector, eff));
      for (const r of emissions) {
        if (!byNode.has(node)) byNode.set(node, []);
        byNode.get(node).push(r);
      }
    }
  }
  insertGroupedRules(byNode);
}
// ------------------------------------------------- individual transforms

/**
 * `translate`/`rotate`/`scale` individual transform properties (Safari
 * 14.1+) — Safari 13 drops them, which breaks centering done via
 * `translate: -50% 0` (tab medallion/disc). For each affected rule, emit
 * an `@supports not (...)` copy of the rule with the properties folded
 * into a single `transform` (and transition property names rewritten to
 * match). The original rule stays untouched for modern browsers.
 * Keyframe bodies are skipped: the flourish animation is decorative and
 * @supports cannot nest inside @keyframes.
 */
const INDIVIDUAL_TRANSFORM = {
  translate: "(translate: 0px)",
  rotate: "(rotate: 0deg)",
  scale: "(scale: 1)",
};

function transformPart(prop, value) {
  const t = value.trim().toLowerCase();
  if (t === "none") return "";
  const parts = splitTopLevel(value.trim());
  if (prop === "translate") {
    if (parts.length === 1) return `translate(${parts[0]})`;
    if (parts.length === 2) return `translate(${parts[0]}, ${parts[1]})`;
    if (parts.length === 3) return `translate3d(${parts[0]}, ${parts[1]}, ${parts[2]})`;
    return null;
  }
  if (prop === "rotate") {
    // Axis-angle forms (x/y/z + angle) are left untransformed.
    return parts.length === 1 ? `rotate(${parts[0]})` : null;
  }
  if (parts.length === 1) return `scale(${parts[0]})`;
  if (parts.length === 2) return `scale(${parts[0]}, ${parts[1]})`;
  if (parts.length === 3) return `scale3d(${parts[0]}, ${parts[1]}, ${parts[2]})`;
  return null;
}

function addTransformFallbacks(root) {
  const jobs = [];
  root.walkRules((rule) => {
    let anc = rule.parent;
    let skip = false;
    while (anc && anc.type !== "root") {
      if (anc.type === "atrule") {
        const name = anc.name.toLowerCase();
        if (name.endsWith("keyframes") || name === "supports") skip = true;
      }
      anc = anc.parent;
    }
    if (skip) return;
    const found = new Map();
    rule.walkDecls((decl) => {
      const prop = decl.prop.toLowerCase();
      if (prop in INDIVIDUAL_TRANSFORM) found.set(prop, decl.value);
    });
    if (found.size) jobs.push({ rule, found });
  });
  for (const { rule, found } of jobs) {
    const parts = [];
    let ok = true;
    for (const prop of ["translate", "rotate", "scale"]) {
      if (!found.has(prop)) continue;
      const part = transformPart(prop, found.get(prop));
      if (part === null) {
        ok = false;
        break;
      }
      if (part) parts.push(part);
    }
    if (!ok || parts.length === 0) continue;
    const composed = parts.join(" ");
    const copy = rule.clone();
    const copyDecls = [];
    copy.walkDecls((decl) => copyDecls.push(decl));
    let sawTransform = false;
    for (const decl of copyDecls) {
      const prop = decl.prop.toLowerCase();
      if (prop in INDIVIDUAL_TRANSFORM) {
        decl.remove();
      } else if (prop === "transform") {
        sawTransform = true;
        decl.value = decl.value.trim().toLowerCase() === "none" ? composed : `${composed} ${decl.value}`;
      } else if (prop === "transition" || prop === "transition-property") {
        decl.value = decl.value.replace(/\b(?:translate|rotate|scale)\b/g, "transform");
      }
    }
    if (!sawTransform) copy.append(postcss.decl({ prop: "transform", value: composed }));
    const condition = [...found.keys()]
      .map((prop) => `not ${INDIVIDUAL_TRANSFORM[prop]}`)
      .join(" or ");
    const supports = postcss.atRule({ name: "supports", params: condition });
    supports.append(copy);
    rule.after(supports);
  }
}

// ------------------------------------------------------------------- main

const VIEWPORT_UNIT = /\d(?:dvh|svh|lvh)\b/;

function transform(root, options) {
  const tokenFiles = options.tokens ?? [join(process.cwd(), "src/design-system/tokens.css")];
  const tokenMap = loadTokenMap(tokenFiles);
  const decls = [];
  root.walkDecls((decl) => decls.push(decl));
  const customMixByRule = new Map();
  for (const decl of decls) {
    if (INSET_LONGHANDS[decl.prop.toLowerCase()]) {
      expandInset(decl);
      continue;
    }
    if (decl.prop.startsWith("--") && decl.value.includes("color-mix(") && decl.parent?.type === "rule") {
      const fb = replaceColorMix(decl.value, tokenMap);
      if (fb !== decl.value) {
        // esbuild's minifier drops an earlier duplicate custom-property
        // declaration as dead (a custom value is never "invalid" to it),
        // so a same-rule fallback cannot survive the build. Keep the
        // static fallback in the rule and move the color-mix() original
        // behind @supports, where it still wins in browsers that parse it.
        decl.before(decl.clone({ value: fb }));
        if (!customMixByRule.has(decl.parent)) customMixByRule.set(decl.parent, []);
        customMixByRule.get(decl.parent).push(decl);
      }
      continue;
    }
    let working = decl.value;
    if (working.includes("color-mix(")) {
      const fb = replaceColorMix(working, tokenMap);
      if (fb !== working) {
        decl.before(decl.clone({ value: fb }));
        working = fb;
      }
    }
    if (VIEWPORT_UNIT.test(decl.value)) {
      // Skip when the author already wrote a vh fallback before this decl.
      let hasFallback = false;
      let sib = decl.prev();
      while (sib && sib.type === "decl" && sib.prop === decl.prop) {
        if (!VIEWPORT_UNIT.test(sib.value)) {
          hasFallback = true;
          break;
        }
        sib = sib.prev();
      }
      if (!hasFallback) {
        decl.before(decl.clone({ value: working.replace(/(dvh|svh|lvh)/g, "vh") }));
      }
    }
  }
  for (const [rule, movedDecls] of customMixByRule) {
    const supports = postcss.atRule({
      name: "supports",
      params: "(color: color-mix(in srgb, red, blue))",
    });
    const movedRule = rule.clone({ selector: rule.selector });
    movedRule.removeAll();
    for (const d of movedDecls) {
      movedRule.append(d.clone());
      d.remove();
    }
    supports.append(movedRule);
    rule.after(supports);
  }
  addTransformFallbacks(root);
  addFlexFallbacks(root);
  addUtilityFlexFallbacks(root, options.utilityClassSets);
}

export default function safari13Postcss(options = {}) {
  return {
    postcssPlugin: "safari13-compat",
    OnceExit(root) {
      transform(root, options);
    },
  };
}
safari13Postcss.postcss = true;
