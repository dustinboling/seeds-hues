/**
 * Cloudflare Access application-token verification for the admin service (WebCrypto only, no
 * Node built-ins, so it runs in the Worker). Access signs a JWT for every request it lets
 * through and sends it as `Cf-Access-Jwt-Assertion`; the app relays that header here. The
 * header alone proves nothing: every token is checked against the team's published keys
 * (RS256), the expected issuer, this application's audience tag, and its validity window.
 * Anything unexpected resolves to null — there is no partial trust.
 */

/** The header Access sets, and the app relays, on requests it has let through. */
export const ACCESS_JWT_HEADER = "cf-access-jwt-assertion";

export interface AccessConfig {
  /** The team's Access origin, e.g. "https://team.cloudflareaccess.com" (issuer + key host). */
  teamOrigin: string;
  /** The Access application's audience (AUD) tag. */
  audience: string;
  /** Access identity (lowercased email) → the account id it administers as. */
  accounts: ReadonlyMap<string, number>;
}

/** A token's signing keys are re-read hourly; an unknown key id may force one early re-read a minute. */
const KEYS_TTL_MS = 3_600_000;
const KEYS_MIN_REFRESH_MS = 60_000;
/** Allowed clock difference between Access and this Worker. */
const CLOCK_SKEW_SECONDS = 60;
const MAX_TOKEN_LENGTH = 8192;

interface CachedKeys {
  fetchedAt: number;
  keys: Map<string, CryptoKey>;
}

export interface AccessVerifier {
  /** The verified identity's email (lowercased), or null for any token that fails any check. */
  emailFor(token: string | null | undefined): Promise<string | null>;
}

function decodeSegment(segment: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) return null;
  try {
    const bin = atob(segment.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((segment.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function decodeJson(segment: string): Record<string, unknown> | null {
  const bytes = decodeSegment(segment);
  if (!bytes) return null;
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Parse ADMIN_ACCESS_ACCOUNTS: comma-separated `email=accountId` pairs. A malformed entry is
 * dropped (it can only ever remove access, never grant it).
 */
export function parseAccessAccounts(raw: string | null | undefined): Map<string, number> {
  const out = new Map<string, number>();
  for (const entry of (raw ?? "").split(",")) {
    const m = /^\s*([^\s=,]+@[^\s=,]+)\s*=\s*([1-9]\d{0,11})\s*$/.exec(entry);
    if (m) out.set(m[1]!.toLowerCase(), Number(m[2]));
  }
  return out;
}

/** Accept "team.cloudflareaccess.com" or its https origin; anything else is unconfigured. */
export function accessTeamOrigin(raw: string | null | undefined): string | null {
  const host = (raw ?? "").trim().toLowerCase().replace(/^https:\/\//, "").replace(/\/$/, "");
  return /^[a-z0-9-]+\.cloudflareaccess\.com$/.test(host) ? `https://${host}` : null;
}

export function createAccessVerifier(
  config: Pick<AccessConfig, "teamOrigin" | "audience">,
  deps: { fetchFn?: typeof fetch; now?: () => Date } = {},
): AccessVerifier {
  const now = deps.now ?? (() => new Date());
  let cached: CachedKeys | null = null;

  async function loadKeys(): Promise<CachedKeys> {
    const fetchFn = deps.fetchFn ?? fetch;
    const res = await fetchFn(`${config.teamOrigin}/cdn-cgi/access/certs`, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Access keys answered ${res.status}`);
    const body = (await res.json()) as { keys?: unknown };
    const keys = new Map<string, CryptoKey>();
    for (const jwk of Array.isArray(body.keys) ? (body.keys as (JsonWebKey & { kid?: unknown })[]) : []) {
      if (jwk.kty !== "RSA" || typeof jwk.kid !== "string") continue;
      const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      keys.set(jwk.kid, key);
    }
    return { fetchedAt: now().getTime(), keys };
  }

  async function keyFor(kid: string): Promise<CryptoKey | null> {
    const age = cached ? now().getTime() - cached.fetchedAt : Infinity;
    if (!cached || age >= KEYS_TTL_MS || (!cached.keys.has(kid) && age >= KEYS_MIN_REFRESH_MS)) {
      cached = await loadKeys();
    }
    return cached.keys.get(kid) ?? null;
  }

  return {
    async emailFor(token) {
      if (!token || token.length > MAX_TOKEN_LENGTH) return null;
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const [head, payload, signature] = parts as [string, string, string];
      const header = decodeJson(head);
      if (!header || header.alg !== "RS256" || typeof header.kid !== "string") return null;
      const claims = decodeJson(payload);
      const sig = decodeSegment(signature);
      if (!claims || !sig) return null;

      // Cheap claim checks first: a token for anything else never costs a key fetch.
      const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
      if (claims.iss !== config.teamOrigin || !aud.includes(config.audience)) return null;
      const at = now().getTime() / 1000;
      if (typeof claims.exp !== "number" || claims.exp <= at) return null;
      if (claims.nbf !== undefined && (typeof claims.nbf !== "number" || claims.nbf > at + CLOCK_SKEW_SECONDS)) return null;
      // Service tokens carry no email: the admin is for people only.
      if (typeof claims.email !== "string" || !claims.email.includes("@")) return null;

      try {
        const key = await keyFor(header.kid);
        if (!key) return null;
        const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, new TextEncoder().encode(`${head}.${payload}`));
        return ok ? claims.email.trim().toLowerCase() : null;
      } catch (err) {
        console.error("Access token check failed", err instanceof Error ? err.message : err);
        return null;
      }
    },
  };
}

/**
 * The verifier shared across requests in one isolate, so the signing keys are fetched about
 * once an hour rather than once per request (services are rebuilt per request).
 */
const shared = new Map<string, AccessVerifier>();
export function sharedAccessVerifier(config: Pick<AccessConfig, "teamOrigin" | "audience">): AccessVerifier {
  const id = `${config.teamOrigin}|${config.audience}`;
  let verifier = shared.get(id);
  if (!verifier) {
    verifier = createAccessVerifier(config);
    shared.set(id, verifier);
  }
  return verifier;
}
