/**
 * robots.txt byte parity (F4 pin): the renderer must reproduce the live
 * file's bytes exactly, plus precisely Bea's three parameter disallows, plus
 * the 2026-12-10 AI seller-block groups (one per named bot). The expected
 * fixture is the live file fetched 2026-11-24 with the additions inserted —
 * generated programmatically, never transcribed. The build test proves the
 * same bytes are what gets served.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PARAMETER_DISALLOWS, renderRobotsTxt, SELLER_BLOCKED_BOTS } from "../../src/data/robots";

const SITE = "https://seeds.hues.flowers";
const EXPECTED = readFileSync(fileURLToPath(new URL("../fixtures/robots-expected.txt", import.meta.url)));

/** The three OpenAI crawlers Dustin's 2026-12-10 ruling (O2) names. */
const BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User"];

/** The nine carried disallows + three parameter lines the "*" group carries. */
const CARRIED = [
  "/go/",
  "/admin",
  "/api/v1/ingest/",
  "/api/v1/admin/",
  "/api/internal/",
  "/api/v1/internal/",
  "/api/v1/account",
  "/account",
  "/unsubscribe",
  "/*?*sort=*",
  "/*?*limit=*",
  "/*?*session=*",
];

/** Parse rendered robots.txt into { agent, disallows } groups (blank-line separated). */
function parseGroups(txt: string): { agent: string; disallows: string[] }[] {
  return txt
    .split("\n\n")
    .map((block) => block.split("\n").filter((l) => l.length > 0))
    .filter((lines) => lines.some((l) => /^user-agent:/i.test(l)))
    .map((lines) => ({
      agent: lines
        .find((l) => /^user-agent:/i.test(l))!
        .slice("User-agent:".length)
        .trim(),
      disallows: lines
        .filter((l) => /^disallow:/i.test(l))
        .map((l) => l.slice("Disallow:".length).trim()),
    }));
}

describe("renderRobotsTxt", () => {
  it("byte-equals the live file plus the parameter disallows plus the AI seller-block groups", () => {
    expect(Buffer.from(renderRobotsTxt(SITE), "utf8").equals(EXPECTED)).toBe(true);
  });

  it("names the sort/size/session keys specifically (never swallowing ?page=)", () => {
    expect([...PARAMETER_DISALLOWS]).toEqual(["/*?*sort=*", "/*?*limit=*", "/*?*session=*"]);
    for (const pattern of PARAMETER_DISALLOWS) {
      const key = pattern.slice("/*?*".length, -"=*".length);
      expect("page").not.toContain(key);
      expect(key).not.toBe("page");
    }
  });

  it("blocks exactly the three OpenAI crawlers (a GPTBot-only rule would miss the other two)", () => {
    expect([...SELLER_BLOCKED_BOTS].sort()).toEqual([...BOTS].sort());
  });

  it("gives each named bot /seller/ plus every carried disallow (named groups replace *)", () => {
    const groups = parseGroups(renderRobotsTxt(SITE));
    for (const bot of BOTS) {
      const matches = groups.filter((g) => g.agent === bot);
      expect(matches, `${bot}: exactly one group`).toHaveLength(1);
      // /seller/ first, then the full carried set in order — dropping any line
      // would re-open that path to the bot (its group replaces "*", not adds).
      expect(matches[0]!.disallows, bot).toEqual(["/seller/", ...CARRIED]);
    }
  });

  it("leaves the * group unchanged (open site, no /seller/ line) and Host/Sitemap last", () => {
    const txt = renderRobotsTxt(SITE);
    const groups = parseGroups(txt);
    const star = groups.filter((g) => g.agent === "*");
    expect(star).toHaveLength(1);
    expect(star[0]!.disallows).toEqual(CARRIED);
    expect(txt).toContain("Allow: /");
    const lines = txt.split("\n").filter((l) => l.length > 0);
    expect(lines.slice(-2)).toEqual([`Host: ${SITE}`, `Sitemap: ${SITE}/sitemap.xml`]);
    // Named groups sit after "*" and before Host/Sitemap.
    const starIdx = txt.indexOf("User-Agent: *");
    for (const bot of BOTS) {
      const at = txt.indexOf(`User-agent: ${bot}`);
      expect(at, bot).toBeGreaterThan(starIdx);
      expect(at, bot).toBeLessThan(txt.indexOf(`Host: ${SITE}`));
    }
  });

  it("never whole-site-blocks any bot (Option B rejected — no bare Disallow: /)", () => {
    for (const line of renderRobotsTxt(SITE).split("\n")) {
      if (/^disallow:/i.test(line)) expect(line.slice("Disallow:".length).trim()).not.toBe("/");
    }
  });
});
