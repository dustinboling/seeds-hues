/**
 * Wishlist copy, C-1…C-22 plus the companion lines — Wren's COPY.md set,
 * rendered verbatim, punctuation included. This module is the build's
 * single source; tests/unit/wishlist-copy.test.ts pins every export
 * character-identical against COPY.md, so a wording change fails there
 * first. No paraphrase, no second wording of any slot.
 */
import { zeroSellerSentence } from "../../lib/zero-seller";

// C-1 — Save control label (both states; C-2 carries the state).
export const C1_SAVE = "Save to a list";

// C-2 — Save control state summary.
export const C2_NOT_SAVED = "Not saved to a list yet";
export const c2Single = (listName: string): string => `Saved in ${listName}`;
export const c2Multi = (n: number): string => `Saved in ${n} lists`;

// C-3 — Sign-in context lines.
export const c3Named = (varietyName: string): string => `Sign in to save ${varietyName} to a list.`;
export const C3_GENERIC = "Sign in to see your wishlists.";

// C-4/C-5 — Account section heading + intro (the intro doubles as the index intro).
export const C4_HEADING = "Your wishlists";
export const C5_INTRO =
  "The varieties you’re keeping, in lists you name — we don’t send alerts for these; open a list when you’re ready to order and see who sells each one.";

// C-6 — Doors: view-all, list-page back line, picker View (sr carries the list).
export const C6_VIEW_ALL = "See all your wishlists";
export const C6_BACK = "All wishlists";
export const C6_VIEW = "View";
export const c6ViewSr = (listName: string): string => `View ${listName}`;

// C-7 — Picker heading + row state words (counts use the C-14 count-only form).
export const c7Title = (varietyName: string): string => `Save ${varietyName}`;
export const C7_SAVED = "Saved";
export const C7_ADD = "Add";

// C-8 — Create form (one set for all three homes + rename's field).
export const C8_LABEL = "Name your list";
export const C8_SUBMIT = "Create list";
export const C8_EMPTY = "Enter a name for your list.";
export const C8_OVER_LIMIT = "List names can be up to 60 characters.";
export const C8_DUPLICATE_NAMED = (existingName: string): string => `You already have a list named “${existingName}”.`;

// C-9/C-10 — Waiting-list handoff on a zero-seller group.
export const C9_JOIN = "Join the waiting list";
export const c10Joined = (varietyName: string): string => `You’re on the waiting list for ${varietyName}.`;
export const C10_ALERTS_DOOR = "Your alerts";

// C-11 — Remove (visible + announced via the shipped sr-only pattern).
export const C11_REMOVE = "Remove";
export const c11RemoveSr = (varietyName: string): string => `Remove ${varietyName} from this list`;

// C-12 — Status family: the removal twins, list-deleted, save announcements.
export const c12RemovedTwin = (varietyName: string, listName: string): string =>
  `${varietyName} removed from ${listName}. Undo is here if you need it.`;
export const c12AnnouncementTwin = (varietyName: string, listName: string): string =>
  `${varietyName} removed from ${listName}. Undo is available at its place in the list.`;
export const C12_UNDO = "Undo";
export const c12ListDeleted = (listName: string): string => `“${listName}” deleted.`;
export const c12SavedTwin = (varietyName: string, listName: string): string => `${varietyName} saved in ${listName}.`;
export const c12RemovedFromTwin = (varietyName: string, listName: string): string => `${varietyName} removed from ${listName}.`;

// C-13 — Account-deletion sentence (the shipped sentence, one item inserted).
export const c13Deletion = (): string =>
  "This permanently deletes your account, your waiting lists, your wishlists and any queued alerts. It can’t be undone.";

// C-14 — List summary line. Full form (n ≥ 1): variety segment + ready
// segment; the n=0 single-segment exception carries no ready segment.
// Count-only form (picker rows): the variety segment alone.
export function c14Counts(n: number, ready?: number): string {
  const varieties = n === 1 ? "1 variety" : `${n} varieties`;
  if (ready === undefined || n === 0) return varieties;
  return `${varieties} · ${ready} ready to order`;
}

// C-15 — List-page honesty line: the variety page's shipped sentence, verbatim.
export const c15Honesty = (): string =>
  "Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the shop, not here.";

// C-16 — Zero-seller group sentence: the shipped canonical form, via its one home.
export const c16ZeroSeller = (varietyName: string): string => zeroSellerSentence(varietyName);

// C-17 — Terminal-group statement.
export const C17_TERMINAL = "No longer in the directory.";

// C-18 — Empty states: full (index + picker zero-lists), compact (account
// section), and the empty-list companion with its two doors.
export const C18_FULL =
  "Keep each season’s varieties in its own list — fall in one, spring in another — and see who sells them when you’re ready to order.";
export const C18_COMPACT =
  "You haven’t made a list yet. Name one for a season — fall, spring — and save varieties to it as you browse.";
export const C18_START = "Start a list";
export const C18_EMPTY_LIST = "Nothing saved here yet. Varieties you save to this list will show up here.";
export const EMPTY_LIST_DOORS = [
  { label: "Browse varieties", href: "/variety" },
  { label: "Browse crops", href: "/crop" },
] as const;

// C-19 — Failure-line family (voice: the shipped browse failure line).
export const C19_PICKER_TOGGLE = "That change didn’t save — the list is as it was. Try again.";
export const c19RemoveFailed = (varietyName: string): string => `That change didn’t save — ${varietyName} is still on this list. Try again.`;
export const C19_JOIN_FAILED = "That join didn’t go through — you’re not on the waiting list yet. Try again.";
export const C19_CREATE_FAILED = "That list wasn’t created — try again.";
export const C19_LOAD_INDEX = "We couldn’t load your lists just now.";
export const C19_LOAD_LIST = "We couldn’t load this list just now.";
export const C19_RETRY = "Try again";
export const C19_CAP_LISTS = "You already have 50 lists, the most an account can hold. Delete one before making another.";
export const C19_CAP_ITEMS = "This list already holds 500 varieties, the most a list can hold. Remove some before adding more.";

// C-20 — List not-found.
export const C20_NOT_FOUND = "That list isn’t here.";
export const C20_DOOR = "Go to your wishlists";

// C-21 — Offline lines (borrowing nothing from /offline).
export const C21_OFFLINE = "You’re offline — your lists need a connection, so we can’t show them right now.";
export const C21_PICKER = "You’re offline — saving needs a connection. Try again when you’re back.";

// C-22 — Join held / pending-verification (in C-10's position and dress, never C-19's).
export const c22Held = (varietyName: string): string =>
  `Your join for ${varietyName} is held, waiting for confirmation — you’re not on the waiting list yet.`;

// Companion lines: delete confirmation, rename actions, the ordering line.
export const DELETE_BODY = (listName: string): string =>
  `Delete “${listName}”? The list goes away for good. Its varieties stay in the directory and in any other list they’re on — and you can save any of them again.`;
/** The dialog title reuses the body's first sentence verbatim (dialogs must name themselves; no other slot names it). */
export const DELETE_TITLE = (listName: string): string => `Delete “${listName}”?`;
export const DELETE_CANCEL = "Cancel";
export const DELETE_COMMIT = "Delete";
/** The foot-of-page resting control (no C-slot names it; it parallels the shipped "Delete my account"). */
export const DELETE_RESTING = "Delete this list";
export const RENAME_SAVE = "Save";
export const RENAME_CANCEL = "Cancel";
export const ORDERING_LINE = "This list runs ready-first: ready to order, then not ready, then no sellers yet — A–Z within each.";
