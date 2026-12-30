/**
 * Admin section repository (Slice 0): account roles + the role audit trail, and the dashboard
 * home's queue counts. (The admin_sessions and admin_signin_codes tables are unused since the
 * admin moved behind Cloudflare Access.) PRIVATE data — nothing here is
 * ever read by the snapshot, sync or public API paths. Role changes are recorded, never
 * refused, at this layer (the last-admin guard is Slice C UI logic).
 */
import { count, desc, eq, min, ne } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { farmSubmissions, reviewItems, roleAudit, users, USER_ROLES } from "@/lib/db/schema";
import { atomic, type AtomicOp } from "./atomic";

export type RoleValue = (typeof USER_ROLES)[number];

// ─── roles + audit ────────────────────────────────────────────────────────────

export async function roleOf(db: Db, userId: number): Promise<string | null> {
  const [r] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId)).limit(1);
  return r?.role ?? null;
}

/** Set the role and append the audit row atomically. */
export async function setRole(db: Db, row: { userId: number; fromRole: RoleValue; toRole: RoleValue; actor: string; at: string }): Promise<void> {
  await atomic(db, [
    db.update(users).set({ role: row.toRole, updatedAt: row.at }).where(eq(users.id, row.userId)) as unknown as AtomicOp,
    db.insert(roleAudit).values({ userId: row.userId, actor: row.actor, fromRole: row.fromRole, toRole: row.toRole, createdAt: row.at }) as unknown as AtomicOp,
  ]);
}

export async function roleAuditFor(db: Db, userId: number) {
  return db.select().from(roleAudit).where(eq(roleAudit.userId, userId)).orderBy(desc(roleAudit.id));
}

/** Admin headcount — the last-admin guard (Slice C, G2) refuses to demote at 1. */
export async function countAdmins(db: Db): Promise<number> {
  const [r] = await db.select({ n: count() }).from(users).where(eq(users.role, "admin"));
  return r?.n ?? 0;
}

/** Latest role changes across accounts, with the account's current email (null when gone). */
export async function recentRoleChanges(db: Db, limit: number) {
  return db
    .select({ id: roleAudit.id, userId: roleAudit.userId, email: users.email, actor: roleAudit.actor, fromRole: roleAudit.fromRole, toRole: roleAudit.toRole, at: roleAudit.createdAt })
    .from(roleAudit)
    .leftJoin(users, eq(users.id, roleAudit.userId))
    .orderBy(desc(roleAudit.id))
    .limit(limit);
}

// ─── dashboard home (Slice 0 reads; Slice A+ decide) ──────────────────────────

/** Pending queue depth + oldest item per queue type, for the home queue cards. */
export async function pendingReviewStats(db: Db): Promise<{ type: string; n: number; oldest: string | null }[]> {
  const rows = await db
    .select({ type: reviewItems.type, n: count(), oldest: min(reviewItems.createdAt) })
    .from(reviewItems)
    .where(eq(reviewItems.status, "pending"))
    .groupBy(reviewItems.type);
  return rows.map((r) => ({ type: r.type, n: r.n, oldest: r.oldest }));
}

/** Pending Add Your Farm submissions (folded into the seller-candidates card, spec §15.6). */
export async function pendingFarmStats(db: Db): Promise<{ n: number; oldest: string | null }> {
  const [r] = await db
    .select({ n: count(), oldest: min(farmSubmissions.createdAt) })
    .from(farmSubmissions)
    .where(eq(farmSubmissions.status, "pending"));
  return { n: r?.n ?? 0, oldest: r?.oldest ?? null };
}

/** Latest decided queue items, newest first (Slice A: with the proposal + decider for plain-words rows). */
export async function recentReviewDecisions(db: Db, limit: number) {
  return db
    .select({ id: reviewItems.id, type: reviewItems.type, proposal: reviewItems.proposal, status: reviewItems.status, decidedByName: reviewItems.decidedByName, at: reviewItems.resolvedAt })
    .from(reviewItems)
    .where(ne(reviewItems.status, "pending"))
    .orderBy(desc(reviewItems.resolvedAt), desc(reviewItems.id))
    .limit(limit);
}
