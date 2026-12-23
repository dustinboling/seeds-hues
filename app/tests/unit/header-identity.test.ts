/**
 * Header identity (warmth alignment 2026-12-02, Elena treatment as resolved):
 * the park bar, logo ladder, wordmark role, divider, nav state language, and
 * icon buttons — asserted against the real shipped stylesheets, in the same
 * text-assertion style as the filter-UI CSS suite (width-dependent rules
 * cannot be checked via computed style, so the stylesheet text is the oracle).
 * Every assertion below fails on the pre-alignment tree for the reason named.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SHELL_CSS = fileURLToPath(new URL("../../src/shell.css", import.meta.url));
const TEMPLATES_CSS = fileURLToPath(new URL("../../src/templates.css", import.meta.url));

const shell = readFileSync(SHELL_CSS, "utf8");
const templates = readFileSync(TEMPLATES_CSS, "utf8");

/** Every `{ ... }` body for an exact selector, in source order. */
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

describe("header bar", () => {
  const [bar] = blocks(shell, ".site-header");

  it("carries the park 92% paper bar + 12px blur over the 1px hairline", () => {
    expect(bar).toContain("background: color-mix(in srgb, var(--sys-color-bg) 92%, transparent);");
    expect(bar).toContain("-webkit-backdrop-filter: blur(12px);");
    expect(bar).toContain("backdrop-filter: blur(12px);");
    expect(bar).toContain("border-bottom: 1px solid var(--sys-color-border);");
  });

  it("keeps static positioning (no position declaration)", () => {
    expect(bar).not.toMatch(/position\s*:/);
  });
});

