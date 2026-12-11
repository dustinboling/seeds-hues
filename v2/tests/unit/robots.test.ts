/**
 * og robots (Dustin's 2026-12-11 ruling, GPTBot only): GPTBot alone is
 * blocked from /seller/ ONLY on og.seeds.hues.flowers (no whole-site block,
 * no ?* parameter lines on og); OAI-SearchBot and ChatGPT-User are
 * deliberately allowed on seller pages again (live search indexing and
 * user-triggered fetching). A rule entry naming a specific bot REPLACES the
 * * entry for that bot, so the GPTBot entry repeats every carried disallow
 * plus /seller/.
 *
 * Non-vacuity: fails on pre-amendment code — the rules object has no
 * named-bot entry there, so the per-bot assertions find nothing.
 */
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";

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
];
const BOTS = ["GPTBot"];

describe("og robots", () => {
  it("names GPTBot only with /seller/ plus the nine carried disallows", () => {
    const rules = robots().rules;
    expect(Array.isArray(rules)).toBe(true);
    for (const bot of BOTS) {
      const entry = (rules as { userAgent: string | string[]; disallow?: string | string[] }[]).find((r) =>
        Array.isArray(r.userAgent) ? r.userAgent.includes(bot) : r.userAgent === bot,
      );
      expect(entry, `${bot} entry present`).toBeDefined();
      const disallows = Array.isArray(entry!.disallow) ? entry!.disallow : [entry!.disallow];
      expect(disallows, `${bot} disallows`).toEqual(["/seller/", ...CARRIED]);
    }
  });

  it("names no OAI-SearchBot or ChatGPT-User entry (2026-12-11 ruling: both allowed again)", () => {
    const rules = robots().rules as { userAgent: string | string[]; disallow?: string | string[] }[];
    expect(Array.isArray(rules)).toBe(true);
    for (const r of rules) {
      const agents = Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent];
      expect(agents, JSON.stringify(r.userAgent)).not.toContain("OAI-SearchBot");
      expect(agents, JSON.stringify(r.userAgent)).not.toContain("ChatGPT-User");
    }
  });

  it("blocks seller pages only: no bare Disallow: / and * stays /seller/-free", () => {
    const rules = robots().rules as { userAgent: string | string[]; disallow?: string | string[] }[];
    for (const r of rules) {
      const disallows = r.disallow === undefined ? [] : Array.isArray(r.disallow) ? r.disallow : [r.disallow];
      expect(disallows, JSON.stringify(r.userAgent)).not.toContain("/");
    }
    const star = rules.find((r) => r.userAgent === "*")!;
    expect(star).toBeDefined();
    const starDisallows = Array.isArray(star.disallow) ? star.disallow : [star.disallow];
    expect(starDisallows).toEqual(CARRIED);
  });
});
