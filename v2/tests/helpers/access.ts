/**
 * A stand-in Cloudflare Access team: one RSA signing key, its published key set, and signed
 * application tokens shaped like Access's own. Tests drive the REAL verifier with it.
 */
import type { AccessConfig } from "@/lib/access-jwt";

export const TEAM_ORIGIN = "https://test-team.cloudflareaccess.com";
export const AUDIENCE = "test-audience-tag";

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const segment = (value: unknown): string => b64url(enc.encode(JSON.stringify(value)));

export interface TestAccess {
  /** Serves the team's key set; counts the reads. */
  fetchFn: typeof fetch;
  reads: () => number;
  /** A signed token. `claims`/`header` override the defaults (undefined drops a claim). */
  token: (email: string, claims?: Record<string, unknown>, header?: Record<string, unknown>) => Promise<string>;
}

export async function createTestAccess(now: () => Date, kid = "key-1"): Promise<TestAccess> {
  const pair = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey;
  let reads = 0;
  return {
    reads: () => reads,
    fetchFn: (async (url: string | URL | Request) => {
      if (String(url) !== `${TEAM_ORIGIN}/cdn-cgi/access/certs`) throw new Error(`unexpected fetch ${String(url)}`);
      reads += 1;
      return Response.json({ keys: [{ kid, kty: jwk.kty, alg: "RS256", use: "sig", n: jwk.n, e: jwk.e }] });
    }) as unknown as typeof fetch,
    token: async (email, claims = {}, header = {}) => {
      const at = Math.floor(now().getTime() / 1000);
      const head = segment({ alg: "RS256", kid, typ: "JWT", ...header });
      const payload = segment({ aud: [AUDIENCE], email, iss: TEAM_ORIGIN, iat: at, nbf: at, exp: at + 3600, sub: "test-subject", type: "app", ...claims });
      const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, enc.encode(`${head}.${payload}`));
      return `${head}.${payload}.${b64url(new Uint8Array(sig))}`;
    },
  };
}

export const accessConfig = (accounts: Record<string, number>): AccessConfig => ({
  teamOrigin: TEAM_ORIGIN,
  audience: AUDIENCE,
  accounts: new Map(Object.entries(accounts)),
});
