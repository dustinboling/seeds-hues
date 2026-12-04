/**
 * State-flower mapping for the /crop painted-map hero (Mina M§8).
 *
 * Hand-maintained, server-side import ONLY (+data + tests — never a client
 * component; the client receives the joined StateFlowerMapData payload).
 * STATE_FLOWERS is the brief §11 table transcribed exactly: 51 rows,
 * alphabetical by state name, Latin names as plain text. State codes, names
 * and slugs key off the single source lib/states.ts — with the ONE
 * documented exception: states.ts covers the 50 states only, so the
 * District of Columbia record (name/slug) lives here. states.ts is left
 * untouched on purpose: adding DC there would surface a new
 * /state/district-of-columbia hub on every other template.
 *
 * Derived strings compose at render time (never stored): caption eyebrow,
 * action, accessible names, and A–Z row text below.
 */
import { stateByCode } from "../lib/states";

export interface StateFlowerEntry {
  code: string;
  flowerCommonName: string;
  flowerLatin: string;
  emblemQualifier: string | null;
  tier: 1 | 2 | null;
  cropSlug: string | null;
  cropLatin: string | null;
  tier2Justification: string | null;
}

/** Brief §11, transcribed exactly (plain-text Latin, no markup). */
export const STATE_FLOWERS: readonly StateFlowerEntry[] = [
  { code: "AL", flowerCommonName: "Camellia", flowerLatin: "Camellia japonica", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "AK", flowerCommonName: "Forget-me-not", flowerLatin: "Myosotis asiatica", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "AZ", flowerCommonName: "Saguaro cactus blossom", flowerLatin: "Carnegiea gigantea", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "AR", flowerCommonName: "Apple blossom", flowerLatin: "Malus spp.", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "CA", flowerCommonName: "California poppy", flowerLatin: "Eschscholzia californica", emblemQualifier: null, tier: 1, cropSlug: "california-poppy", cropLatin: "Eschscholzia californica", tier2Justification: null },
  { code: "CO", flowerCommonName: "White and lavender columbine", flowerLatin: "Aquilegia caerulea", emblemQualifier: null, tier: 2, cropSlug: "columbine", cropLatin: "Aquilegia × hybrida / A. vulgaris", tier2Justification: "Flower and crop are both genus Aquilegia; the crop is grown and sold as columbine seed of that genus." },
  { code: "CT", flowerCommonName: "Mountain laurel", flowerLatin: "Kalmia latifolia", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "DE", flowerCommonName: "Peach blossom", flowerLatin: "Prunus persica", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "DC", flowerCommonName: "American Beauty rose", flowerLatin: "Rosa 'American Beauty'", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "FL", flowerCommonName: "Orange blossom", flowerLatin: "Citrus sinensis", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "GA", flowerCommonName: "Cherokee rose", flowerLatin: "Rosa laevigata", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "HI", flowerCommonName: "Yellow hibiscus (maʻo hau hele)", flowerLatin: "Hibiscus brackenridgei", emblemQualifier: null, tier: 2, cropSlug: "red-leaf-hibiscus", cropLatin: "Hibiscus acetosella", tier2Justification: "Flower and crop are both genus Hibiscus; the crop is grown and sold as hibiscus seed of that genus." },
  { code: "ID", flowerCommonName: "Syringa", flowerLatin: "Philadelphus lewisii", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "IL", flowerCommonName: "Violet", flowerLatin: "Viola spp.", emblemQualifier: null, tier: 2, cropSlug: "viola", cropLatin: "Viola cornuta", tier2Justification: "Flower is genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop." },
  { code: "IN", flowerCommonName: "Peony", flowerLatin: "Paeonia spp.", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "IA", flowerCommonName: "Wild rose", flowerLatin: "Rosa arkansana", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "KS", flowerCommonName: "Sunflower", flowerLatin: "Helianthus annuus", emblemQualifier: null, tier: 1, cropSlug: "sunflower", cropLatin: "Helianthus annuus", tier2Justification: null },
  { code: "KY", flowerCommonName: "Goldenrod", flowerLatin: "Solidago gigantea", emblemQualifier: null, tier: 2, cropSlug: "goldenrod", cropLatin: "Solidago canadensis / S. speciosa", tier2Justification: "Flower is Solidago gigantea; the crop is Solidago grown and sold as goldenrod seed." },
  { code: "LA", flowerCommonName: "Magnolia", flowerLatin: "Magnolia grandiflora", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "ME", flowerCommonName: "White pine cone and tassel", flowerLatin: "Pinus strobus", emblemQualifier: "STATE FLORAL EMBLEM", tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "MD", flowerCommonName: "Black-eyed Susan", flowerLatin: "Rudbeckia hirta", emblemQualifier: null, tier: 1, cropSlug: "rudbeckia", cropLatin: "Rudbeckia hirta", tier2Justification: null },
  { code: "MA", flowerCommonName: "Mayflower", flowerLatin: "Epigaea repens", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "MI", flowerCommonName: "Apple blossom", flowerLatin: "Malus spp.", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "MN", flowerCommonName: "Pink and white lady's slipper", flowerLatin: "Cypripedium reginae", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "MS", flowerCommonName: "Magnolia", flowerLatin: "Magnolia grandiflora", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "MO", flowerCommonName: "Hawthorn", flowerLatin: "Crataegus spp.", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "MT", flowerCommonName: "Bitterroot", flowerLatin: "Lewisia rediviva", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "NE", flowerCommonName: "Goldenrod", flowerLatin: "Solidago gigantea", emblemQualifier: null, tier: 2, cropSlug: "goldenrod", cropLatin: "Solidago canadensis / S. speciosa", tier2Justification: "Flower is Solidago gigantea; the crop is Solidago grown and sold as goldenrod seed." },
  { code: "NV", flowerCommonName: "Sagebrush", flowerLatin: "Artemisia tridentata", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "NH", flowerCommonName: "Purple lilac", flowerLatin: "Syringa vulgaris", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "NJ", flowerCommonName: "Violet", flowerLatin: "Viola sororia", emblemQualifier: null, tier: 2, cropSlug: "viola", cropLatin: "Viola cornuta", tier2Justification: "Flower is Viola sororia, genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop." },
  { code: "NM", flowerCommonName: "Yucca", flowerLatin: "Yucca elata", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "NY", flowerCommonName: "Rose", flowerLatin: "Rosa spp.", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "NC", flowerCommonName: "American dogwood", flowerLatin: "Cornus florida", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "ND", flowerCommonName: "Wild prairie rose", flowerLatin: "Rosa arkansana", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "OH", flowerCommonName: "Scarlet carnation", flowerLatin: "Dianthus caryophyllus", emblemQualifier: null, tier: 1, cropSlug: "carnation", cropLatin: "Dianthus caryophyllus", tier2Justification: null },
  { code: "OK", flowerCommonName: "Oklahoma rose", flowerLatin: "Rosa 'Oklahoma'", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "OR", flowerCommonName: "Oregon grape", flowerLatin: "Mahonia aquifolium", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "PA", flowerCommonName: "Mountain laurel", flowerLatin: "Kalmia latifolia", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "RI", flowerCommonName: "Violet", flowerLatin: "Viola sororia", emblemQualifier: null, tier: 2, cropSlug: "viola", cropLatin: "Viola cornuta", tier2Justification: "Flower is Viola sororia, genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop." },
  { code: "SC", flowerCommonName: "Carolina jessamine", flowerLatin: "Gelsemium sempervirens", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "SD", flowerCommonName: "Pasque flower", flowerLatin: "Pulsatilla hirsutissima", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "TN", flowerCommonName: "Iris", flowerLatin: "Iris spp.", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "TX", flowerCommonName: "Bluebonnet", flowerLatin: "Lupinus texensis", emblemQualifier: null, tier: 2, cropSlug: "lupine", cropLatin: "Lupinus polyphyllus", tier2Justification: "Bluebonnet is Lupinus texensis; the crop is Lupinus grown and sold as lupine seed." },
  { code: "UT", flowerCommonName: "Sego lily", flowerLatin: "Calochortus nuttallii", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "VT", flowerCommonName: "Red clover", flowerLatin: "Trifolium pratense", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "VA", flowerCommonName: "American dogwood", flowerLatin: "Cornus florida", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "WA", flowerCommonName: "Coast rhododendron", flowerLatin: "Rhododendron macrophyllum", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "WV", flowerCommonName: "Rhododendron", flowerLatin: "Rhododendron maximum", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
  { code: "WI", flowerCommonName: "Wood violet", flowerLatin: "Viola papilionacea", emblemQualifier: null, tier: 2, cropSlug: "viola", cropLatin: "Viola cornuta", tier2Justification: "Flower is Viola papilionacea, genus Viola; the viola crop (Viola cornuta) is the directory's genus-representative viola seed crop." },
  { code: "WY", flowerCommonName: "Indian paintbrush", flowerLatin: "Castilleja linariifolia", emblemQualifier: null, tier: null, cropSlug: null, cropLatin: null, tier2Justification: null },
];

/** The DC exception record (see module note). Not a second state list. */
const DC_RECORD = { code: "DC", name: "District of Columbia", slug: "district-of-columbia" } as const;

export function stateFlowerStateName(code: string): string {
  if (code === "DC") return DC_RECORD.name;
  const found = stateByCode(code);
  if (!found) throw new Error(`state-flower map: unknown state code ${JSON.stringify(code)}`);
  return found.name;
}

export function stateFlowerStateSlug(code: string): string {
  if (code === "DC") return DC_RECORD.slug;
  const found = stateByCode(code);
  if (!found) throw new Error(`state-flower map: unknown state code ${JSON.stringify(code)}`);
  return found.slug;
}

/* ── §4 build-time validation ─────────────────────────────────────────── */

export interface StateFlowerValidationContext {
  cropSlugs: ReadonlySet<string>;
  geometryCodes: ReadonlySet<string>;
}

const genusOf = (latin: string): string => latin.split(" ")[0] ?? latin;

const fail = (code: string, rule: number, detail: string): never => {
  throw new Error(`state-flower map [${code}]: rule ${rule} — ${detail}`);
};

/**
 * The §4 rules. A violation throws an Error naming the code and rule — a
 * build failure, never a shipped bad link. `strictSlugs` (default true)
 * throws on rule-3 misses; +data passes false and DEMOTES missing slugs
 * to non-linked instead, so hermetic builds against fixture catalogs
 * (2–4 crops) stay green while still never shipping a bad link.
 */
export function validateStateFlowers(
  rows: readonly StateFlowerEntry[],
  ctx: StateFlowerValidationContext,
  opts: { strictSlugs?: boolean } = {},
): void {
  const strictSlugs = opts.strictSlugs ?? true;
  if (rows.length !== 51) fail(rows.length === 0 ? "?" : (rows[0]?.code ?? "?"), 1, `expected exactly 51 rows, got ${rows.length}`);
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.code)) fail(row.code, 1, "duplicate code");
    seen.add(row.code);
    if (row.code === "PR") fail("PR", 1, "Puerto Rico is not in the map");
    if (row.code !== "DC" && !stateByCode(row.code)) fail(row.code, 1, "code is not in lib/states.ts");
  }
  for (const row of rows) {
    const linked = row.tier === 1 || row.tier === 2;
    if (linked && row.cropSlug === null) fail(row.code, 2, `tier ${row.tier} requires a cropSlug`);
    if (!linked && (row.cropSlug !== null || row.cropLatin !== null)) {
      fail(row.code, 2, "tier null requires null cropSlug and cropLatin");
    }
    if (row.tier === 2 && (row.tier2Justification === null || row.tier2Justification.trim() === "")) {
      fail(row.code, 2, "tier 2 requires a non-empty tier2Justification");
    }
    if (strictSlugs && row.cropSlug !== null && !ctx.cropSlugs.has(row.cropSlug)) {
      fail(row.code, 3, `cropSlug ${JSON.stringify(row.cropSlug)} is not in the live crop list`);
    }
    if (row.tier === 1) {
      const flowerGenus = genusOf(row.flowerLatin);
      const cropGenus = genusOf(row.cropLatin ?? "");
      if (flowerGenus !== cropGenus) {
        fail(row.code, 4, `tier-1 genus mismatch: flower ${flowerGenus} vs crop ${cropGenus}`);
      }
    }
  }
  for (const row of rows) {
    if (!ctx.geometryCodes.has(row.code)) fail(row.code, 5, "no geometry entry for this code");
  }
  for (const code of ctx.geometryCodes) {
    if (!seen.has(code)) fail(code, 5, "geometry entry has no mapping row");
  }
}

