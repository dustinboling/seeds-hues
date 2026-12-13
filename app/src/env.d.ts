/// <reference types="vite/client" />

/**
 * Build-time public Vite vars (inlined into the client bundle). Both are
 * UNSET in dev, preview, and CI, so no analytics tag can fire outside the
 * production build; set them only on the production build (Iris DevOps).
 * Never hardcode either value in source.
 */
interface ImportMetaEnv {
  /** GA4 Measurement ID for the Hues Seed Directory property (production build only). */
  readonly VITE_GA_MEASUREMENT_ID?: string;
  /** Cloudflare Web Analytics site token (production build only; optional). */
  readonly VITE_CF_ANALYTICS_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