describe("logo ladder", () => {
  it("renders 32px base / 40px md / 44px lg, width auto", () => {
    expect(declarations(blocks(shell, ".site-logo"), "height")).toEqual(["32px", "40px", "44px"]);
    // Width follows the master artwork's aspect ratio: auto once (base), never set independently.
    expect(declarations(blocks(shell, ".site-logo"), "width")).toEqual(["auto"]);
  });

  it("puts the 40px step at ≥768px and the 44px step at ≥1024px", () => {
    expect(shell).toMatch(/@media \(min-width: 768px\) \{\s*\.site-logo \{[^}]*height:\s*40px;/s);
    expect(shell).toMatch(/@media \(min-width: 1024px\) \{\s*\.site-logo \{[^}]*height:\s*44px;/s);
  });
});

describe("lockup + wordmark + byline", () => {
  it("spaces the lockup 10px base / 12px md+", () => {
    expect(declarations(blocks(shell, ".site-lockup"), "gap")).toEqual(["10px", "0.75rem"]);
  });

  it("sets the wordmark in accent-ink at rest and on hover (Elena §2, resolved)", () => {
    expect(declarations(blocks(shell, ".site-wordmark"), "color")).toEqual(["var(--sys-color-accent-ink)"]);
    expect(declarations(blocks(shell, ".site-wordmark:hover"), "color")).toEqual(["var(--sys-color-accent-ink)"]);
  });

  it("sets the wordmark name 18px base, 1.25rem md, 1.1875rem lg, Fraunces 600 unchanged", () => {
    // Ladder updated for the longer name (The Flower Seed Directory,
    // 2026-12-23): below lg the name wraps to a two-line stack at 1.05
    // (never ellipsized); at lg it is one line at 19px — the full row is
    // ~7px short of the name at 1.25rem once the byline and nav join.
    expect(declarations(blocks(shell, ".site-wordmark-name"), "font-size")).toEqual(["18px", "1.25rem", "1.1875rem"]);
    expect(declarations(blocks(shell, ".site-wordmark-name"), "line-height")).toEqual(["1.05", "1.1"]);
    expect(declarations(blocks(shell, ".site-wordmark-name"), "font-weight")).toEqual(["600"]);
    expect(blocks(shell, ".site-wordmark-name")[0]).toContain('"Fraunces"');
  });

  it("keeps the byline lg-only, muted, 8px after the wordmark via the flex gap", () => {
    expect(declarations(blocks(shell, ".site-wordmark-byline"), "display")).toEqual(["none", "block"]);
    expect(shell).toMatch(/@media \(min-width: 1024px\) \{\s*\.site-wordmark-byline \{[^}]*display:\s*block;/s);
    expect(declarations(blocks(shell, ".site-wordmark"), "gap")).toEqual(["0.5rem"]);
    const [lgByline] = blocks(shell, ".site-wordmark-byline").slice(-1);
    expect(lgByline).toContain("color: var(--sys-color-text-muted);");
  });
});

describe("lockup divider", () => {
  it("consumes border-strong at full strength (no local alpha)", () => {
    const bodies = blocks(shell, ".site-lockup-divider");
    expect(bodies.length).toBeGreaterThan(0);
    for (const body of bodies) {
      expect(body, "local alpha on a token is a forked value").not.toContain("color-mix");
    }
    expect(bodies.join("\n")).toContain("background: var(--sys-color-border-strong);");
  });

  it("renders 1px × 24px md / 28px lg", () => {
    expect(declarations(blocks(shell, ".site-lockup-divider"), "height")).toEqual(["24px", "28px"]);
    expect(declarations(blocks(shell, ".site-lockup-divider"), "width")).toEqual(["1px"]);
    expect(shell).toMatch(/@media \(min-width: 768px\) \{\s*\.site-lockup-divider \{[^}]*height:\s*24px;/s);
    expect(shell).toMatch(/@media \(min-width: 1024px\) \{\s*\.site-lockup-divider \{[^}]*height:\s*28px;/s);
  });
});

describe("nav state language", () => {
  it("hovers to accent-ink text with no background wash", () => {
    const [hover] = blocks(shell, ".header-nav-link:hover");
    expect(hover).toContain("color: var(--sys-color-accent-ink);");
    expect(hover).not.toContain("background");
    expect(hover).not.toContain("accent-tint");
  });

  it("marks current in accent-ink 600 with the stem rule (no layout shift, D-H1)", () => {
    const [current] = blocks(shell, ".header-nav-current");
    expect(current).toContain("color: var(--sys-color-accent-ink);");
    expect(current).toContain("font-weight: 600;");
    // The underline retired: the stem marker below the text is the only active
    // change, and absolute positioning moves nothing when it paints.
    expect(current).not.toContain("text-decoration:");
    const [stem] = blocks(shell, ".header-nav-stem");
    expect(stem).toContain("position: absolute;");
    expect(stem).toContain("width: 28px;");
    expect(stem).toContain("height: 3px;");
    const [painted] = blocks(shell, ".header-nav-current .header-nav-stem");
    expect(painted).toContain("background: var(--sys-color-accent-ink);");
  });
});

describe("icon buttons", () => {
  it("rest in text ink and hover to accent-ink with no background wash", () => {
    const [base] = blocks(shell, ".header-icon-button");
    expect(base).toContain("color: var(--sys-color-text);");
    const [hover] = blocks(shell, ".header-icon-button:hover");
    expect(hover).toContain("color: var(--sys-color-accent-ink);");
    expect(hover).not.toContain("background");
    expect(hover).not.toContain("accent-tint");
  });
});

describe("link path (Iris Q4 + Ada §2)", () => {
  it("takes park deep on hover through the comp/text-strong role", () => {
    expect(declarations(blocks(shell, "a:hover"), "color")).toEqual(["var(--sys-color-text-strong)"]);
    expect(declarations(blocks(templates, ".link-button:hover"), "color")).toEqual(["var(--sys-color-text-strong)"]);
  });

  it("underlines links embedded in body prose (hue alone must not identify them)", () => {
    const bodies = blocks(templates, ".prose-plain a");
    expect(bodies, "no .prose-plain a rule in templates.css").toHaveLength(1);
    expect(bodies[0]).toContain("text-decoration: underline;");
  });
});

describe("header token discipline", () => {
  it("uses token references, not hex literals, in every changed header rule", () => {
    const changed = [
      ".site-header",
      ".site-lockup",
      ".site-logo",
      ".site-lockup-divider",
      ".site-wordmark",
      ".site-wordmark:hover",
      ".site-wordmark-name",
      ".site-wordmark-byline",
      ".header-nav-link:hover",
      ".header-nav-current",
      ".header-icon-button",
      ".header-icon-button:hover",
    ];
    for (const selector of changed) {
      for (const body of blocks(shell, selector)) {
        expect(body, `${selector} carries a hex literal`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      }
    }
  });
});
