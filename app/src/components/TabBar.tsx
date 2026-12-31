import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { sizedKey } from "../lib/image-origin";
import { useHideTabBar } from "./useHideTabBar";

/**
 * Painted artwork base: the ten Elena exports, media-hosted on the main
 * site's pattern (self-hosted, never repo-local, never the favicon).
 */
const ART_BASE = "https://media.hues.flowers/seeds/tabbar/v10";

/**
 * Sized copies for the small round paintings (2026-12-30): the originals
 * are 264 and 444 px square for 52 and 74 px circles. Same art, copied to
 * the image bucket. One 3x copy serves every phone (they are all 2x or
 * sharper); src stays the media-hosted original for 1x screens. WebP, like
 * the originals: the art has alpha, and no client loses anything it could
 * decode before.
 */
const artSrcSet = (file: string, size: number): string => `${sizedKey(`tabbar/v10/${file}`, size * 3, "webp")} 3x`;

/** Stitch strokes consume the --tabbar-stitch-* custom properties declared on the svg below. */
const STITCH_PATH_STYLE: CSSProperties = {
  stroke: "var(--tabbar-stitch-color)",
  strokeOpacity: "var(--tabbar-stitch-opacity)",
  strokeWidth: "var(--tabbar-stitch-weight)",
  strokeDasharray: "var(--tabbar-stitch-dash) var(--tabbar-stitch-gap)",
};

interface Tab {
  key: string;
  href: string;
  label: string;
  art: string;
  lit: string | null;
  match: (pathname: string) => boolean;
}

const TABS: Tab[] = [
  {
    key: "home",
    href: "/",
    label: "Home",
    art: "tab-home.webp",
    lit: "tab-home-lit.webp",
    match: (p: string) => p === "/",
  },
  {
    key: "varieties",
    href: "/variety",
    label: "Varieties",
    art: "tab-varieties.webp",
    lit: "tab-varieties-lit.webp",
    match: (p: string) => p.startsWith("/variety"),
  },
  {
    key: "crops",
    href: "/crop",
    label: "Crops",
    art: "crops-disc.webp",
    lit: null,
    match: (p: string) => p.startsWith("/crop") || p.startsWith("/series") || p.startsWith("/role"),
  },
  {
    key: "sellers",
    href: "/seller",
    label: "Sellers",
    art: "tab-sellers.webp",
    lit: "tab-sellers-lit.webp",
    match: (p: string) => p.startsWith("/seller") || p.startsWith("/state"),
  },
  {
    key: "search",
    href: "/search",
    label: "Search",
    art: "tab-search.webp",
    lit: "tab-search-lit.webp",
    match: (p: string) => p.startsWith("/search"),
  },
];

/**
 * Mobile bottom tab bar: Home / Varieties / Crops (the centre disc) /
 * Sellers / Search. Painted construction (Mina §4, mirror of the main
 * site's TabBar): a plate layer (the tab-plate painting under the inline
 * SVG stitch layer) plus a tabs layer;
 * each flank tab is a medallion <img> that swaps to its separately painted
 * -lit variant when active, and Crops is the one disc painting with the
 * gold glow when active. Art imgs are silent (the label names the link);
 * labels are real text, never baked into art.
 *
 * Active state is a route state from Vike's page context, so the
 * prerendered HTML carries the right lit art, glow, and aria-current per
 * route. Hide-on-scroll (useHideTabBar) moves the whole nav as one rigid
 * unit via data-tabbar-hidden; the hidden state is transform-only — tree,
 * names, focus order, and aria-current are identical shown and hidden.
 * Focus into a hidden bar snaps it back with the transition suppressed.
 * Hidden at ≥768px (desktop has no bottom bar) and never hidden on
 * desktop (D-H1). Never mounted on admin routes at all: /admin/* has
 * its own layout (pages/admin/+Layout) with the admin shell, so this
 * bar needs no route suppression of its own.
 *
 * Pressing the Crops link runs one disc flourish (spec §6.3) unless
 * reduced motion is preferred; every link presses to the locked scale.
 */
