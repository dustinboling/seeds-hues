import type { Db } from "@/lib/db/client";
import { createAdminService } from "./admin";
import { createAuthService } from "./auth";
import { createCatalogService } from "./catalog";
import { createClickService } from "./clicks";
import { createIngestService } from "./ingest";
import { createReportService } from "./reports";
import { createSyncService } from "./sync";
import { createAccountService } from "./accounts";
import { createBrowseSnapshotService } from "./browse-snapshot";
import { createSnapshotRetentionService } from "./snapshot-retention";
import { createGoogleReviewsService } from "./google-reviews";
import { createAdminAuthService } from "./admin-auth";
import { createAdminReviewService } from "@/lib/admin/review-service";
import { createAdminSellerService } from "@/lib/admin/seller-service";
import { createAdminListingService } from "@/lib/admin/listing-service";
import { createAdminVarietyService } from "@/lib/admin/variety-service";
import { createAdminAccountService } from "@/lib/admin/account-service";
import { createAdminStatisticsService } from "@/lib/admin/statistics";
import { createFarmService } from "./farms";
import { createNotificationService } from "./notifications";
import { createVerificationService, type CodeChannel } from "./verification";
import { createWishlistService } from "./wishlists";
import { idempotentResponse, storeIdempotentResponse } from "@/lib/repositories/reports";
import { NO_MAILER, type Mailer } from "@/lib/mail";
import type { SmsProvider } from "@/lib/sms";
import { SITE_URL } from "@/lib/config";
import type { AccessConfig, AccessVerifier } from "@/lib/access-jwt";

export interface ServiceDeps {
  /** SNAPSHOTS R2 bucket (ingest snapshots at fetch/{hash}.txt). */
  snapshots?: R2Bucket | null;
  /**
   * TURNSTILE_SECRET_KEY. /report verifies only when this is set (R8); the Phase 3 forms
   * (accounts, waiting lists, Add Your Farm) FAIL CLOSED without it (lib/turnstile.ts).
   */
  turnstileSecret?: string | null;
  /** siteverify fetch override (tests). */
  turnstileFetch?: typeof fetch;
  /** sendEmail() behind the Workers send_email binding; NO_MAILER when unbound. */
  mailer?: Mailer;
  /** The configured SMS provider, or null (sms_not_configured). */
  sms?: SmsProvider | null;
  siteUrl?: string;
  /** HMAC key for unsubscribe links (UNSUBSCRIBE_SIGNING_KEY). Alert email needs it. */
  unsubscribeKey?: string | null;
  /** Where Add Your Farm admin notices go (ADMIN_NOTIFY_EMAIL); null = not sent. */
  adminNotifyEmail?: string | null;
  /** CF_ANALYTICS_API_TOKEN — the Visitors card goes live only when this is set. */
  analyticsToken?: string | null;
  /** GOOGLE_PLACES_API_KEY — the weekly Google reviews refresh runs only when set. */
  googlePlacesApiKey?: string | null;
  /** Places API fetch override (tests). */
  googlePlacesFetch?: typeof fetch;
  /** Web Analytics GraphQL fetch override (tests). */
  analyticsFetch?: typeof fetch;
  /** Web Analytics per-request timeout override (tests). */
  analyticsTimeoutMs?: number;
  now?: () => Date;
  /** Test hook: plaintext verification codes at issue time. */
  onCode?: (channel: CodeChannel, userId: number, code: string) => void;
  /** Cloudflare Access in front of the admin; null = the admin service lets nobody in. */
  access?: AccessConfig | null;
  /** Access token verifier override (tests). */
  accessVerifier?: AccessVerifier;
}

export function createServices(db: Db, deps: ServiceDeps = {}) {
  const mailer = deps.mailer ?? NO_MAILER;
  const sms = deps.sms ?? null;
  const siteUrl = (deps.siteUrl ?? SITE_URL).replace(/\/$/, "");
  const now = deps.now ?? (() => new Date());
  const turnstile = { secret: deps.turnstileSecret ?? null, fetchFn: deps.turnstileFetch };
  const verification = createVerificationService(db, { mailer, sms, siteUrl, now, onCode: deps.onCode });
  const catalog = createCatalogService(db);
  return {
    catalog,
    clicks: createClickService(db),
    sync: createSyncService(db),
    browseSnapshot: createBrowseSnapshotService(db, { catalog, snapshots: deps.snapshots ?? null, now }),
    snapshotRetention: createSnapshotRetentionService(db, { snapshots: deps.snapshots ?? null, now }),
    googleReviews: createGoogleReviewsService(db, { apiKey: deps.googlePlacesApiKey ?? null, fetchFn: deps.googlePlacesFetch, now }),
    admin: createAdminService(db, { now }),
    auth: createAuthService(db),
    ingest: createIngestService(db, { snapshots: deps.snapshots ?? null }),
    reports: createReportService(db, { turnstileSecret: deps.turnstileSecret ?? null, fetchFn: deps.turnstileFetch }),
    accounts: createAccountService(db, { turnstile, verification, unsubscribeKey: deps.unsubscribeKey ?? null, now }),
    wishlists: createWishlistService(db, { catalog, now }),
    adminAuth: createAdminAuthService(db, { access: deps.access ?? null, verifier: deps.accessVerifier, now }),
    adminReview: createAdminReviewService(db, { now }),
    adminSellers: createAdminSellerService(db, { now }),
    adminListings: createAdminListingService(db, { now }),
    adminVarieties: createAdminVarietyService(db, { now }),
    adminAccounts: createAdminAccountService(db, { now }),
    adminStatistics: createAdminStatisticsService(db, { now, analyticsToken: deps.analyticsToken ?? null, analyticsFetch: deps.analyticsFetch, analyticsTimeoutMs: deps.analyticsTimeoutMs }),
    farms: createFarmService(db, { turnstile, mailer, siteUrl, adminNotifyEmail: deps.adminNotifyEmail ?? null, now }),
    notifications: createNotificationService(db, { mailer, sms, siteUrl, unsubscribeKey: deps.unsubscribeKey ?? null, now }),
    /** Idempotency-Key replay store for ingest/admin POSTs. */
    idempotency: {
      get: (key: string) => idempotentResponse(db, key),
      put: (row: { key: string; endpoint: string; response: string; createdAt: string }) => storeIdempotentResponse(db, row),
    },
  };
}

export type Services = ReturnType<typeof createServices>;
