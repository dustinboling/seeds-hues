// @vitest-environment jsdom
/**
 * Crop A–Z DOM tests (acceptance 4): the hydrated selector (in-place
 * re-sort, one history entry, focus + live-region behavior, no-op re-tap,
 * Back/Forward restore), native letter links (never intercepted), and the
 * scrollspy (mocked IntersectionObserver — no house pattern exists, so this
 * file owns the mock) with its strip auto-scroll guards.
 *
 * Mechanics: CropIndex takes props (no Vike context); history moves are
 * real pushState calls spied on, and Back/Forward arrive as pushState +
 * a synchronous PopStateEvent (jsdom fires real back() pops async).
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CropIndex } from "../../src/components/crop/CropIndex";
import { azFixtureCrops } from "../unit/crop-index-fixtures";

/** Minimal controllable IntersectionObserver stand-in (this file's mock). */
class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
  elements = new Set<Element>();

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    MockIntersectionObserver.instances.push(this);
  }

  observe = (el: Element): void => {
    this.elements.add(el);
  };

  unobserve = (el: Element): void => {
    this.elements.delete(el);
  };

  disconnect = (): void => {
    this.elements.clear();
  };

  fire = (entries: Partial<IntersectionObserverEntry>[]): void => {
    this.callback(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  };
}

const installObserverMock = (): void => {
  MockIntersectionObserver.instances = [];
  window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
};

const uninstallObserverMock = (): void => {
  delete (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver;
  MockIntersectionObserver.instances = [];
};

/** Live heading geometry the scrollspy reads (entries alone are stale after jumps). */
const mockHeadingTops = (tops: Record<string, number>): void => {
  for (const heading of document.querySelectorAll("h2.crop-letter-heading")) {
    const id = heading.id;
    const top = tops[id] ?? 1000;
    vi.spyOn(heading, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
  }
};

const barNav = (): HTMLElement => screen.getByRole("navigation", { name: "Browse crops by letter" });

const barKeys = (): Element[] => [...barNav().querySelector(".az-scroll")!.children];

const strip = (): HTMLElement => barNav().querySelector(".az-scroll") as HTMLElement;

const itemListNames = (): string[] => {
  const blocks = [...document.querySelectorAll('script[type="application/ld+json"]')];
  const lists = blocks
    .map((b) => JSON.parse(b.textContent ?? "{}") as { "@type"?: string; itemListElement?: { name?: string }[] })
    .filter((b) => b["@type"] === "ItemList");
  expect(lists).toHaveLength(1);
  return lists[0]!.itemListElement!.map((it) => it.name ?? "");
};

let pushState!: ReturnType<typeof vi.spyOn>;
let scrollTo!: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  uninstallObserverMock();
  window.history.replaceState(null, "", "/");
  pushState = vi.spyOn(window.history, "pushState");
  scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  uninstallObserverMock();
});

