// @vitest-environment jsdom
/**
 * D-1…D-5 hero DOM suite (crop-map hero §10, vitest + Testing Library).
 *
 * Fixture mapData joins the REAL STATE_FLOWERS table with two crops
 * (sunflower, california-poppy — so KS + CA link and everything else is
 * non-linked) and a synthetic 51-square grid geometry with distinct
 * bboxes. Pointer tests drive the component's coordinate resolver through
 * the bbox fallback (jsdom has no SVG geometry APIs) with a mocked
 * figure rect; one test stubs isPointInStroke/isPointInFill to pin the
 * primary path's precedence. Vike's navigate is mocked per-file.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StateFlowerMap } from "../../src/components/crop/StateFlowerMap";
import {
  buildStateFlowerMapData,
  STATE_FLOWERS,
  type StateFlowerMapData,
  type StateMapGeometry,
} from "../../src/data/state-flowers";

vi.mock("vike/client/router", () => ({ navigate: vi.fn() }));
import { navigate } from "vike/client/router";

const IMAGE =
  "https://images.seeds.hues.flowers/cdn-cgi/image/width=1200,quality=80,format=auto,fit=scale-down/theme/state-flower-map.png";

const INSET_MEMBERS = ["VT", "NH", "MA", "RI", "CT", "NJ", "DE", "MD", "DC"];

function fixtureGeometry(): StateMapGeometry {
  const states: StateMapGeometry["states"] = {};
  STATE_FLOWERS.forEach((r, i) => {
    const cx = 60 + (i % 9) * 100;
    const cy = 60 + Math.floor(i / 9) * 100;
    states[r.code] = {
      d: `M${cx - 20},${cy - 20}L${cx + 20},${cy - 20}L${cx + 20},${cy + 20}L${cx - 20},${cy + 20}Z`,
      cx,
      cy,
      bbox: [cx - 20, cy - 20, 40, 40],
      area: 1600,
      hitW: 2,
      col: Math.min(19, Math.floor(cx / 48)),
      nb: {},
    };
  });
  states["WA"]!.nb = { d: "OR" };
  states["OR"]!.nb = { u: "WA" };
  return {
    viewBox: "0 0 960 600",
    states,
    inset: {
      frame: { x: 748, y: 96, w: 208, h: 308 },
      viewBox: "700 50 126.8 187.8",
      leaders: "M0,0L1,1",
      dots: INSET_MEMBERS.map(() => [1, 1] as [number, number]),
      members: INSET_MEMBERS,
    },
  };
}

const mapData = (): StateFlowerMapData =>
  buildStateFlowerMapData(
    STATE_FLOWERS,
    [
      { slug: "sunflower", commonName: "Sunflower" },
      { slug: "california-poppy", commonName: "California Poppy" },
    ],
    fixtureGeometry(),
    IMAGE,
  );

/** The ONE semantic control for a code (inset instance for the nine, main otherwise). */
const controlOf = (container: HTMLElement, code: string): Element => {
  const found = container.querySelectorAll(`[data-code="${code}"][aria-label]`);
  expect(found, `exactly one semantic control for ${code}`).toHaveLength(1);
  return found[0]!;
};

const visibleCaption = (container: HTMLElement): HTMLElement => {
  const layer = container.querySelector(".sfm-caplayer:not(.sfm-caplayer-hidden)");
  expect(layer, "one visible caption layer").not.toBeNull();
  return layer as HTMLElement;
};

/** Client coords for a state's centroid under the mocked 358px-wide figure rect. */
const clientOf = (map: StateFlowerMapData, code: string): { x: number; y: number } => {
  const entry = map.entries.find((e) => e.code === code)!;
  return { x: (entry.geo.cx / 960) * 358, y: (entry.geo.cy / 600) * 223.75 };
};

