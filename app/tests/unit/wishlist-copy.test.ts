/**
 * Wishlist copy pin (WL series input): every C-1…C-22 string plus the
 * companion lines, hardcoded here from wishlist-design/COPY.md and asserted
 * character-identical against the wishlist copy module. The module is the
 * build's single source; this file is the verbatim guard — a wording change
 * fails here first, loudly, and is a copy-seat decision, never a tidy-up.
 */
import { describe, expect, it } from "vitest";
import {
  C1_SAVE,
  C2_NOT_SAVED,
  C3_GENERIC,
  ORDERING_LINE,
  c10Joined,
  c11RemoveSr,
  c12AnnouncementTwin,
  c12ListDeleted,
  c12RemovedTwin,
  c12SavedTwin,
  c13Deletion,
  c14Counts,
  c15Honesty,
  c16ZeroSeller,
  C17_TERMINAL,
  C18_COMPACT,
  C18_EMPTY_LIST,
  C18_FULL,
  C19_CAP_ITEMS,
  C19_CAP_LISTS,
  C19_CREATE_FAILED,
  C19_JOIN_FAILED,
  C19_LOAD_INDEX,
  C19_LOAD_LIST,
  C19_PICKER_TOGGLE,
  C19_RETRY,
  c19RemoveFailed,
  C20_NOT_FOUND,
  C20_DOOR,
  C21_OFFLINE,
  C21_PICKER,
  c22Held,
  c2Multi,
  c2Single,
  c3Named,
  C4_HEADING,
  C5_INTRO,
  C6_ALL,
  C6_BACK,
  C6_VIEW_ALL,
  c6ViewSr,
  c7Title,
  C7_ADD,
  C7_SAVED,
  C8_DUPLICATE_NAMED,
  C8_EMPTY,
  C8_LABEL,
  C8_OVER_LIMIT,
  C8_SUBMIT,
  C9_JOIN,
  C10_ALERTS_DOOR,
  C11_REMOVE,
  C12_UNDO,
  c12RemovedFromTwin,
  DELETE_BODY,
  DELETE_CANCEL,
  DELETE_COMMIT,
  EMPTY_LIST_DOORS,
  RENAME_CANCEL,
  RENAME_SAVE,
} from "../../src/components/wishlist/copy";

