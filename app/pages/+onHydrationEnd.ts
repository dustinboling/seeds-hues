import type { PageContextClient } from "vike/types";
import { trackPageView } from "../src/lib/analytics";

/**
 * First client load: initializes analytics (idle-time script injection) and counts the landing page.
 * Sends a GA4 page_view (send_page_view is off at config time, so this is
 * the only page_view source). A no-op unless analytics is enabled; never on
 * /admin; /account* and /unsubscribe query strings are dropped.
 * https://vike.dev/onHydrationEnd
 */
export function onHydrationEnd(_pageContext: PageContextClient): void {
  trackPageView();
}