const mockFigureRect = (container: HTMLElement): void => {
  const svg = container.querySelector("svg.sfm-map") as unknown as SVGSVGElement;
  vi.spyOn(svg, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    width: 358,
    height: 223.75,
    top: 0,
    left: 0,
    right: 358,
    bottom: 223.75,
    toJSON: () => {},
  });
};

const pointerAt = (map: StateFlowerMapData, code: string, type: string, pointerType: string): void => {
  const { x, y } = clientOf(map, code);
  const svg = document.querySelector("svg.sfm-map")!;
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerType,
  });
  act(() => {
    svg.dispatchEvent(event);
  });
};

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * Pointer events the way the browser delivers them on this map: every
 * layer is pointer-events:none except the paper background, so the target
 * is always the paper rect and the component resolves the state from
 * coordinates. (Dispatching pointerover directly on state elements is why
 * the stuck-hover defect shipped — these helpers never do that.)
 */
const paperPointerAt = (
  container: HTMLElement,
  map: StateFlowerMapData,
  code: string,
  type: string,
  pointerType: string,
  extra?: PointerEventInit,
): void => {
  const { x, y } = clientOf(map, code);
  const paper = container.querySelector("rect.sfm-bg")!;
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerType,
    ...extra,
  });
  act(() => {
    paper.dispatchEvent(event);
  });
};

/** Flush the rAF-coalesced hover path (jsdom fires rAF on a ~16ms tick). */
const flushHover = async (): Promise<void> => {
  await act(async () => {
    await sleep(50);
  });
};

const flowerOf = (map: StateFlowerMapData, code: string): string =>
  map.entries.find((e) => e.code === code)!.flower;

/** Real focus + the focus event jsdom omits on programmatic SVG focus. */
const focusEl = (el: Element): void => {
  (el as HTMLElement).focus();
  fireEvent.focus(el);
};

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(navigate).mockClear();
  vi.restoreAllMocks();
  // jsdom has no matchMedia: remove the reduce-test's mock between tests.
  const w = window as unknown as { matchMedia?: unknown };
  if (typeof w.matchMedia === "function") {
    delete w.matchMedia;
  }
  const g = globalThis as unknown as { IntersectionObserver?: unknown };
  if (typeof g.IntersectionObserver === "function" && "mock" in (g.IntersectionObserver as object)) {
    delete g.IntersectionObserver;
  }
});