describe("wishlist copy (C-1…C-22 + companions)", () => {
  it("C-1 save label", () => {
    expect(C1_SAVE).toBe("Save to a list");
  });

  it("C-2 summary forms", () => {
    expect(C2_NOT_SAVED).toBe("Not saved to a list yet");
    expect(c2Single("Fall planting")).toBe("Saved in Fall planting");
    expect(c2Multi(2)).toBe("Saved in 2 lists");
    expect(c2Multi(11)).toBe("Saved in 11 lists");
  });

  it("C-3 context lines", () => {
    expect(c3Named("Lonely Bloom")).toBe("Sign in to save Lonely Bloom to a list.");
    expect(C3_GENERIC).toBe("Sign in to see your wishlists.");
  });

  it("C-4/C-5/C-6 naming surfaces and doors", () => {
    expect(C4_HEADING).toBe("Your wishlists");
    expect(C5_INTRO).toBe(
      "The varieties you’re keeping, in lists you name — we don’t send alerts for these; open a list when you’re ready to order and see who sells each one.",
    );
    expect(C6_VIEW_ALL).toBe("See all your wishlists");
    expect(C6_BACK).toBe("All wishlists");
    expect(c6ViewSr("Fall planting")).toBe("View Fall planting");
  });

  it("C-7 picker heading, state words, count forms", () => {
    expect(c7Title("Lonely Bloom")).toBe("Save Lonely Bloom");
    expect(C7_SAVED).toBe("Saved");
    expect(C7_ADD).toBe("Add");
    expect(c14Counts(1)).toBe("1 variety");
    expect(c14Counts(2)).toBe("2 varieties");
    expect(c14Counts(0)).toBe("0 varieties");
  });

  it("C-8 create form", () => {
    expect(C8_LABEL).toBe("Name your list");
    expect(C8_SUBMIT).toBe("Create list");
    expect(C8_EMPTY).toBe("Enter a name for your list.");
    expect(C8_OVER_LIMIT).toBe("List names can be up to 60 characters.");
    expect(C8_DUPLICATE_NAMED("Fall planting")).toBe("You already have a list named “Fall planting”.");
  });

  it("C-9/C-10 handoff", () => {
    expect(C9_JOIN).toBe("Join the waiting list");
    expect(c10Joined("Lonely Bloom")).toBe("You’re on the waiting list for Lonely Bloom.");
    expect(C10_ALERTS_DOOR).toBe("Your alerts");
  });

  it("C-11 remove", () => {
    expect(C11_REMOVE).toBe("Remove");
    expect(c11RemoveSr("Lonely Bloom")).toBe("Remove Lonely Bloom from this list");
  });

  it("C-12 status family", () => {
    expect(c12RemovedTwin("Lonely Bloom", "Fall planting")).toBe(
      "Lonely Bloom removed from Fall planting. Undo is here if you need it.",
    );
    expect(c12AnnouncementTwin("Lonely Bloom", "Fall planting")).toBe(
      "Lonely Bloom removed from Fall planting. Undo is available at its place in the list.",
    );
    expect(C12_UNDO).toBe("Undo");
    expect(c12ListDeleted("Fall planting")).toBe("“Fall planting” deleted.");
    expect(c12SavedTwin("Lonely Bloom", "Fall planting")).toBe("Lonely Bloom saved in Fall planting.");
    expect(c12RemovedFromTwin("Lonely Bloom", "Fall planting")).toBe("Lonely Bloom removed from Fall planting.");
  });

  it("C-13 deletion sentence", () => {
    expect(c13Deletion()).toBe(
      "This permanently deletes your account, your waiting lists, your wishlists and any queued alerts. It can’t be undone.",
    );
  });

  it("C-14 summary line (full forms)", () => {
    expect(c14Counts(12, 5)).toBe("12 varieties · 5 ready to order");
    expect(c14Counts(1, 0)).toBe("1 variety · 0 ready to order");
    expect(c14Counts(4, 1)).toBe("4 varieties · 1 ready to order");
    expect(c14Counts(0)).toBe("0 varieties");
  });

  it("C-15 honesty line (the shipped sentence, verbatim)", () => {
    expect(c15Honesty()).toBe(
      "Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the shop, not here.",
    );
  });

  it("C-16/C-17 group statements", () => {
    expect(c16ZeroSeller("Lonely Bloom")).toBe("No seller found selling Lonely Bloom yet.");
    expect(C17_TERMINAL).toBe("No longer in the directory.");
  });

  it("C-18 empty states", () => {
    expect(C18_FULL).toBe(
      "Keep each season’s varieties in its own list — fall in one, spring in another — and see who sells them when you’re ready to order.",
    );
    expect(C18_COMPACT).toBe(
      "You haven’t made a list yet. Name one for a season — fall, spring — and save varieties to it as you browse.",
    );
    expect(C18_EMPTY_LIST).toBe("Nothing saved here yet. Varieties you save to this list will show up here.");
    expect(EMPTY_LIST_DOORS).toEqual([
      { label: "Browse varieties", href: "/variety" },
      { label: "Browse crops", href: "/crop" },
    ]);
  });

  it("C-19 failure family", () => {
    expect(C19_PICKER_TOGGLE).toBe("That change didn’t save — the list is as it was. Try again.");
    expect(c19RemoveFailed("Lonely Bloom")).toBe("That change didn’t save — Lonely Bloom is still on this list. Try again.");
    expect(C19_JOIN_FAILED).toBe("That join didn’t go through — you’re not on the waiting list yet. Try again.");
    expect(C19_CREATE_FAILED).toBe("That list wasn’t created — try again.");
    expect(C19_LOAD_INDEX).toBe("We couldn’t load your lists just now.");
    expect(C19_LOAD_LIST).toBe("We couldn’t load this list just now.");
    expect(C19_RETRY).toBe("Try again");
    expect(C19_CAP_LISTS).toBe("You already have 50 lists, the most an account can hold. Delete one before making another.");
    expect(C19_CAP_ITEMS).toBe("This list already holds 500 varieties, the most a list can hold. Remove some before adding more.");
  });

  it("C-20 not-found", () => {
    expect(C20_NOT_FOUND).toBe("That list isn’t here.");
    expect(C20_DOOR).toBe("Go to your wishlists");
  });

  it("C-21 offline lines", () => {
    expect(C21_OFFLINE).toBe("You’re offline — your lists need a connection, so we can’t show them right now.");
    expect(C21_PICKER).toBe("You’re offline — saving needs a connection. Try again when you’re back.");
  });

  it("C-22 held state", () => {
    expect(c22Held("Lonely Bloom")).toBe(
      "Your join for Lonely Bloom is held, waiting for confirmation — you’re not on the waiting list yet.",
    );
  });

  it("companion lines (delete, rename, ordering)", () => {
    expect(DELETE_BODY("Fall planting")).toBe(
      "Delete “Fall planting”? The list goes away for good. Its varieties stay in the directory and in any other list they’re on — and you can save any of them again.",
    );
    expect(DELETE_CANCEL).toBe("Cancel");
    expect(DELETE_COMMIT).toBe("Delete");
    expect(RENAME_SAVE).toBe("Save");
    expect(RENAME_CANCEL).toBe("Cancel");
    expect(ORDERING_LINE).toBe(
      "This list runs ready-first: ready to order, then not ready, then no sellers yet — A–Z within each.",
    );
  });
});
