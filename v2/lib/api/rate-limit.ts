/**
 * 120 requests / minute / client IP across /api/v1/* (spec §4.2). Canonical §3 adds buckets:
 * search 60/min/IP, POST /reports 3/min/IP, ingest 600/min/key (see LIMITS).
 * The storefront Worker's own catalogue reads get a bucket of their own (app 1200/min), and the
 * visitor calls it relays count against that visitor, not against the storefront (rateIdentity).
 * Primary: Workers rate-limiting binding (`ratelimits` in wrangler.jsonc, VERIFICATION-LOG V17).
 * Fallback (binding absent, e.g. plain `next start`): per-isolate token bucket.
 */
export const RATE_LIMIT_PER_MINUTE = 120;
export const RETRY_AFTER_SECONDS = 60;
export const LIMITS = { public: 120, search: 60, reports: 3, ingest: 600, app: 1200 } as const;
export type LimitBucket = keyof typeof LIMITS;

interface Bucket {
  tokens: number;
  updated: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export function tokenBucketAllow(key: string, now = Date.now(), perMinute = RATE_LIMIT_PER_MINUTE): boolean {
  const refillPerMs = perMinute / 60_000;
  const b = buckets.get(key) ?? { tokens: perMinute, updated: now };
  b.tokens = Math.min(perMinute, b.tokens + (now - b.updated) * refillPerMs);
  b.updated = now;
  const allowed = b.tokens >= 1;
  if (allowed) b.tokens -= 1;
  if (!buckets.has(key) && buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (oldest !== undefined) buckets.delete(oldest);
  }
  buckets.set(key, b);
  return allowed;
}

export function resetTokenBuckets(): void {
  buckets.clear();
}

/** The connecting address: sign-in, report and submission throttles key on this. */
export function clientKey(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

/** Every cross-zone Worker subrequest arrives with this one address (Cloudflare sets it). */
const WORKER_CLIENT_IP = "2a06:98c0:3600::103";
/** The zone of the storefront Worker, as Cloudflare names it in CF-Worker on its subrequests. */
const STOREFRONT_ZONE = "hues.flowers";
const STOREFRONT_KEY = "storefront";

/**
 * Who a read counts against. The storefront (app/) reaches this Worker across zones, so all of
 * its calls share WORKER_CLIENT_IP: keyed on that alone, one busy visitor, or a wave of bots,
 * uses up the 120 a minute for everyone. For its calls only:
 *  - a relayed visitor call carries X-Forwarded-For ending in the visitor's address (the relay
 *    appends the socket IP, then Cloudflare appends WORKER_CLIENT_IP), so it counts against
 *    that visitor. Earlier entries are whatever the visitor sent and are ignored;
 *  - anything else is the storefront's own catalogue read, and uses the app bucket.
 * Neither header can be forged from outside: Cloudflare sets CF-Connecting-IP on every request
 * and CF-Worker on every subrequest, so another Worker shows its own zone.
 */
export function rateIdentity(req: Request): { key: string; storefront: boolean } {
  const key = clientKey(req);
  if (key !== WORKER_CLIENT_IP || req.headers.get("cf-worker") !== STOREFRONT_ZONE) return { key, storefront: false };
  const forwarded = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((ip) => ip.trim())
    .filter((ip) => ip.length > 0 && ip !== WORKER_CLIENT_IP);
  const visitor = forwarded.at(-1);
  return visitor ? { key: visitor, storefront: false } : { key: STOREFRONT_KEY, storefront: true };
}

export async function allowRequest(req: Request, limiter: RateLimit | null, appLimiter: RateLimit | null = null): Promise<boolean> {
  const { key, storefront } = rateIdentity(req);
  return storefront ? allowKeyed(key, appLimiter, "app") : allowKeyed(key, limiter, "public");
}

/** One bucket: the Workers binding when present, else a per-isolate token bucket. */
export async function allowKeyed(key: string, limiter: RateLimit | null, bucket: LimitBucket): Promise<boolean> {
  if (limiter) {
    try {
      const { success } = await limiter.limit({ key });
      return success;
    } catch {
      // Binding failure must not take the API down; fall through to the isolate bucket.
    }
  }
  return tokenBucketAllow(bucket === "public" ? key : `${bucket}:${key}`, Date.now(), LIMITS[bucket]);
}
