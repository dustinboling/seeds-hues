/**
 * Judgeability gate for the slice2 live-vs-live sitemap comparison.
 *
 * The gate's job is to judge the TREE being pushed. The live sitemap read is
 * production's transient state (a deploy window, a throttled or garbled fetch
 * from a CI runner) — when it cannot judge, the comparison must skip loudly
 * with the reason, never fail the gate and never silently pass. Pure and
 * unit-testable: the file name travels with each segment body so the reason
 * can name the offending read.
 */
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
  const same = liveSet.length === snapSet.length && liveSet.every((slug, i) => slug === snapSet[i]);
  if (!same) {
    return {
      judgeable: false,
      reason: `live sitemap ≠ live snapshot (varieties: ${liveSet.length} live vs ${snapSet.length} snapshot; catalog moved mid-run?)`,
      liveVarietySlugs,
    };
  }
  return {
    judgeable: true,
    reason: `live sitemap agrees with live snapshot (${liveSet.length} variety slugs)`,
    liveVarietySlugs,
  };
}
