/**
 * The wishlist wire shapes the app's surfaces consume, ported from
 * v2/lib/services/wishlists.ts (the AlertItem precedent). The backend owns
 * these shapes; the app reads them, never redefines their meaning. No
 * wishlist field enters any public payload type in data/types.ts (§10.3).
 */
import type { ApiPublicListing, ApiVarietyListItem } from "../../../data/types";

/** One named list with its C-5 deduped counts (GET /api/v1/account/lists item). */
export interface WishlistList {
  id: number;
  name: string;
  item_count: number;
  ready_count: number;
  updated_at: string;
}

/**
 * One rendered group (GET /api/v1/account/lists/detail item): the resolved
 * variety (survivor resolution already applied server-side) with its
 * published listings as the one public listing shape, in-stock first — or
 * the terminal form (variety null, snapshot name, no listings) for a
 * variety that no longer resolves. Every item carries its stored
 * variety_id and item id: the identifiers a terminal Remove sends.
 */
export interface WishlistDetailItem {
  id: number;
  variety_id: number;
  variety_name: string;
  terminal: boolean;
  variety: ApiVarietyListItem | null;
  listings: ApiPublicListing[];
  /** Waiting-list membership — meaningful only for resolved zero-listing varieties. */
  on_waitlist: boolean;
}

export interface WishlistDetail {
  list: WishlistList;
  items: WishlistDetailItem[];
}

/**
 * The variety-page read (GET /api/v1/account/lists/membership): which of
 * the visitor's lists hold the variety plus the summaries the picker
 * needs, ordered updated_at DESC, id DESC. Signed out answers
 * { signed_in: false }, not an error.
 */
export type WishlistMembership =
  | { signed_in: false }
  | { signed_in: true; variety: { slug: string; name: string }; member_list_ids: number[]; lists: WishlistList[] };

/** The existing signed-in waitlist join response (accounts.join). */
export interface WaitlistJoinResult {
  variety: string;
  joined: boolean;
  on_list: boolean;
  channels?: string[];
  /** Non-empty when the join is held (email unconfirmed, alerts off, …). */
  held?: string[];
}
