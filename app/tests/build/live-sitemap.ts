/**
 * Judgeability gate + seq-drift accounting for the slice2 live-vs-live
 * sitemap comparison.
 *
 * The gate's job is to judge the TREE being pushed. The live sitemap read is
 * production's transient state (a deploy window, a throttled or garbled fetch
 * from a CI runner) — when it cannot judge, the comparison must skip loudly
 * with the reason, never fail the gate and never silently pass. Pure and
 * unit-testable: the file name travels with each segment body so the reason
 * can name the offending read.
 *
 * JUDGEABILITY vs DRIFT. A live read judges when it is real sitemap XML with
 * a non-empty variety set. A slug MISMATCH between the live sitemap and the
 * live snapshot is no longer "cannot judge": since the machine-file
 * regeneration fix (src/server/machine-file-store.ts), production sitemaps
 * move independently of deploys, so the live asset and a fresh build
 * legitimately sit at different catalog seqs. The mismatch itself is judged
 * by assessCatalogDrift below.
 */
import { parseCatalogSeq } from "../../src/data/sitemap";
import { stateByCode } from "../../src/lib/states";

export { parseCatalogSeq };

export interface LiveSitemapSegment {
  file: string;
  body: string;
}

export interface LiveSitemapAssessment {
  judgeable: boolean;
  reason: string;
  /** Every live variety slug extracted, sorted (the live side of (a)/(b)). */
  liveVarietySlugs: string[];
}

const VARIETY_LOC = /<loc>[^<]*\/variety\/([^<]+)<\/loc>/g;

export function assessLiveSitemap(
  segments: LiveSitemapSegment[],
  snapshotVarietySlugs: string[],
): LiveSitemapAssessment {
  for (const { file, body } of segments) {
    if (!body.includes("<urlset") && !body.includes("<sitemapindex")) {
      return {
        judgeable: false,
        reason: `live sitemap cannot judge: ${file} is not sitemap XML (first 80 chars: ${JSON.stringify(body.slice(0, 80))})`,
        liveVarietySlugs: [],
      };
    }
  }
  const liveVarietySlugs = segments
    .flatMap(({ body }) => [...body.matchAll(VARIETY_LOC)].map((m) => m[1]!))
    .sort();
  const liveSet = [...new Set(liveVarietySlugs)].sort();
  const snapSet = [...new Set(snapshotVarietySlugs)].sort();
  if (liveSet.length === 0 && snapSet.length === 0) {
    return {
      judgeable: false,
      reason: `live sitemap variety slug set is empty (no extractable variety slugs in ${segments.length} segment(s))`,
      liveVarietySlugs,
    };
  }
  if (liveSet.length === 0) {
    // An empty live read against a non-empty catalog cannot be told apart
    // from a garbled or mid-deploy fetch, so it still cannot judge — a
    // genuine mass removal is indistinguishable from a broken read here.
    return {
      judgeable: false,
      reason: `live sitemap variety slug set is empty while the live snapshot lists ${snapSet.length} indexable varieties — a garbled or mid-deploy read cannot be distinguished from a mass removal`,
      liveVarietySlugs,
    };
  }
  const same = liveSet.length === snapSet.length && liveSet.every((slug, i) => slug === snapSet[i]);
  if (!same) {
    return {
      judgeable: true,
      reason: `live sitemap ≠ live snapshot (varieties: ${liveSet.length} live vs ${snapSet.length} snapshot) — the difference goes to catalog-seq drift accounting`,
      liveVarietySlugs,
    };
  }
  return {
    judgeable: true,
    reason: `live sitemap agrees with live snapshot (${liveSet.length} variety slugs)`,
    liveVarietySlugs,
  };
}

