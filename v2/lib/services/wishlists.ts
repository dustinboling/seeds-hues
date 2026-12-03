/**
 * Wishlists — visitor lists (SPEC §10.2, DATA-RULINGS as amended, re-gate carry list B-2).
 *
 * The account wire shapes live here (the AlertItem precedent); no wishlist field enters any
 * public payload type. Every read and write resolves through the repository's shared
 * merge-chain resolver before any stored row is matched (Q-D2/C-5 as amended): display
 * identity is the resolved, deduped identity, so a list holding both a merged variety and its
 * survivor counts and renders it once. `name_normalized` is trimmed + Unicode-lowercased in
 * this code, never SQL lower() (C-2); the unique index is the final arbiter under concurrency
 * and its violations translate to the §6.2 duplicate response here, never a 500. Caps refuse
 * 409 with distinct codes (Q-D1).
 */
import { z } from "zod";
import type { Db } from "@/lib/db/client";
import type { UserRow } from "@/lib/repositories/accounts";
import * as repo from "@/lib/repositories/wishlists";
import { MAX_ITEMS_PER_LIST, MAX_LISTS_PER_ACCOUNT } from "@/lib/repositories/wishlists";
import type { CatalogService } from "./catalog";
import type { PublicListing, VarietyListItem } from "@/lib/validators";
import { ServiceError } from "./ingest";

// ─── request bodies (validated at the route) ────────────────────────────────

const listId = z.number().int().positive();
const listName = z.string().trim().min(1, "name your list").max(60, "keep the name to 60 characters");
/** Remove accepts a slug, a stored variety_id or an item id (Q-2/BB-1); add a slug or variety id. */
const varietyRef = z.union([z.string().trim().min(1).max(160), z.number().int().positive()]);

export const CreateListSchema = z.strictObject({ name: listName });
export const RenameListSchema = z.strictObject({ list_id: listId, name: listName });
export const DeleteListSchema = z.strictObject({ list_id: listId });
export const AddItemSchema = z.strictObject({ list_id: listId, variety: varietyRef });
export const RemoveItemSchema = z.strictObject({ list_id: listId, variety: varietyRef });

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NUMERIC_RE = /^\d{1,12}$/;

// ─── wire shapes (the backend owns these; the app reads them) ───────────────

export interface WishlistList {
  id: number;
  name: string;
  item_count: number;
  ready_count: number;
  updated_at: string;
}

export interface WishlistDetailItem {
  /** Representative stored row (a deduped group renders once; terminal groups are never deduped). */
  id: number;
  variety_id: number;
  variety_name: string;
  terminal: boolean;
  variety: VarietyListItem | null;
  listings: PublicListing[];
  /** Waiting-list membership — meaningful only for resolved zero-listing varieties. */
  on_waitlist: boolean;
}

export interface WishlistDetail {
  list: WishlistList;
  items: WishlistDetailItem[];
}

export type WishlistMembership =
  | { signed_in: false }
  | { signed_in: true; variety: { slug: string; name: string }; member_list_ids: number[]; lists: WishlistList[] };

export interface WishlistDeps {
  catalog: Pick<CatalogService, "summariesByIds" | "listingsByVarietyIds">;
  now?: () => Date;
}

/** C-2: trimmed + Unicode-lowercased in application code (case-insensitive only — no accent/punctuation folding, no inner-whitespace collapsing). */
function normalizeListName(name: string): string {
  return name.trim().toLowerCase();
}

/** A uniqueness violation from the C-2 arbiter, through drizzle/D1's error wrapping (the D1_ERROR cause carries SQLite's "UNIQUE constraint failed"). */
function isUniqueViolation(err: unknown): boolean {
  for (let cur: unknown = err; cur instanceof Error; cur = cur.cause) {
    if (/UNIQUE constraint failed/i.test(cur.message)) return true;
  }
  return false;
}

const listNotFound = () => new ServiceError(404, "list_not_found", "That list isn’t here.");
const varietyNotFound = () => new ServiceError(404, "variety_not_found", "We couldn’t find that variety.");
const duplicateName = (existing: string) => new ServiceError(409, "duplicate_list_name", `You already have a list named "${existing}".`);
const listsCapped = () => new ServiceError(409, "list_limit_reached", "You already have 50 lists, the most an account can hold.");
const itemsCapped = () => new ServiceError(409, "list_item_limit_reached", "This list already holds 500 varieties, the most a list can hold.");

