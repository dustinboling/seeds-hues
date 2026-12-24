/**
 * Admin polish Build 1 — the shared visual system in `admin.css`.
 *
 * Reads the stylesheet as text (same discipline as tokens-css.test.ts and
 * css-coverage.test.ts) and pins Elena's §2.3/§2.4/§5 dresses: danger-family
 * error dress, the 12px admin card radius, spacing rhythm, badge anatomy,
 * sign-in/code dress, sheet elevation, table dress, and the unwired §3.1
 * state classes. The Iris review (colour) is absent from the treatment, so
 * both conditional tokens are SKIPPED and error titles use danger-on-surface.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const CSS_PATH = fileURLToPath(new URL("../../src/components/admin/admin.css", import.meta.url));

const css = (): string => readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** First declaration block for an exact selector (the selector must be followed by `{`). */
function rule(selector: string): string | null {
  const m = css().match(new RegExp(`${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`, "s"));
  return m?.[1] ?? null;
}

function hasSelector(selector: string): boolean {
  return new RegExp(`${escapeRegExp(selector)}(?=[\\s,{:.])`).test(css());
}

const norm = (s: string): string => s.replace(/\s+/g, " ").trim();

describe("error dress: danger family, never gold", () => {
  it(".admin-error-card resolves to danger tokens, not accent-ink", () => {
    const body = rule(".admin-error-card");
    expect(body, ".admin-error-card rule exists").not.toBeNull();
    expect(body).toContain("--sys-color-danger");
    expect(body).not.toContain("accent-ink");
  });

  it(".admin-error-title is danger, .admin-error-body is body text", () => {
    const title = rule(".admin-error-title");
    expect(title, ".admin-error-title rule exists").not.toBeNull();
    expect(title).toContain("--sys-color-danger");
    expect(title).not.toContain("accent-ink");
    const body = rule(".admin-error-body");
    expect(body, ".admin-error-body rule exists").not.toBeNull();
    expect(body).toContain("--sys-color-text");
    expect(body).not.toContain("accent-ink");
  });

  it(".admin-alert (every role=alert surface) resolves to danger, not accent-ink", () => {
    const body = rule(".admin-alert");
    expect(body, ".admin-alert rule exists").not.toBeNull();
    expect(body).toContain("--sys-color-danger");
    expect(body).not.toContain("accent-ink");
  });

  it("caution keeps gold: the warn card still wears the ink family", () => {
    const body = rule(".admin-warn-card");
    expect(body, ".admin-warn-card rule exists").not.toBeNull();
    expect(body).toContain("accent-ink-tint");
  });
});

describe("shared system presence", () => {
  it(".admin-root .card overrides the radius to 12px (public .card keeps 18px)", () => {
    const body = rule(".admin-root .card");
    expect(body, ".admin-root .card rule exists").not.toBeNull();
    expect(norm(body!)).toContain("border-radius: 12px");
  });

  it("skeleton + pane-state classes exist for the mechanism lane and Build 3", () => {
    for (const selector of [
      ".admin-skeleton-block",
      ".admin-skeleton-title",
      ".admin-skeleton-line",
      ".admin-skeleton-panel",
      ".admin-skeleton-button",
      ".admin-pane-prompt",
      ".admin-pane-clear",
      ".admin-list-skeleton-row",
    ]) {
      expect(hasSelector(selector), `${selector} exists in admin.css`).toBe(true);
    }
    expect(css()).toContain("@keyframes admin-skeleton-pulse");
    expect(css()).toContain("prefers-reduced-motion");
  });

  it("the skeleton geometry matches §3.1 (bg-deep blocks, title 45% × 20px, lines 14px)", () => {
    expect(rule(".admin-skeleton-block")).toContain("--sys-color-bg-deep");
    expect(norm(rule(".admin-skeleton-title")!)).toContain("width: 45%");
    expect(norm(rule(".admin-skeleton-title")!)).toContain("height: 1.25rem");
    expect(norm(rule(".admin-skeleton-line")!)).toContain("height: 0.875rem");
  });
});

describe("colour cures (§5)", () => {
  it("StatusBanner success dress gains the 3px accent-strong left bar", () => {
    const body = rule(".admin-status");
    expect(body, ".admin-status rule exists").not.toBeNull();
    expect(body).toContain("3px");
    expect(body).toContain("--sys-color-accent-strong");
  });

  it(":focus-visible spec for admin interactive elements (2px focus ring, 2px offset)", () => {
    const body = rule(".admin-root :focus-visible");
    expect(body, ".admin-root :focus-visible rule exists").not.toBeNull();
    expect(norm(body!)).toContain("outline: 2px solid var(--sys-color-focus)");
    expect(norm(body!)).toContain("outline-offset: 2px");
  });

  it(".admin-muted-line is 14px (was 15px)", () => {
    expect(norm(rule(".admin-muted-line")!)).toContain("font-size: 0.875rem");
  });

  it("tabular-nums is unconditional on count/badge/rank/stat/table-numeral classes", () => {
    for (const selector of [
      ".admin-count-badge",
      ".admin-tab-badge",
      ".admin-count-badge-neutral",
      ".admin-badge",
      ".admin-role-chip",
      ".admin-chip",
      ".admin-queue-link",
      ".admin-queue-count",
      ".admin-rank",
      ".admin-ranked-value",
      ".admin-stat-total",
      ".admin-stat-delta",
      ".admin-table-num",
    ]) {
      const body = rule(selector);
      expect(body, `${selector} rule exists`).not.toBeNull();
      expect(body, `${selector} is tabular`).toContain("tabular-nums");
    }
  });
});

