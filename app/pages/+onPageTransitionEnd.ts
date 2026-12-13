import type { PageContextClient } from "vike/types";
import { trackPageView } from "../src/lib/analytics";

/**
 * Every client-side navigation.
 * Sends a GA4 page_view (send_page_view is off at config time, so this is
 * the only page_view source). A no-op unless analytics is enabled; never on
 * /admin; /account* and /unsubscribe query strings are dropped.
 * https://vike.dev/onPageTransitionEnd
 */
export function onPageTransitionEnd(_pageContext: PageContextClient): void {
  trackPageView();
}