/* ── Geometry + payload shapes ────────────────────────────────────────── */

export interface MapNeighborTable {
  u?: string;
  d?: string;
  l?: string;
  r?: string;
}

export interface MapGeometryEntry {
  d: string;
  cx: number;
  cy: number;
  bbox: [number, number, number, number];
  area: number;
  hitW: number;
  col: number;
  nb: MapNeighborTable;
  insetHitW?: number;
}

export interface StateMapGeometry {
  viewBox: string;
  states: Record<string, MapGeometryEntry>;
  inset: {
    frame: { x: number; y: number; w: number; h: number };
    viewBox: string;
    leaders: string;
    dots: [number, number][];
    members: string[];
  };
  meta?: {
    tolerance: number;
    magnification: number;
    overrides: Record<string, MapNeighborTable>;
  };
}

export interface MapFlowerLink {
  slug: string;
  commonName: string;
}

export interface MapFlowerEntry {
  code: string;
  name: string;
  stateSlug: string;
  /** Caption main line: the flower name alone. */
  flower: string;
  qualifier: string | null;
  tier: 1 | 2 | null;
  /** Null = non-linked (tier null, or slug missing from the served list). */
  link: MapFlowerLink | null;
  geo: MapGeometryEntry;
  /** Render-time compositions (server), so the client bundle carries no label logic. */
  eyebrow: string;
  action: string;
  a11y: string;
  row: string;
  /** Swatch background-position percentages (centroid ±9% window, clamped). */
  swatch: { x: number; y: number };
}

