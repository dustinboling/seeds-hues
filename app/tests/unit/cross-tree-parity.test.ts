/**
 * Cross-tree parity guard: modules that exist in BOTH app/ (the storefront)
 * and v2/ (the backend Worker) and must stay code-identical.
 *
 * Why the copies exist at all: v2 is built by Next/Turbopack, which refuses
 * imports from outside the v2/ root, so v2 cannot import from app/; and the
 * storefront is deliberately not wired to import backend source. Each rule
 * therefore lives twice — once per tree — and this test is what keeps the
 * two copies from drifting apart (the same arrangement as the Safari 13
 * PostCSS plugin, whose byte-identical copies v2's safari13 guard checks).
 *
 * The comparison ignores comments and formatting: each file is parsed with
 * the TypeScript compiler and printed back without comments, so the header
 * notes may differ ("ported from …") but any change to code — a string, a
 * rule, an exported name — fails here until it is made in both trees.
 *
 * To add a pair: append it to PAIRS. To retire one (because the copies have
 * been merged into a single shared module), delete its line.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

/** [storefront copy, backend copy], both relative to the repository root. */
const PAIRS: Array<[string, string]> = [
  ["app/src/lib/zero-seller.ts", "v2/lib/zero-seller.ts"],
  ["app/src/lib/legacy.ts", "v2/lib/legacy.ts"],
  ["app/src/lib/admin/accounts.ts", "v2/lib/admin/accounts.ts"],
  ["app/src/lib/admin/listings.ts", "v2/lib/admin/listings.ts"],
  ["app/src/lib/admin/sellers.ts", "v2/lib/admin/sellers.ts"],
  ["app/src/lib/admin/varieties.ts", "v2/lib/admin/varieties.ts"],
];

/** The file's code with every comment removed and formatting normalized. */
function codeOnly(relativePath: string): string {
  const text = readFileSync(`${REPO_ROOT}/${relativePath}`, "utf8");
  const source = ts.createSourceFile(relativePath, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  return ts.createPrinter({ removeComments: true }).printFile(source);
}

describe("cross-tree parity (app/ ↔ v2/ copies of the same rule)", () => {
  it.each(PAIRS)("%s matches %s (code only, comments ignored)", (appCopy, v2Copy) => {
    expect(codeOnly(appCopy)).toBe(codeOnly(v2Copy));
  });
});
