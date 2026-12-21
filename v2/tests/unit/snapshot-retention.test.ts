/**
 * Snapshot retention planner (pure) — the rule in
 * lib/services/snapshot-retention.ts: recent browse seqs and catalog
 * versions survive with the v1 milestone, fetch evidence survives only
 * while a recent fetch_sources row references it, and unknown key
 * families are never deleted.
 */
import { describe, expect, it } from "vitest";
import { planSnapshotRetention, BROWSE_KEEP, CATALOG_KEEP } from "@/lib/services/snapshot-retention";

const browse = (n: number) => `browse/browse-${n}.json`;
const catalog = (n: number) => `snapshots/catalog-v${n}.sqlite`;

describe("planSnapshotRetention", () => {
  it("keeps the newest browse seqs and deletes older ones", () => {
    const keys = Array.from({ length: BROWSE_KEEP + 3 }, (_, i) => browse(i + 1));
    const plan = planSnapshotRetention(keys, new Set());
    expect(plan.keep).toEqual(keys.slice(3));
    expect(plan.delete).toEqual(keys.slice(0, 3));
  });

  it("keeps the newest catalog versions plus the v1 milestone", () => {
    const keys = Array.from({ length: CATALOG_KEEP + 3 }, (_, i) => catalog(i + 1));
    const plan = planSnapshotRetention(keys, new Set());
    expect(new Set(plan.keep)).toEqual(new Set([catalog(1), ...keys.slice(3)]));
    expect(plan.delete).toEqual([catalog(2), catalog(3)]);
  });

  it("keeps fetch evidence only while protected, and never touches unknown families", () => {
    const keys = ["fetch/aaa.txt", "fetch/bbb.txt", "misc/unknown.bin", "top-level.txt"];
    const plan = planSnapshotRetention(keys, new Set(["fetch/aaa.txt"]));
    expect(plan.keep).toEqual(["fetch/aaa.txt", "misc/unknown.bin", "top-level.txt"]);
    expect(plan.delete).toEqual(["fetch/bbb.txt"]);
  });

  it("keeps everything when the bucket is within the windows", () => {
    const keys = [browse(1), catalog(1), "fetch/x.txt"];
    const plan = planSnapshotRetention(keys, new Set(["fetch/x.txt"]));
    expect(plan.delete).toEqual([]);
    expect(plan.keep).toEqual(keys);
  });
});