export interface StateFlowerMapData {
  entries: MapFlowerEntry[];
  /** The ONE hero artwork URL (imageUrl width 1200), shared by every layer. */
  image: string;
  inset: StateMapGeometry["inset"];
}

/**
 * Join rows + live crops + geometry into the hero payload (validates rules
 * 1/2/4/5 strictly; rule 3 demotes to non-linked — see validateStateFlowers).
 */
export function buildStateFlowerMapData(
  rows: readonly StateFlowerEntry[],
  crops: ReadonlyArray<{ slug: string; commonName: string }>,
  geometry: StateMapGeometry,
  image: string,
): StateFlowerMapData {
  validateStateFlowers(rows, {
    cropSlugs: new Set(crops.map((c) => c.slug)),
    geometryCodes: new Set(Object.keys(geometry.states)),
  }, { strictSlugs: false });
  const bySlug = new Map(crops.map((c) => [c.slug, c.commonName]));
  const entries = rows.map((row): MapFlowerEntry => {
    const geo = geometry.states[row.code];
    if (!geo) throw new Error(`state-flower map [${row.code}]: rule 5 — no geometry entry for this code`);
    const commonName = row.cropSlug !== null ? (bySlug.get(row.cropSlug) ?? null) : null;
    const link = row.cropSlug !== null && commonName !== null ? { slug: row.cropSlug, commonName } : null;
    const name = stateFlowerStateName(row.code);
    const base = { name, flower: row.flowerCommonName, qualifier: row.emblemQualifier, link };
    const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
    const swatch = {
      x: Math.round(((clamp(geo.cx, 86.4, 873.6) - 86.4) / 787.2) * 1000) / 10,
      y: Math.round(((clamp(geo.cy, 86.4, 513.6) - 86.4) / 427.2) * 1000) / 10,
    };
    return {
      code: row.code,
      name,
      stateSlug: stateFlowerStateSlug(row.code),
      flower: row.flowerCommonName,
      qualifier: row.emblemQualifier,
      tier: row.tier,
      link,
      geo,
      eyebrow: captionEyebrow(base),
      action: captionAction(base),
      a11y: accessibleName(base),
      row: listRowText(base),
      swatch,
    };
  });
  return { entries, image, inset: geometry.inset };
}