describe("D-1 floor rendering (server-equivalent, no effects)", () => {
  const floor = (): HTMLElement => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<StateFlowerMap map={mapData()} />);
    return host;
  };

  it("renders 51 named controls: linked anchors without query strings, non-linked buttons", () => {
    const host = floor();
    const controls = host.querySelectorAll("[data-code][aria-label]");
    expect(controls).toHaveLength(51);
    // The single name source is aria-label; no <title> children anywhere.
    expect(host.querySelectorAll(".sfm-hero title")).toHaveLength(0);
    expect(host.querySelector('[data-code="PR"]')).toBeNull();

    const links = host.querySelectorAll('a[data-code][aria-label]');
    expect(links).toHaveLength(2);
    for (const a of links) {
      expect(a.getAttribute("href")).toMatch(/^\/crop\/[a-z0-9-]+$/);
    }
    expect(host.querySelector('a[data-code="KS"]')?.getAttribute("href")).toBe("/crop/sunflower");
    expect(host.querySelector('a[data-code="KS"]')?.getAttribute("aria-label")).toBe(
      "Kansas, Sunflower, view Sunflower crop",
    );

    const buttons = host.querySelectorAll('[data-code][role="button"]');
    expect(buttons).toHaveLength(49);
    for (const b of buttons) {
      expect(b.getAttribute("tabindex")).toBe("-1");
    }
    // Floor: every control rests at tabindex -1 (roving starts on enhancement).
    for (const c of controls) {
      expect(c.getAttribute("tabindex")).toBe("-1");
    }
    // The nine inset members' semantic controls live in the nested SVG.
    const nested = host.querySelectorAll("svg.sfm-map svg [data-code][aria-label]");
    expect(nested).toHaveLength(9);
  });

  it("renders the idle caption, live region, and closed 51-row disclosure", () => {
    const host = floor();
    const q = within(host);
    // Both crossfade layers render the idle content; the visible one carries it.
    const layer = within(visibleCaption(host));
    expect(layer.getByText("STATE FLOWERS")).toBeDefined();
    expect(layer.getByText("Tap or hover a state to meet its flower.")).toBeDefined();
    expect(host.querySelector(".sfm-capaction a")).toBeNull();
    // Swatch slot present but empty at idle.
    expect(host.querySelectorAll(".sfm-swatch")).toHaveLength(2);
    expect(host.querySelector(".sfm-swatch[data-filled]")).toBeNull();

    const live = host.querySelector(".sfm-live");
    expect(live?.getAttribute("aria-live")).toBe("polite");
    expect(live?.textContent).toBe("");

    const details = host.querySelector("details.sfm-az");
    expect(details?.hasAttribute("open")).toBe(false);
    expect(q.getByText("All state flowers, A–Z")).toBeDefined();
    const rows = host.querySelectorAll("details.sfm-az li");
    expect(rows).toHaveLength(51);
    expect(host.querySelectorAll("details.sfm-az li a")).toHaveLength(2);
    expect(host.querySelectorAll("details.sfm-az li button")).toHaveLength(49);
    expect(q.getByRole("link", { name: "Kansas — Sunflower" }).getAttribute("href")).toBe("/crop/sunflower");
    expect(
      q.getByRole("button", { name: "Washington — Coast rhododendron" }).getAttribute("type"),
    ).toBe("button");
  });

  it("carries zero digits-as-counts in hero text", () => {
    const host = floor();
    expect(host.querySelector(".sfm-hero")!.textContent).not.toMatch(/\d/);
  });

  it("labels the map group and keeps artwork out of the tree", () => {
    const host = floor();
    const svg = host.querySelector("svg.sfm-map")!;
    expect(svg.getAttribute("role")).toBe("group");
    expect(svg.getAttribute("aria-label")).toBe("Map of the United States — select a state to see its state flower");
    expect(svg.getAttribute("width")).not.toBeNull();
    expect(svg.getAttribute("height")).not.toBeNull();
    for (const art of host.querySelectorAll(".sfm-art")) {
      expect(art.getAttribute("aria-hidden")).toBe("true");
    }
  });
});

describe("D-2 roving tabindex + keyboard map", () => {
  it("starts roving at Washington: exactly one tabindex=0", () => {
    const ui = render(<StateFlowerMap map={mapData()} />);
    const zeroed = ui.container.querySelectorAll('[data-code][tabindex="0"]');
    expect(zeroed).toHaveLength(1);
    expect(zeroed[0]!.getAttribute("data-code")).toBe("WA");
    expect(ui.container.querySelectorAll("[data-code][tabindex]")).toHaveLength(51);
  });

  it("moves focus+selection along arrows, never wraps, Home/End jump", () => {
    const ui = render(<StateFlowerMap map={mapData()} />);
    const wa = controlOf(ui.container, "WA") as HTMLElement;
    focusEl(wa);
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("WA");

    fireEvent.keyDown(wa, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("data-code")).toBe("OR");
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("OR");
    expect(within(visibleCaption(ui.container)).getByText("Oregon grape")).toBeDefined();

    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
    expect(document.activeElement?.getAttribute("data-code")).toBe("WA");

    // Left in Washington is a no-op (no l neighbor, no wrap).
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(document.activeElement?.getAttribute("data-code")).toBe("WA");

    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(document.activeElement?.getAttribute("data-code")).toBe("AL");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement?.getAttribute("data-code")).toBe("WY");
  });

  it("cycles type-ahead within the letter set (n: NH → NJ → NM → NY)", () => {
    const ui = render(<StateFlowerMap map={mapData()} />);
    focusEl(controlOf(ui.container, "NV"));
    for (const code of ["NH", "NJ", "NM", "NY"]) {
      fireEvent.keyDown(document.activeElement!, { key: "n" });
      expect(document.activeElement?.getAttribute("data-code")).toBe(code);
    }
    // Continues cycling past the New-states into the Carolinas/Dakotas set.
    fireEvent.keyDown(document.activeElement!, { key: "n" });
    expect(document.activeElement?.getAttribute("data-code")).toBe("NC");
  });

  it("clears on Escape: idle caption, no selection, focus stays", () => {
    const ui = render(<StateFlowerMap map={mapData()} />);
    focusEl(controlOf(ui.container, "TX"));
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("TX");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBeNull();
    expect(within(visibleCaption(ui.container)).getByText("Tap or hover a state to meet its flower.")).toBeDefined();
    expect(document.activeElement?.getAttribute("data-code")).toBe("TX");
  });
});

