/**
 * Admin section service: who the admin is (Cloudflare Access), role reads/writes (writes append
 * the audit trail), and the dashboard home's queue counts + recent decisions.
 *
 * Identity rules:
 *  - Cloudflare Access is the only way in. Its signed token is verified here on every request
 *    (lib/access-jwt.ts); there is no admin password, code, cookie or session of our own.
 *  - The verified identity maps to an account by ID, through ADMIN_ACCESS_ACCOUNTS, never
 *    by the account's own email.
 *  - The role still comes from the account row, so demoting an account bites on the next request.
 *  - A visitor session cookie never resolves here.
 */
import type { Db } from "@/lib/db/client";
import * as accountsRepo from "@/lib/repositories/accounts";
import * as repo from "@/lib/repositories/admin-auth";
import * as farmRepo from "@/lib/repositories/farm-submissions";
import { USER_ROLES } from "@/lib/db/schema";
import { roleLabel } from "@/lib/admin-auth";
import { sharedAccessVerifier, type AccessConfig, type AccessVerifier } from "@/lib/access-jwt";
import { decisionSentence, farmDecisionSentence } from "@/lib/admin/review-queues";
import { ServiceError } from "./ingest";

export interface AdminQueueCard {
  key: "duplicates" | "sellers" | "listings" | "reports";
  name: string;
  description: string;
  count: number;
  oldest: string | null;
  href: string;
}

export interface AdminAuthDeps {
  /** Null = Access is not configured: nobody is an admin (fail closed). */
  access: AccessConfig | null;
  verifier?: AccessVerifier;
  now?: () => Date;
}

function oldestOf(a: string | null, b: string | null): string | null {
  const both = [a, b].filter((x): x is string => x !== null).sort();
  return both[0] ?? null;
}

export function createAdminAuthService(db: Db, deps: AdminAuthDeps) {
  const now = deps.now ?? (() => new Date());
  const iso = () => now().toISOString();

  const { access } = deps;
  const verifier = deps.verifier ?? (access ? sharedAccessVerifier(access) : null);

  const svc = {
    /**
     * The account behind a Cloudflare Access token: null when the token is absent or fails any
     * check, the identity is not linked to an account, or that account is not active.
     */
    async userForAccess(token: string | null | undefined): Promise<accountsRepo.UserRow | null> {
      if (!access || !verifier || !token) return null;
      const email = await verifier.emailFor(token);
      const accountId = email ? access.accounts.get(email) : undefined;
      if (accountId === undefined) return null;
      const user = await accountsRepo.userById(db, accountId);
      return user && user.status === "active" ? user : null;
    },

    /** Read an account's role (server-side; the only role source the shell trusts). */
    async roleOf(userId: number): Promise<string> {
      return (await repo.roleOf(db, userId)) ?? "visitor";
    },

    /**
     * Change an account's role, recording the change in the audit trail (Slice C builds
     * the UI; the data layer records every change and refuses none).
     */
    async setAccountRole(userId: number, toRole: string, actor: string) {
      if (!(USER_ROLES as readonly string[]).includes(toRole)) throw new ServiceError(422, "invalid_role", "That role is not a known account role.");
      const user = await accountsRepo.userById(db, userId);
      if (!user) throw new ServiceError(404, "account_not_found", "We couldn’t find that account.");
      await repo.setRole(db, { userId, fromRole: user.role, toRole: toRole as repo.RoleValue, actor, at: iso() });
      return { user_id: userId, from_role: user.role, to_role: toRole };
    },

    /** The home's four queue cards: real counts + oldest age from the existing queues. */
    async queueCards(): Promise<{ cards: AdminQueueCard[]; totalWaiting: number }> {
      const [stats, farm] = await Promise.all([repo.pendingReviewStats(db), repo.pendingFarmStats(db)]);
      const byType = new Map(stats.map((s) => [s.type, s]));
      const pick = (type: string) => byType.get(type) ?? { type, n: 0, oldest: null };
      const sum = (...types: string[]) => {
        let n = 0;
        let oldest: string | null = null;
        for (const t of types) {
          const s = pick(t);
          n += s.n;
          oldest = oldestOf(oldest, s.oldest);
        }
        return { n, oldest };
      };
      const sellers = sum("seller_candidate");
      sellers.n += farm.n;
      sellers.oldest = oldestOf(sellers.oldest, farm.oldest);
      const listings = sum("listing_match", "new_variety");
      const reports = sum("seller_correction", "removal");
      const duplicates = sum("duplicate_hold");
      const cards: AdminQueueCard[] = [
        { key: "duplicates", name: "Duplicate varieties", description: "Possible duplicate varieties held for a decision", count: duplicates.n, oldest: duplicates.oldest, href: "/admin/review" },
        { key: "sellers", name: "Seller candidates", description: "Seller candidates from the hunt and Add Your Farm", count: sellers.n, oldest: sellers.oldest, href: "/admin/review" },
        { key: "listings", name: "Queued listings", description: "Shop listings waiting to join a variety page", count: listings.n, oldest: listings.oldest, href: "/admin/review" },
        { key: "reports", name: "Reports", description: "Visitor reports waiting for a decision", count: reports.n, oldest: reports.oldest, href: "/admin/review" },
      ];
      return { cards, totalWaiting: cards.reduce((t, c) => t + c.count, 0) };
    },

    /** Recent decisions across the queues + the role trail, newest first, in plain words. */
    async recentDecisions(limit = 6): Promise<{ text: string; at: string }[]> {
      const [decided, farms, roles] = await Promise.all([repo.recentReviewDecisions(db, limit), farmRepo.recentFarmDecisions(db, limit), repo.recentRoleChanges(db, limit)]);
      const items = [
        ...decided.map((r) => {
          let proposal: Record<string, unknown> = {};
          try {
            proposal = JSON.parse(r.proposal) as Record<string, unknown>;
          } catch {
            proposal = {};
          }
          return { text: decisionSentence({ id: r.id, type: r.type, proposal, status: r.status, decidedByName: r.decidedByName }), at: r.at ?? "" };
        }),
        ...farms.map((f) => ({ text: farmDecisionSentence({ farmName: f.farmName, status: f.status, reviewedBy: f.reviewedBy }), at: f.at ?? "" })),
        ...roles.map((g) => ({
          text: `${g.actor} changed ${g.email ?? `account #${g.userId}`} from ${roleLabel(g.fromRole)} to ${roleLabel(g.toRole)}`,
          at: g.at,
        })),
      ];
      items.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
      return items.slice(0, limit);
    },
  };
  return svc;
}

export type AdminAuthService = ReturnType<typeof createAdminAuthService>;
