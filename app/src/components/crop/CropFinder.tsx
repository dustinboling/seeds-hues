/**
 * The crop finder's controls on /crop: four native selects (bouquet role,
 * zone, season, life cycle), each option with its live count. Native
 * selects, not chip strips: seven roles and thirteen zones would fill a
 * phone screen as chips, and the phone's own picker is the control people
 * already know. A plain GET form, so it works before hydration; hydrated,
 * every change applies in place through onChange.
 */
import { ROLE_GUIDES } from "../../lib/role-guides";
import { ROLE_DEFINITIONS, ROLE_LABELS } from "../../lib/roles";
import { cropFinderHref, finderCounts, type CropFinderState, type FitParam } from "../../lib/crop-finder";
import type { ApiCrop } from "../../data/types";
import { ZONES, parseZone } from "../../lib/zones";
import { useHydrated } from "../../lib/use-hydrated";
import { ZipToZone } from "../zone/ZipToZone";

function Field({
  name,
  label,
  value,
  any,
  options,
  onValue,
}: {
  name: string;
  label: string;
  value: string;
  any: string;
  options: { value: string; label: string }[];
  onValue: (value: string) => void;
}) {
  const id = `crop-finder-${name}`;
  return (
    <div>
      <label htmlFor={id} className="crop-finder-label">
        {label}
      </label>
      <select id={id} name={name} className="crop-finder-select" value={value} onChange={(e) => onValue(e.target.value)}>
        <option value="">{any}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const FIT_LABELS: Record<FitParam, string> = { hardy: "Winter hardy", season: "One season" };

export function CropFinder({
  crops,
  state,
  latin,
  onChange,
}: {
  crops: ApiCrop[];
  state: CropFinderState;
  latin: boolean;
  onChange: (next: CropFinderState) => void;
}) {
  const hydrated = useHydrated();
  const counts = finderCounts(crops, state);
  const withCount = (o: { value: string; label: string; count: number }) => ({ value: o.value, label: `${o.label} (${o.count})` });
  return (
    <div className="card crop-finder">
      <form action="/crop" method="get" aria-label="Find crops">
        <div className="crop-finder-fields">
          <Field
            name="role"
            label="Role in a bouquet"
            value={state.role ?? ""}
            any="Any role"
            options={counts.role.options.map(withCount)}
            onValue={(v) => onChange({ ...state, role: (v || null) as CropFinderState["role"] })}
          />
          <Field
            name="zone"
            label="Your USDA zone"
            value={state.zone ? String(state.zone) : ""}
            any="Any zone"
            options={ZONES.map((z) => ({ value: String(z), label: `Zone ${z}` }))}
            onValue={(v) => onChange({ ...state, zone: parseZone(v), fit: v ? state.fit : null })}
          />
          <Field
            name="season"
            label="Season"
            value={state.season ?? ""}
            any="Any season"
            options={counts.season.options.map(withCount)}
            onValue={(v) => onChange({ ...state, season: (v || null) as CropFinderState["season"] })}
          />
          <Field
            name="life_cycle"
            label="Life cycle"
            value={state.lifeCycle ?? ""}
            any="Any life cycle"
            options={counts.lifeCycle.options.map(withCount)}
            onValue={(v) => onChange({ ...state, lifeCycle: (v || null) as CropFinderState["lifeCycle"] })}
          />
        </div>
        {latin ? <input type="hidden" name="sort" value="latin" /> : null}
        {hydrated ? null : (
          <button type="submit" className="btn btn-primary crop-finder-submit">
            Show crops
          </button>
        )}
      </form>
      {state.zone === null && hydrated ? (
        <details className="crop-finder-zip">
          <summary>Not sure of your zone? Find it by ZIP</summary>
          <ZipToZone label="Your ZIP code" onZone={(z) => onChange({ ...state, zone: parseZone(z) })} />
        </details>
      ) : null}
      {state.zone !== null ? (
        <div className="crop-finder-zone">
          <div className="crop-sort-pills" role="group" aria-label={`Crops in Zone ${state.zone}`}>
            {([null, "hardy", "season"] as const).map((fit) => (
              <a
                key={fit ?? "all"}
                className="crop-sort-pill"
                href={cropFinderHref({ ...state, fit }, latin)}
                data-vike="false"
                aria-current={state.fit === fit ? "true" : undefined}
                onClick={(event) => {
                  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  onChange({ ...state, fit });
                }}
              >
                {fit === null ? "All" : FIT_LABELS[fit]} ({fit === null ? counts.fit.any : counts.fit[fit]})
              </a>
            ))}
          </div>
          <p className="crop-finder-note">
            Winter hardy means it can live through a Zone {state.zone} winter. One season means you sow it again each year. Zones tell you
            about winter cold, not summer heat or how long your season is.
          </p>
        </div>
      ) : null}
      {state.role ? (
        <p className="crop-finder-note">
          <strong>{ROLE_LABELS[state.role]}.</strong> {ROLE_DEFINITIONS[state.role]} Florists call these{" "}
          {ROLE_GUIDES[state.role].florists.toLowerCase()}. <a href={`/role/${state.role}`}>More about this role</a>
        </p>
      ) : null}
      {state.season ? (
        <p className="crop-finder-note">Perennial crops aren't classed by season. Look for them under Life cycle.</p>
      ) : null}
    </div>
  );
}
