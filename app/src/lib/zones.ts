/**
 * USDA hardiness zones: the zone list, the ?zone= parse, and the ZIP
 * lookup. What a zone means for a crop lives in zone-fit.ts, so pages that
 * only ask for a zone don't ship the crop table.
 */
export const ZONES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;

/** ?zone=: 1–13, with or without the half-zone letter ("8b" reads as 8). Anything else is no zone. */
export function parseZone(raw: string | null | undefined): number | null {
  const m = /^(\d{1,2})[ab]?$/i.exec((raw ?? "").trim());
  const z = m ? Number(m[1]) : NaN;
  return z >= 1 && z <= 13 ? z : null;
}

/** The self-hosted ZIP table (v2/lib/data/zip-zones.json): delta-encoded base-36 ZIPs per zone. */
export interface ZipZoneTable {
  zones: Record<string, string>;
}

/** The half-zone ("8b") for a 5-digit ZIP, or null when it is malformed or not in the table. */
export function zoneForZip(table: ZipZoneTable, zip: string): string | null {
  const z = zip.trim();
  if (!/^\d{5}$/.test(z)) return null;
  const target = Number(z);
  for (const [zone, encoded] of Object.entries(table.zones)) {
    let n = 0;
    for (const d of encoded.split(",")) {
      n += parseInt(d, 36);
      if (n === target) return zone;
      if (n > target) break;
    }
  }
  return null;
}