/**
 * SEQ-DRIFT ACCOUNTING — the invariant the deploy gate now enforces.
 *
 * The gate exists to catch UNEXPLAINED divergence between the build and
 * production. Exact slug equality was the old proxy for that, and it
 * deadlocked the pipeline the first time a catalog write (Seeds 'N Such,
 * approved 2026-12-23) landed between deploys: the live asset was baked at
 * an older catalog seq than the build, through no defect in either.
 *
 * The principled form: divergence is excused ONLY when catalog sequence
 * fully accounts for it. Every differing slug must be explained by a
 * catalog change that postdates the copy which lacks its current state:
 *
 * - A slug in the generated set but not the live asset is explained when
 *   its snapshot row changed after the asset was baked
 *   (updated_seq > bakeSeq) — the asset legitimately predates it — or, for
 *   a variety that has since stopped being a member, after the build
 *   (updated_seq > buildSeq). A generated slug whose row has vanished
 *   entirely is explained only by a removal tombstone after the build.
 * - A slug in the live asset but not the generated set is explained when
 *   its row changed after the build (updated_seq > buildSeq — the live
 *   copy was regenerated after the build's snapshot, the steady state
 *   once revalidate regenerates machine files), when a variety stopped
 *   being a member after the bake (the asset legitimately still lists
 *   it), when it merged into a survivor that IS generated with the merge
 *   tombstone inside the window, or when a removal tombstone for its kind
 *   exists after the bake.
 * - THE CONVICTION CHECK: every snapshot row unchanged since the bake
 *   (updated_seq ≤ bakeSeq) must match the live asset's membership
 *   EXACTLY. An asset that disagrees with an unchanged row is unexplained
 *   and FAILS — this is what keeps the gate's teeth: seq can only excuse
 *   drift that a real, timestamped catalog change caused.
 * - States are a pure projection of the seller set, judged on seller
 *   evidence: a differing state needs a seller-side change after the
 *   bake (an arrival, a region change, a removal); with no seller change
 *   after the bake the state sets must match exactly.
 * - Bare slug renames are deliberately NOT excused: a renamed row keeps
 *   its identity under a new slug, leaving the old slug with no row and
 *   no tombstone — seq evidence genuinely cannot account for it, so it
 *   fails. The cure is operational (fire a revalidate; Part 1 regenerates
 *   the asset), never a weaker gate.
 *
 * bakeSeq comes from the live asset's own embedded catalog-seq comment
 * (data/sitemap.ts). Assets that predate the comment use the derived
 * accounting horizon below: drift older than the horizon is unexplained
 * BY DESIGN and fails, for the same operational cure.
 */

/** The derived accounting horizon (in catalog seqs) for legacy assets with no embedded seq. */
export const DERIVED_DRIFT_WINDOW = 1000;

export type DriftKind = "variety" | "seller" | "crop" | "series" | "state";

export interface DriftRow {
  slug: string;
  updated_seq: number;
  /** Varieties only: sitemap membership. Other kinds: presence is membership. */
  indexable?: boolean;
  region?: string | null;
  country?: string;
}

/** A changes-feed tombstone: a row removed (or hidden/merged) in the window. Carries no slug. */
export interface DriftTombstone {
  type: "crop" | "series" | "variety" | "seller" | "listing";
  id: number;
  /** Merged varieties only: the survivor's row id. */
  merged_into?: number;
}

export interface CatalogDriftInput {
  kind: DriftKind;
  /** Slugs in the freshly generated set (for (a): the snapshot's own membership set). */
  generated: string[];
  /** Slugs in the live production asset. */
  live: string[];
  /** Current snapshot rows for the kind (varieties: ALL rows, membership via indexable). */
  rows: DriftRow[];
  /** The seq the live asset was baked at (embedded comment, or the derived horizon floor). */
  bakeSeq: number;
  /** The seq the generated set was built at (the dist files' comment; for (a): the snapshot's catalog_seq). */
  buildSeq: number;
  /** Tombstones with seq > bakeSeq (fetched from the changes feed since bakeSeq). */
  tombstonesAfterBake: DriftTombstone[];
  /** Tombstones with seq > buildSeq (fetched from the changes feed since buildSeq). */
  tombstonesAfterBuild: DriftTombstone[];
  /** Tombstones already spent explaining another slug — shared across kinds so one removal explains one slug. */
  spentTombstones: Set<string>;
  /** Varieties only: live-only slugs with no snapshot row, resolved via variety-status → survivor slug. */
  mergedSurvivor?: Record<string, string | null>;
  /** Varieties only: survivor slug → its snapshot row id (for the merge-tombstone check). */
  survivorIdBySlug?: Record<string, number>;
  /** State kind only: the current seller rows (the projection source). */
  sellerRows?: DriftRow[];
}