describe("D-3 tap model", () => {
  it("touch: first tap selects without navigating, second tap on linked navigates", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    pointerAt(map, "KS", "pointerdown", "touch");
    pointerAt(map, "KS", "click", "touch");
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("KS");
    expect(within(visibleCaption(ui.container)).getByText("Sunflower")).toBeDefined();
    expect(navigate).not.toHaveBeenCalled();

    pointerAt(map, "KS", "pointerdown", "touch");
    pointerAt(map, "KS", "click", "touch");
    expect(ui.container.querySelector(".sfm-figure")!.hasAttribute("data-departing")).toBe(true);
    await act(async () => {
      await sleep(80);
    });
    expect(navigate).toHaveBeenCalledWith("/crop/sunflower");
  });

  it("mouse: click on an unselected linked state selects + activates in one gesture", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    pointerAt(map, "CA", "pointerdown", "mouse");
    pointerAt(map, "CA", "click", "mouse");
    await act(async () => {
      await sleep(80);
    });
    expect(navigate).toHaveBeenCalledWith("/crop/california-poppy");
  });

  it("touch on a selected non-linked state deselects to idle", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    pointerAt(map, "WA", "pointerdown", "touch");
    pointerAt(map, "WA", "click", "touch");
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("WA");
    pointerAt(map, "WA", "pointerdown", "touch");
    pointerAt(map, "WA", "click", "touch");
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("caption action link navigates immediately", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    pointerAt(map, "KS", "pointerover", "mouse");
    const action = within(visibleCaption(ui.container)).getByRole("link", { name: "View the Sunflower crop →" });
    expect(action.getAttribute("href")).toBe("/crop/sunflower");
    fireEvent.click(action);
    await act(async () => {
      await sleep(80);
    });
    expect(navigate).toHaveBeenCalledWith("/crop/sunflower");
  });

  it("prefers real geometry APIs when present (fill wins over the bbox fallback)", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    // Stub the primary path: only Oregon's hit geometry contains the point.
    for (const hit of ui.container.querySelectorAll(".sfm-hit")) {
      const code = hit.closest("[data-code]")!.getAttribute("data-code");
      (hit as unknown as { isPointInStroke: () => boolean }).isPointInStroke = () => code === "OR";
      (hit as unknown as { isPointInFill: () => boolean }).isPointInFill = () => false;
    }
    for (const def of ui.container.querySelectorAll('defs path[id^="sfm-p-"]')) {
      (def as unknown as { isPointInFill: () => boolean }).isPointInFill = () => false;
    }
    // Aim at Washington's bbox: the stubbed geometry must win over coordinates.
    pointerAt(map, "WA", "pointerover", "mouse");
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("OR");
  });
});

