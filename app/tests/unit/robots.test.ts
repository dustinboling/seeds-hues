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
import { CARRIED_DISALLOWS, FACET_COMBINATION_DISALLOWS, FACET_PARAMS, PARAMETER_DISALLOWS, renderRobotsTxt, SELLER_BLOCKED_BOTS } from "../../src/data/robots";

const SITE = "https://seeds.hues.flowers";
const EXPECTED = readFileSync(fileURLToPath(new URL("../fixtures/robots-expected.txt", import.meta.url)));

/** Split rendered output into blank-line-separated groups of non-empty lines. */
function groupsOf(text: string): string[][] {
  return text
    .split("\n\n")
    .map((g) => g.split("\n").filter((l) => l.length > 0));
}

describe("renderRobotsTxt", () => {
  it("byte-equals the live file plus the parameter and facet-combination disallows and the GPTBot seller-block group", () => {
    expect(Buffer.from(renderRobotsTxt(SITE), "utf8").equals(EXPECTED)).toBe(true);
  });

  it("every named bot's group repeats /seller/ plus all carried and parameter disallows", () => {
    expect([...SELLER_BLOCKED_BOTS]).toEqual(["GPTBot"]);
    const expected = ["Disallow: /seller/", ...CARRIED_DISALLOWS.map((d) => `Disallow: ${d}`), ...PARAMETER_DISALLOWS.map((d) => `Disallow: ${d}`), ...FACET_COMBINATION_DISALLOWS.map((d) => `Disallow: ${d}`)];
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

  it("facet-combination disallows: two patterns per facet key, in facet order", () => {
    expect([...FACET_PARAMS]).toEqual(["crop", "season", "method", "life_cycle", "color_family", "small_farm"]);
    expect(FACET_COMBINATION_DISALLOWS).toEqual(
      FACET_PARAMS.flatMap((p) => [`/*?*${p}=*&`, `/*?*&${p}=*`]),
    );
  });

  it("facet patterns block combinations only — single facets, ?page=, and clean URLs stay crawlable", () => {
    // Robots pattern semantics: `*` matches any sequence; a pattern matches
    // when it matches a prefix of the path+query.
    const matches = (pattern: string, url: string) =>
      new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, ".*")}`).test(url);
    const blocked = (url: string) => FACET_COMBINATION_DISALLOWS.some((p) => matches(p, url));

    // Combinations: blocked in either parameter order, with pagination, multi-value hues.
    expect(blocked("/variety?season=spring&method=direct-sow")).toBe(true);
    expect(blocked("/variety?method=direct-sow&season=spring")).toBe(true);
    expect(blocked("/variety?page=2&life_cycle=annual")).toBe(true);
    expect(blocked("/seller/abc?crop=zinnia&page=2")).toBe(true);
    expect(blocked("/variety?color_family=red,blue&small_farm=true")).toBe(true);

    // Not combinations: the catalog stays fully crawlable.
    expect(blocked("/variety?season=spring")).toBe(false);
    expect(blocked("/variety?small_farm=true")).toBe(false);
    expect(blocked("/seller/abc?crop=zinnia")).toBe(false);
    expect(blocked("/variety?page=2")).toBe(false);
    expect(blocked("/variety")).toBe(false);
    expect(blocked("/crop/zinnia")).toBe(false);
    expect(blocked("/variety/zinnia-benarys-giant")).toBe(false);
    expect(blocked("/sitemap.xml")).toBe(false);
  });
});
