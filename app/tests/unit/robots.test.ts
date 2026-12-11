/**
 * robots.txt byte parity (F4 pin): the renderer must reproduce the live
 * file's bytes exactly, plus precisely Bea's three parameter disallows plus
 * Dustin's 2026-12-11 GPTBot-only seller-block group (/seller/ only;
 * OAI-SearchBot and ChatGPT-User are deliberately allowed on seller pages
 * again — live search indexing and user-triggered fetching). The expected
 * fixture is the live file fetched 2026-11-24 with the three lines inserted
 * after the carried set and the GPTBot group appended — generated
 * programmatically, never transcribed. The build test proves the same bytes
 * are what gets served.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CARRIED_DISALLOWS, PARAMETER_DISALLOWS, renderRobotsTxt, SELLER_BLOCKED_BOTS } from "../../src/data/robots";

const SITE = "https://seeds.hues.flowers";
const EXPECTED = readFileSync(fileURLToPath(new URL("../fixtures/robots-expected.txt", import.meta.url)));

/** Split rendered output into blank-line-separated groups of non-empty lines. */
function groupsOf(text: string): string[][] {
  return text
    .split("\n\n")
    .map((g) => g.split("\n").filter((l) => l.length > 0));
}

describe("renderRobotsTxt", () => {
  it("byte-equals the live file plus the parameter disallows and the GPTBot seller-block group", () => {
    expect(Buffer.from(renderRobotsTxt(SITE), "utf8").equals(EXPECTED)).toBe(true);
  });

  it("every named bot's group repeats /seller/ plus all carried and parameter disallows", () => {
    expect([...SELLER_BLOCKED_BOTS]).toEqual(["GPTBot"]);
    const expected = ["Disallow: /seller/", ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`), ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`)];
    const groups = groupsOf(renderRobotsTxt(SITE));
    for (const bot of SELLER_BLOCKED_BOTS) {
      const group = groups.find((g) => g[0] === `User-Agent: ${bot}`);
      expect(group, `${bot} group present`).toBeDefined();
      expect(group!.slice(1), `${bot} disallows`).toEqual(expected);
    }
  });

  it("names no OAI-SearchBot or ChatGPT-User group anywhere (2026-12-11 ruling: both allowed again)", () => {
    const lines = renderRobotsTxt(SITE).split("\n");
    expect(lines).not.toContain("User-Agent: OAI-SearchBot");
    expect(lines).not.toContain("User-Agent: ChatGPT-User");
  });

  it("blocks seller pages only: no bare Disallow: / anywhere, and * stays /seller/-free", () => {
    const text = renderRobotsTxt(SITE);
    expect(text.split("\n")).not.toContain("Disallow: /");
    const star = groupsOf(text).find((g) => g[0] === "User-Agent: *")!;
    expect(star).toBeDefined();
    expect(star).not.toContain("Disallow: /seller/");
  });

  it("names the sort/size/session keys specifically (never swallowing ?page=)", () => {
    expect([...PARAMETER_DISALLOWS]).toEqual(["/*?*sort=*", "/*?*limit=*", "/*?*session=*"]);
    for (const pattern of PARAMETER_DISALLOWS) {
      const key = pattern.slice("/*?*".length, -"=*".length);
      expect("page").not.toContain(key);
      expect(key).not.toBe("page");
    }
  });
});
