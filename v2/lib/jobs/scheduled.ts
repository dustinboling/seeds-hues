/**
 * The Worker's cron handler body (wrangler.jsonc "triggers.crons": every 15 minutes; entry
 * worker.ts). Runs the SAME drain as POST /api/v1/internal/notifications/drain — sweep the
 * matcher, then send queued waiting-list alerts (email + SMS) — and prunes sign-in attempt rows
 * older than a day. Runs outside a Next request, so bindings come straight from `env`.
 */
import { dbFromBindings } from "@/lib/db/client";
import { runtimeEnvFrom } from "@/lib/api/env-config";
import { servicesFor } from "@/lib/services/wire";
import { pruneAttempts } from "@/lib/repositories/accounts";

export async function runScheduled(env: unknown, now = new Date()) {
  const db = dbFromBindings(env as { DB?: D1Database });
  const services = servicesFor(db, runtimeEnvFrom(env));
  const report = await services.notifications.drain();
  await pruneAttempts(db, new Date(now.getTime() - 86_400_000).toISOString());
  console.log("scheduled drain", JSON.stringify(report));
  // Daily snapshot-bucket retention (the 09:00 UTC tick; lib/services/
  // snapshot-retention.ts holds the rule). Housekeeping only — a failure
  // here must never break the drain above, so it is caught and logged.
  if (now.getUTCHours() === 9 && now.getUTCMinutes() < 15) {
    try {
      const retention = await services.snapshotRetention.sweep();
      console.log("scheduled snapshot retention", JSON.stringify(retention));
    } catch (err) {
      console.error("scheduled snapshot retention failed", err);
    }
  }
  return report;
}
