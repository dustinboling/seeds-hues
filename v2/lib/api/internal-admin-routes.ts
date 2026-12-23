/**
 * Route table for /api/internal/admin/* (Slice 9 Phase B) — the admin service the converted
 * app calls at the API origin. Cookie-session auth ONLY (the sf_admin_session layer, absolute
 * 7-day expiry, no idle timeout): no API-key path exists here, so duplicate holds stay
 * decidable ONLY through the session decide path below. Every response is the {data, meta}
 * envelope or application/problem+json; every response is no-store.
 *
 * Shapes follow the Slice 7 stub (app/tests/stub/admin-server.ts) and the app's consumers
 * (admin-handlers.ts, the admin +Page views): the gate/gateAdmin matrix (401 signed_out,
 * 403 no_role / forbidden, enforced pre-effect on every call), the A3 expired-session email
 * on /me, and the decide/action status vocabulary. Effects delegate to the existing admin
 * and account services unchanged — this file only gates, maps, and answers.
 *
 * POST /api/internal/admin/sign-in/verify lives in its own route file beside the catch-all
 * (its no_role refusal carries a data payload, which the shared router's problem shape has
 * no slot for); every other endpoint below is served by the catch-all mount.
 */
import { ADMIN_SESSION_COOKIE, clearAdminSessionCookie, clearLegacyAdminSessionCookie, isPrivilegedRole } from "@/lib/admin-auth";
import { readCookie } from "@/lib/accounts";
import type { UserRow } from "@/lib/repositories/accounts";
import { DECIDED_PAGE_SIZE, QUEUE_WINDOW, queueDef } from "@/lib/admin/review-queues";
import { parseSellerListParams } from "@/lib/admin/sellers";
import { parseVarietyListParams } from "@/lib/admin/varieties";
import { listingEventWord, parseListingListParams } from "@/lib/admin/listings";
import { parseAccountListParams, shownName } from "@/lib/admin/accounts";
import { parseStatisticsParams, snapshotErrorCards } from "@/lib/admin/statistics";
import { Problem } from "./problem";
import { assertSameOrigin } from "./account-routes";
import type { RouteSpec, WriteContext } from "./write-route";

const SIGNED_OUT = "Your admin session ended. Sign in again to pick up where you left off.";
const NO_ACCESS = "This account doesn't have admin access.";
const REVIEWER_REFUSAL = "Your reviewer role doesn't include that action.";
const REVIEWER_ACCOUNTS = "Your reviewer role doesn't include account settings.";

type AdminCtx = { role: string; decider: { userId: number; name: string } };

async function sessionUser(ctx: Pick<WriteContext, "req" | "services">): Promise<UserRow | null> {
  return ctx.services.adminAuth.userForAdminSession(readCookie(ctx.req.headers.get("cookie"), ADMIN_SESSION_COOKIE));
}

/** The stub's gate: 401 when signed out; 403 no-role when signed in without a role. */
async function gate(ctx: WriteContext): Promise<UserRow> {
  const u = await sessionUser(ctx);
  if (!u) throw new Problem(401, "signed_out", SIGNED_OUT);
  if (!isPrivilegedRole(u.role)) throw new Problem(403, "no_role", NO_ACCESS);
  return u;
}

/** The stub's gateAdmin: the gate, then admins only (the accounts copy for Accounts). */
async function gateAdmin(ctx: WriteContext, accounts = false): Promise<UserRow> {
  const u = await gate(ctx);
  if (u.role !== "admin") throw new Problem(403, "forbidden", accounts ? REVIEWER_ACCOUNTS : REVIEWER_REFUSAL);
  return u;
}

function authCtx(u: UserRow): AdminCtx {
  return { role: u.role, decider: { userId: u.id, name: u.name } };
}

