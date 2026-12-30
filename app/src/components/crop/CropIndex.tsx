/**
 * /crop — the crop index with its A–Z bar and Common/Latin selector.
 *
 * Structure (both modes): Breadcrumbs → H1 → count line → selector row →
 * Latin note (Latin only) → A–Z bar → letter groups. The server renders
 * the complete mode for the URL (`+data` resolves `?sort=latin`); the JS
 * layer only enhances: pill taps re-sort in place from the data already
 * on the page (one pushState, no fetch), Back/Forward restore via popstate
 * (Vike skips same-page user-pushState pops — this listener is the sole
 * handler), and a scrollspy marks the current bar letter.
 *
 * Focus and live-region discipline: the count line and the pills keep
 * element identity across switches (React patches text/attributes in
 * place — never remounts), so focus stays on the tapped pill and the
 * count-line text flip is the single mode announcement.
 */
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import type { ApiCrop } from "../../data/types";
import { plural, proseCommonName } from "../../lib/format";
import { breadcrumbJsonLd, itemListJsonLd } from "../../seo/jsonld";
import { JsonLd } from "../../seo/JsonLd";
import { Breadcrumbs } from "../Breadcrumbs";
import { CropCardImage } from "../CropCardImage";
import {
  cropCardHeading,
  groupCropsByLetter,
  latinFallbackCount,
  latinNoteText,
  liveBarLetters,
  parseCropSortMode,
  recordedLatinName,
  type CropSortMode,
} from "./cropIndexSort";
import { CropFinder } from "./CropFinder";
import {
  EMPTY_FINDER,
  cropFinderHref,
  equalFinder,
  finderActive,
  finderCountText,
  finderNarrows,
  findCrops,
  parseCropFinder,
  type CropFinderState,
} from "../../lib/crop-finder";
import { ROLE_LABELS } from "../../lib/roles";
import { zoneFitLabel } from "../../lib/zone-fit";
import { SEASON_SHORT_LABELS } from "../CropGrid";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/** The 60px scrollspy line: 52px bar + 8px, exactly the scroll-margin. */
const SCROLLSPY_LINE_PX = 60;
/**
 * Landing rounding: fragment jumps land within ±0.5px of the line
 * (measured 59.516–60.484 over all 25 live letters — scroll snapping),
 * so a heading at most half a pixel past it counts as on it. Without
 * this the overshoot half of jumps would never become current.
 */
const SCROLLSPY_LANDING_TOLERANCE_PX = 0.5;
/** Inset landing a strip auto-scroll leaves around the current key. */
const STRIP_KEY_INSET_PX = 8;
/** Window after a key tap during which the strip never auto-scrolls. */
const KEY_TAP_QUIET_MS = 800;
/** A narrowed list this short reads better as one grid than as a letter heading per crop. */
const FLAT_LIST_MAX = 40;

