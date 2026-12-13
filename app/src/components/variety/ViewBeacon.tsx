import { useEffect } from "react";
import { trackVarietyView } from "../../lib/analytics";

/**
 * Counts one page view per variety page load. No cookies. Ported from v2 (renders null).
 * Also sends the GA4 `variety_view` event (slugs + seller count only; a
 * no-op unless analytics is enabled — see src/lib/analytics.ts).
 */
export function ViewBeacon({ varietySlug, cropSlug, sellerCount }: { varietySlug: string; cropSlug?: string; sellerCount?: number }) {
  useEffect(() => {
    try {
      const body = JSON.stringify({ type: "view", varietySlug });
      if ("sendBeacon" in navigator) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } catch {
      /* measurement never interferes with the page */
    }
    if (cropSlug !== undefined && sellerCount !== undefined) trackVarietyView({ varietySlug, cropSlug, sellerCount });
  }, [varietySlug, cropSlug, sellerCount]);
  return null;
}