describe("Common-mode resting render", () => {
  it("renders count, selector, bar, groups, and h3 cards with no indicator", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    // Count line: persistent live region, Common text.
    const count = screen.getByText("16 crops in the directory, alphabetical by common name.");
    expect(count.getAttribute("aria-live")).toBe("polite");
    expect(count.getAttribute("aria-atomic")).toBe("true");
    // Selector: visible label + group + links, Common active.
    expect(screen.getByText("Alphabetize by")).toBeDefined();
    expect(screen.getByRole("group", { name: "Alphabetize crops by" })).toBeDefined();
    const commonPill = screen.getByRole("link", { name: "Common name" });
    const latinPill = screen.getByRole("link", { name: "Latin name" });
    expect(commonPill.getAttribute("href")).toBe("/crop");
    expect(latinPill.getAttribute("href")).toBe("/crop?sort=latin");
    expect(commonPill.getAttribute("aria-current")).toBe("true");
    expect(latinPill.getAttribute("aria-current")).toBeNull();
    // Pills opt out of Vike interception (the single in-place commit path owns them).
    expect(commonPill.getAttribute("data-vike")).toBe("false");
    expect(latinPill.getAttribute("data-vike")).toBe("false");
    // One bar, 26 keys: live letters are links, empty letters are spans.
    const keys = barKeys();
    expect(keys.map((k) => k.textContent?.replace(", no crops", ""))).toEqual("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""));
    expect(barNav().querySelectorAll("a[href^='#crop-letter-']")).toHaveLength(9);
    const empty = barNav().querySelectorAll("span.az-key-empty");
    expect(empty).toHaveLength(17);
    for (const span of empty) {
      expect(span.getAttribute("role")).toBeNull();
      expect(span.getAttribute("tabindex")).toBeNull();
      expect(span.getAttribute("aria-disabled")).toBeNull();
      expect(span.textContent).toMatch(/, no crops$/);
    }
    // No indicator anywhere before scrolling (no-JS floor included).
    expect(barNav().querySelector("[aria-current]")).toBeNull();
    // Grouped sections with tabindex headings and exact counts.
    expect(screen.getByRole("heading", { name: "C 6 crops" }).tagName).toBe("H2");
    expect(screen.getByRole("heading", { name: "E 1 crop" }).tagName).toBe("H2");
    const headings = document.querySelectorAll("h2.crop-letter-heading");
    expect(headings).toHaveLength(9);
    for (const h of headings) {
      expect(h.getAttribute("tabindex")).toBe("-1");
      expect(h.id).toMatch(/^crop-letter-[a-z]$/);
    }
    const sections = document.querySelectorAll("section.crop-group");
    expect(sections).toHaveLength(9);
    for (const section of sections) {
      const labelledby = section.getAttribute("aria-labelledby");
      expect(labelledby).not.toBeNull();
      expect(document.getElementById(labelledby!)?.tagName).toBe("H2");
    }
    // Cards demoted to h3 (the ONLY h2s are the letter headings).
    expect(document.querySelectorAll("h2")).toHaveLength(9);
    expect(document.querySelectorAll(".crop-card h3")).toHaveLength(16);
    // Common card shape is today's: name link, Latin line, variety count.
    const sunflower = screen.getByRole("link", { name: "Sunflower" });
    expect(sunflower.getAttribute("href")).toBe("/crop/sunflower");
    const card = sunflower.closest("li")!;
    expect(card.querySelector(".crop-card-latin")?.textContent).toBe("Helianthus annuus");
    expect(card.querySelector(".crop-card-common")).toBeNull();
    // No Latin note in Common mode.
    expect(document.querySelector(".crop-latin-note")).toBeNull();
  });

  it("keeps a single bar instance whose parent wraps only bar + groups", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    expect(document.querySelectorAll(".az-sticky")).toHaveLength(1);
    expect(screen.queryAllByRole("navigation", { name: "Browse crops by letter" })).toHaveLength(1);
    const wrap = barNav().parentElement!.parentElement!;
    expect(wrap.children[0]!.classList.contains("az-sticky")).toBe(true);
    const rest = [...wrap.children].slice(1);
    expect(rest.length).toBeGreaterThan(0);
    for (const child of rest) expect(child.tagName).toBe("SECTION");
  });

  it("renders the empty state with no selector, bar, or groups", () => {
    render(<CropIndex crops={[]} total={0} initialSort="common" />);
    expect(screen.getByText("0 crops in the directory, alphabetical by common name.")).toBeDefined();
    expect(screen.getByText("No crops match.")).toBeDefined();
    expect(screen.queryByRole("navigation", { name: "Browse crops by letter" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Alphabetize crops by" })).toBeNull();
    expect(document.querySelectorAll("section.crop-group")).toHaveLength(0);
  });
});

describe("pill tap (JS enhancement)", () => {
  it("re-sorts in place: one entry, focus kept, count flips, scroll resets", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const countBefore = screen.getByText(/alphabetical by common name\./);
    const latinPill = screen.getByRole("link", { name: "Latin name" });
    (latinPill as HTMLElement).focus();
    strip().scrollLeft = 120;

    fireEvent.click(latinPill);

    // Exactly one history entry, to the Latin URL (same document, no load).
    expect(pushState).toHaveBeenCalledTimes(1);
    expect(pushState.mock.calls[0]?.[2]).toBe("/crop?sort=latin");
    expect(window.location.pathname + window.location.search).toBe("/crop?sort=latin");
    // Focus stays on the activated pill (same node, still focused).
    expect(document.activeElement).toBe(latinPill);
    // The count line is the announcement: same node, flipped text, exactly once.
    expect(countBefore.isConnected).toBe(true);
    expect(countBefore.textContent).toBe("16 crops in the directory, alphabetical by Latin name.");
    // Scroll reset: window to top, strip to start.
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(strip().scrollLeft).toBe(0);
    // Pill states flipped; the re-sorted list painted in the same interaction.
    expect(screen.getByRole("link", { name: "Common name" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("link", { name: "Latin name" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("heading", { name: "A 2 crops" })).toBeDefined();
    expect(screen.getByText("6 crops have no Latin name recorded — they are filed by their common name.")).toBeDefined();
    // Bar re-keyed: A live in Latin, P now empty.
    expect(barNav().querySelector("a[href='#crop-letter-a']")).not.toBeNull();
    expect(barNav().querySelector("a[href='#crop-letter-p']")).toBeNull();
    expect(barNav().querySelector("span.az-key-empty")?.textContent).toContain("no crops");
  });

  it("swaps card name lines in Latin mode (fallbacks keep common, no secondary)", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    fireEvent.click(screen.getByRole("link", { name: "Latin name" }));
    // Latin-named card: Latin heading (italic slot) + roman common secondary, same destination.
    const latinHeading = screen.getByRole("link", { name: "Antirrhinum majus" });
    expect(latinHeading.getAttribute("href")).toBe("/crop/snapdragon");
    expect(latinHeading.closest("h3")?.className).toContain("crop-card-latin-heading");
    expect(latinHeading.closest("li")?.querySelector(".crop-card-common")?.textContent).toBe("Snapdragon");
    expect(latinHeading.closest("li")?.querySelector(".crop-card-latin")).toBeNull();
    // Fallback card: common heading, no secondary line at all.
    const fallbackHeading = screen.getByRole("link", { name: "Candytuft" });
    expect(fallbackHeading.closest("h3")?.className).not.toContain("crop-card-latin-heading");
    expect(fallbackHeading.closest("li")?.querySelector(".crop-card-common")).toBeNull();
    expect(fallbackHeading.closest("li")?.querySelector(".crop-card-latin")).toBeNull();
    // Slash-form common name renders in prose in the secondary slot.
    const cornflowerLatin = screen.getByRole("link", { name: "Centaurea cyanus" });
    expect(cornflowerLatin.closest("li")?.querySelector(".crop-card-common")?.textContent).toBe(
      "Cornflower (Bachelor's Buttons)",
    );
  });

  it("lets modified clicks fall through natively (no interception, no entry)", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const latinPill = screen.getByRole("link", { name: "Latin name" });
    fireEvent.click(latinPill, { ctrlKey: true });
    fireEvent.click(latinPill, { metaKey: true });
    fireEvent.click(latinPill, { button: 1 });
    expect(pushState).not.toHaveBeenCalled();
    expect(screen.getByText("16 crops in the directory, alphabetical by common name.")).toBeDefined();
  });

  it("treats re-tapping the active pill as a complete no-op", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const latinPill = screen.getByRole("link", { name: "Latin name" });
    (latinPill as HTMLElement).focus();
    fireEvent.click(latinPill);
    expect(pushState).toHaveBeenCalledTimes(1);
    pushState.mockClear();
    scrollTo.mockClear();
    const countText = screen.getByText(/alphabetical by Latin name\./).textContent;

    fireEvent.click(screen.getByRole("link", { name: "Latin name" }));

    expect(pushState).not.toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.getByText(/alphabetical by Latin name\./).textContent).toBe(countText);
    expect(document.activeElement).toBe(latinPill);
  });

  it("restores the prior mode in place on Back/Forward with scroll reset", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    fireEvent.click(screen.getByRole("link", { name: "Latin name" }));
    expect(window.location.search).toBe("?sort=latin");
    scrollTo.mockClear();
    strip().scrollLeft = 90;

    // Back to /crop: Common mode restored in place, no reload.
    act(() => {
      window.history.pushState({}, "", "/crop");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByText("16 crops in the directory, alphabetical by common name.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Common name" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("heading", { name: "P 1 crop" })).toBeDefined();
    expect(document.querySelector(".crop-latin-note")).toBeNull();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(strip().scrollLeft).toBe(0);

    // Forward to ?sort=latin: Latin mode restored the same way.
    scrollTo.mockClear();
    act(() => {
      window.history.pushState({}, "", "/crop?sort=latin");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByText("16 crops in the directory, alphabetical by Latin name.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Latin name" }).getAttribute("aria-current")).toBe("true");
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("ignores popstates that keep the mode (fragment moves never reset scroll)", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    scrollTo.mockClear();
    act(() => {
      window.history.pushState({}, "", "/crop#crop-letter-c");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.getByText("16 crops in the directory, alphabetical by common name.")).toBeDefined();
  });

  it("adopts a new server sort wholesale (Vike navigation into the page)", () => {
    const crops = azFixtureCrops();
    const ui = render(<CropIndex crops={crops} total={16} initialSort="common" />);
    strip().scrollLeft = 140;
    ui.rerender(<CropIndex crops={crops} total={16} initialSort="latin" />);
    expect(screen.getByText("16 crops in the directory, alphabetical by Latin name.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Latin name" }).getAttribute("aria-current")).toBe("true");
    expect(strip().scrollLeft).toBe(0);
    // And back: a Vike navigation home adopts Common again.
    ui.rerender(<CropIndex crops={crops} total={16} initialSort="common" />);
    expect(screen.getByText("16 crops in the directory, alphabetical by common name.")).toBeDefined();
  });

  it("follows the rendered mode's order and names in JSON-LD", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    expect(itemListNames().slice(0, 3)).toEqual(["Candytuft", "Celosia", "Clarkia"]);
    fireEvent.click(screen.getByRole("link", { name: "Latin name" }));
    expect(itemListNames().slice(0, 3)).toEqual(["Achillea millefolium", "Antirrhinum majus", "Candytuft"]);
    expect(itemListNames()).toHaveLength(16);
  });
});

describe("letter links (native fragment navigation)", () => {
  it("never intercepts letter clicks: no preventDefault, no history, no focus play", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const link = barNav().querySelector("a[href='#crop-letter-c']")!;
    const before = window.location.href;
    const dispatchResult = fireEvent.click(link);
    expect(dispatchResult, "click default not prevented").toBe(true);
    expect(pushState).not.toHaveBeenCalled();
    expect(window.location.href).toBe(before);
    expect(document.activeElement).not.toBe(document.getElementById("crop-letter-c"));
  });

  it("pins the tabindex floor: every live letter targets a focusable heading", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const links = barNav().querySelectorAll("a[href^='#crop-letter-']");
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const target = document.getElementById(link.getAttribute("href")!.slice(1));
      expect(target?.tagName).toBe("H2");
      expect(target?.getAttribute("tabindex")).toBe("-1");
    }
  });

  it("keeps letter links bare (single-letter names, no toolbar pattern)", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    expect(barNav().querySelector("[role='toolbar']")).toBeNull();
    for (const link of barNav().querySelectorAll("a.az-key")) {
      expect(link.getAttribute("aria-label"), "no verbose label").toBeNull();
      expect(link.getAttribute("tabindex"), "own tab stop").toBeNull();
      expect(link.textContent).toMatch(/^[A-Z]$/);
    }
  });
});

