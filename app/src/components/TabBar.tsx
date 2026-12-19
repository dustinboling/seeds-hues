import { useCallback, useState, type CSSProperties } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { useHideTabBar } from "./useHideTabBar";

/**
 * Painted artwork base: the ten Elena exports, media-hosted on the main
 * site's pattern (self-hosted, never repo-local, never the favicon).
 */
const ART_BASE = "https://media.hues.flowers/seeds/tabbar/v7";

/**
 * Stitch code layer (v7): the plate painting ships stitch-free, and the
 * dashed gold stitch is drawn here from the spec measured off the main
 * site's own tab bar — a double dashed row at the panel top edge, a
 * double dashed halo arc over the disc (r=114.5 / r=120 plate units
 * around the (585, 141) disc centre, i.e. rim +3.5 / +9), and a single
 * dashed row below the labels. Dash rhythm 10 on / 3 off everywhere,
 * arc-length parameterised on the arcs. The strokes read the
 * --tabbar-stitch-* custom properties declared on the svg element (the
 * future library token names), so the values live in one place.
 */
const STITCH_PATH_STYLE: CSSProperties = {
  stroke: "var(--tabbar-stitch-color)",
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
    match: (p: string) => p.startsWith("/crop") || p.startsWith("/series"),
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
 * site's TabBar): a plate layer (the stitch-free tab-plate painting with
 * the dashed stitch drawn over it as an inline SVG code layer) plus a tabs
 * layer; each flank tab is a medallion <img> that swaps to its separately painted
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
 * desktop (D-H1).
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
      <div className="tabbar-plate" role="presentation" style={{ zIndex: 0 }}>
        <div
          style={{
            position: "relative",
            zIndex: 1,
            width: "var(--comp-tabbar-plate-width)",
            maxWidth: "100%",
            height: "var(--comp-tabbar-plate-height)",
            margin: "0 auto",
          }}
        >
          <img
            className="tabbar-plate-art"
            src={`${ART_BASE}/tab-plate.webp`}
            alt=""
            aria-hidden="true"
            width={390}
            height={112}
          />
          <svg
            viewBox="0 0 1170 336"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={
              {
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                display: "block",
                pointerEvents: "none",
                "--tabbar-stitch-color": "rgb(184, 147, 79)",
                "--tabbar-stitch-weight": "2.6",
                "--tabbar-stitch-dash": "10",
                "--tabbar-stitch-gap": "3",
              } as CSSProperties
            }
          >
            <path d="M 11 145.5 L 470.6 145.5 A 114.5 114.5 0 1 1 699.4 145.5 L 1159 145.5" fill="none" style={STITCH_PATH_STYLE} />
            <path d="M 11 151.5 L 465.5 151.5 A 120 120 0 1 1 704.5 151.5 L 1159 151.5" fill="none" style={STITCH_PATH_STYLE} />
            <path d="M 26 325.5 L 1159 325.5" fill="none" style={STITCH_PATH_STYLE} />
          </svg>
        </div>
      </div>
      <ul className="tabbar-tabs">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          const disc = tab.lit === null;
          const src = `${ART_BASE}/${active && tab.lit !== null ? tab.lit : tab.art}`;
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
                    alt=""
                    aria-hidden="true"
                    width={74}
                    height={74}
                    data-glow={active ? "true" : undefined}
                    data-flourish={flourish ? "true" : undefined}
                  />
                ) : (
                  <img className="tabbar-medallion" src={src} alt="" aria-hidden="true" width={44} height={44} />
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
