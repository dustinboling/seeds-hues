/**
 * The crop finder on /crop: narrow the index by bouquet role, season,
 * life cycle, and the visitor's hardiness zone. Pure functions over the
 * index payload, shared by the server render (+data), the hydrated layer,
 * and the tests. Every option comes from a recorded crop fact; a crop
 * missing a fact stays in the full list and simply does not match a
 * filter on that fact.
 */
import type { ApiCrop } from "../data/types";
import type { CropFinderState } from "./crop-finder-href";
import { LIFE_CYCLE_LABELS, LIFE_CYCLE_PARAMS, SEASON_PARAMS, type LifeCycleParam, type SeasonParam } from "./crop-facets";
import { plural } from "./format";
import { lifeCycleBuckets } from "./life-cycle";
import { ROLE_LABELS, ROLE_ORDER, isRoleSlug } from "./roles";
import { zoneFit } from "./zone-fit";
import { parseZone } from "./zones";

export { cropFinderHref } from "./crop-finder-href";
export type { CropFinderState, FitParam } from "./crop-finder-href";

export const EMPTY_FINDER: CropFinderState = { role: null, season: null, lifeCycle: null, zone: null, fit: null };

/** The query params the finder owns (the static prerender is bypassed when any is present). */
export const CROP_FINDER_PARAMS = ["role", "season", "life_cycle", "zone", "fit"] as const;

export const SEASON_OPTION_LABELS: Record<SeasonParam, string> = { cool: "Cool-season annual", warm: "Warm-season annual" };

/** Forgiving parse: an unknown value reads as "any", never a 404. */
export function parseCropFinder(search: string): CropFinderState {
  const p = new URLSearchParams(search);
  const role = p.get("role") ?? "";
  const season = p.get("season") ?? "";
  const cycle = p.get("life_cycle") ?? "";
  const zone = parseZone(p.get("zone"));
  const fit = p.get("fit");
  return {
    role: isRoleSlug(role) ? role : null,
    season: season === "cool" || season === "warm" ? season : null,
    lifeCycle: (LIFE_CYCLE_PARAMS as readonly string[]).includes(cycle) ? (cycle as LifeCycleParam) : null,
    zone,
    fit: zone !== null && (fit === "hardy" || fit === "season") ? fit : null,
  };
}

export function equalFinder(a: CropFinderState, b: CropFinderState): boolean {
  return a.role === b.role && a.season === b.season && a.lifeCycle === b.lifeCycle && a.zone === b.zone && a.fit === b.fit;
}

/** True when the state hides any crop (a zone alone only labels the cards). */
export function finderNarrows(s: CropFinderState): boolean {
  return s.role !== null || s.season !== null || s.lifeCycle !== null || s.fit !== null;
}

export function finderActive(s: CropFinderState): boolean {
  return finderNarrows(s) || s.zone !== null;
}

function matches(crop: ApiCrop, s: CropFinderState): boolean {
  if (s.role && crop.rolePrimary !== s.role) return false;
  if (s.season && crop.season_class !== SEASON_PARAMS[s.season]) return false;
  if (s.lifeCycle && !lifeCycleBuckets(crop.lifeCycle).includes(s.lifeCycle)) return false;
  if (s.zone !== null && s.fit && zoneFit(crop.slug, s.zone) !== s.fit) return false;
  return true;
}

export function findCrops(crops: ApiCrop[], s: CropFinderState): ApiCrop[] {
  return finderNarrows(s) ? crops.filter((c) => matches(c, s)) : crops;
}

/** How many crops each option would show with the other choices held. */
export function finderCounts(crops: ApiCrop[], s: CropFinderState) {
  const n = (patch: Partial<CropFinderState>): number => findCrops(crops, { ...s, ...patch }).length;
  return {
    role: { any: n({ role: null }), options: ROLE_ORDER.map((r) => ({ value: r, label: ROLE_LABELS[r], count: n({ role: r }) })) },
    season: {
      any: n({ season: null }),
      options: (["cool", "warm"] as const).map((v) => ({ value: v, label: SEASON_OPTION_LABELS[v], count: n({ season: v }) })),
    },
    lifeCycle: {
      any: n({ lifeCycle: null }),
      options: LIFE_CYCLE_PARAMS.map((v) => ({ value: v, label: LIFE_CYCLE_LABELS[v], count: n({ lifeCycle: v }) })),
    },
    fit: { any: n({ fit: null }), hardy: n({ fit: "hardy" }), season: n({ fit: "season" }) },
  };
}

/** "31 of 124 crops, alphabetical by common name." — the live region's text. */
export function finderCountText(shown: number, total: number, latin: boolean): string {
  const order = `alphabetical by ${latin ? "Latin" : "common"} name.`;
  return shown === total ? `${plural(total, "crop")} in the directory, ${order}` : `${shown} of ${plural(total, "crop")}, ${order}`;
}
