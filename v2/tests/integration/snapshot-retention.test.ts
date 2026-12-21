/**
 * Snapshot retention sweep, end to end: a real local D1 (migrations applied,
 * no catalog seed) provides the fetch_sources evidence index; an in-memory
 * fake stands in for the SNAPSHOTS R2 bucket. Proves the keep-set is driven
 * by the DB references (a key shared by an old and a recent fetch survives),
 * the version windows apply, and unknown keys are never deleted.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestD1, type TestD1 } from "../helpers/d1";
import { createServices } from "@/lib/services";
import { upsertFetchSource } from "@/lib/repositories/ingest";

const NOW = new Date("2026-12-20T12:00:00.000Z");

class FakeR2Bucket {
  readonly objects = new Map<string, string>();
  async list() {
    return {
      objects: [...this.objects.keys()].sort().map((key) => ({ key })),
      truncated: false,
      cursor: undefined,
    };
  }
  async delete(keys: string | string[]) {
    for (const key of Array.isArray(keys) ? keys : [keys]) this.objects.delete(key);
  }
  async put(key: string, value: string) {
    this.objects.set(key, value);
    return { key };
  }
}

let t: TestD1;

beforeAll(async () => {
  t = await createTestD1({ seed: false });
  const src = (url: string, hash: string, fetchedAt: string) => ({
    url,
    fetchedAt,
    httpStatus: 200,
    contentHash: hash,
    snapshotKey: `fetch/${hash}.txt`,
    robotsAllowed: true,
    kind: "web" as const,
    createdAt: fetchedAt,
  });
  // Recent evidence (inside the 30-day window).
  await upsertFetchSource(t.db, src("https://a.example/1", "recent", "2026-12-19T00:00:00.000Z"));
  // Stale evidence (outside the window).
  await upsertFetchSource(t.db, src("https://a.example/2", "stale", "2026-11-01T00:00:00.000Z"));
  // One key referenced by both an old and a recent fetch: the recent
  // reference keeps the object.
  await upsertFetchSource(t.db, src("https://a.example/3", "shared", "2026-11-01T00:00:00.000Z"));
  await upsertFetchSource(t.db, src("https://b.example/3", "shared", "2026-12-19T00:00:00.000Z"));
});

afterAll(async () => {
  await t.dispose();
});

describe("snapshot retention sweep", () => {
  it("deletes only what the rule releases", async () => {
    const fake = new FakeR2Bucket();
    for (const hash of ["recent", "stale", "shared"]) fake.objects.set(`fetch/${hash}.txt`, "x");
    for (let seq = 1; seq <= 12; seq++) fake.objects.set(`browse/browse-${seq}.json`, "{}");
    for (let v = 1; v <= 8; v++) fake.objects.set(`snapshots/catalog-v${v}.sqlite`, "db");
    fake.objects.set("misc/unknown.bin", "?");

    const services = createServices(t.db, {
      snapshots: fake as unknown as R2Bucket,
      now: () => NOW,
    });
    const report = await services.snapshotRetention.sweep();

    expect(report).toEqual({ scanned: 24, kept: 19, deleted: 5 });
    const remaining = [...fake.objects.keys()].sort();
    expect(remaining).toContain("fetch/recent.txt");
    expect(remaining).toContain("fetch/shared.txt");
    expect(remaining).not.toContain("fetch/stale.txt");
    expect(remaining).not.toContain("browse/browse-1.json");
    expect(remaining).not.toContain("browse/browse-2.json");
    expect(remaining).toContain("browse/browse-3.json");
    expect(remaining).not.toContain("snapshots/catalog-v2.sqlite");
    expect(remaining).not.toContain("snapshots/catalog-v3.sqlite");
    expect(remaining).toContain("snapshots/catalog-v1.sqlite");
    expect(remaining).toContain("misc/unknown.bin");
  });

  it("is a no-op without a bucket binding", async () => {
    const services = createServices(t.db, { snapshots: null, now: () => NOW });
    await expect(services.snapshotRetention.sweep()).resolves.toEqual({ scanned: 0, kept: 0, deleted: 0 });
  });
});
