/**
 * Wishlist pure-lib tests (WL-3 forged returns, WL-5/WL-7 ordering, WL-8
 * name rules): return-intent validation, the C-8 name rules, the duplicate
 * lookup, C-2/C-14 builders, section classification, and the §7.2 group
 * order. No DOM, no network.
 */
import { describe, expect, it } from "vitest";
import {
  SAVE_HASH,
  findDuplicateListName,
  formatPickerCount,
  formatSaveSummary,
  orderDetailItems,
  sectionOf,
  validateListName,
  validateReturnTo,
} from "../../src/components/wishlist/lib";
import { fixtureItem, fixtureListing, fixtureVariety, mixedDetail, terminalItem } from "./wishlist-fixtures";

describe("validateReturnTo (WL-3 forged variants)", () => {
  it("honors a same-site variety path", () => {
    expect(validateReturnTo("/variety/lonely-bloom")).toBe("/variety/lonely-bloom");
  });

  it("honors a same-site lists path", () => {
    expect(validateReturnTo("/account/lists")).toBe("/account/lists");
    expect(validateReturnTo("/account/lists/12")).toBe("/account/lists/12");
  });

  it.each([
    ["empty", ""],
    ["null", null],
    ["external https", "https://evil.example/variety/x"],
    ["external http", "http://evil.example/account"],
    ["protocol-relative", "//evil.example/variety/x"],
    ["single slash then protocol-relative", "/%2Fevil.example"],
    ["encoded separator %2f", "/variety%2flonely-bloom"],
    ["encoded separator %2F", "/variety%2Flonely-bloom"],
    ["encoded backslash %5c", "/variety%5clonely-bloom"],
    ["double-encoded %252f", "/%252Fevil.example"],
    ["backslash", "/variety\\lonely-bloom"],
    ["bare scheme", "javascript:alert(1)"],
    ["newline injection", "/variety/x\nhttps://evil.example"],
    ["overlong", `/${"a".repeat(3000)}`],
  ])("falls back to plain /account for %s", (_label, raw) => {
    expect(validateReturnTo(raw as string | null)).toBeNull();
  });

  it("the save-once hash is a same-document fragment (never a crawlable URL)", () => {
    expect(SAVE_HASH).toBe("#save");
    expect(SAVE_HASH.startsWith("#")).toBe(true);
  });
});

describe("validateListName (WL-8 C-8 rules)", () => {
  it("trims and accepts a plain name", () => {
    expect(validateListName("  Fall planting  ")).toEqual({ ok: true, name: "Fall planting" });
  });

  it("refuses empty / whitespace-only with the C-8 line", () => {
    expect(validateListName("")).toEqual({ ok: false, error: "Enter a name for your list." });
    expect(validateListName("   ")).toEqual({ ok: false, error: "Enter a name for your list." });
  });

  it("accepts exactly 60 characters, refuses 61 with the C-8 line", () => {
    expect(validateListName("a".repeat(60)).ok).toBe(true);
    expect(validateListName("a".repeat(61))).toEqual({ ok: false, error: "List names can be up to 60 characters." });
  });

  it("measures the trimmed name", () => {
    expect(validateListName(`  ${"a".repeat(60)}  `).ok).toBe(true);
  });
});

describe("findDuplicateListName (C-8 duplicate naming)", () => {
  const lists = [
    { id: 1, name: "Fall planting" },
    { id: 2, name: "Spring" },
  ];

  it("finds a case-variant collision and returns the existing name as typed", () => {
    expect(findDuplicateListName(lists, "FALL PLANTING")).toBe("Fall planting");
    expect(findDuplicateListName(lists, "  spring ")).toBe("Spring");
  });

  it("returns null when nothing collides", () => {
    expect(findDuplicateListName(lists, "Summer")).toBeNull();
  });

  it("excludes the list being renamed (Q-5 self-exclusion)", () => {
    expect(findDuplicateListName(lists, "Fall planting", 1)).toBeNull();
    expect(findDuplicateListName(lists, "fall planting", 1)).toBeNull();
    expect(findDuplicateListName(lists, "Fall planting", 2)).toBe("Fall planting");
  });
});

describe("formatSaveSummary / formatPickerCount (C-2 / C-7 count)", () => {
  it("C-2 forms: none, one named, N counted", () => {
    expect(formatSaveSummary([])).toBe("Not saved to a list yet");
    expect(formatSaveSummary(["Fall planting"])).toBe("Saved in Fall planting");
    expect(formatSaveSummary(["Fall planting", "Spring"])).toBe("Saved in 2 lists");
  });

  it("picker count forms", () => {
    expect(formatPickerCount(0)).toBe("0 varieties");
    expect(formatPickerCount(1)).toBe("1 variety");
    expect(formatPickerCount(12)).toBe("12 varieties");
  });
});

describe("sectionOf + orderDetailItems (§7.2 order, terminal last)", () => {
  it("classifies ready / not-ready / no-sellers / terminal", () => {
    const detail = mixedDetail();
    const byName = Object.fromEntries(detail.items.map((i) => [i.variety!.varietyName, i]));
    expect(sectionOf(byName["Ready Rose"]!)).toBe("ready");
    expect(sectionOf(byName["Soldout Skye"]!)).toBe("not-ready");
    // Preorder never counts as ready (§7.2): preorder-only groups in section 2.
    expect(sectionOf(byName["Preorder Plum"]!)).toBe("not-ready");
    expect(sectionOf(byName["Lonely Bloom"]!)).toBe("no-sellers");
    expect(sectionOf(terminalItem("Gone Gorgeous"))).toBe("terminal");
  });

  it("a group with one in-stock listing among sold-out is ready", () => {
    const v = fixtureVariety("mixed-mabel", "Mixed Mabel");
    const item = fixtureItem(v, [
      fixtureListing(v, { availability: "sold_out" }),
      fixtureListing(v, { availability: "in_stock" }),
    ]);
    expect(sectionOf(item)).toBe("ready");
  });

  it("orders sections ready → not-ready → no-sellers, A–Z within, terminal last by snapshot", () => {
    const readyB = (() => {
      const v = fixtureVariety("b-ready", "Beta Ready");
      return fixtureItem(v, [fixtureListing(v, { availability: "in_stock" })]);
    })();
    const readyA = (() => {
      const v = fixtureVariety("a-ready", "Alpha Ready");
      return fixtureItem(v, [fixtureListing(v, { availability: "in_stock" })]);
    })();
    const notReady = (() => {
      const v = fixtureVariety("c-tired", "Charlie Tired");
      return fixtureItem(v, [fixtureListing(v, { availability: "sold_out" })]);
    })();
    const noSellers = (() => {
      const v = fixtureVariety("d-lonely", "Delta Lonely");
      return fixtureItem(v, []);
    })();
    const terminalB = terminalItem("Zulu Gone");
    const terminalA = terminalItem("Yankee Gone");
    const ordered = orderDetailItems([terminalB, noSellers, notReady, readyB, terminalA, readyA]);
    expect(ordered.map((i) => (i.terminal ? i.variety_name : i.variety!.varietyName))).toEqual([
      "Alpha Ready",
      "Beta Ready",
      "Charlie Tired",
      "Delta Lonely",
      "Yankee Gone",
      "Zulu Gone",
    ]);
  });
});