describe("scrollspy (mocked IntersectionObserver)", () => {
  it("observes every letter heading with the exact 60px-line options", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    expect(MockIntersectionObserver.instances).toHaveLength(1);
    const io = MockIntersectionObserver.instances[0]!;
    expect(io.options).toEqual({ rootMargin: "-60px 0px -100% 0px", threshold: 0 });
    expect(io.elements.size).toBe(9);
    for (const el of io.elements) {
      expect((el as HTMLElement).tagName).toBe("H2");
    }
  });

  it("marks the jumped letter current and clears above the first section", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const io = MockIntersectionObserver.instances[0]!;
    // At the top: every heading below the line — nothing current, never the first letter.
    mockHeadingTops({});
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("[aria-current]")).toBeNull();
    // The C heading lands exactly on the 60px line: C becomes current immediately.
    mockHeadingTops({ "crop-letter-c": 60 });
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    const current = barNav().querySelector("a[href='#crop-letter-c']")!;
    expect(current.getAttribute("aria-current")).toBe("location");
    expect(barNav().querySelectorAll("[aria-current]")).toHaveLength(1);
    // Scrolled back above the first section: cleared again.
    mockHeadingTops({});
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("[aria-current]")).toBeNull();
  });

  it("keeps the last passed letter current (definition, not just straddling)", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const io = MockIntersectionObserver.instances[0]!;
    // Deep in the list: C–O above the line, P just past it, S–Z below.
    mockHeadingTops({ "crop-letter-c": -800, "crop-letter-e": -600, "crop-letter-l": -400, "crop-letter-o": -200, "crop-letter-p": 10 });
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("a[href='#crop-letter-p']")?.getAttribute("aria-current")).toBe("location");
  });

  it("reads live geometry, not stale entries (jump-UP correctness)", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const io = MockIntersectionObserver.instances[0]!;
    // Entries claim stale above-the-line tops; live rects say only C passed.
    mockHeadingTops({ "crop-letter-c": 60 });
    act(() => {
      io.fire(
        [...io.elements].map((target) => ({
          target,
          boundingClientRect: { top: -500 } as DOMRect,
          isIntersecting: false,
        })),
      );
    });
    expect(barNav().querySelector("a[href='#crop-letter-c']")?.getAttribute("aria-current")).toBe("location");
    expect(barNav().querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("re-evaluates on hash changes (zero-callback jumps stay exact)", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    mockHeadingTops({ "crop-letter-c": 60 });
    act(() => {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(barNav().querySelector("a[href='#crop-letter-c']")?.getAttribute("aria-current")).toBe("location");
  });

  it("re-evaluates on scrollend (same-hash re-taps land without callbacks)", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    // A re-tap that fires nothing: the settled scroll still re-evaluates.
    mockHeadingTops({ "crop-letter-v": 60 });
    act(() => {
      window.dispatchEvent(new Event("scrollend"));
    });
    expect(barNav().querySelector("a[href='#crop-letter-v']")?.getAttribute("aria-current")).toBe("location");
  });

  it("counts landings within half a pixel past the line as on it", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const io = MockIntersectionObserver.instances[0]!;
    // S lands at 60.4 (measured overshoot scatter): S is current.
    mockHeadingTops({ "crop-letter-p": -100, "crop-letter-s": 60.4 });
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("a[href='#crop-letter-s']")?.getAttribute("aria-current")).toBe("location");
    // Past the rounding window (60.6): the last truly-past letter wins.
    mockHeadingTops({ "crop-letter-p": -100, "crop-letter-s": 60.6 });
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("a[href='#crop-letter-p']")?.getAttribute("aria-current")).toBe("location");
  });

  it("disconnects, re-observes, and clears current on a mode switch", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const first = MockIntersectionObserver.instances[0]!;
    mockHeadingTops({ "crop-letter-c": 60 });
    act(() => {
      first.fire([...first.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("[aria-current]")).not.toBeNull();

    fireEvent.click(screen.getByRole("link", { name: "Latin name" }));

    expect(first.elements.size, "disconnected").toBe(0);
    expect(MockIntersectionObserver.instances).toHaveLength(2);
    const second = MockIntersectionObserver.instances[1]!;
    expect(second.elements.size).toBe(9);
    expect(barNav().querySelector("[aria-current]"), "cleared at the reset top").toBeNull();
    // The re-observed headings are the identically IDed Latin set (A now, P gone).
    const ids = [...second.elements].map((el) => (el as HTMLElement).id);
    expect(ids).toContain("crop-letter-a");
    expect(ids).not.toContain("crop-letter-p");
    // …and they drive the indicator from the reset position.
    mockHeadingTops({ "crop-letter-a": 60 });
    act(() => {
      second.fire([...second.elements].map((target) => ({ target })));
    });
    expect(barNav().querySelector("a[href='#crop-letter-a']")?.getAttribute("aria-current")).toBe("location");
  });

  it("fails silent without IntersectionObserver (no indicator, no fallback)", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    expect(typeof window.IntersectionObserver).toBe("undefined");
    fireEvent.click(screen.getByRole("link", { name: "Latin name" }));
    act(() => {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(barNav().querySelector("[aria-current]")).toBeNull();
    expect(screen.getByText("16 crops in the directory, alphabetical by Latin name.")).toBeDefined();
  });
});

describe("strip auto-scroll", () => {
  const layoutStrip = (scrollLeft: number, clientWidth: number, keys: Record<string, number>): void => {
    const bar = strip();
    Object.defineProperty(bar, "scrollLeft", { value: scrollLeft, writable: true, configurable: true });
    Object.defineProperty(bar, "clientWidth", { value: clientWidth, configurable: true });
    for (const link of bar.querySelectorAll("a.az-key")) {
      const href = link.getAttribute("href")!;
      Object.defineProperty(link, "offsetLeft", { value: keys[href] ?? 0, configurable: true });
      Object.defineProperty(link, "offsetWidth", { value: 44, configurable: true });
    }
  };

  it("scrolls an offscreen current key fully into view with an 8px inset", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    // Z key at 1100 in a 300-wide strip scrolled to 0: right-hidden.
    layoutStrip(0, 300, { "#crop-letter-z": 1100 });
    mockHeadingTops({ "crop-letter-z": 60 });
    const io = MockIntersectionObserver.instances[0]!;
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(strip().scrollLeft).toBe(1100 + 44 - 300 + 8);
  });

  it("scrolls left-hidden keys with the same inset and leaves visible keys alone", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    const io = MockIntersectionObserver.instances[0]!;
    // C key at 100, strip scrolled to 500: left-hidden.
    layoutStrip(500, 300, { "#crop-letter-c": 100 });
    mockHeadingTops({ "crop-letter-c": 60 });
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(strip().scrollLeft).toBe(100 - 8);
    // E key fully visible (520–564 in 512–812): no touch.
    layoutStrip(512, 300, { "#crop-letter-e": 520 });
    mockHeadingTops({ "crop-letter-e": 60 });
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(strip().scrollLeft).toBe(512);
  });

  it("does nothing while the pointer is down on the strip", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    layoutStrip(0, 300, { "#crop-letter-z": 1100 });
    fireEvent.pointerDown(strip());
    mockHeadingTops({ "crop-letter-z": 60 });
    const io = MockIntersectionObserver.instances[0]!;
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(strip().scrollLeft).toBe(0);
    expect(barNav().querySelector("a[href='#crop-letter-z']")?.getAttribute("aria-current")).toBe("location");
  });

  it("does nothing in response to a key tap", () => {
    installObserverMock();
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    layoutStrip(0, 300, { "#crop-letter-z": 1100 });
    fireEvent.click(barNav().querySelector("a[href='#crop-letter-z']")!);
    mockHeadingTops({ "crop-letter-z": 60 });
    const io = MockIntersectionObserver.instances[0]!;
    act(() => {
      io.fire([...io.elements].map((target) => ({ target })));
    });
    expect(strip().scrollLeft).toBe(0);
    expect(barNav().querySelector("a[href='#crop-letter-z']")?.getAttribute("aria-current")).toBe("location");
  });
});