export function CropIndex({
  crops,
  total,
  initialSort,
  initialFinder = EMPTY_FINDER,
}: {
  crops: ApiCrop[];
  total: number;
  initialSort: CropSortMode;
  initialFinder?: CropFinderState;
}) {
  const [mode, setMode] = useState<CropSortMode>(initialSort);
  const [finder, setFinder] = useState<CropFinderState>(initialFinder);
  const [current, setCurrent] = useState<string | null>(null);
  // Latest mode for the event paths (popstate, pill taps) — synced with
  // every commit, including Vike-driven adoption below.
  const modeRef = useRef<CropSortMode>(initialSort);
  const finderRef = useRef<CropFinderState>(initialFinder);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const pointerDownRef = useRef(false);
  const lastKeyTapRef = useRef(0);

  // Vike-driven adoption (e.g. the header "Crops" link from a Latin
  // state): a new server sort replaces the mode wholesale — strip reset,
  // indicator cleared. Render-time derived state (React's sanctioned
  // previous-render pattern); the mirrors re-base in the effect below.
  const [committedSort, setCommittedSort] = useState<CropSortMode>(initialSort);
  const [committedFinder, setCommittedFinder] = useState<CropFinderState>(initialFinder);
  if (committedSort !== initialSort || !equalFinder(committedFinder, initialFinder)) {
    setCommittedSort(initialSort);
    setMode(initialSort);
    setCommittedFinder(initialFinder);
    setFinder(initialFinder);
    setCurrent(null);
  }
  useEffect(() => {
    modeRef.current = committedSort;
    finderRef.current = committedFinder;
    if (stripRef.current) stripRef.current.scrollLeft = 0;
  }, [committedSort, committedFinder]);

  const found = useMemo(() => findCrops(crops, finder), [crops, finder]);
  const groups = useMemo(() => groupCropsByLetter(found, mode), [found, mode]);
  const live = useMemo(() => liveBarLetters(found, mode), [found, mode]);
  const fallbackCount = useMemo(() => latinFallbackCount(found), [found]);
  const flat = finderNarrows(finder) && found.length <= FLAT_LIST_MAX;

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Crops", href: "/crop" },
  ];
  // Common keeps today's ItemList exactly (raw names, common order); Latin
  // lists the Latin order under the names the card headings show.
  const jsonItems = groups.flatMap((group) =>
    group.crops.map((crop) => ({
      name: mode === "latin" ? cropCardHeading(crop, mode) : crop.commonName,
      href: `/crop/${crop.slug}`,
    })),
  );

  const onPillClick = (event: MouseEvent<HTMLAnchorElement>, target: CropSortMode): void => {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Re-tapping the active pill is a complete no-op.
    if (target === modeRef.current) return;
    modeRef.current = target;
    setMode(target);
    setCurrent(null);
    window.history.pushState({ cropSort: target }, "", cropFinderHref(finderRef.current, target === "latin"));
    window.scrollTo(0, 0);
    if (stripRef.current) stripRef.current.scrollLeft = 0;
  };

  // A finder change applies in place, like the pills: one history entry,
  // no fetch, no scroll — the control stays under the finger.
  const onFinderChange = (next: CropFinderState): void => {
    if (equalFinder(next, finderRef.current)) return;
    finderRef.current = next;
    setFinder(next);
    setCurrent(null);
    window.history.pushState({ cropFinder: true }, "", cropFinderHref(next, modeRef.current === "latin"));
    if (stripRef.current) stripRef.current.scrollLeft = 0;
  };

  // Back/Forward restore the corresponding mode in place. Only a mode
  // change resets the scroll — fragment pops keep the browser position.
  useEffect(() => {
    const onPopState = (): void => {
      const next = parseCropSortMode(window.location.search);
      const nextFinder = parseCropFinder(window.location.search);
      if (next === modeRef.current && equalFinder(nextFinder, finderRef.current)) return;
      modeRef.current = next;
      finderRef.current = nextFinder;
      setMode(next);
      setFinder(nextFinder);
      setCurrent(null);
      window.scrollTo(0, 0);
      if (stripRef.current) stripRef.current.scrollLeft = 0;
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  // Scrollspy: the current letter is the last group in DOM order whose
  // heading top has reached or passed the 60px line (within landing
  // rounding). The observer (exact options, observing the H2s) drives WHEN
  // we evaluate; live geometry drives WHAT we conclude — entries go stale
  // for skipped headings on instant jumps, so entry rects alone misreport
  // jump-UP landings. Passive hashchange + scrollend listeners cover jumps
  // that fire no callback at all (same-hash re-taps land without one);
  // every trigger runs the same evaluate. Without IntersectionObserver
  // the indicator fails silent (no fallback).
  useEffect(() => {
    if (total === 0) return;
    if (typeof IntersectionObserver === "undefined") return;
    const region = regionRef.current;
    if (!region) return;
    const headings = [...region.querySelectorAll("h2.crop-letter-heading")];
    const evaluate = (): void => {
      let next: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= SCROLLSPY_LINE_PX + SCROLLSPY_LANDING_TOLERANCE_PX) {
          next = heading.getAttribute("data-letter");
        }
      }
      setCurrent(next);
    };
    const observer = new IntersectionObserver(() => evaluate(), {
      rootMargin: "-60px 0px -100% 0px",
      threshold: 0,
    });
    for (const heading of headings) observer.observe(heading);
    // No synchronous first evaluate: the observer's initial fire (which
    // always runs) evaluates from the settled scroll position instead.
    window.addEventListener("hashchange", evaluate);
    window.addEventListener("scrollend", evaluate);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", evaluate);
      window.removeEventListener("scrollend", evaluate);
    };
  }, [mode, finder, total]);

  // Strip auto-scroll: a newly current key that is not fully visible
  // scrolls into view (instant, on the strip's own scrollLeft, 8px inset)
  // — never while the pointer is down on the strip or after a key tap,
  // and never via scrollIntoView (which would move the page).
  useEffect(() => {
    if (!current) return;
    const strip = stripRef.current;
    if (!strip) return;
    if (pointerDownRef.current) return;
    if (Date.now() - lastKeyTapRef.current < KEY_TAP_QUIET_MS) return;
    const key = strip.querySelector(`a[href="#crop-letter-${current.toLowerCase()}"]`);
    if (!(key instanceof HTMLElement)) return;
    const left = key.offsetLeft;
    const right = left + key.offsetWidth;
    if (left < strip.scrollLeft) {
      strip.scrollLeft = left - STRIP_KEY_INSET_PX;
    } else if (right > strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = right - strip.clientWidth + STRIP_KEY_INSET_PX;
    }
  }, [current]);

  const renderCard = (crop: ApiCrop) => {
    const latin = recordedLatinName(crop);
    const latinHeading = mode === "latin" && latin !== null;
    return (
      <li key={crop.slug} className="card card-hover crop-card">
        <CropCardImage media={crop.media} commonName={crop.commonName} />
        {latinHeading ? (
          <h3 className="crop-card-latin-heading">
            <a href={`/crop/${crop.slug}`} className="crop-card-link">
              {latin}
            </a>
          </h3>
        ) : (
          <h3>
            <a href={`/crop/${crop.slug}`} className="crop-card-link">
              {proseCommonName(crop.commonName)}
            </a>
          </h3>
        )}
        {mode === "latin" ? (
          latin !== null ? (
            <p className="crop-card-common">{proseCommonName(crop.commonName)}</p>
          ) : null
        ) : crop.latinName ? (
          <p className="crop-card-latin">
            <i>{crop.latinName}</i>
          </p>
        ) : null}
        <p className="crop-card-count">{plural(crop.varietyCount, "variety", "varieties")}</p>
        {crop.rolePrimary || crop.season_class ? (
          <p className="crop-card-role">
            {[crop.rolePrimary ? ROLE_LABELS[crop.rolePrimary] : null, crop.season_class ? SEASON_SHORT_LABELS[crop.season_class] : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : null}
        {finder.zone !== null ? <p className="crop-card-zone">{zoneFitLabel(crop.slug, finder.zone)}</p> : null}
      </li>
    );
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={itemListJsonLd("Flower seed crops", jsonItems)} />
      <Breadcrumbs items={crumbs} />
      <h1 className="page-title">Crops</h1>
      <p className="crop-index-count" aria-live="polite" aria-atomic="true">
        {finderCountText(found.length, total, mode === "latin")}
      </p>
      {total > 0 ? (
        <>
          <CropFinder crops={crops} state={finder} latin={mode === "latin"} onChange={onFinderChange} />
          {finderActive(finder) ? (
            <p className="crop-finder-clear">
              <a
                href={cropFinderHref(EMPTY_FINDER, mode === "latin")}
                data-vike="false"
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  document.getElementById("crop-finder-role")?.focus();
                  onFinderChange(EMPTY_FINDER);
                }}
              >
                Clear all filters
              </a>
            </p>
          ) : null}
          <div className="crop-sort">
            <span className="crop-sort-label">Alphabetize by</span>
            <div className="crop-sort-pills" role="group" aria-label="Alphabetize crops by">
              {(["common", "latin"] as const).map((value) => (
                <a
                  key={value}
                  className="crop-sort-pill"
                  href={cropFinderHref(finder, value === "latin")}
                  data-vike="false"
                  aria-current={mode === value ? "true" : undefined}
                  onClick={(event) => onPillClick(event, value)}
                >
                  {value === "latin" ? "Latin name" : "Common name"}
                </a>
              ))}
            </div>
          </div>
          {mode === "latin" ? <p className="crop-latin-note">{latinNoteText(fallbackCount)}</p> : null}
          {/* Sticky containment is structural: this wrapper holds ONLY the
              bar + letter groups, so the bar un-sticks at the list's end. */}
          {found.length === 0 ? (
            <p className="crop-index-count" data-testid="crop-empty">
              No crops match all of those together. Try taking one filter off.
            </p>
          ) : flat ? (
            <ul className="crop-grid">{groups.flatMap((group) => group.crops.map(renderCard))}</ul>
          ) : (
            <div ref={regionRef}>
              <div className="az-sticky">
                <nav aria-label="Browse crops by letter">
                  <div
                    className="az-scroll"
                    ref={stripRef}
                    onClick={(event) => {
                      if ((event.target as Element).closest('a[href^="#crop-letter-"]')) {
                        lastKeyTapRef.current = Date.now();
                      }
                    }}
                    onPointerDown={() => {
                      pointerDownRef.current = true;
                    }}
                    onPointerUp={() => {
                      pointerDownRef.current = false;
                    }}
                    onPointerCancel={() => {
                      pointerDownRef.current = false;
                    }}
                    onPointerLeave={() => {
                      pointerDownRef.current = false;
                    }}
                  >
                    {LETTERS.map((letter) =>
                      live.has(letter) ? (
                        <a
                          key={letter}
                          className="az-key"
                          href={`#crop-letter-${letter.toLowerCase()}`}
                          aria-current={current === letter ? "location" : undefined}
                        >
                          {letter}
                        </a>
                      ) : (
                        <span key={letter} className="az-key az-key-empty">
                          {letter}
                          <span className="sr-only">, no crops</span>
                        </span>
                      ),
                    )}
                  </div>
                </nav>
              </div>
              {groups.map((group) => (
                <section
                  key={group.letter}
                  className="crop-group"
                  aria-labelledby={`crop-letter-${group.letter.toLowerCase()}`}
                >
                  <h2
                    className="crop-letter-heading"
                    id={`crop-letter-${group.letter.toLowerCase()}`}
                    tabIndex={-1}
                    data-letter={group.letter}
                  >
                    <span className="crop-letter-glyph">{group.letter}</span>{" "}
                    <span className="crop-letter-count">{plural(group.crops.length, "crop")}</span>
                    <span className="crop-letter-rule" aria-hidden="true" />
                  </h2>
                  <ul className="crop-grid">
                    {group.crops.map(renderCard)}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="crop-index-count" data-testid="crop-empty">
          No crops match.
        </p>
      )}
    </>
  );
}
