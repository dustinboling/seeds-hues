import { usePageContext } from "vike-react/usePageContext";
import { BloomIcon, FarmIcon, HomeIcon, SearchIcon } from "./icons";
import { useHideTabBar } from "./useHideTabBar";

interface Tab {
  href: string;
  label: string;
  Icon?: typeof HomeIcon;
  match: (pathname: string) => boolean;
}

const TABS: Tab[] = [
  { href: "/", label: "Home", Icon: HomeIcon, match: (p: string) => p === "/" },
  { href: "/variety", label: "Varieties", Icon: BloomIcon, match: (p: string) => p.startsWith("/variety") },
  {
    href: "/crop",
    label: "Crops",
    match: (p: string) => p.startsWith("/crop") || p.startsWith("/series"),
  },
  {
    href: "/seller",
    label: "Sellers",
    Icon: FarmIcon,
    match: (p: string) => p.startsWith("/seller") || p.startsWith("/state"),
  },
  { href: "/search", label: "Search", Icon: SearchIcon, match: (p: string) => p.startsWith("/search") },
];

/**
 * Mobile bottom tab bar: Home / Varieties / Crops (the raised centre plate) /
 * Sellers / Search. The panel is flat solid paper-deep with a line-strong top
 * rule; the active flank paints the stem rule, the plate paints its ring, and
 * every link carries aria-current on its matching routes. The Crops artwork
 * is the shipped favicon cut, copied unmodified into app/public/brand.
 *
 * Hide-on-scroll (useHideTabBar) moves the whole nav as one rigid unit via
 * data-tabbar-hidden; the hidden state is transform-only — tree, names,
 * focus order, and aria-current are identical shown and hidden. Focus into a
 * hidden bar snaps it back with the transition suppressed. Hidden at ≥768px
 * (desktop has no bottom bar) and never hidden on desktop (D-H1).
 *
 * The route comes from Vike's page context, so the prerendered HTML carries
 * the right active tab per route, not only after hydration.
 */
export function TabBar() {
  const pathname = usePageContext().urlPathname ?? "/";
  const { navRef, hidden, snap, reducedMotion } = useHideTabBar(pathname);
  return (
    <nav
      aria-label="Primary"
      className="tabbar"
      ref={navRef}
      data-tabbar-hidden={hidden ? "true" : undefined}
      style={snap || reducedMotion ? { transition: "none" } : undefined}
    >
      <ul className="tabbar-list">
        {TABS.map(({ href, label, Icon, match }) => {
          const active = match(pathname);
          const plate = href === "/crop";
          const className = `tabbar-link${plate ? " tabbar-plate" : ""}${active ? " tabbar-link-current" : ""}`;
          return (
            <li key={href} className="tabbar-item">
              <a href={href} aria-current={active ? "page" : undefined} className={className}>
                {plate && (
                  <span className="tabbar-disc">
                    <img
                      className="tabbar-disc-img"
                      src="/brand/sown-seeds-plate.png"
                      alt=""
                      aria-hidden="true"
                      width={52}
                      height={52}
                    />
                  </span>
                )}
                {/* Content wrapper: the arch shift rides here, so the link hit box never moves. */}
                <span className="tabbar-content">
                  <span className="tabbar-slot">{Icon && <Icon />}</span>
                  <span className="tabbar-label">{label}</span>
                  {/* Stem-rule slot: reserved on every flank, painted active-only. The plate
                      carries no stem — its ring is the marker. */}
                  {!plate && <span aria-hidden="true" className="tabbar-stem" />}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