describe("spacing rhythm (§2.3, 4pt steps only)", () => {
  it("card padding 16, flow cards 20; card internal gap 12", () => {
    expect(norm(rule(".admin-panel-card")!)).toContain("padding: 1rem");
    expect(norm(rule(".admin-panel-card")!)).toContain("gap: 0.75rem");
    expect(norm(rule(".admin-queue-card")!)).toContain("gap: 0.75rem");
    expect(norm(rule(".admin-stat-card")!)).toContain("gap: 0.75rem");
    expect(norm(rule(".admin-flow-card")!)).toContain("padding: 1.25rem");
    expect(norm(rule(".admin-flow-card")!)).toContain("gap: 0.75rem");
  });

  it("page stack 24 via .admin-page-stack", () => {
    const body = rule(".admin-page-stack");
    expect(body, ".admin-page-stack rule exists").not.toBeNull();
    expect(norm(body!)).toContain("gap: 1.5rem");
  });

  it("heading→content is 12 everywhere (queue-grid vs section-body split killed)", () => {
    expect(norm(rule(".admin-queue-grid")!)).toContain("margin-top: 0.75rem");
    expect(norm(rule(".admin-section-body")!)).toContain("margin-top: 0.75rem");
  });

  it("master–detail gap is 16", () => {
    expect(norm(rule(".admin-master-detail")!)).toContain("gap: 1rem");
  });

  it("rail: card padding 12, item padding 8×12, identity hairline + 12", () => {
    expect(css()).toContain("padding: 0.5rem 0.75rem");
    expect(norm(rule(".admin-rail-identity")!)).toContain("padding: 0.75rem 0.75rem 0.25rem");
  });

  it("sheet head/body padding is 16 (the 20px sheet exception is gone)", () => {
    expect(norm(rule(".admin-sheet-head")!)).toContain("padding: 1rem");
    expect(norm(rule(".admin-sheet-body")!)).toContain("padding: 1rem");
  });

  it("no 2px micro-gaps survive in stack/grid/panel classes (4px floor)", () => {
    for (const selector of [".admin-dl-row", ".admin-row-link", ".admin-rail-email"]) {
      expect(rule(selector), `${selector} has no 0.125rem step`).not.toContain("0.125rem");
    }
    expect(rule(".admin-radio-card span"), ".admin-radio-card span has no 0.125rem step").not.toContain("0.125rem");
  });
});

describe("radius + elevation (§2.3)", () => {
  it("the sheet casts the dialog shadow", () => {
    const body = rule(".admin-sheet");
    expect(body, ".admin-sheet rule exists").not.toBeNull();
    expect(norm(body!)).toContain("0 24px 48px rgb(46 42 35 / 0.18)");
    expect(norm(body!)).toContain("0 4px 12px rgb(46 42 35 / 0.12)");
  });

  it("sheet radius 12, phone bottom-sheet top corners 16", () => {
    expect(norm(rule(".admin-sheet")!)).toContain("border-radius: 16px 16px 0 0");
  });

  it("radio-card borders demote to border; the checked card takes accent + tint", () => {
    expect(norm(rule(".admin-radio-card")!)).toContain("border: 1px solid var(--sys-color-border)");
    const checked = rule(".admin-radio-card:has(input:checked)");
    expect(checked, ".admin-radio-card:has(input:checked) rule exists").not.toBeNull();
    expect(checked).toContain("--sys-color-accent");
    expect(checked).toContain("--sys-color-accent-tint");
  });
});