/* ── §7 label composition (render-time, never stored) ─────────────────── */

export const CAPTION_IDLE_EYEBROW = "STATE FLOWERS";
export const CAPTION_IDLE_MAIN = "Tap or hover a state to meet its flower.";
export const CAPTION_NON_CROP_ACTION = "Not grown as a seed crop in this directory.";

export function captionEyebrow(entry: Pick<MapFlowerEntry, "name" | "qualifier">): string {
  const eyebrow = entry.name.toUpperCase();
  return entry.qualifier ? `${eyebrow} · ${entry.qualifier}` : eyebrow;
}

export function captionAction(entry: Pick<MapFlowerEntry, "link">): string {
  return entry.link ? `View the ${entry.link.commonName} crop →` : CAPTION_NON_CROP_ACTION;
}

export function accessibleName(entry: Pick<MapFlowerEntry, "name" | "flower" | "link">): string {
  return entry.link
    ? `${entry.name}, ${entry.flower}, view ${entry.link.commonName} crop`
    : `${entry.name}, ${entry.flower}, not a seed crop in the directory`;
}

/** `{State} — {Flower}[ · {Crop} crop]` — the suffix only where the crop name differs (case-insensitive). */
export function listRowText(entry: Pick<MapFlowerEntry, "name" | "flower" | "link">): string {
  const main = `${entry.name} — ${entry.flower}`;
  if (!entry.link) return main;
  if (entry.link.commonName.toLowerCase() === entry.flower.toLowerCase()) return main;
  return `${main} · ${entry.link.commonName} crop`;
}
