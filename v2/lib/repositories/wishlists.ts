/**
 * Wishlists (visitor lists, migration 0020): named per-account lists of saved varieties.
 * PRIVATE data — nothing here is ever read by the snapshot, sync or public API paths.
 *
 * The ONE merge-chain resolver (Q-D2/C-5 as amended) lives here and governs every read and
 * write: stored variety ids resolve through `merged_into_id` chains to their survivor before
 * anything is matched, counted or rendered. Counts and display use the resolved, deduped
 * identity (a stored id that resolves to no active, non-deleted variety is terminal and is
 * its own identity). Caps are enforced by single-statement conditional inserts — a count read
 * in a separate earlier query followed by an insert would race, so that shape never appears.
 */
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { listings, sellers, varieties, waitlistEntries, wishlistItems, wishlistLists } from "@/lib/db/schema";
import { atomic, type AtomicOp } from "./atomic";
import { visibleListing } from "./catalog-read";

/** Q-D1: guardrail caps (abuse/storage bounds, far above any real planner). */
export const MAX_LISTS_PER_ACCOUNT = 50;
export const MAX_ITEMS_PER_LIST = 500;
/** D1 bound-parameter discipline: IN-lists are chunked at ≤ 50 (publicListingRows precedent). */
const ID_CHUNK = 50;
/** Merge-chain walk budget (resolveVarietyTarget precedent). */
const MAX_HOPS = 10;

export type WishlistListRow = typeof wishlistLists.$inferSelect;
export type WishlistItemRow = typeof wishlistItems.$inferSelect;

// ─── lists ──────────────────────────────────────────────────────────────────

export async function listOwnedBy(db: Db, userId: number, listId: number): Promise<WishlistListRow | null> {
  const [r] = await db.select().from(wishlistLists).where(and(eq(wishlistLists.id, listId), eq(wishlistLists.userId, userId))).limit(1);
  return r ?? null;
}

/** An account's lists, most recently used first (the `id` tiebreak keeps card order deterministic). */
export async function listsForUser(db: Db, userId: number): Promise<WishlistListRow[]> {
  return db.select().from(wishlistLists).where(eq(wishlistLists.userId, userId)).orderBy(desc(wishlistLists.updatedAt), desc(wishlistLists.id));
}

export async function countListsForUser(db: Db, userId: number): Promise<number> {
  const [r] = await db.select({ n: count() }).from(wishlistLists).where(eq(wishlistLists.userId, userId));
  return r?.n ?? 0;
}

/** A DIFFERENT list of the same account carrying this normalized name (rename excludes itself). */
export async function duplicateNameRow(db: Db, userId: number, normalized: string, excludeId: number | null): Promise<Pick<WishlistListRow, "id" | "name"> | null> {
  const [r] = await db
    .select({ id: wishlistLists.id, name: wishlistLists.name })
    .from(wishlistLists)
    .where(and(eq(wishlistLists.userId, userId), eq(wishlistLists.nameNormalized, normalized), excludeId !== null ? ne(wishlistLists.id, excludeId) : undefined))
    .limit(1);
  return r ?? null;
}

/**
 * Create a list iff the account holds fewer than MAX_LISTS_PER_ACCOUNT lists AND no list of
 * the account carries this normalized name — one statement, so concurrent creates can neither
 * overshoot the cap nor slip a duplicate past the guards. The C-2 unique index
 * (wishlist_lists_user_name_uq) is the backstop for a create racing a rename past the guards
 * (ON CONFLICT DO NOTHING — the insertItemCapped precedent). Returns the new row's id, or
 * null when a guard refused or the arbiter swallowed a raced duplicate (the caller classifies
 * which: duplicate first, then cap).
 */
export async function insertListCapped(db: Db, args: { userId: number; name: string; normalized: string; at: string }): Promise<{ id: number } | null> {
  const { userId, name, normalized, at } = args;
  const rows = await db
    .insert(wishlistLists)
    .select(
      sql`select null, ${userId}, ${name}, ${normalized}, ${at}, ${at}
        where (select count(*) from ${wishlistLists} where ${wishlistLists.userId} = ${userId}) < ${MAX_LISTS_PER_ACCOUNT}
        and not exists (select 1 from ${wishlistLists} where ${wishlistLists.userId} = ${userId} and ${wishlistLists.nameNormalized} = ${normalized})`,
    )
    .onConflictDoNothing({ target: [wishlistLists.userId, wishlistLists.nameNormalized] })
    .returning({ id: wishlistLists.id });
  return rows[0] ?? null;
}

export async function renameList(db: Db, listId: number, args: { name: string; normalized: string; at: string }): Promise<void> {
  await db.update(wishlistLists).set({ name: args.name, nameNormalized: args.normalized, updatedAt: args.at }).where(eq(wishlistLists.id, listId));
}

export async function touchList(db: Db, listId: number, at: string): Promise<void> {
  await db.update(wishlistLists).set({ updatedAt: at }).where(eq(wishlistLists.id, listId));
}

