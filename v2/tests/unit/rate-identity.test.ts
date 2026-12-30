/**
 * Rate-limit identity: the storefront Worker's calls all arrive from one shared Cloudflare
 * address, so they are told apart by what they carry (lib/api/rate-limit.ts, rateIdentity).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { allowRequest, clientKey, LIMITS, rateIdentity, resetTokenBuckets } from "@/lib/api/rate-limit";

const WORKER_IP = "2a06:98c0:3600::103";
const req = (headers: Record<string, string>) => new Request("https://api.example/api/v1/crops", { headers });
const fromStorefront = (xff: string) => req({ "cf-connecting-ip": WORKER_IP, "cf-worker": "hues.flowers", "x-forwarded-for": xff });

beforeEach(() => resetTokenBuckets());

describe("rateIdentity", () => {
  it("a direct client counts as its own address, whatever else it sends", () => {
    const direct = req({ "cf-connecting-ip": "203.0.113.9", "cf-worker": "hues.flowers", "x-forwarded-for": "198.51.100.1" });
    expect(rateIdentity(direct)).toEqual({ key: "203.0.113.9", storefront: false });
  });

  it("the storefront's own reads are the storefront", () => {
    expect(rateIdentity(fromStorefront(WORKER_IP))).toEqual({ key: "storefront", storefront: true });
  });

  it("a relayed visitor call counts against that visitor; forged leading entries are ignored", () => {
    expect(rateIdentity(fromStorefront(`203.0.113.9, ${WORKER_IP}`)).key).toBe("203.0.113.9");
    expect(rateIdentity(fromStorefront(`1.2.3.4, 203.0.113.9, 203.0.113.9, ${WORKER_IP}`))).toEqual({
      key: "203.0.113.9",
      storefront: false,
    });
  });

  it("another zone's Worker keeps the shared address and the public limit", () => {
    const other = req({ "cf-connecting-ip": WORKER_IP, "cf-worker": "example.com", "x-forwarded-for": "203.0.113.9" });
    expect(rateIdentity(other)).toEqual({ key: WORKER_IP, storefront: false });
  });

  it("leaves clientKey alone (sign-in, reports and submissions throttle on it)", () => {
    expect(clientKey(fromStorefront(`203.0.113.9, ${WORKER_IP}`))).toBe(WORKER_IP);
  });
});

describe("allowRequest", () => {
  const spend = async (r: () => Request, times: number) => {
    let allowed = 0;
    for (let i = 0; i < times; i += 1) if (await allowRequest(r(), null)) allowed += 1;
    return allowed;
  };

  it("one visitor using up their limit stops neither another visitor nor the storefront", async () => {
    const busy = () => fromStorefront(`203.0.113.9, ${WORKER_IP}`);
    expect(await spend(busy, LIMITS.public + 30)).toBeLessThanOrEqual(LIMITS.public + 1);
    expect(await allowRequest(fromStorefront(`203.0.113.10, ${WORKER_IP}`), null)).toBe(true);
    expect(await allowRequest(fromStorefront(WORKER_IP), null)).toBe(true);
  });

  it("the storefront gets its own larger limiter; everyone else keeps the public one", async () => {
    const calls: string[] = [];
    const limiter = (name: string) => ({ limit: async ({ key }: { key: string }) => (calls.push(`${name}:${key}`), { success: true }) }) as unknown as RateLimit;
    await allowRequest(fromStorefront(WORKER_IP), limiter("public"), limiter("app"));
    await allowRequest(req({ "cf-connecting-ip": "203.0.113.9" }), limiter("public"), limiter("app"));
    expect(calls).toEqual(["app:storefront", "public:203.0.113.9"]);
  });
});
