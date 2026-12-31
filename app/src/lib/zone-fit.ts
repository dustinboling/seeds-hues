/**
 * What a USDA zone means for a crop. A zone says how cold winters get, so
 * it answers one question: can this plant live through mine? The per-crop
 * ranges are read from the catalog's sourced hardiness text
 * (crop-zones-data.ts); a crop with none is reported as unknown, never
 * guessed.
 */
import { CROP_ZONES } from "./crop-zones-data";

/** What a zone means for one crop. */
export type ZoneFit = "hardy" | "season" | "other" | "unknown";

const within = (z: number, [min, max]: readonly [number, number | null]): boolean => z >= min && (max === null || z <= max);

export function zoneFit(slug: string, zone: number): ZoneFit {
  // hasOwnProperty.call, not Object.hasOwn: Object.hasOwn is missing in Safari 13.
  const entry = Object.prototype.hasOwnProperty.call(CROP_ZONES, slug) ? CROP_ZONES[slug] : undefined;
  if (!entry) return "unknown";
  if (entry.hardy && within(zone, entry.hardy)) return "hardy";
  if (entry.annual && (!entry.grown || within(zone, entry.grown))) return "season";
  return "other";
}

/** The card line for a crop in the visitor's zone. */
export function zoneFitLabel(slug: string, zone: number): string {
  const fit = zoneFit(slug, zone);
  if (fit === "hardy") return `Winter hardy in Zone ${zone}`;
  if (fit === "season") return "Grown for one season";
  if (fit === "unknown") return "Zone not recorded";
  const entry = CROP_ZONES[slug]!;
  const [min, max] = entry.hardy ?? entry.grown!;
  return max === null ? `Listed for Zone ${min} and warmer` : `Listed for Zones ${min}–${max}`;
}