export function TabBar() {
  const pathname = usePageContext().urlPathname ?? "/";
  const { navRef, hidden, snap, reducedMotion } = useHideTabBar(pathname);
  const [flourish, setFlourish] = useState(false);

  // The Crops press handler lives on the disc tab's link click (pointer and
  // Enter both fire click). Re-pressing restarts the flourish: clear the
  // flag, re-set it in requestAnimationFrame — the main component's pattern.
  const onCropsClick = useCallback((): void => {
    if (reducedMotion) return;
    setFlourish(false);
    requestAnimationFrame(() => {
      setFlourish(true);
    });
  }, [reducedMotion]);

  return (
    <nav
      aria-label="Primary"
      className="tabbar"
      ref={navRef}
      data-tabbar-hidden={hidden ? "true" : undefined}
      style={snap || reducedMotion ? { transition: "none" } : undefined}
    >
      <div className="tabbar-plate" role="presentation">
        <img
          className="tabbar-plate-art"
          src={`${ART_BASE}/tab-plate.webp`}
          alt=""
          aria-hidden="true"
          width={390}
          height={136}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 1170 408"
          preserveAspectRatio="none"
          style={
            {
              "--tabbar-stitch-color": "rgb(184, 147, 79)",
              "--tabbar-stitch-opacity": "0.95",
              "--tabbar-stitch-weight": "2.6",
              "--tabbar-stitch-dash": "10",
              "--tabbar-stitch-gap": "3",
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              margin: "0 auto",
              width: "var(--comp-tabbar-plate-width)",
              maxWidth: "100%",
              height: "var(--comp-tabbar-plate-height)",
              display: "block",
              pointerEvents: "none",
              zIndex: 1,
            } as CSSProperties
          }
        >
          {/* Ground cover for the plate painting's stray mark
              (Dustin, 2026-12-21): an intermittent dark edge along the
              panel's top (y ≈ 140–142) that read as random hairlines
              along the stitch rows, painted back to the ground colour
              as a band y 138.5–144.3 ending just above the upper
              stitch row. The painting's dark green socket ring
              (r ≈ 111–118) needs no cover of its own: the gilt bezel
              below (r 124.5, concentric with the disc lowered to 33%
              proud 2026-12-23) paints over it entirely. */}
          <defs>
            <radialGradient id="tabbar-socket" cx="50%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#f7e7ba" />
              <stop offset="52%" stopColor="#e9cd87" />
              <stop offset="84%" stopColor="#cfa452" />
              <stop offset="100%" stopColor="#a87c33" />
            </radialGradient>
          </defs>
          <rect x={0} y={138.5} width={1170} height={5.8} style={{ fill: "var(--sys-color-bg)" }} />
          {/* The socket as a tight gilt bezel (exhibition polish fix,
              2026-12-27): concentric with the disc at (585, 178.5),
              r 124.5 — a 13.5-unit (4.5px) crescent hugging the disc's
              own ring (r 111), deep lamplight shading falling to a dark
              gold rim that reads deliberate against the cream ground,
              plus a seat-shadow ring just outside the disc edge. The
              panel-edge cover above is painted first so it never slices
              the bezel. */}
          <circle
            cx={585}
            cy={178.5}
            r={124.5}
            fill="url(#tabbar-socket)"
            stroke="rgb(140, 104, 46)"
            strokeWidth="4.5"
          />
          <circle
            cx={585}
            cy={178.5}
            r={113.5}
            fill="none"
            stroke="rgb(96, 70, 26)"
            strokeOpacity="0.5"
            strokeWidth="3"
          />
          {/* Stitch rows (STITCH-SPEC v11 lines y 145.5 / 151.5,
              single-arc fix 2026-12-27): the twin rows keep their
              locked lines and each stays one continuous path, but both
              now join the SAME ring, r 133.5 centred on the disc —
              9 units (3px) outside the bezel rim — at their exact
              line/circle intersections, so over the disc there is one
              clean stitch arc instead of a fussy double. The centre
              lines never cross and no dashoffset is used anywhere. */}
          <path
            d="M 11 145.5 L 455.64 145.5 A 133.5 133.5 0 0 1 714.36 145.5 L 1159 145.5"
            fill="none"
            style={STITCH_PATH_STYLE}
          />
          <path
            d="M 11 151.5 L 454.26 151.5 A 133.5 133.5 0 0 1 715.74 151.5 L 1159 151.5"
            fill="none"
            style={STITCH_PATH_STYLE}
          />
          <path d="M 26 397.5 L 1159 397.5" fill="none" style={STITCH_PATH_STYLE} />
        </svg>
      </div>
      <ul className="tabbar-tabs">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          const disc = tab.lit === null;
          const file = active && tab.lit !== null ? tab.lit : tab.art;
          const src = `${ART_BASE}/${file}`;
          return (
            <li key={tab.href} className={`tabbar-tab tabbar-tab--${tab.key}`} data-active={active ? "true" : undefined}>
              <a
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className="tabbar-link"
                onClick={disc ? onCropsClick : undefined}
              >
                {disc ? (
                  <img
                    className="tabbar-disc"
                    src={src}
                    srcSet={artSrcSet(file, 74)}
                    alt=""
                    aria-hidden="true"
                    width={74}
                    height={74}
                    data-glow={active ? "true" : undefined}
                    data-flourish={flourish ? "true" : undefined}
                  />
                ) : (
                  <img className="tabbar-medallion" src={src} srcSet={artSrcSet(file, 52)} alt="" aria-hidden="true" width={52} height={52} />
                )}
                <span className="tabbar-label">{tab.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
