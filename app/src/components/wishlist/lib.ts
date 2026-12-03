/**
 * Wishlist pure helpers (no DOM, no network): the ?return= validator, the
 * C-8 name rules, the duplicate lookup, the C-2/C-14 builders, §7.2
 * sectioning + order, and the delete-landing session key. Importable from
 * +data (server) as well as components and tests.
 */
import { C8_EMPTY, C8_OVER_LIMIT, C8_DUPLICATE_NAMED, C2_NOT_SAVED, c2Single, c2Multi, c14Counts } from "./copy";
import type { WishlistDetailItem } from "./types";

/** The save-once fragment: same-document, never sent, never crawled, never a history entry. */
export const SAVE_HASH = "#save";

/** Session key for the deleted list's name (consumed once by the index landing). */
export const DELETED_LIST_KEY = "wishlist:deleted-list";

/** Cap on return-intent length (generous; app paths are short). */
const MAX_RETURN_LENGTH = 2048;

/**
 * Validate a ?return= value to a same-site absolute path. Anything else —
 * external, protocol-relative, backslashed, percent-carrying (encoded
 * separators, double-encoding), control characters, overlong — falls back
 * to plain /account (null). The caller passes the query-decoded value;
 * any surviving % is therefore an attack remnant, and legitimate return
 * paths (variety/list slugs) never carry one.
 */
export function validateReturnTo(raw: string | null | undefined): string | null {
  if (!raw || raw.length > MAX_RETURN_LENGTH) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  if (/[\\%]/.test(raw)) return null;
  // eslint-disable-next-line no-control-regex -- control characters are exactly what this rejects
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null;
  return raw;
}

/** The /variety/{slug} a return intent points at, or null (lists routes return null). */
export function returnVarietySlug(returnTo: string | null): string | null {
  if (!returnTo) return null;
  return /^\/variety\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(returnTo)?.[1] ?? null;
}

/** C-8 name rules, validated identically client-side: required, trimmed, 1–60. */
export function validateListName(raw: string): { ok: true; name: string } | { ok: false; error: string } {
  const name = raw.trim();
  if (name === "") return { ok: false, error: C8_EMPTY };
  if (name.length > 60) return { ok: false, error: C8_OVER_LIMIT };
  return { ok: true, name };
}

/** The C-2 summary for the member-name set behind the Save control. */
export function formatSaveSummary(memberNames: string[]): string {
  if (memberNames.length === 0) return C2_NOT_SAVED;
  if (memberNames.length === 1) return c2Single(memberNames[0]!);
  return c2Multi(memberNames.length);
}

/** The picker row's count-only C-14 form. */
export function formatPickerCount(n: number): string {
  return c14Counts(n);
}

/**
 * The duplicate lookup behind the C-8 duplicate line: case-insensitive
 * only (Unicode lowercase — no accent/punctuation folding, no inner
 * collapsing, mirroring the server's C-2 rule). Returns the existing
 * list's name as typed, or null. Rename passes its own id for the Q-5
 * self-exclusion (unchanged and case-only saves succeed).
 */
export function findDuplicateListName(
  lists: ReadonlyArray<{ id: number; name: string }>,
  attempted: string,
  excludeId?: number,
): string | null {
  const normalized = attempted.trim().toLowerCase();
  for (const list of lists) {
    if (excludeId !== undefined && list.id === excludeId) continue;
    if (list.name.trim().toLowerCase() === normalized) return list.name;
  }
  return null;
}

/** Render the C-8 duplicate line for an attempted name against known lists (falls back to the name as typed). */
export function duplicateLineFor(lists: ReadonlyArray<{ id: number; name: string }>, attempted: string, excludeId?: number): string {
  return C8_DUPLICATE_NAMED(findDuplicateListName(lists, attempted, excludeId) ?? attempted.trim());
}

export type GroupSection = "ready" | "not-ready" | "no-sellers" | "terminal";

/**
 * §7.2 sectioning: ready = ≥1 in_stock listing (preorder never counts);
 * not-ready = listings but none in stock; no-sellers = resolved with zero
 * listings; terminal = unresolvable. The payload's own availability words
 * decide — nothing here re-derives visibility.
 */
export function sectionOf(item: Pick<WishlistDetailItem, "terminal" | "listings">): GroupSection {
  if (item.terminal) return "terminal";
  if (item.listings.length === 0) return "no-sellers";
  return item.listings.some((l) => l.availability === "in_stock") ? "ready" : "not-ready";
}

const SECTION_ORDER: Record<GroupSection, number> = { ready: 0, "not-ready": 1, "no-sellers": 2, terminal: 3 };

function groupSortName(item: WishlistDetailItem): string {
  return (item.terminal || !item.variety ? item.variety_name : item.variety.varietyName).toLowerCase();
}

/**
 * The §7.2 render order: sections ready → not-ready → no-sellers, A–Z
 * within each by the rendered name, terminal groups after section 3
 * ordered by snapshot name A–Z (Q-11). The server already ships this
 * order; the client applies it too, so the render contract never depends
 * on payload order.
 */
export function orderDetailItems(items: WishlistDetailItem[]): WishlistDetailItem[] {
  return [...items].sort((a, b) => {
    const section = SECTION_ORDER[sectionOf(a)] - SECTION_ORDER[sectionOf(b)];
    if (section !== 0) return section;
    const an = groupSortName(a);
    const bn = groupSortName(b);
    if (an !== bn) return an < bn ? -1 : 1;
    return a.id - b.id;
  });
}

/** A 401 from any wishlist seam means the session expired mid-use (§8.4). */
export function isSessionExpired(status: number): boolean {
  return status === 401;
}

/** True when a failed read means offline (cold), rather than a server/load failure. */
export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** Store the deleted list's name for the index landing (deleted, then navigated). */
export function writeDeletedListName(name: string): void {
  try {
    sessionStorage.setItem(DELETED_LIST_KEY, name);
  } catch {
    /* private-mode storage: the landing simply shows no line */
  }
}

/** Consume the deleted list's name exactly once (null when none was stored). */
export function readDeletedListName(): string | null {
  try {
    const name = sessionStorage.getItem(DELETED_LIST_KEY);
    if (name !== null) sessionStorage.removeItem(DELETED_LIST_KEY);
    return name;
  } catch {
    return null;
  }
}