/** C-3(a): the list's items first, then the list row — one atomic operation, no CASCADE. */
export async function deleteList(db: Db, listId: number): Promise<void> {
  await atomic(db, [
    db.delete(wishlistItems).where(eq(wishlistItems.listId, listId)) as unknown as AtomicOp,
    db.delete(wishlistLists).where(eq(wishlistLists.id, listId)) as unknown as AtomicOp,
  ]);
}

// ─── items ──────────────────────────────────────────────────────────────────

export async function itemsForList(db: Db, listId: number): Promise<WishlistItemRow[]> {
  return db.select().from(wishlistItems).where(eq(wishlistItems.listId, listId)).orderBy(wishlistItems.id);
}

/**
 * Every item of the account's lists in ONE statement (Q-D2 step 2 — never per-list queries;
 * an account holds at most 50 lists, inside one IN-list).
 */
export async function itemsForLists(db: Db, listIds: number[]): Promise<WishlistItemRow[]> {
  if (listIds.length === 0) return [];
  return db.select().from(wishlistItems).where(inArray(wishlistItems.listId, listIds)).orderBy(wishlistItems.listId, wishlistItems.id);
}

export async function countItemsForList(db: Db, listId: number): Promise<number> {
  const [r] = await db.select({ n: count() }).from(wishlistItems).where(eq(wishlistItems.listId, listId));
  return r?.n ?? 0;
}

export async function memberRow(db: Db, listId: number, varietyId: number): Promise<Pick<WishlistItemRow, "id"> | null> {
  const [r] = await db
    .select({ id: wishlistItems.id })
    .from(wishlistItems)
    .where(and(eq(wishlistItems.listId, listId), eq(wishlistItems.varietyId, varietyId)))
    .limit(1);
  return r ?? null;
}

/**
 * Store a variety in a list iff the list holds fewer than MAX_ITEMS_PER_LIST stored rows —
 * one statement (Q-D1 rule 3). The (list_id, variety_id) unique index is the backstop for
 * duplicates (ON CONFLICT DO NOTHING), so concurrent adds of the same variety converge on one
 * row. Returns the new row's id, or null when the cap refused or the row already existed (the
 * caller classifies membership vs cap for Q-D1 rule 4).
 */
export async function insertItemCapped(db: Db, args: { listId: number; varietyId: number; varietyName: string; at: string }): Promise<{ id: number } | null> {
  const { listId, varietyId, varietyName, at } = args;
  const rows = await db
    .insert(wishlistItems)
    .select(
      sql`select null, ${listId}, ${varietyId}, ${varietyName}, ${at}
        where (select count(*) from ${wishlistItems} where ${wishlistItems.listId} = ${listId}) < ${MAX_ITEMS_PER_LIST}`,
    )
    .onConflictDoNothing({ target: [wishlistItems.listId, wishlistItems.varietyId] })
    .returning({ id: wishlistItems.id });
  return rows[0] ?? null;
}

/** Delete exactly these stored rows of the list (remove path); returns how many died. */
export async function deleteItems(db: Db, listId: number, itemIds: number[]): Promise<number> {
  const distinct = [...new Set(itemIds)];
  let deleted = 0;
  for (let i = 0; i < distinct.length; i += ID_CHUNK) {
    const rows = await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.listId, listId), inArray(wishlistItems.id, distinct.slice(i, i + ID_CHUNK))))
      .returning({ id: wishlistItems.id });
    deleted += rows.length;
  }
  return deleted;
}

// ─── the shared resolver (Q-D2/C-5 as amended) ───────────────────────────────

export type ResolvedIdentity = { kind: "survivor"; id: number; slug: string; name: string } | { kind: "terminal" };

interface VarietyChainRow {
  id: number;
  slug: string;
  varietyName: string;
  status: string;
  mergedIntoId: number | null;
  deletedAt: string | null;
}

async function varietyRowsByIds(db: Db, ids: number[]): Promise<Map<number, VarietyChainRow>> {
  const out = new Map<number, VarietyChainRow>();
  const distinct = [...new Set(ids)];
  for (let i = 0; i < distinct.length; i += ID_CHUNK) {
    const rows = await db
      .select({ id: varieties.id, slug: varieties.slug, varietyName: varieties.varietyName, status: varieties.status, mergedIntoId: varieties.mergedIntoId, deletedAt: varieties.deletedAt })
      .from(varieties)
      .where(inArray(varieties.id, distinct.slice(i, i + ID_CHUNK)));
    for (const r of rows) out.set(r.id, r);
  }
  return out;
}

export async function varietyRowBySlug(db: Db, slug: string): Promise<VarietyChainRow | null> {
  const [r] = await db
    .select({ id: varieties.id, slug: varieties.slug, varietyName: varieties.varietyName, status: varieties.status, mergedIntoId: varieties.mergedIntoId, deletedAt: varieties.deletedAt })
    .from(varieties)
    .where(eq(varieties.slug, slug))
    .limit(1);
  return r ?? null;
}

