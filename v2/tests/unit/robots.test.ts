/**
 * og robots (Dustin's 2026-12-10 ruling, O1+O2): GPTBot, OAI-SearchBot and
 * ChatGPT-User are blocked from /seller/ ONLY on og.seeds.hues.flowers (no
 * whole-site block, no ?* parameter lines on og). A rule entry naming a
 * specific bot REPLACES the * entry for that bot, so the named-bots entry
 * repeats every carried disallow plus /seller/.
 *
 * Non-vacuity: fails on pre-amendment code — the rules object has no
 * named-bots entry there, so the per-bot assertions find nothing.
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
const BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User"];

describe("og robots", () => {
  it("names all three bots with /seller/ plus the nine carried disallows", () => {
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