describe("D-4 caption sync + live region", () => {
  const captionTriple = (container: HTMLElement): [string | null, string, string] => {
    const layer = visibleCaption(container);
    return [
      layer.querySelector(".sfm-eyebrow")?.textContent ?? null,
      within(layer).getByText(/./, { selector: ".sfm-capmain" }).textContent ?? "",
      layer.querySelector(".sfm-capaction")?.textContent ?? "",
    ];
  };

  it("selecting via map and via list row produces identical caption content", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    pointerAt(map, "WA", "pointerdown", "touch");
    pointerAt(map, "WA", "click", "touch");
    const viaMap = captionTriple(ui.container);

    fireEvent.click(screen.getByRole("button", { name: "Washington — Coast rhododendron" }));
    expect(captionTriple(ui.container)).toEqual(viaMap);
    expect(viaMap[0]).toBe("WASHINGTON");
  });

  it("fires the polite live region exactly once on non-linked activation — never on hover/focus", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    const live = ui.container.querySelector(".sfm-live")!;

    // Hover and focus moves never touch the live region.
    pointerAt(map, "CA", "pointerover", "mouse");
    expect(live.textContent).toBe("");
    focusEl(controlOf(ui.container, "TX"));
    expect(live.textContent).toBe("");

    // Non-linked Enter activation speaks main + action exactly.
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    expect(live.textContent).toBe("Bluebonnet Not grown as a seed crop in this directory.");

    // A linked activation never writes the live region.
    focusEl(controlOf(ui.container, "KS"));
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    expect(live.textContent).toBe("Bluebonnet Not grown as a seed crop in this directory.");
  });
});

describe("D-5 reduced-motion + entrance + restore guards", () => {
  const reduceMatchMedia = (): void => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn().mockReturnValue({ matches: true, media: "(prefers-reduced-motion: reduce)" }),
    });
  };

  it("never arms the entrance under prefers-reduced-motion", () => {
    reduceMatchMedia();
    vi.spyOn(performance, "now").mockReturnValue(100);
    const ui = render(<StateFlowerMap map={mapData()} />);
    expect(ui.container.querySelector(".sfm-figure")!.hasAttribute("data-enter")).toBe(false);
  });

  it("consumes the restore key: restores selection, skips the entrance", () => {
    sessionStorage.setItem("sfm-restore", JSON.stringify({ code: "TX" }));
    const ui = render(<StateFlowerMap map={mapData()} />);
    expect(sessionStorage.getItem("sfm-restore")).toBeNull();
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("TX");
    expect(within(visibleCaption(ui.container)).getByText("Bluebonnet")).toBeDefined();
    expect(ui.container.querySelector(".sfm-figure")!.hasAttribute("data-enter")).toBe(false);
  });

  it("arms the entrance only with motion allowed, no restore, and an observer", () => {
    vi.spyOn(performance, "now").mockReturnValue(100);
    const callbacks: IntersectionObserverCallback[] = [];
    const observe = vi.fn();
    const disconnect = vi.fn();
    window.IntersectionObserver = vi.fn().mockImplementation(function (cb: IntersectionObserverCallback) {
      callbacks.push(cb);
      return { observe, disconnect };
    }) as unknown as typeof IntersectionObserver;
    const ui = render(<StateFlowerMap map={mapData()} />);
    const figure = ui.container.querySelector(".sfm-figure")!;
    expect(figure.getAttribute("data-enter")).toBe("armed");
    act(() => {
      callbacks[0]!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(figure.getAttribute("data-enter")).toBe("run");
    expect(disconnect).toHaveBeenCalled();
  });
});