export interface CatalogDriftVerdict {
  status: "equal" | "explained" | "unexplained";
  reason: string;
}

export function assessCatalogDrift(input: CatalogDriftInput): CatalogDriftVerdict {
  const { kind, bakeSeq, buildSeq } = input;
  const gen = new Set(input.generated);
  const liv = new Set(input.live);
  const onlyGen = [...gen].filter((s) => !liv.has(s)).sort();
  const onlyLive = [...liv].filter((s) => !gen.has(s)).sort();
  if (onlyGen.length === 0 && onlyLive.length === 0) {
    return { status: "equal", reason: `${kind}: generated and live sets are identical` };
  }
  const problems: string[] = [];
  const notes: string[] = [];
  const problemSlugs = new Set<string>();
  const fail = (slug: string, message: string): void => {
    problems.push(message);
    problemSlugs.add(slug);
  };
  const tombKey = (t: DriftTombstone): string => `${t.type}:${t.id}`;
  const spend = (pool: DriftTombstone[], type: DriftTombstone["type"], pred?: (t: DriftTombstone) => boolean): DriftTombstone | null => {
    for (const t of pool) {
      if (t.type !== type || input.spentTombstones.has(tombKey(t))) continue;
      if (pred && !pred(t)) continue;
      input.spentTombstones.add(tombKey(t));
      return t;
    }
    return null;
  };

  if (kind === "state") {
    assessStateDrift(input, { onlyGen, onlyLive, fail, notes });
  } else {
    const rowBySlug = new Map(input.rows.map((r) => [r.slug, r]));
    const memberOf = (row: DriftRow): boolean => (kind === "variety" ? row.indexable === true : true);

    // The conviction check: rows unchanged since the bake must match the
    // live asset's membership exactly — seq excuses nothing here.
    for (const row of input.rows) {
      if (row.updated_seq > bakeSeq) continue;
      const member = memberOf(row);
      if (member && !liv.has(row.slug)) {
        fail(row.slug, `${kind} ${row.slug}: unchanged since the bake (updated_seq ${row.updated_seq} ≤ bake ${bakeSeq}) but missing from the live sitemap`);
      } else if (!member && liv.has(row.slug)) {
        fail(row.slug, `${kind} ${row.slug}: not a member and unchanged since the bake (updated_seq ${row.updated_seq} ≤ bake ${bakeSeq}) but present in the live sitemap`);
      }
    }

    for (const slug of onlyGen) {
      if (problemSlugs.has(slug)) continue;
      const row = rowBySlug.get(slug);
      if (!row) {
        const t = spend(input.tombstonesAfterBuild, kind);
        if (t) notes.push(`${kind} ${slug}: generated, then removed after the build (tombstone ${tombKey(t)} in the window)`);
        else fail(slug, `${kind} ${slug}: in the generated set but absent from the live sitemap and the current snapshot, with no post-build removal to account for it`);
        continue;
      }
      if (memberOf(row) && row.updated_seq > bakeSeq) {
        notes.push(`${kind} ${slug}: changed after the bake (updated_seq ${row.updated_seq} > bake ${bakeSeq}) — the live asset legitimately predates it`);
      } else if (!memberOf(row) && row.updated_seq > buildSeq) {
        notes.push(`${kind} ${slug}: was a member at build time and changed after the build (updated_seq ${row.updated_seq} > build ${buildSeq})`);
      } else {
        fail(
          slug,
          `${kind} ${slug}: in the generated set but not the live sitemap; its catalog row (updated_seq ${row.updated_seq}) predates the bake (${bakeSeq}) — the live sitemap should agree`,
        );
      }
    }

    for (const slug of onlyLive) {
      if (problemSlugs.has(slug)) continue;
      const row = rowBySlug.get(slug);
      if (row) {
        if (memberOf(row) && row.updated_seq > buildSeq) {
          notes.push(`${kind} ${slug}: in the live sitemap and a current member changed after the build (updated_seq ${row.updated_seq} > build ${buildSeq}) — the live copy was regenerated after the build's snapshot`);
        } else if (!memberOf(row) && row.updated_seq > bakeSeq) {
          notes.push(`${kind} ${slug}: in the live sitemap; it stopped being a member after the bake (updated_seq ${row.updated_seq} > bake ${bakeSeq})`);
        } else {
          fail(
            slug,
            `${kind} ${slug}: in the live sitemap but not the generated set; its catalog row (updated_seq ${row.updated_seq}) predates the ${memberOf(row) ? "build" : "bake"} — unexplained`,
          );
        }
        continue;
      }
      // No current row: a removal inside the window, or a merge (varieties).
      if (kind === "variety") {
        const survivor = input.mergedSurvivor?.[slug] ?? null;
        if (survivor !== null) {
          const survivorId = input.survivorIdBySlug?.[survivor];
          const t = survivorId !== undefined ? spend(input.tombstonesAfterBake, "variety", (x) => x.merged_into === survivorId) : null;
          if (!gen.has(survivor)) fail(slug, `variety ${slug}: merged into ${survivor}, which is not in the generated set`);
          else if (t) notes.push(`variety ${slug}: merged into ${survivor} after the bake (merge tombstone in the window)`);
          else fail(slug, `variety ${slug}: merged into ${survivor}, but no merge tombstone appears after the bake (${bakeSeq})`);
          continue;
        }
      }
      const t = spend(input.tombstonesAfterBake, kind);
      if (t) notes.push(`${kind} ${slug}: removed after the bake (tombstone ${tombKey(t)} in the window)`);
      else fail(slug, `${kind} ${slug}: in the live sitemap but gone from the catalog, with no removal tombstone after the bake (${bakeSeq})`);
    }
  }

  if (problems.length > 0) {
    return { status: "unexplained", reason: problems.join("; ") };
  }
  return { status: "explained", reason: notes.join("; ") };
}

