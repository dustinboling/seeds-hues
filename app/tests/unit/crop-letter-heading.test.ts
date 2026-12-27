/**
 * Crop letter-heading focus dress (Dustin, 2026-12-26: "I don't like the
 * letter heading having a border").
 *
 * The "border" in his screenshot was the :focus-visible outline: the heading
 * is the letter rail's anchor target (tabIndex -1, never in the tab order),
 * a rail tap lands programmatic focus on it, and iOS Safari matches
 * :focus-visible for that focus — painting a brown box around the full-width
 * row. The heading now takes no ring on focus, mirroring the #main
 * skip-link/route-change target in shell.css; scroll position plus the
 * rail's current-letter state show where the visitor is. These pins keep
 * the box from coming back.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(
  fileURLToPath(new URL("../../src/templates.css", import.meta.url)),
  "utf8",
);

/** The declaration block(s) for a selector, concatenated. */
function rulesFor(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [...CSS.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "g"))].map(
    (m) => m[1]!,
  );
  expect(matches.length, `${selector} has a rule`).toBeGreaterThan(0);
  return matches.join("\n");
}

describe("templates.css — crop letter heading focus (no border box)", () => {
  it("suppresses the outline on focus, like the #main programmatic target", () => {
    expect(rulesFor(".crop-letter-heading:focus")).toMatch(/outline:\s*none/);
  });

  it("carries no :focus-visible outline rule for the heading", () => {
    expect(CSS).not.toMatch(/\.crop-letter-heading:focus-visible\s*\{[^}]*outline:/);
  });

  it("the heading itself has no border", () => {
    expect(rulesFor(".crop-letter-heading")).not.toMatch(/border\s*:/);
  });
});
