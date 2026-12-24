import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { useHideTabBar } from "./useHideTabBar";

/**
 * Painted artwork base: the ten Elena exports, media-hosted on the main
 * site's pattern (self-hosted, never repo-local, never the favicon).
 */
const ART_BASE = "https://media.hues.flowers/seeds/tabbar/v9";

/** Stitch strokes consume the --tabbar-stitch-* custom properties declared on the svg below. */
const STITCH_PATH_STYLE: CSSProperties = {
  stroke: "var(--tabbar-stitch-color)",
  strokeOpacity: "var(--tabbar-stitch-opacity)",
  strokeWidth: "var(--tabbar-stitch-weight)",
  strokeDasharray: "var(--tabbar-stitch-dash) var(--tabbar-stitch-gap)",
};

/**
 * Admin flow routes keep the public bar; the signed-in admin sections
 * do not render it. Those pages mount AdminShell, which carries its own
 * navigation (the rail at ≥744px, its own bottom tab bar below) — two
 * fixed bottom bars would stack, and this bar, later in the layout at
 * the same z-index, would bury the admin tabs outright; .admin-main's
 * bottom clearance is likewise sized for the admin tabs, not this bar.
 * The flow pages (sign-in, sign-in-code, no-access) mount no AdminShell,
 * so the public bar is their bottom navigation and stays.
 */
const ADMIN_FLOW_ROUTES: ReadonlySet<string> = new Set(["/admin/sign-in", "/admin/sign-in-code", "/admin/no-access"]);

export function isAdminShellRoute(pathname: string): boolean {
  if (ADMIN_FLOW_ROUTES.has(pathname)) return false;
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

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
 * desktop (D-H1). Not rendered at all on the signed-in admin routes:
 * AdminShell carries its own navigation there (isAdminShellRoute).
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

  // Signed-in admin sections carry their own shell navigation (see
  // isAdminShellRoute above); the hook above tolerates the unmounted
  // nav (its measure falls back, its listeners no-op on a null ref).
  if (isAdminShellRoute(pathname)) return null;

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
              "--tabbar-stitch-opacity": "0.85",
              "--tabbar-stitch-weight": "2.3",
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
          {/* Ground covers for the plate painting's two stray marks
              (Dustin, 2026-12-21): the painting carries a dark green
              ring around the socket (r ≈ 111–118) that showed as a
              green line above the disc between the stitch arcs, and an
              intermittent dark edge along the panel's top (y ≈ 140–142)
              that read as random hairlines along the stitch rows. Both
              zones are painted back to the ground colour here, in the
              plate's own coordinate space, before the stitch is drawn:
              a disc at r 120.5 whose edge tucks under the inner ring's
              stroke (the medallion image covers its inner edge), and a
              band over the panel's painted edge, y 138.5–144.3, ending
              just above the upper stitch row.
              The painted-socket cover stays at the painting's own
              centre (585, 141): the plate art does not move. Since the
              disc was lowered to 33% proud (Dustin, 2026-12-23; centre
              (585, 178.5)), a second cover at the disc's own centre
              paints the annulus between the disc's edge and the inner
              stitch ring there, so the seat reads flat around the disc
              exactly as it did around the raised one. */}
          <circle cx={585} cy={141} r={120.5} style={{ fill: "var(--sys-color-bg)" }} />
          <circle cx={585} cy={178.5} r={120.5} style={{ fill: "var(--sys-color-bg)" }} />
          <rect x={0} y={138.5} width={1170} height={5.8} style={{ fill: "var(--sys-color-bg)" }} />
          {/* Stitch rows as parallel offsets of the disc outline
              (STITCH-SPEC v11, re-centred 2026-12-23): the twin rows
              keep their locked lines (y 145.5 / 151.5); the rings ride
              with the lowered disc, centred on (585, 178.5) at the same
              radii (126.5 outer / 121 inner), each row one continuous
              path joining its ring at the exact line/circle
              intersection — with the centre now below the rows, the
              over-the-top arcs are the minor arcs (large-arc 0). The
              centre lines never cross, even rendered solid, and no
              dashoffset is used anywhere. */}
          <path
            d="M 11 145.5 L 462.88 145.5 A 126.5 126.5 0 0 1 707.12 145.5 L 1159 145.5"
            fill="none"
            style={STITCH_PATH_STYLE}
          />
          <path
            d="M 11 151.5 L 467.05 151.5 A 121 121 0 0 1 702.95 151.5 L 1159 151.5"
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
