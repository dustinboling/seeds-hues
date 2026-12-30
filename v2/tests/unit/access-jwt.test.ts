/**
 * The Cloudflare Access token check: the backend answers on an address Access does not cover,
 * so everything here is about refusing tokens Access did not issue for THIS application.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { accessTeamOrigin, createAccessVerifier, parseAccessAccounts, type AccessVerifier } from "@/lib/access-jwt";
import { runtimeEnvFrom } from "@/lib/api/env-config";
import { AUDIENCE, createTestAccess, TEAM_ORIGIN, type TestAccess } from "../helpers/access";

const clock = { t: Date.parse("2026-12-30T12:00:00.000Z") };
const now = () => new Date(clock.t);
const seconds = () => Math.floor(clock.t / 1000);
let team: TestAccess;
let verifier: AccessVerifier;

const make = (t: TestAccess) => createAccessVerifier({ teamOrigin: TEAM_ORIGIN, audience: AUDIENCE }, { fetchFn: t.fetchFn, now });

beforeAll(async () => {
  team = await createTestAccess(now);
  verifier = make(team);
});

describe("a genuine token", () => {
  it("resolves to its email, lowercased", async () => {
    expect(await verifier.emailFor(await team.token("Owner@Example.com"))).toBe("owner@example.com");
  });

  it("the audience may be a plain string", async () => {
    expect(await verifier.emailFor(await team.token("owner@example.com", { aud: AUDIENCE }))).toBe("owner@example.com");
  });

  it("the signing keys are read once, not once per request", async () => {
    const t = await createTestAccess(now);
    const v = make(t);
    for (let i = 0; i < 5; i++) await v.emailFor(await t.token("owner@example.com"));
    expect(t.reads()).toBe(1);
  });
});

describe("everything else is refused", () => {
  it("nothing, garbage, and oversized input", async () => {
    for (const bad of [null, undefined, "", "abc", "a.b.c", "..", "owner@example.com", `${"a".repeat(9000)}.b.c`]) expect(await verifier.emailFor(bad)).toBeNull();
  });

  it("a token signed by someone else's key, even with the right key id", async () => {
    const forger = await createTestAccess(now);
    expect(await verifier.emailFor(await forger.token("owner@example.com"))).toBeNull();
  });

  it("a genuine token whose claims were edited afterwards", async () => {
    const [head, , sig] = (await team.token("visitor@example.com")).split(".");
    const [, ownerPayload] = (await (await createTestAccess(now)).token("owner@example.com")).split(".");
    expect(await verifier.emailFor(`${head}.${ownerPayload}.${sig}`)).toBeNull();
  });

  it("an unsigned or differently signed algorithm", async () => {
    expect(await verifier.emailFor(await team.token("owner@example.com", {}, { alg: "none" }))).toBeNull();
    expect(await verifier.emailFor(await team.token("owner@example.com", {}, { alg: "HS256" }))).toBeNull();
    const [head, payload] = (await team.token("owner@example.com")).split(".");
    expect(await verifier.emailFor(`${head}.${payload}.`)).toBeNull();
  });

  it("a token for another application of the same team", async () => {
    expect(await verifier.emailFor(await team.token("owner@example.com", { aud: ["another-application"] }))).toBeNull();
    expect(await verifier.emailFor(await team.token("owner@example.com", { aud: undefined }))).toBeNull();
  });

  it("another issuer", async () => {
    expect(await verifier.emailFor(await team.token("owner@example.com", { iss: "https://other-team.cloudflareaccess.com" }))).toBeNull();
  });

  it("an expired token, one with no expiry, and one not valid yet", async () => {
    expect(await verifier.emailFor(await team.token("owner@example.com", { exp: seconds() }))).toBeNull();
    expect(await verifier.emailFor(await team.token("owner@example.com", { exp: undefined }))).toBeNull();
    expect(await verifier.emailFor(await team.token("owner@example.com", { nbf: seconds() + 600 }))).toBeNull();
  });

  it("a service token (no person behind it)", async () => {
    expect(await verifier.emailFor(await team.token("", { email: undefined, common_name: "client.access" }))).toBeNull();
  });

  it("an unreachable key set refuses rather than trusting the token", async () => {
    const down = createAccessVerifier({ teamOrigin: TEAM_ORIGIN, audience: AUDIENCE }, { fetchFn: (async () => new Response("no", { status: 503 })) as unknown as typeof fetch, now });
    expect(await down.emailFor(await team.token("owner@example.com"))).toBeNull();
  });
});

describe("key rotation", () => {
  it("an unknown key id re-reads the keys, at most once a minute", async () => {
    const t = await createTestAccess(now, "new-key");
    const v = make(t);
    const good = await t.token("owner@example.com");
    const unknown = await t.token("owner@example.com", {}, { kid: "never-published" });
    expect(await v.emailFor(good)).toBe("owner@example.com");
    expect(await v.emailFor(unknown)).toBeNull();
    expect(await v.emailFor(unknown)).toBeNull();
    expect(t.reads()).toBe(1);
    clock.t += 61_000;
    expect(await v.emailFor(unknown)).toBeNull();
    expect(t.reads()).toBe(2);
  });
});

describe("configuration fails closed", () => {
  it("ADMIN_ACCESS_ACCOUNTS parses pairs and drops anything malformed", () => {
    expect([...parseAccessAccounts(" Owner@Example.com = 1 , helper@example.com=22")]).toEqual([["owner@example.com", 1], ["helper@example.com", 22]]);
    for (const bad of [undefined, "", "owner@example.com", "owner@example.com=", "owner@example.com=0", "owner@example.com=admin", "=1", "*=1"]) expect(parseAccessAccounts(bad).size).toBe(0);
  });

  it("only a cloudflareaccess.com team is accepted as issuer", () => {
    expect(accessTeamOrigin("test-team.cloudflareaccess.com")).toBe(TEAM_ORIGIN);
    expect(accessTeamOrigin(`${TEAM_ORIGIN}/`)).toBe(TEAM_ORIGIN);
    for (const bad of [undefined, "", "evil.example", "http://test-team.cloudflareaccess.com", "a.cloudflareaccess.com.evil.example"]) expect(accessTeamOrigin(bad)).toBeNull();
  });

  it("the runtime env has no Access config until the team and audience are both set", () => {
    expect(runtimeEnvFrom({}).access).toBeNull();
    expect(runtimeEnvFrom({ ACCESS_TEAM_DOMAIN: "test-team.cloudflareaccess.com" }).access).toBeNull();
    const env = runtimeEnvFrom({ ACCESS_TEAM_DOMAIN: "test-team.cloudflareaccess.com", ACCESS_ADMIN_AUD: AUDIENCE, ADMIN_ACCESS_ACCOUNTS: "owner@example.com=1" });
    expect(env.access).toMatchObject({ teamOrigin: TEAM_ORIGIN, audience: AUDIENCE });
    expect(env.access!.accounts.get("owner@example.com")).toBe(1);
  });
});
