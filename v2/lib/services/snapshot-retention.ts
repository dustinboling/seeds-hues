/**
 * Snapshot-bucket retention (2026-12-20 performance audit, gap 5).
 *
 * The SNAPSHOTS R2 bucket accumulated objects forever: at audit time 953
 * objects / 367 MB — 938 of them `fetch/{sha256}.txt` ingest-evidence
 * payloads (356 MB), plus per-seq browse snapshots and per-version catalog
 * SQLite snapshots. Nothing ever deleted any of them.
 *
 * The rule (this module is the policy; the cron handler runs it daily):
 *  - `fetch/{hash}.txt` — evidence payload for `fetch_sources` rows. Kept
 *    while ANY row referencing the key was fetched within
 *    FETCH_EVIDENCE_DAYS; the row is the evidence index, so a key with no
 *    recent reference has no live evidence value. (No serving path reads
 *    these objects; audits re-read the live source pages.)
 *  - `browse/browse-{seq}.json` — immutable per-seq browse snapshots. Only
 *    the current seq is ever read; keep the BROWSE_KEEP newest seqs as
 *    rollback/forensic slack.
 *  - `snapshots/catalog-v{n}.sqlite` — published catalog snapshots. The
 *    sync contract serves the latest version; keep the CATALOG_KEEP newest
 *    versions plus the v1 milestone.
 *  - Any other key family — NEVER deleted (fail safe: an unknown family is
 *    kept until a human writes its rule here).
 */
import type { Db } from "@/lib/db/client";
import { recentFetchSnapshotKeys } from "@/lib/repositories/ingest";

export const FETCH_EVIDENCE_DAYS = 30;
export const BROWSE_KEEP = 10;
export const CATALOG_KEEP = 5;

const BROWSE_KEY = /^browse\/browse-(\d+)\.json$/;
const CATALOG_KEY = /^snapshots\/catalog-v(\d+)\.sqlite$/;

/** Pure planner: partition bucket keys into keep/delete under the rule above. */
export function planSnapshotRetention(
  keys: readonly string[],
  protectedFetchKeys: ReadonlySet<string>,
): { keep: string[]; delete: string[] } {
  const keep = new Set<string>();
  const browse: { key: string; seq: number }[] = [];
  const catalog: { key: string; version: number }[] = [];
  for (const key of keys) {
    const b = BROWSE_KEY.exec(key);
    if (b) {
      browse.push({ key, seq: Number(b[1]) });
      continue;
    }
    const c = CATALOG_KEY.exec(key);
    if (c) {
      catalog.push({ key, version: Number(c[1]) });
      continue;
    }
    if (key.startsWith("fetch/")) {
      if (protectedFetchKeys.has(key)) keep.add(key);
      continue;
    }
    keep.add(key); // unknown family: fail safe
  }
  browse.sort((a, b2) => b2.seq - a.seq);
  for (const { key } of browse.slice(0, BROWSE_KEEP)) keep.add(key);
  catalog.sort((a, b2) => b2.version - a.version);
  for (const { key } of catalog.slice(0, CATALOG_KEEP)) keep.add(key);
  for (const { key, version } of catalog) if (version === 1) keep.add(key); // milestone
  return { keep: keys.filter((k) => keep.has(k)), delete: keys.filter((k) => !keep.has(k)) };
}

export function createSnapshotRetentionService(
  db: Db,
  deps: { snapshots: R2Bucket | null; now?: () => Date },
) {
  const now = deps.now ?? (() => new Date());
  return {
    /**
     * One retention pass over the whole bucket. Returns the counts the cron
     * logs. A missing bucket binding is a no-op (local dev without R2).
     */
    async sweep(): Promise<{ scanned: number; kept: number; deleted: number }> {
      const bucket = deps.snapshots;
      if (!bucket) return { scanned: 0, kept: 0, deleted: 0 };
      const since = new Date(now().getTime() - FETCH_EVIDENCE_DAYS * 86_400_000).toISOString();
      const protectedFetchKeys = new Set(await recentFetchSnapshotKeys(db, since));
      const keys: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await bucket.list({ cursor, limit: 1000 });
        for (const obj of page.objects) keys.push(obj.key);
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      const plan = planSnapshotRetention(keys, protectedFetchKeys);
      // R2 delete accepts up to 1000 keys per call.
      for (let i = 0; i < plan.delete.length; i += 1000) {
        await bucket.delete(plan.delete.slice(i, i + 1000));
      }
      return { scanned: keys.length, kept: plan.keep.length, deleted: plan.delete.length };
    },
  };
}