/** States are a projection of the seller set: judged on seller evidence alone. */
function assessStateDrift(
  input: CatalogDriftInput,
  ctx: { onlyGen: string[]; onlyLive: string[]; fail: (slug: string, message: string) => void; notes: string[] },
): void {
  const { bakeSeq, buildSeq } = input;
  const sellers = input.sellerRows ?? [];
  const byState = new Map<string, DriftRow[]>();
  for (const row of sellers) {
    if (row.country !== "US") continue;
    const st = stateByCode(row.region ?? null);
    if (!st) continue;
    const list = byState.get(st.slug) ?? [];
    list.push(row);
    byState.set(st.slug, list);
  }
  const sellerChurnAfterBake =
    sellers.some((r) => r.updated_seq > bakeSeq) || input.tombstonesAfterBake.some((t) => t.type === "seller");
  for (const slug of ctx.onlyGen) {
    const rowsHere = byState.get(slug) ?? [];
    if (rowsHere.some((r) => r.updated_seq > bakeSeq)) {
      ctx.notes.push(`state ${slug}: a seller arrived or changed there after the bake — the live asset legitimately predates it`);
    } else {
      ctx.fail(slug, `state ${slug}: in the generated set but not the live sitemap, and no seller there changed after the bake (${bakeSeq})`);
    }
  }
  for (const slug of ctx.onlyLive) {
    const rowsHere = byState.get(slug) ?? [];
    if (rowsHere.length > 0) {
      if (rowsHere.every((r) => r.updated_seq > buildSeq)) {
        ctx.notes.push(`state ${slug}: its sellers all changed after the build — the live copy was regenerated after the build's snapshot`);
      } else {
        ctx.fail(slug, `state ${slug}: in the live sitemap but not the generated set, though a seller there predates the build (${buildSeq})`);
      }
    } else if (sellerChurnAfterBake) {
      ctx.notes.push(`state ${slug}: no current seller there; seller-side changes after the bake account for its absence from the generated set`);
    } else {
      ctx.fail(slug, `state ${slug}: in the live sitemap but not the generated set, no current seller there, and no seller changed after the bake (${bakeSeq})`);
    }
  }
}
