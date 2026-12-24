import type { ReactNode } from "react";
import { usePageContext } from "vike-react/usePageContext";
import "../src/design-system/tokens.css";
import "../src/design-system/fonts.css";
import "../src/shell.css";
import "../src/templates.css";
import { SiteFooter } from "../src/components/SiteFooter";
import { SiteHeader } from "../src/components/SiteHeader";
import { ErrorReporter } from "../src/components/ErrorReporter";
import { RouteAnnouncer } from "../src/components/RouteAnnouncer";
import { TabBar } from "../src/components/TabBar";

/**
 * True for the admin area. Admin routes render inside their own shell
 * (pages/admin/+Layout — Vike nests layouts, this root is the outer
 * one), and this layout yields completely for them: no public header,
 * footer, or tab bar is mounted, so no public chrome can reach the
 * admin area and no component needs route suppression (the PR #189
 * TabBar workaround died with this split, 2026-12-23).
 */
export function isAdminRoute(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/**
 * App shell: skip link, header, main, footer, tab bar, and the
 * route-announcement live region. WCAG 2.2 AA: exactly one main landmark, the
 * skip link targets it, and route changes move focus + announce (RouteAnnouncer).
 * Admin routes pass through untouched — their own layout (pages/admin/+Layout)
 * carries the equivalent contract inside the admin shell.
 */
export default function Layout({ children }: { children: ReactNode }) {
  const pageContext = usePageContext();
  const pathname = pageContext.urlPathname ?? pageContext.urlOriginal ?? "/";
  if (isAdminRoute(pathname)) return <>{children}</>;
  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="shell-main">
        {children}
      </main>
      <SiteFooter />
      <TabBar />
      <RouteAnnouncer />
      <ErrorReporter />
    </div>
  );
}
