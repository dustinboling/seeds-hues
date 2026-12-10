/**
 * og robots rules (Dustin's 2026-12-10 ruling, O1+O2): GPTBot, OAI-SearchBot and
 * ChatGPT-User are blocked from /seller/ ONLY; the rest of the site stays open
 * to them (Option B rejected). A group naming a specific bot REPLACES the "*"
 * group for that bot, so the named entry repeats every carried disallow.
 *
 * Non-vacuity: fails on pre-build code — the named entry does not exist there.
 */
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";

const BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User"];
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

describe("og robots rules", () => {
  it("names all three OpenAI crawlers with /seller/ plus the nine carried disallows", () => {
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    const named = list.filter((r) => {
      const agents = Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent];
      return agents.some((a) => a !== "*" && BOTS.includes(a ?? ""));
    });
    // Every one of the three bots must appear, with identical effect.
    const covered = new Set(named.flatMap((r) => (Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent])));
    expect([...covered].sort()).toEqual([...BOTS].sort());
    for (const rule of named) {
      const disallow = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
      expect(disallow, JSON.stringify(rule.userAgent)).toEqual(["/seller/", ...CARRIED]);
    }
  });

  it("leaves the * group open (Allow / + the nine carried disallows, no /seller/)", () => {
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    const star = list.filter((r) => r.userAgent === "*" || (Array.isArray(r.userAgent) && r.userAgent.includes("*")));
    expect(star).toHaveLength(1);
    expect(star[0]!.allow).toBe("/");
    const disallow = Array.isArray(star[0]!.disallow) ? star[0]!.disallow : [star[0]!.disallow];
    expect(disallow).toEqual(CARRIED);
  });

  it("never whole-site-blocks any bot (no bare Disallow: /)", () => {
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    for (const rule of list) {
      const disallow = (Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow]).filter((d) => d !== undefined);
      expect(disallow, JSON.stringify(rule.userAgent)).not.toContain("/");
    }
  });
});