export function createWishlistService(db: Db, deps: WishlistDeps) {
  const now = deps.now ?? (() => new Date());
  const iso = () => now().toISOString();

  interface ListCounts {
    row: repo.WishlistListRow;
    items: repo.WishlistItemRow[];
    itemCount: number;
    readyCount: number;
    /** Stored variety id → C-5 identity (survivor id when resolvable, else the stored id). */
    identityOf: (storedId: number) => number;
  }

  /** Q-D2's mandated shape: lists, then ALL items in one statement, then chunked resolve + ready. */
  async function listsWithCounts(userId: number): Promise<ListCounts[]> {
    const lists = await repo.listsForUser(db, userId);
    if (lists.length === 0) return [];
    const items = await repo.itemsForLists(
      db,
      lists.map((l) => l.id),
    );
    const resolved = await repo.resolveVarietyIds(
      db,
      items.map((i) => i.varietyId),
    );
    const identityOf = (storedId: number): number => {
      const r = resolved.get(storedId);
      return r && r.kind === "survivor" ? r.id : storedId;
    };
    const survivors = [...resolved.values()].filter((r): r is Extract<typeof r, { kind: "survivor" }> => r.kind === "survivor").map((r) => r.id);
    const ready = await repo.readyVarietyIds(db, survivors);
    const byList = new Map<number, repo.WishlistItemRow[]>();
    for (const item of items) {
      const group = byList.get(item.listId);
      if (group) group.push(item);
      else byList.set(item.listId, [item]);
    }
    return lists.map((row) => {
      const own = byList.get(row.id) ?? [];
      const identities = new Set(own.map((i) => identityOf(i.varietyId)));
      return {
        row,
        items: own,
        itemCount: identities.size,
        readyCount: [...identities].filter((id) => ready.has(id)).length,
        identityOf,
      };
    });
  }

  const summarize = (l: Pick<ListCounts, "row" | "itemCount" | "readyCount">): WishlistList => ({
    id: l.row.id,
    name: l.row.name,
    item_count: l.itemCount,
    ready_count: l.readyCount,
    updated_at: l.row.updatedAt,
  });

  /** The survivor an add stores (C-5/C-6): merged slugs resolve first; unpublished varieties refuse. */
  async function addTarget(variety: string | number): Promise<{ id: number; slug: string; name: string }> {
    const asId = typeof variety === "number" ? variety : NUMERIC_RE.test(variety) ? Number(variety) : null;
    if (typeof variety === "string" && asId === null && !SLUG_RE.test(variety)) {
      throw new ServiceError(400, "validation_error", "variety: must be a variety slug or id");
    }
    if (asId !== null && asId < 1) throw new ServiceError(400, "validation_error", "variety: must be a variety slug or id");
    const row = asId !== null ? await repo.varietyRowById(db, asId) : await repo.varietyRowBySlug(db, variety as string);
    if (!row) throw varietyNotFound();
    const resolved = (await repo.resolveVarietyIds(db, [row.id])).get(row.id);
    if (!resolved || resolved.kind !== "survivor") throw varietyNotFound();
    return resolved;
  }

  return {
    async lists(u: UserRow): Promise<WishlistList[]> {
      return (await listsWithCounts(u.id)).map(summarize);
    },

    async createList(u: UserRow, name: string): Promise<WishlistList> {
      const trimmed = name.trim();
      const normalized = normalizeListName(trimmed);
      // The conditional insert refuses atomically; the reads below only classify the refusal
      // (duplicate first — it is input-specific — then cap). A refusal that classifies as
      // neither is a concurrent delete landing between the insert and the reads: retry.
      for (let attempt = 0; attempt < 3; attempt++) {
        const at = iso();
        const created = await repo.insertListCapped(db, { userId: u.id, name: trimmed, normalized, at });
        if (created) return { id: created.id, name: trimmed, item_count: 0, ready_count: 0, updated_at: at };
        const clash = await repo.duplicateNameRow(db, u.id, normalized, null);
        if (clash) throw duplicateName(clash.name);
        if ((await repo.countListsForUser(db, u.id)) >= MAX_LISTS_PER_ACCOUNT) throw listsCapped();
      }
      throw listsCapped();
    },

    async renameList(u: UserRow, listId: number, name: string): Promise<WishlistList> {
      const row = await repo.listOwnedBy(db, u.id, listId);
      if (!row) throw listNotFound();
      const trimmed = name.trim();
      const normalized = normalizeListName(trimmed);
      // Q-5: the duplicate check excludes the list being renamed — unchanged and case-only
      // saves succeed and store the name as typed. The check is sequential; the C-2 unique
      // index arbitrates when two renames (or a rename and a create) race past it.
      const clash = await repo.duplicateNameRow(db, u.id, normalized, listId);
      if (clash) throw duplicateName(clash.name);
      const at = iso();
      try {
        await repo.renameList(db, listId, { name: trimmed, normalized, at });
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        // A rival committed this normalized name between the check and the update: the §6.2
        // duplicate response, never a 500. The re-read names the winning list as typed (the
        // requested name covers a rival deleted inside the same window).
        const raced = await repo.duplicateNameRow(db, u.id, normalized, listId);
        throw duplicateName(raced?.name ?? trimmed);
      }
      const [counts] = await listsWithCounts(u.id).then((all) => all.filter((l) => l.row.id === listId));
      return summarize({ row: { ...row, name: trimmed, nameNormalized: normalized, updatedAt: at }, itemCount: counts?.itemCount ?? 0, readyCount: counts?.readyCount ?? 0 });
    },

    async deleteList(u: UserRow, listId: number): Promise<{ deleted: true; list_id: number }> {
      if (!(await repo.listOwnedBy(db, u.id, listId))) throw listNotFound();
      await repo.deleteList(db, listId);
      return { deleted: true, list_id: listId };
    },

    async detail(u: UserRow, listId: number): Promise<WishlistDetail> {
      const row = await repo.listOwnedBy(db, u.id, listId);
      if (!row) throw listNotFound();
      const items = await repo.itemsForList(db, listId);
      const resolved = await repo.resolveVarietyIds(
        db,
        items.map((i) => i.varietyId),
      );
      // Deduped groups by C-5 identity: survivor id when resolvable, else the stored id (each
      // terminal row is its own group). The representative row prefers the directly saved
      // survivor — it is the row a stored-identity Remove would name first.
      const groups = new Map<number, { rows: repo.WishlistItemRow[]; survivor: { id: number; slug: string; name: string } | null }>();
      for (const item of items) {
        const r = resolved.get(item.varietyId);
        const identity = r && r.kind === "survivor" ? r.id : item.varietyId;
        const group = groups.get(identity);
        const survivor = r && r.kind === "survivor" ? r : null;
        if (group) {
          group.rows.push(item);
          if (!group.survivor) group.survivor = survivor;
        } else {
          groups.set(identity, { rows: [item], survivor });
        }
      }
      const survivorIds = [...groups.values()].map((g) => g.survivor?.id).filter((id): id is number => id !== undefined && id !== null);
      const [summaries, listingsBySlug, waitlisted] = await Promise.all([
        deps.catalog.summariesByIds(survivorIds),
        deps.catalog.listingsByVarietyIds(survivorIds),
        repo.waitlistVarietyIds(db, u.id, survivorIds),
      ]);
      const entries: WishlistDetailItem[] = [];
      for (const [, group] of groups) {
        const rep = group.rows.find((r) => group.survivor && r.varietyId === group.survivor.id) ?? group.rows[0]!;
        if (!group.survivor) {
          entries.push({ id: rep.id, variety_id: rep.varietyId, variety_name: rep.varietyName, terminal: true, variety: null, listings: [], on_waitlist: false });
          continue;
        }
        // A survivor whose summary is missing was unpublished between the resolve and this
        // read (the only divergence — both use the live predicate): render it terminally
        // rather than dropping a saved variety, and the next read heals it.
        const summary = summaries.get(group.survivor.id);
        if (!summary) {
          entries.push({ id: rep.id, variety_id: rep.varietyId, variety_name: rep.varietyName, terminal: true, variety: null, listings: [], on_waitlist: false });
          continue;
        }
        const listings = listingsBySlug.get(group.survivor.slug) ?? [];
        entries.push({
          id: rep.id,
          variety_id: rep.varietyId,
          variety_name: rep.varietyName,
          terminal: false,
          variety: summary,
          listings,
          on_waitlist: listings.length === 0 && waitlisted.has(group.survivor.id),
        });
      }
      // §7.2 within-section order + Q-11: resolved A–Z by live name, terminal last by snapshot.
      entries.sort((a, b) => {
        if (a.terminal !== b.terminal) return a.terminal ? 1 : -1;
        const an = (a.terminal ? a.variety_name : a.variety!.varietyName).toLowerCase();
        const bn = (b.terminal ? b.variety_name : b.variety!.varietyName).toLowerCase();
        return an < bn ? -1 : an > bn ? 1 : a.id - b.id;
      });
      const readyCount = entries.filter((e) => !e.terminal && e.listings.some((l) => l.availability === "in_stock")).length;
      return { list: { id: row.id, name: row.name, item_count: entries.length, ready_count: readyCount, updated_at: row.updatedAt }, items: entries };
    },

    async addItem(u: UserRow, listId: number, variety: string | number): Promise<{ list_id: number; variety: string; added: boolean; on_list: true }> {
      if (!(await repo.listOwnedBy(db, u.id, listId))) throw listNotFound();
      const target = await addTarget(variety);
      for (let attempt = 0; attempt < 3; attempt++) {
        const at = iso();
        // C-6: the snapshot is always taken from the resolved survivor.
        const inserted = await repo.insertItemCapped(db, { listId, varietyId: target.id, varietyName: target.name, at });
        if (inserted) {
          await repo.touchList(db, listId, at);
          return { list_id: listId, variety: target.slug, added: true, on_list: true as const };
        }
        // Q-D1 rule 4: already a member is a success no-op even at a full 500 — no row is
        // written, so no cap is consumed and updated_at must not bump (C-4).
        if (await repo.memberRow(db, listId, target.id)) return { list_id: listId, variety: target.slug, added: false, on_list: true as const };
        if ((await repo.countItemsForList(db, listId)) >= MAX_ITEMS_PER_LIST) throw itemsCapped();
      }
      throw itemsCapped();
    },

    async removeItem(u: UserRow, listId: number, variety: string | number): Promise<{ list_id: number; removed: boolean; on_list: false }> {
      if (!(await repo.listOwnedBy(db, u.id, listId))) throw listNotFound();
      const items = await repo.itemsForList(db, listId);
      const noop = { list_id: listId, removed: false, on_list: false as const };
      if (items.length === 0) return noop;
      const invalid = () => new ServiceError(400, "validation_error", "variety: must be a variety slug or id");
      /** Delete every stored row resolving to an identity (a deduped group dies together, Q-2). */
      const removeByIdentity = async (identity: number) => {
        const resolved = await repo.resolveVarietyIds(
          db,
          items.map((i) => i.varietyId),
        );
        const doomed = items
          .filter((i) => {
            const r = resolved.get(i.varietyId);
            return (r && r.kind === "survivor" ? r.id : i.varietyId) === identity;
          })
          .map((i) => i.id);
        if (doomed.length === 0) return noop;
        // C-4: updated_at bumps only on an actual delete (a concurrent remove may win the race).
        if ((await repo.deleteItems(db, listId, doomed)) === 0) return noop;
        await repo.touchList(db, listId, iso());
        return { list_id: listId, removed: true, on_list: false as const };
      };
      // BB-1: a numeric is matched as a stored variety_id scoped to the list first; the item
      // id only when no row carries it as a variety_id. A numeric matching neither still
      // resolves as a variety id (a stored merged row answers to its survivor's id).
      const asId = typeof variety === "number" ? variety : NUMERIC_RE.test(variety) ? Number(variety) : null;
      if (typeof variety === "string" && asId === null && !SLUG_RE.test(variety)) throw invalid();
      if (asId !== null && asId < 1) throw invalid();
      if (asId !== null && items.some((i) => i.varietyId === asId)) return removeByIdentity(await repo.identityOf(db, asId));
      if (asId !== null && items.some((i) => i.id === asId)) {
        if ((await repo.deleteItems(db, listId, [asId])) === 0) return noop;
        await repo.touchList(db, listId, iso());
        return { list_id: listId, removed: true, on_list: false as const };
      }
      if (asId !== null) return removeByIdentity(await repo.identityOf(db, asId));
      const row = await repo.varietyRowBySlug(db, variety as string);
      if (!row) return noop;
      return removeByIdentity(await repo.identityOf(db, row.id));
    },

    async membership(u: UserRow | null, slug: string): Promise<WishlistMembership> {
      if (!u) return { signed_in: false };
      const row = await repo.varietyRowBySlug(db, slug);
      if (!row) throw varietyNotFound();
      const identity = await repo.identityOf(db, row.id);
      const resolved = (await repo.resolveVarietyIds(db, [row.id])).get(row.id);
      const all = await listsWithCounts(u.id);
      return {
        signed_in: true,
        variety: resolved && resolved.kind === "survivor" ? { slug: resolved.slug, name: resolved.name } : { slug: row.slug, name: row.varietyName },
        member_list_ids: all.filter((l) => l.items.some((i) => l.identityOf(i.varietyId) === identity)).map((l) => l.row.id),
        lists: all.map(summarize),
      };
    },
  };
}

export type WishlistService = ReturnType<typeof createWishlistService>;
