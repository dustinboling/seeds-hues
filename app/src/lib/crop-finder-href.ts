/**
 * The crop finder's state and its URL, apart from the finder itself: the
 * role, crop and basics pages link into the finder without shipping its
 * zone table.
 */
import type { ApiRoleSlug } from "../data/types";
import type { LifeCycleParam, SeasonParam } from "./crop-facets";

/** With a zone set, the list can narrow to what lives through winter there, or to one-season crops. */
export type FitParam = "hardy" | "season";

export interface CropFinderState {
  role: ApiRoleSlug | null;
  season: SeasonParam | null;
  lifeCycle: LifeCycleParam | null;
  zone: number | null;
  /** Only meaningful with a zone; dropped without one. */
  fit: FitParam | null;
}

/** The shareable URL for a finder state (an optional Latin sort rides along). */
export function cropFinderHref(state: Partial<CropFinderState>, latin = false): string {
  const p = new URLSearchParams();
  if (state.role) p.set("role", state.role);
  if (state.season) p.set("season", state.season);
  if (state.lifeCycle) p.set("life_cycle", state.lifeCycle);
  if (state.zone) p.set("zone", String(state.zone));
  if (state.zone && state.fit) p.set("fit", state.fit);
  if (latin) p.set("sort", "latin");
  const qs = p.toString();
  return qs ? `/crop?${qs}` : "/crop";
}
