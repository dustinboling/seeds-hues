import type { ReactNode } from "react";
import "../../src/design-system/tokens.css";
import "../../src/design-system/fonts.css";
import "../../src/shell.css";
import "../../src/templates.css";
import { AdminHeader } from "../../src/components/admin/AdminHeader";
import { AdminFooter } from "../../src/components/admin/AdminFooter";
import { ErrorReporter } from "../../src/components/ErrorReporter";
import { RouteAnnouncer } from "../../src/components/RouteAnnouncer";

/**
 * The admin shell (2026-12-23): every /admin/* route renders inside
 * this layout INSTEAD of the public root layout (Vike applies the
 * nearest +Layout), so no public chrome — wordmark header, footer,
 * painted tab bar — ever reaches the admin area, and the PR #189
 * route-suppression workaround in the public TabBar is gone with the
 * arrangement that needed it. The header is the admin's own; section
 * navigation, identity, and sign-out ride in AdminShell, which the
 * signed-in pages mount inside this shell's main. WCAG 2.2 AA parity
 * with the public shell: exactly one main landmark, the skip link
 * targets it, route changes move focus + announce (RouteAnnouncer).
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-app">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <AdminHeader />
      <main id="main" tabIndex={-1} className="admin-app-main">
        {children}
      </main>
      <AdminFooter />
      <RouteAnnouncer />
      <ErrorReporter />
    </div>
  );
}