describe("R-1 pressed lands on pointerdown (F-1)", () => {
  it("pointerdown on a linked state shows pressed synchronously, before any click", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    paperPointerAt(ui.container, map, "KS", "pointerdown", "mouse");
    expect(controlOf(ui.container, "KS").getAttribute("data-pressed")).toBe("1");
    expect(navigate).not.toHaveBeenCalled();
    expect(ui.container.querySelector(".sfm-figure")!.hasAttribute("data-departing")).toBe(false);
  });

  it("pointerdown on a non-linked state shows pressed too (every pointer type)", () => {
    for (const pointerType of ["mouse", "pen", "touch"]) {
      const map = mapData();
      const ui = render(<StateFlowerMap map={map} />);
      mockFigureRect(ui.container);
      paperPointerAt(ui.container, map, "TX", "pointerdown", pointerType);
      expect(controlOf(ui.container, "TX").getAttribute("data-pressed")).toBe("1");
      ui.unmount();
    }
  });

  it("pointerup clears pressed", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    paperPointerAt(ui.container, map, "CA", "pointerdown", "mouse");
    expect(controlOf(ui.container, "CA").getAttribute("data-pressed")).toBe("1");
    paperPointerAt(ui.container, map, "CA", "pointerup", "mouse");
    expect(ui.container.querySelector("[data-pressed]")).toBeNull();
  });

  it("pointercancel and leaving the figure clear pressed", () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    paperPointerAt(ui.container, map, "CA", "pointerdown", "mouse");
    expect(controlOf(ui.container, "CA").getAttribute("data-pressed")).toBe("1");
    paperPointerAt(ui.container, map, "CA", "pointercancel", "mouse");
    expect(ui.container.querySelector("[data-pressed]")).toBeNull();

    paperPointerAt(ui.container, map, "CA", "pointerdown", "mouse");
    expect(controlOf(ui.container, "CA").getAttribute("data-pressed")).toBe("1");
    paperPointerAt(ui.container, map, "CA", "pointerout", "mouse", { relatedTarget: document.body });
    expect(ui.container.querySelector("[data-pressed]")).toBeNull();
  });
});

describe("R-2 hover tracks the pointer across states (F-2)", () => {
  it("pointermove from state A to state B moves selection and caption to B", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    paperPointerAt(ui.container, map, "CA", "pointermove", "mouse");
    await flushHover();
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("CA");
    expect(within(visibleCaption(ui.container)).getByText(flowerOf(map, "CA"))).toBeDefined();

    paperPointerAt(ui.container, map, "TX", "pointermove", "mouse");
    await flushHover();
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("TX");
    expect(within(visibleCaption(ui.container)).getByText(flowerOf(map, "TX"))).toBeDefined();
  });

  it("a fast A→B→C sweep ends with exactly the final state selected", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    // Back-to-back moves within one frame: the coalesced path resolves once, latest-wins.
    paperPointerAt(ui.container, map, "CA", "pointermove", "mouse");
    paperPointerAt(ui.container, map, "TX", "pointermove", "mouse");
    paperPointerAt(ui.container, map, "NE", "pointermove", "mouse");
    await flushHover();
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("NE");
    const selected = ui.container.querySelectorAll('[data-sel="1"]');
    expect(selected).toHaveLength(1);
    expect(selected[0]!.getAttribute("data-code")).toBe("NE");
    expect(within(visibleCaption(ui.container)).getByText(flowerOf(map, "NE"))).toBeDefined();
  });

  it("pointermove with keyboard focus inside the map does not steal the focused selection", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    focusEl(controlOf(ui.container, "TX"));
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("TX");
    paperPointerAt(ui.container, map, "CA", "pointermove", "mouse");
    await flushHover();
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBe("TX");
    expect(within(visibleCaption(ui.container)).getByText(flowerOf(map, "TX"))).toBeDefined();
    expect(ui.container.querySelector("[data-hover]")).toBeNull();
  });

  it("touch pointermove never creates hover selection", async () => {
    const map = mapData();
    const ui = render(<StateFlowerMap map={map} />);
    mockFigureRect(ui.container);
    paperPointerAt(ui.container, map, "CA", "pointermove", "touch");
    await flushHover();
    expect(ui.container.querySelector(".sfm-figure")!.getAttribute("data-selected")).toBeNull();
  });
});