function bodyOf(ctx: WriteContext): Record<string, unknown> {
  return ctx.body && typeof ctx.body === "object" && !Array.isArray(ctx.body) ? (ctx.body as Record<string, unknown>) : {};
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function numId(v: unknown): number {
  if (typeof v === "number") return v;
  const s = typeof v === "string" ? v.trim() : "";
  return /^\d{1,12}$/.test(s) ? Number(s) : NaN;
}

function reasonOf(body: Record<string, unknown>): string | undefined {
  const r = text(body.reason).trim();
  return r ? r.slice(0, 500) : undefined;
}

function clampShow(v: string | null): number {
  return Math.min(200, Math.max(QUEUE_WINDOW, Number(v ?? "") || QUEUE_WINDOW));
}

function clampPage(v: string | null): number {
  return Math.max(1, Number(v ?? "") || 1);
}

export const INTERNAL_ADMIN_ROUTES: RouteSpec[] = [
  /* ── session ── */

  {
    method: "GET",
    pattern: "me",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      const token = readCookie(ctx.req.headers.get("cookie"), ADMIN_SESSION_COOKIE);
      const user = await ctx.services.adminAuth.userForAdminSession(token);
      if (user) return { data: { signed_in: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } } };
      // The A3 welcome-back: the email the token belonged to, even after expiry.
      const email = await ctx.services.adminAuth.expiredAdminSessionEmail(token);
      return { data: email ? { signed_in: false, expired: true, email } : { signed_in: false } };
    },
  },
  {
    method: "POST",
    pattern: "sign-in/request",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const { delivery } = await ctx.services.adminAuth.requestCode(text(bodyOf(ctx).email));
      return { data: { delivery } };
    },
  },
  {
    method: "POST",
    pattern: "sign-out",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const data = await ctx.services.adminAuth.signOut(readCookie(ctx.req.headers.get("cookie"), ADMIN_SESSION_COOKIE));
      // A clear only deletes the cookie whose Path matches — drop the pre-fix scope too.
      return { data, headers: { "Set-Cookie": [clearAdminSessionCookie(), clearLegacyAdminSessionCookie()] } };
    },
  },

  /* ── home ── */

  {
    method: "GET",
    pattern: "home",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const [queues, decisions, demand, snapshot] = await Promise.all([
        ctx.services.adminAuth.queueCards(),
        ctx.services.adminAuth.recentDecisions(6),
        ctx.services.farms.demandView(5),
        ctx.services.adminStatistics.snapshot().catch(() => null),
      ]);
      return {
        data: {
          cards: queues.cards.map((c) => ({ ...c, href: `/admin/review?queue=${c.key}` })),
          totalWaiting: queues.totalWaiting,
          decisions,
          wanted: demand.varieties.slice(0, 5).map((v) => ({ slug: v.slug, name: v.name, waiters: v.waiters })),
          snapshot: snapshot ?? { cards: snapshotErrorCards() },
        },
      };
    },
  },

  /* ── review reads ── */

  {
    method: "GET",
    pattern: "review/queue",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const queue = queueDef(ctx.url.searchParams.get("queue") ?? "")?.key ?? "duplicates";
      const { rows, total } = await ctx.services.adminReview.waitingList(queue, clampShow(ctx.url.searchParams.get("show")));
      return {
        data: {
          rows: rows.map((r) => ({ ref: r.ref, type: r.type, name: r.name, facts: r.facts, createdAt: r.createdAt, source: r.source })),
          total,
        },
      };
    },
  },
  {
    method: "GET",
    pattern: "review/detail",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const kind = ctx.url.searchParams.get("kind") ?? "review";
      const id = numId(ctx.url.searchParams.get("id"));
      if ((kind !== "review" && kind !== "farm") || !Number.isInteger(id) || id <= 0) {
        throw new Problem(404, "not_found", "review item not found");
      }
      const ref = { kind, id } as { kind: "review" | "farm"; id: number };
      const detail = await ctx.services.adminReview.detail(ref);
      if (!detail) {
        throw kind === "farm" ? new Problem(404, "not_found", `farm submission ${id} not found`) : new Problem(404, "not_found", `review item ${id} not found`);
      }
      const queue = (await ctx.services.adminReview.queueForRef(ref)) ?? "duplicates";
      const rank = await ctx.services.adminReview.rank(queue, ref);
      const d = detail as unknown as Record<string, unknown>;
      // The report pane reads the report's listing as listingRef (its id + names route the
      // retire sheet); the queued-listing pane keeps its own listing block untouched.
      if ((d.type === "seller_correction" || d.type === "removal") && d.listing !== undefined) {
        const l = d.listing as { id: number; titleRaw: string | null; status: string; varietyName: string; sellerName: string } | null;
        const { listing: _dropped, ...rest } = d;
        return {
          data: {
            ...rest,
            listingRef: l ? { id: l.id, live: l.status !== "removed", titleRaw: l.titleRaw, varietyName: l.varietyName, sellerName: l.sellerName } : null,
            rank,
          },
        };
      }
      return { data: { ...d, rank } };
    },
  },
  {
    method: "GET",
    pattern: "review/decided",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const queue = queueDef(ctx.url.searchParams.get("queue") ?? "")?.key ?? "duplicates";
      const { rows, total } = await ctx.services.adminReview.decidedList(queue, clampPage(ctx.url.searchParams.get("page")), DECIDED_PAGE_SIZE);
      return { data: { rows, total } };
    },
  },

  /* ── sellers reads ── */

  {
    method: "GET",
    pattern: "sellers",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const sp = ctx.url.searchParams;
      const { rows, total } = await ctx.services.adminSellers.listSellers(parseSellerListParams({ q: sp.get("q"), badge: sp.get("badge"), state: sp.get("state"), sort: sp.get("sort") }));
      return {
        data: {
          rows: rows.map((r) => ({ slug: r.slug, name: r.name, location: r.location, region: r.region, isSmallFarm: r.isSmallFarm, status: r.status, eligibility: r.eligibility, listings: r.liveListings })),
          total,
        },
      };
    },
  },
  {
    method: "GET",
    pattern: "sellers/:ref",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const d = await ctx.services.adminSellers.detail(ctx.params.ref ?? "");
      if (!d) throw new Problem(404, "seller_not_found", `seller ${ctx.params.ref} not found`);
      return {
        data: {
          slug: d.slug,
          name: d.name,
          type: d.type,
          platform: d.platform,
          homepage: d.homepage,
          contactEmail: d.contactEmail,
          csPhone: d.csPhone,
          csEmail: d.csEmail,
          location: d.location,
          locations: d.locations,
          region: d.region,
          country: d.country,
          shipsTo: d.shipsTo,
          description: d.description,
          orderingNotes: d.orderingNotes,
          status: d.status,
          eligibility: d.eligibility,
          listingPolicy: d.listingPolicy,
          deletedAt: d.deletedAt,
          isSmallFarm: d.isSmallFarm,
          liveListingCount: d.liveListingCount,
          listings: d.listings.map((l) => ({ id: l.id, titleRaw: l.titleRaw, status: l.status, varietyName: l.varietyName, varietySlug: l.varietySlug })),
          notes: d.notes.map((n) => ({ id: n.id, authorName: n.authorName, authorRole: n.authorRole, body: n.body, createdAt: n.createdAt })),
        },
      };
    },
  },
  {
    method: "GET",
    pattern: "seller-options",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      const u = await gateAdmin(ctx, true);
      return { data: await ctx.services.adminAccounts.sellerOptions(authCtx(u)) };
    },
  },

  /* ── varieties + crops reads ── */

  {
    method: "GET",
    pattern: "crops",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const rows = await ctx.services.adminVarieties.listCrops();
      return { data: rows.map((r) => ({ slug: r.slug, commonName: r.commonName, varietyCount: r.varietyCount })) };
    },
  },
  {
    method: "GET",
    pattern: "varieties",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const sp = ctx.url.searchParams;
      const { rows, total } = await ctx.services.adminVarieties.listVarieties(parseVarietyListParams({ tab: sp.get("tab"), q: sp.get("q"), crop: sp.get("crop"), show: sp.get("show") }));
      return {
        data: {
          rows: rows.map((r) => ({ slug: r.slug, name: r.name, crop: r.plantSlug, cropCommon: r.commonName, sellers: r.liveSellers, aliases: r.aliasCount, matchedAlias: r.matchedAlias })),
          total,
        },
      };
    },
  },
  {
    method: "GET",
    pattern: "varieties/:ref",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const d = await ctx.services.adminVarieties.detail(ctx.params.ref ?? "");
      if (!d) throw new Problem(404, "variety_not_found", `variety ${ctx.params.ref} not found`);
      return {
        data: {
          slug: d.slug,
          name: d.name,
          crop: d.plantSlug,
          cropCommon: d.commonName,
          liveListingCount: d.liveListingCount,
          listingCounts: d.listingCounts,
          listingTotal: d.listingTotal,
          waiters: d.waitlistCount,
          aliases: d.aliases.map((a) => ({ alias: a.alias, source: a.source, decidedByName: a.decidedByName, createdAt: a.createdAt })),
        },
      };
    },
  },

  /* ── listings reads ── */

  {
    method: "GET",
    pattern: "listings",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const sp = ctx.url.searchParams;
      const { rows, total } = await ctx.services.adminListings.listListings(parseListingListParams({ q: sp.get("q"), chip: sp.get("chip"), seller: sp.get("seller"), variety: sp.get("variety"), show: sp.get("show") }));
      return {
        data: {
          rows: rows.map((r) => ({ id: r.id, title: r.titleRaw ?? r.varietyName, varietyName: r.varietyName, varietySlug: r.varietySlug, sellerName: r.sellerName, sellerSlug: r.sellerSlug, status: r.status, lastCheckedAt: r.lastCheckedAt })),
          total,
        },
      };
    },
  },
  {
    method: "GET",
    pattern: "listings/:id",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const id = numId(ctx.params.id);
      const d = Number.isInteger(id) && id > 0 ? await ctx.services.adminListings.detail(id) : null;
      if (!d) throw new Problem(404, "listing_not_found", `listing ${ctx.params.id} not found`);
      return {
        data: {
          id: d.id,
          title: d.titleRaw ?? d.varietyName,
          varietyName: d.varietyName,
          varietySlug: d.varietySlug,
          sellerName: d.sellerName,
          sellerSlug: d.sellerSlug,
          productUrl: d.productUrl,
          status: d.status,
          packets: d.packets,
          lastCheckedAt: d.lastCheckedAt,
          history: d.history.map((h) => ({ event: h.event, at: h.at, actor: h.actor, reason: h.reason, words: listingEventWord(h.event) })),
        },
      };
    },
  },

  /* ── accounts reads (admin only, reads included) ── */

  {
    method: "GET",
    pattern: "accounts",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      const u = await gateAdmin(ctx, true);
      const sp = ctx.url.searchParams;
      const { rows, total } = await ctx.services.adminAccounts.listAccounts(parseAccountListParams({ q: sp.get("q"), show: sp.get("show") }), authCtx(u));
      return {
        data: {
          rows: rows.map((r) => ({ id: r.id, name: shownName(r), email: r.email, role: r.role, status: r.status, isFarmOwner: r.isFarmOwner, waitlists: r.waitlists })),
          total,
        },
      };
    },
  },
  {
    method: "GET",
    pattern: "accounts/:id",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      const u = await gateAdmin(ctx, true);
      const id = numId(ctx.params.id);
      if (!Number.isInteger(id) || id <= 0) throw new Problem(404, "account_not_found", `account ${ctx.params.id} not found`);
      const d = await ctx.services.adminAccounts.detail({ account: id }, authCtx(u));
      return {
        data: {
          id: d.id,
          name: shownName(d),
          email: d.email,
          role: d.role,
          status: d.status,
          isFarmOwner: d.isFarmOwner,
          seller: d.farmSeller ? { slug: d.farmSeller.slug, name: d.farmSeller.name } : null,
          waitlists: d.waitlistCount,
          joinedAt: d.createdAt,
        },
      };
    },
  },

  /* ── statistics reads ── */

  {
    method: "GET",
    pattern: "statistics/overview",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const params = parseStatisticsParams({ range: ctx.url.searchParams.get("range") });
      const overview = await ctx.services.adminStatistics.overview(params.range);
      return { data: { period: { words: overview.period.words, caption: overview.period.caption }, cards: overview.cards } };
    },
  },
  {
    method: "GET",
    pattern: "statistics/popularity",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      await gate(ctx);
      const sp = ctx.url.searchParams;
      const params = parseStatisticsParams({ range: sp.get("range"), signal: sp.get("signal"), show: sp.get("show") });
      return { data: await ctx.services.adminStatistics.popularity(params.range, params.signal, params.show) };
    },
  },

  /* ── review decide (both roles; removals + listing retires are admin only) ── */

  {
    method: "POST",
    pattern: "review/decide",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const u = await gate(ctx);
      const c = authCtx(u);
      const body = bodyOf(ctx);
      const action = text(body.action);
      const kind = body.kind === "farm" ? "farm" : "review";
      const id = numId(body.id);
      const reason = reasonOf(body);
      if (!action) throw new Problem(404, "not_found", "Unknown decision.");
      const review = ctx.services.adminReview;

      if (kind === "farm") {
        if (!Number.isInteger(id) || id <= 0) throw new Problem(404, "not_found", `farm submission ${String(body.id ?? "")} not found`);
        if (action === "approve_farm") {
          const r = await review.approveFarm(id, c, reason);
          return { data: { status: "seller_created", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        if (action === "decline_farm") {
          const r = await review.declineFarm(id, c, reason);
          return { data: { status: "farm_declined", name: r.data.farm_name, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        throw new Problem(400, "unknown_action", "Unknown decision.");
      }

      if (!Number.isInteger(id) || id <= 0) throw new Problem(404, "not_found", `review item ${String(body.id ?? "")} not found`);
      const before = async () => review.detail({ kind: "review", id });
      switch (action) {
        case "approve_candidate": {
          const r = await review.approveSellerCandidate(id, c);
          return { data: { status: "seller_created", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "decline_candidate": {
          const name = (await before())?.name ?? undefined;
          const r = await review.declineSellerCandidate(id, c, reason);
          return { data: { status: "candidate_declined", ...(name ? { name } : {}), revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "publish_listing":
        case "add_variety": {
          const d = (await before()) as { variety?: { name?: string } } | null;
          const variety = d?.variety?.name;
          const r = action === "publish_listing" ? await review.publishListing(id, c) : await review.addVariety(id, c);
          return { data: { status: "published", ...(variety ? { variety } : {}), revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "reject_listing": {
          const r = await review.rejectQueuedListing(id, c, reason);
          return { data: { status: "listing_rejected", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "mark_duplicate": {
          const r = await review.decideDuplicate(id, "duplicate", c);
          return { data: { status: "duplicate_kept", held_name: r.data.held_name, existing: r.data.existing, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "add_hold_variety": {
          const r = await review.decideDuplicate(id, "not_duplicate", c);
          return { data: { status: "variety_added", held: r.data.held_name, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "skip_hold": {
          const r = await review.skipHold(id, c);
          return { data: { status: "hold_skipped", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "dismiss_report": {
          const r = await review.dismissReport(id, c, reason);
          return { data: { status: "report_dismissed", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "apply_correction": {
          const r = await review.applyCorrection(id, c);
          return { data: { status: "correction_applied", seller: r.data.seller, applied: r.data.applied, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "confirm_report": {
          const r = await review.confirmReport(id, c);
          return { data: { status: "report_verified", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "apply_removal": {
          await gateAdmin(ctx);
          const r = await review.applyRemoval(id, c);
          return { data: { status: "removal_applied", seller: r.data.seller, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "retire_listing": {
          await gateAdmin(ctx);
          const d = (await before()) as { listing?: { varietyName?: string } } | null;
          const variety = d?.listing?.varietyName;
          const listingId = numId(body.listing_id);
          const r = await review.retireFromReport(id, listingId, reason ?? null, c);
          return { data: { status: "listing_retired", ...(variety ? { variety } : {}), revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        default:
          throw new Problem(400, "unknown_action", "Unknown decision.");
      }
    },
  },

  /* ── sellers actions (notes: both roles; everything else: admin only) ── */

  {
    method: "POST",
    pattern: "sellers/actions",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const body = bodyOf(ctx);
      const action = text(body.action);
      const ref = text(body.seller);
      if (!action || !ref) throw new Problem(404, "seller_not_found", action ? `seller ${ref} not found` : "Unknown seller action.");
      const sellers = ctx.services.adminSellers;
      if (action === "add_note") {
        const u = await gate(ctx);
        const { note } = await sellers.addNote(ref, body, authCtx(u));
        return { data: { status: "note_added", note: { id: note.id, authorName: note.authorName, authorRole: note.authorRole, body: note.body, createdAt: note.createdAt }, revalidate: [] } };
      }
      const u = await gateAdmin(ctx);
      const c = authCtx(u);
      switch (action) {
        case "edit_save": {
          const r = await sellers.updateSeller(ref, body, c);
          return { data: { status: "seller_updated", changed: r.data.changed, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "classify": {
          const r = await sellers.classifySeller(ref, body, c);
          const published = r.data.published === true ? ((await sellers.detail(ref))?.name ?? null) : null;
          return { data: { status: "classified", is_small_farm: r.data.is_small_farm, published, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "deactivate": {
          const r = await sellers.setStatus(ref, "inactive", c);
          return { data: { status: "deactivated", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "reactivate": {
          const r = await sellers.setStatus(ref, "active", c);
          return { data: { status: "reactivated", revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        case "remove": {
          const before = await sellers.detail(ref);
          const reason = text(body.reason).trim();
          const r = await sellers.removeSeller(ref, c, reason ? reason.slice(0, 500) : undefined);
          return { data: { status: "removed", ...(before ? { name: before.name } : {}), revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        default:
          throw new Problem(400, "unknown_action", "Unknown seller action.");
      }
    },
  },

  /* ── varieties actions (admin only) ── */

  {
    method: "POST",
    pattern: "varieties/actions",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const u = await gateAdmin(ctx);
      const body = bodyOf(ctx);
      const action = text(body.action);
      const ref = text(body.variety);
      if (!action || !ref) throw new Problem(404, "variety_not_found", action ? `variety ${ref} not found` : "Unknown variety action.");
      const varieties = ctx.services.adminVarieties;
      const c = authCtx(u);
      switch (action) {
        case "alias_add": {
          const r = await varieties.addAlias(ref, body, c);
          const revalidate = [`/variety/${ref}`];
          return { data: { status: "alias_added", alias: r.alias, revalidate }, revalidate };
        }
        case "alias_remove": {
          const r = await varieties.removeAlias(ref, body, c);
          const revalidate = [`/variety/${ref}`];
          return { data: { status: "alias_removed", alias: r.alias, revalidate }, revalidate };
        }
        case "variety_remove": {
          const before = await varieties.detail(ref);
          const r = await varieties.removeVariety(ref, c);
          return { data: { status: "variety_removed", ...(before ? { name: before.name } : {}), already_removed: r.data.already_removed, revalidate: r.revalidate }, revalidate: r.revalidate };
        }
        default:
          throw new Problem(400, "unknown_action", "Unknown variety action.");
      }
    },
  },

  /* ── listings actions (admin only) ── */

  {
    method: "POST",
    pattern: "listings/actions",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const u = await gateAdmin(ctx);
      const body = bodyOf(ctx);
      const action = text(body.action);
      const id = numId(body.listing);
      if (!action || !Number.isInteger(id) || id <= 0) throw new Problem(404, "listing_not_found", action ? "listing not found" : "Unknown listing action.");
      const listings = ctx.services.adminListings;
      const c = authCtx(u);
      switch (action) {
        case "retire": {
          const r = await listings.retire({ ...body, listing: id }, c);
          const detail = await listings.detail(id);
          return {
            data: { status: "retired", ...(detail ? { variety_name: detail.varietyName } : {}), already_removed: r.data.already_removed, revalidate: r.revalidate },
            revalidate: r.revalidate,
          };
        }
        case "restore": {
          const r = await listings.restore({ ...body, listing: id }, c);
          const detail = await listings.detail(id);
          if (r.data.restored !== true) return { data: { status: "restore_skipped", revalidate: [] } };
          return {
            data: { status: "restored", restored: true, ...(detail ? { variety_name: detail.varietyName } : {}), revalidate: r.revalidate },
            revalidate: r.revalidate,
          };
        }
        default:
          throw new Problem(400, "unknown_action", "Unknown listing action.");
      }
    },
  },

  /* ── accounts actions (admin only, with the accounts refusal copy) ── */

  {
    method: "POST",
    pattern: "accounts/actions",
    scope: null,
    bucket: null,
    handler: async (ctx) => {
      assertSameOrigin(ctx);
      const u = await gateAdmin(ctx, true);
      const body = bodyOf(ctx);
      const action = text(body.action);
      const id = numId(body.account);
      if (!action || !Number.isInteger(id) || id <= 0) throw new Problem(404, "account_not_found", action ? "account not found" : "Unknown account action.");
      const accounts = ctx.services.adminAccounts;
      const c = authCtx(u);
      switch (action) {
        case "role_save": {
          const r = await accounts.setRole({ ...body, account: id }, c);
          return r.changed ? { data: { status: "role_changed", name: r.name, from_role: r.fromRole, to_role: r.toRole, revalidate: [] } } : { data: { status: "role_unchanged", revalidate: [] } };
        }
        case "farm_grant": {
          const r = await accounts.grantFarmOwner({ ...body, account: id }, c);
          return r.changed ? { data: { status: "farm_granted", name: r.name, seller: r.sellerName, sellerSlug: r.sellerSlug, revalidate: [] } } : { data: { status: "farm_unchanged", revalidate: [] } };
        }
        case "farm_revoke": {
          const r = await accounts.revokeFarmOwner({ ...body, account: id }, c);
          return r.changed ? { data: { status: "farm_revoked", name: r.name, revalidate: [] } } : { data: { status: "farm_unchanged", revalidate: [] } };
        }
        default:
          throw new Problem(400, "unknown_action", "Unknown account action.");
      }
    },
  },
];
