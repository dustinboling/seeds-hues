/**
 * The home "Browse by crop" block, interactive part — ported from
 * v2/components/home/HomeBrowse.tsx (same count line, same chips with
 * per-option counts, same applied row with removers + Clear all, same
 * packet grid with its resting cap and cap line, same filtered-empty
 * state; plain anchors instead of next/link, Vike client-router commits
 * instead of JSON fetch + History API).
 *
 * Rendered by the server page with the initial browse snapshot; after
 * hydration every filter change applies IN PLACE through Vike's client
 * router — one navigation per deliberate change, no document reload, no
 * scroll, no page-view beacon — keeping the URL shareable. The commit
 * discipline (pending cue, aria-busy, popstate, adoption, failure path,
 * focus) is the shared `useInPlaceNav` hook; this file owns only the
 * home section's rendering: its count line, grid, cap line, and empty
 * state. No title sync: v2's home keeps its static title under filters.
 */
import { CropCardImage } from "../CropCardImage";
import type { HomeBrowseData } from "../../data/load";
import type { ApiCrop } from "../../data/types";
import {
  browseHref,
  clearAllFilters,
  cropBrowseCountLine,
  equalBrowseFilters,
  hasActiveFilters,
  removersFor,
  scopedBrowseFiltersFromSearch,
  type BrowseFilterGroup,
  type BrowseFilterState,
} from "../../lib/browse";
import { plural, shortCommonName } from "../../lib/format";
import { EMPTY_CROP_BROWSE } from "../../lib/small-farm";
import { HOME_CROP_CAP } from "../../site";
import { AppliedRow } from "../browse/AppliedRow";
import { BrowseFilters } from "../browse/BrowseFilters";
import { useInPlaceNav, type NavigateFn } from "../browse/InPlaceNav";

const BASE_PATH = "/";
const GROUPS = ["season", "method"] as const satisfies readonly BrowseFilterGroup[];
/** The 3.1b failure line (brief §2.5.6 contract — the wording stands for every new surface). */
const FAILURE_MESSAGE = "That filter didn't apply — you're still seeing the previous results. Try again.";

/** The server-rendered browse snapshot this block hydrates from. */
export type HomeBrowseInitial = HomeBrowseData;

/**
 * The home grid's resting order (v2 HomeBrowse, Tranche 3.4 §5.1):
 * varieties-with-sellers descending, then name ascending, slug breaking the
 * last tie — deterministic, from the coverage numbers the items carry.
 * Applied at rest only; a filtered grid keeps the payload's A–Z order.
 */
export function homeCropOrder(items: ApiCrop[]): ApiCrop[] {
  const lower = (c: ApiCrop): string => c.commonName.toLowerCase();
  return [...items].sort(
    (a, b) =>
      b.varietiesWithSellers - a.varietiesWithSellers ||
      (lower(a) < lower(b) ? -1 : lower(a) > lower(b) ? 1 : 0) ||
      (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0),
  );
}

export function HomeBrowse({ initial, navigateFn }: { initial: HomeBrowseInitial; navigateFn?: NavigateFn }) {
  const browse = useInPlaceNav<BrowseFilterState>({
    committed: initial.state,
    page: 1,
    equalStates: equalBrowseFilters,
    hrefFor: (state) => browseHref(BASE_PATH, state),
    parseHref: (href) => {
      const url = new URL(href, "http://localhost");
      return url.pathname === BASE_PATH ? scopedBrowseFiltersFromSearch(url.search, [...GROUPS], "single") : null;
    },
    navigateFn,
  });
  const { hydrated, committed, pending, pendingCue, select } = browse;
  // The resting cap (Tranche 3.4 §5.1): at rest the grid shows the top HOME_CROP_CAP crops
  // in the resting order with a "see all crops" closing line; an active filter lifts the
  // cap — every match shows, and the count line above states the filtered total.
  const resting = !hasActiveFilters(committed);
  const shown = resting ? homeCropOrder(initial.items).slice(0, HOME_CROP_CAP) : initial.items;

  return (
    <>
      {/* Persistent live region: unconditional, text updates, never remounts — exactly one announcement per commit. */}
      <p className="home-crop-count" data-testid="filter-result" aria-live="polite" aria-atomic="true">
        {cropBrowseCountLine(committed, initial.total)}
      </p>
      <BrowseFilters basePath={BASE_PATH} groups={[...GROUPS]} hueMode="single" counts={initial.counts} unit="crops" browse={browse} />
      <AppliedRow
        browse={browse}
        removers={removersFor(browse.shown)}
        hasActive={hasActiveFilters}
        clearAll={clearAllFilters}
        hrefFor={(state) => browseHref(BASE_PATH, state)}
        failureMessage={FAILURE_MESSAGE}
      />
      {/* Pending cue (§2.5.3 as amended 2026-11-23): past ~200ms in flight the region carries the leaf hairline + wash. */}
      <div className={pendingCue ? "browse-pending" : undefined} aria-busy={pending === null ? undefined : true}>
        {initial.total > 0 ? (
          <>
            <ul className="packet-grid">
              {shown.map((c) => (
                <li key={c.slug}>
                  {/* Vintage seed packet: the crop illustration as packet art on top, the crop
                      name centred at the BOTTOM in a fixed-height zone, and NO seed-house
                      imprint line. No counts. Every card is the same height. */}
                  <a href={`/crop/${c.slug}`} className="card card-hover packet-card tap">
                    <span className="packet-card-art">
                      <CropCardImage media={c.media} commonName={c.commonName} />
                    </span>
                    <span aria-hidden="true" className="divider-stem-mini" />
                    <span className="packet-card-name-zone">
                      <span className="packet-card-name">{shortCommonName(c.commonName)}</span>
                      {c.latinName ? (
                        <span className="packet-card-latin">
                          <i>{c.latinName}</i>
                        </span>
                      ) : null}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {resting ? (
              <p className="home-crop-cap" data-testid="home-crop-cap">
                Showing {shown.length} of {plural(initial.total, "crop")} — <a href="/crop">see all crops</a>
              </p>
            ) : null}
          </>
        ) : (
          // Filtered-empty state — announced first by the count line's zero above;
          // the applied row stays visible above for recovery.
          <p className="home-crop-count" data-testid="home-crop-empty">
            {EMPTY_CROP_BROWSE}
            {hasActiveFilters(committed) ? (
              <>
                {" "}
                {hydrated ? (
                  <button type="button" className="link-button" onClick={() => select((s) => clearAllFilters(s), "first-all")}>
                    Clear filters
                  </button>
                ) : (
                  <a href={browseHref(BASE_PATH, clearAllFilters(committed))} data-vike="false">
                    Clear filters
                  </a>
                )}
                .
              </>
            ) : null}
          </p>
        )}
      </div>
    </>
  );
}