describe("count dress (§2.3/§2.4)", () => {
  it("one badge anatomy: radius 999, 13px/600, 12px padding-x", () => {
    for (const selector of [".admin-count-badge", ".admin-badge", ".admin-role-chip"]) {
      const body = rule(selector);
      expect(body, `${selector} rule exists`).not.toBeNull();
      expect(norm(body!)).toContain("border-radius: 999px");
      expect(norm(body!)).toContain("font-size: 0.8125rem");
      expect(norm(body!)).toContain("font-weight: 600");
      expect(norm(body!)).toContain("padding: 0.25rem 0.75rem");
    }
  });

  it("neutral badge meaning: deep-ground fill, body text", () => {
    const body = rule(".admin-count-badge-neutral");
    expect(body, ".admin-count-badge-neutral rule exists").not.toBeNull();
    expect(body).toContain("--sys-color-bg-deep");
    expect(body).toContain("--sys-color-text");
  });

  it("phone tab badge is a mini-pill riding the label; the active tab has a petal dot", () => {
    const badge = rule(".admin-tab-badge");
    expect(badge, ".admin-tab-badge rule exists").not.toBeNull();
    expect(norm(badge!)).toContain("position: absolute");
    expect(hasSelector(".admin-tab-label"), ".admin-tab-label exists").toBe(true);
    const dot = rule(".admin-tab-dot");
    expect(dot, ".admin-tab-dot rule exists").not.toBeNull();
    expect(dot).toContain("--comp-tabbar-dot");
  });
});

describe("sign-in + code (§2.4)", () => {
  it("the flow container centres the card in the space the admin shell leaves", () => {
    const body = rule(".admin-narrow");
    expect(body, ".admin-narrow rule exists").not.toBeNull();
    expect(norm(body!)).toContain("display: grid");
    expect(norm(body!)).toContain("place-items: center");
    expect(norm(body!)).toContain("padding: 1.5rem 1rem");
    // Since the admin shell split (2026-12-23) the viewport height
    // lives on the shell frame (.admin-app), and the flow container
    // flexes into the space below the admin header instead of claiming
    // 100dvh itself (which would overflow by the header's height).
    expect(norm(body!)).toContain("flex: 1");
    const app = rule(".admin-app");
    expect(app, ".admin-app rule exists").not.toBeNull();
    expect(norm(app!)).toContain("min-height: 100dvh");
  });

  it(".admin-eyebrow left-aligns (no centring)", () => {
    const body = rule(".admin-eyebrow");
    expect(body, ".admin-eyebrow rule exists").not.toBeNull();
    expect(body).not.toContain("text-align: center");
  });

  it("flow-card primaries go full width", () => {
    const body = rule(".admin-flow-card .btn-primary");
    expect(body, ".admin-flow-card .btn-primary rule exists").not.toBeNull();
    expect(norm(body!)).toContain("width: 100%");
  });

  it("the code field leaves ui-monospace for Source Sans 3, 600/20px/.35em centred tabular", () => {
    const body = rule(".admin-code-field");
    expect(body, ".admin-code-field rule exists").not.toBeNull();
    expect(body).not.toContain("ui-monospace");
    expect(body).toContain("Source Sans 3");
    expect(norm(body!)).toContain("font-weight: 600");
    expect(norm(body!)).toContain("font-size: 1.25rem");
    expect(norm(body!)).toContain("letter-spacing: 0.35em");
    expect(norm(body!)).toContain("text-align: center");
    expect(body).toContain("tabular-nums");
    expect(norm(body!)).toContain("max-width: 16rem");
  });
});

describe("shell finish (§2.4)", () => {
  it("rail sign-out is a rail row: rail-link anatomy, top hairline, 44px", () => {
    const body = rule(".admin-rail-signout-btn");
    expect(body, ".admin-rail-signout-btn rule exists").not.toBeNull();
    expect(norm(body!)).toContain("min-height: 44px");
    expect(norm(body!)).toContain("padding: 0.5rem 0.75rem");
    expect(rule(".admin-rail-signout")).toContain("--sys-color-border");
  });

  it("more-view rows gain hairline dividers", () => {
    const body = rule(".admin-more-list li + li");
    expect(body, ".admin-more-list li + li rule exists").not.toBeNull();
    expect(body).toContain("--sys-color-border");
  });
});

describe("tables (§2.4 Statistics)", () => {
  it("header dress: 13px/600 text-soft with a strong bottom hairline", () => {
    const body = rule(".admin-table thead th");
    expect(body, ".admin-table thead th rule exists").not.toBeNull();
    expect(norm(body!)).toContain("font-size: 0.8125rem");
    expect(norm(body!)).toContain("font-weight: 600");
    expect(body).toContain("--sys-color-text-soft");
    expect(body).toContain("--sys-color-border-strong");
  });

  it("cells pad 8×12 on both sides", () => {
    const m = css().match(/\.admin-table th,\s*\.admin-table td\s*\{([^}]*)\}/s);
    expect(m?.[1], ".admin-table th/td rule exists").not.toBeNull();
    expect(norm(m![1]!)).toContain("padding: 0.5rem 0.75rem;");
  });

  it("numeric columns right-align + tabular via .admin-table-num", () => {
    const body = rule(".admin-table-num");
    expect(body, ".admin-table-num rule exists").not.toBeNull();
    expect(norm(body!)).toContain("text-align: right");
    expect(body).toContain("tabular-nums");
  });
});