export async function varietyRowById(db: Db, id: number): Promise<VarietyChainRow | null> {
  const [r] = await db
    .select({ id: varieties.id, slug: varieties.slug, varietyName: varieties.varietyName, status: varieties.status, mergedIntoId: varieties.mergedIntoId, deletedAt: varieties.deletedAt })
    .from(varieties)
    .where(eq(varieties.id, id))
    .limit(1);
  return r ?? null;
}

function classify(row: VarietyChainRow | undefined): ResolvedIdentity | { kind: "follow"; next: number } {
  if (!row) return { kind: "terminal" };
  if (row.status === "merged" && row.mergedIntoId) return { kind: "follow", next: row.mergedIntoId };
  if (row.status === "active" && row.deletedAt === null) return { kind: "survivor", id: row.id, slug: row.slug, name: row.varietyName };
  return { kind: "terminal" };
}

/**
 * Resolve stored variety ids through `merged_into_id` chains (hop-bounded, cycle-guarded) to
 * the survivor an active, non-deleted variety — or terminal when the chain ends anywhere else
 * (missing row, deleted, draft/discontinued, unresolvable merge, cycle, hop budget exhausted).
 * Variety rows are fetched in chunks of ≤ 50 (Q-D2 step 3); one round trip when nothing chains.
 */
export async function resolveVarietyIds(db: Db, ids: number[]): Promise<Map<number, ResolvedIdentity>> {
  const distinct = [...new Set(ids)];
  const out = new Map<number, ResolvedIdentity>();
  if (distinct.length === 0) return out;
  const fetched = new Map<number, VarietyChainRow>();
  const current = new Map<number, number>(distinct.map((id) => [id, id]));
  const seen = new Map<number, Set<number>>();
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const need = [...new Set([...current.values()])].filter((id) => !fetched.has(id));
    for (const [id, row] of await varietyRowsByIds(db, need)) fetched.set(id, row);
    let advanced = false;
    for (const origin of distinct) {
      if (out.has(origin)) continue;
      const next = classify(fetched.get(current.get(origin)!));
      if (next.kind === "follow") {
        const trail = seen.get(origin) ?? new Set<number>();
        const at = current.get(origin)!;
        if (trail.has(at)) {
          out.set(origin, { kind: "terminal" });
          continue;
        }
        trail.add(at);
        seen.set(origin, trail);
        current.set(origin, next.next);
        advanced = true;
      } else {
        out.set(origin, next);
      }
    }
    if (!advanced) break;
  }
  for (const origin of distinct) if (!out.has(origin)) out.set(origin, { kind: "terminal" });
  return out;
}

/**
 * Resolve one stored-or-incoming variety id through the same chains (remove targets). The
 * C-5 identity: the survivor's id when the id resolves, else the id itself (terminal rows —
 * including ids with no variety row at all — are their own identity, so a stored terminal row
 * always matches its own stored variety_id).
 */
export async function identityOf(db: Db, id: number): Promise<number> {
  const r = (await resolveVarietyIds(db, [id])).get(id);
  return r && r.kind === "survivor" ? r.id : id;
}

// ─── readiness (Q-D2) ───────────────────────────────────────────────────────

/**
 * Which of these RESOLVED variety ids are ready: ≥ 1 VISIBLE listing with availability
 * 'in_stock' (preorder never counts). The shipped `visibleListing` predicate — never a
 * hand-rolled status filter (that would count removed/inactive/unapproved sellers' listings).
 * One aggregate per ≤ 50-id chunk over `listings_variety_idx`; no new index (Q-D2 step 4).
 */
export async function readyVarietyIds(db: Db, ids: number[]): Promise<Set<number>> {
  const out = new Set<number>();
  const distinct = [...new Set(ids)];
  for (let i = 0; i < distinct.length; i += ID_CHUNK) {
    const chunk = distinct.slice(i, i + ID_CHUNK);
    const rows = await db
      .selectDistinct({ varietyId: listings.varietyId })
      .from(listings)
      .innerJoin(sellers, eq(sellers.id, listings.sellerId))
      .where(and(visibleListing, eq(listings.availability, "in_stock"), inArray(listings.varietyId, chunk)));
    for (const r of rows) out.add(r.varietyId);
  }
  return out;
}

/** Which of these variety ids the visitor waits on (the detail read's zero-listing handoff input). */
export async function waitlistVarietyIds(db: Db, userId: number, ids: number[]): Promise<Set<number>> {
  const out = new Set<number>();
  const distinct = [...new Set(ids)];
  for (let i = 0; i < distinct.length; i += ID_CHUNK) {
    const rows = await db
      .select({ varietyId: waitlistEntries.varietyId })
      .from(waitlistEntries)
      .where(and(eq(waitlistEntries.userId, userId), inArray(waitlistEntries.varietyId, distinct.slice(i, i + ID_CHUNK))));
    for (const r of rows) out.add(r.varietyId);
  }
  return out;
}
