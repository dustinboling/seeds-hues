// @vitest-environment jsdom
/**
 * Shared harness for the section-6 gate tests
 * (tabbar-{plate,hide,clearance,contrast,desktop}.test.tsx).
 *
 * Gate DOM contracts the build must satisfy (MINA-SPEC-painted-tabbar.md
 * governs; the lock is app/src/design-system/tabbar.lock.json):
 *
 * - Hidden state is the nav's inline (or cascade-resolved) `transform` equal
 *   to HIDE_TRANSLATE, and nothing else (AH3: no inert/aria-hidden/
 *   visibility/display/tabindex change). Shown state is an empty/none/zero
 *   transform. A hidden-marker class is tolerated only if the stylesheet maps
 *   it to the same translate; the prohibited five never change.
 * - The scroll drive is the window/document scroll position: helpers stub
 *   window.scrollY + document scrollTop and dispatch scroll on both, so any
 *   natural listener wiring (window or document, direct or rAF-throttled)
 *   observes the drive after one flush.
 * - Clearance follows CLEARANCE_FORMULA with the measured bar height carried
 *   in --tabbar-h (136px fallback keeps no-JS at Bar A). The hide travel is
 *   a literal stylesheet value; every other bar dimension reads a
 *   --comp-tabbar-* token locked in tabbar.lock.json (shifts are all zero,
 *   applied as one `translate` per tab item).
 */
import { readFileSync } from "node:fs";
import { URL as NodeURL, fileURLToPath } from "node:url";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { act } from "react";
import type { PageContext } from "vike/types";
import { VikeReactProviderPageContext } from "vike-react/usePageContext";
import { vi } from "vitest";
import Layout from "../../pages/+Layout.js";

// NodeURL: the jsdom global URL builds objects fileURLToPath rejects.
export const APP_ROOT = fileURLToPath(new NodeURL("../..", import.meta.url));

/** Hide travel: the full measured box plus 40px, hump included (nothing rises above the nav box). */
export const HIDE_TRANSLATE = "translateY(calc(100% + 40px))";

/** Display order: Varieties 2nd, Crops disc 3rd. */
export const TAB_ORDER = ["Home", "Varieties", "Crops", "Sellers", "Search"] as const;

/** Lock tab keys in TAB_ORDER (the shift-token suffix per tab). */
export const TAB_KEYS = ["home", "varieties", "disc", "sellers", "search"] as const;

/** Horizontal seat shifts, in TAB_ORDER: all zero at 78px columns (spec §3.2). */
export const TAB_SHIFT_X = [0, 0, 0, 0, 0] as const;

/** Locked label top: every label's top edge lands here at Bar A. */
export const LABEL_TOP = 112;

/** Locked plate geometry (CSS px): the bar's coordinate system. */
export const PAINT = {
  plateWidth: 390,
  plateHeight: 136,
  panelTop: 47,
  discSize: 74,
  discTop: 22.5,
  medallionSize: 52,
  medallionTop: 56,
  columnWidth: 78,
} as const;

/** Column centres at Bar A (78px columns over the 390px plate). */
export const COLUMN_CENTRES = [39, 117, 195, 273, 351] as const;

/** Bar A plate height; the --tabbar-h fallback so no-JS keeps Bar A. */
export const BAR_A_H = 136;

/** AH1 clearance: measured H + 28px breathing + safe-area, both states. */
export const CLEARANCE_FORMULA = "calc(var(--tabbar-h, 136px) + 28px + env(safe-area-inset-bottom))";

/** Media host for the painted set (main-site pattern: media-hosted, never repo-local). */
export const ART_BASE = "https://media.hues.flowers/seeds/tabbar/v10";

/** The ten painted exports, file names only. */
export const ART_FILES = [
  "tab-plate.webp",
  "crops-disc.webp",
  "tab-home.webp",
  "tab-home-lit.webp",
  "tab-varieties.webp",
  "tab-varieties-lit.webp",
  "tab-sellers.webp",
  "tab-sellers-lit.webp",
  "tab-search.webp",
  "tab-search-lit.webp",
] as const;

/** Locked export canvases (natural sizes, px). */
export const ART_NATURAL: Record<(typeof ART_FILES)[number], readonly [number, number]> = {
  "tab-plate.webp": [1170, 408],
  "crops-disc.webp": [222, 222],
  "tab-home.webp": [96, 96],
  "tab-home-lit.webp": [96, 96],
  "tab-varieties.webp": [96, 96],
  "tab-varieties-lit.webp": [96, 96],
  "tab-sellers.webp": [96, 96],
  "tab-sellers-lit.webp": [96, 96],
  "tab-search.webp": [96, 96],
  "tab-search-lit.webp": [96, 96],
};

export function readAppFile(rel: string): string {
  return readFileSync(`${APP_ROOT}/${rel}`, "utf8");
}

export function shellCss(): string {
  return readAppFile("src/shell.css");
}

export function tokensCss(): string {
  return readAppFile("src/design-system/tokens.css");
}

/** The production shell's real stylesheet order (+Layout). */
const GATE_SHEETS = [
  "src/design-system/tokens.css",
  "src/design-system/fonts.css",
  "src/shell.css",
  "src/templates.css",
] as const;

/** Inject the real shipped stylesheets once per file (cf. footer-wordmark-rendered). */
export function loadGateStyles(): void {
  if (document.querySelector("style[data-gate]")) return;
  for (const rel of GATE_SHEETS) {
    const style = document.createElement("style");
    style.setAttribute("data-gate", rel);
    style.textContent = readAppFile(rel);
    document.head.appendChild(style);
  }
  // jsdom viewport shim: jsdom's fixed 1024px viewport matches the shipped
  // >=768px `.tabbar { display: none }`, which would hide the bar from role
  // queries in every file. Restore the mobile display so the gates observe
  // the bar; the >=768px rule itself is asserted from stylesheet text in
  // tabbar-desktop.test.tsx and never from this shimmed cascade.
  const shim = document.createElement("style");
  shim.setAttribute("data-gate", "jsdom-viewport-shim");
  shim.textContent = ".tabbar{display:block!important}";
  document.head.appendChild(shim);
}

export function renderBar(route = "/", children: ReactNode = <h1>Gate page</h1>) {
  return render(
    <VikeReactProviderPageContext pageContext={{ urlOriginal: route, urlPathname: route } as PageContext}>
      <Layout>{children}</Layout>
    </VikeReactProviderPageContext>,
  );
}

export function primaryNav(): HTMLElement {
  return screen.getByRole("navigation", { name: "Primary" });
}

export function tabLinks(nav: HTMLElement = primaryNav()): HTMLAnchorElement[] {
  return within(nav).getAllByRole("link") as HTMLAnchorElement[];
}

export function stubScrollGeometry(opts: { scrollHeight?: number; clientHeight?: number; innerHeight?: number } = {}): void {
  const doc = document.documentElement;
  const scrollHeight = opts.scrollHeight ?? 4000;
  const clientHeight = opts.clientHeight ?? 800;
  const innerHeight = opts.innerHeight ?? 800;
  Object.defineProperty(doc, "scrollHeight", { configurable: true, get: () => scrollHeight });
  Object.defineProperty(doc, "clientHeight", { configurable: true, get: () => clientHeight });
  Object.defineProperty(window, "innerHeight", { configurable: true, get: () => innerHeight });
}

let currentY = 0;

export function scrolledY(): number {
  return currentY;
}

function stubScrollY(y: number): void {
  currentY = y;
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => currentY });
  Object.defineProperty(window, "pageYOffset", { configurable: true, get: () => currentY });
  document.documentElement.scrollTop = Math.max(0, y);
}

async function flushScroll(): Promise<void> {
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    document.dispatchEvent(new Event("scroll"));
    // Settle rAF-throttled listeners and timer-driven dwell bookkeeping.
    if (vi.isFakeTimers()) vi.advanceTimersByTime(16);
  });
}

/** Drive to an absolute scroll position and settle the hide machinery. */
export async function scrollTo(y: number): Promise<void> {
  stubScrollY(y);
  await flushScroll();
}

/** Drive by a delta from the last driven position and settle. */
export async function scrollBy(dy: number): Promise<void> {
  await scrollTo(currentY + dy);
}

/** Reset the drive origin (fresh page arrival at the top). */
export async function scrollReset(): Promise<void> {
  await scrollTo(0);
}

/** Advance the clock (dwell/focus-grace windows) and settle React. */
export async function advance(ms: number): Promise<void> {
  await act(async () => {
    if (vi.isFakeTimers()) {
      vi.advanceTimersByTime(ms);
    } else {
      await new Promise((resolve) => setTimeout(resolve, ms));
    }
  });
}

/** Stub matchMedia; `matches` answers every prefers-reduced-motion query. */
export function stubMatchMedia(matches: boolean): ReturnType<typeof vi.fn> {
  const mm = vi.fn((query: string) => ({
    matches: query.includes("reduce") ? matches : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn(() => false),
  }));
  Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: mm });
  return mm;
}

const normTranslate = (value: string): string => value.replace(/\s+/g, "");

/** The nav's effective hide transform: inline first, cascade-resolved second. */
export function navTranslate(nav: HTMLElement): string {
  const inline = nav.style.transform;
  // An inline var() reference resolves through the cascade, not the attribute.
  if (inline && !inline.includes("var(")) return inline;
  const computed = getComputedStyle(nav).getPropertyValue("transform");
  if (computed && computed !== "none") return computed;
  return inline;
}

/** Every flat rule block whose selector mentions tabbar (stylesheet text). */
export function tabbarRules(css: string): string[] {
  return [...css.matchAll(/([^{}]*tabbar[^{}]*)\{([^{}]*)\}/g)].map((m) => m[0] ?? "");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The hide travel must resolve to HIDE_TRANSLATE, either as a literal in
 * shell.css or via a custom property the stylesheet references and
 * tokens.css defines. Either spelling satisfies the travel gates.
 */
export function hideTravelResolves(): { ok: boolean; detail: string } {
  const target = normTranslate(HIDE_TRANSLATE);
  if (shellCss().replace(/\s+/g, "").includes(target)) return { ok: true, detail: "literal in shell.css" };
  const ref = shellCss().match(/transform:[^;]*var\((--[\w-]+)\)/);
  const varName = ref?.[1];
  if (varName) {
    const decl = new RegExp(`${escapeRegExp(varName)}\\s*:\\s*([^;]+);`).exec(tokensCss());
    const value = decl?.[1];
    if (value && normTranslate(value) === target) return { ok: true, detail: `shell.css via ${varName}` };
  }
  return { ok: false, detail: "no hide-travel declaration resolves to translateY(calc(100% + 40px))" };
}

const COMMENT_PATTERN = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;

/**
 * Hard-coded obstruction/clearance/zone figures have no place in the hide or
 * clearance path (AH1): the retired PR #139 figures (84/86/88/92 with the
 * 5.75rem old-92, 100/101px zones with 100% travel excluded, 108/116 grown
 * figures) plus the new geometry's worked values (128px Bar A top zone,
 * 140px Bar A clearance with its 8.75rem spelling, 152px Bar A travel).
 * Comments may cite worked values; code may not build on them. The 136px
 * --tabbar-h fallback and the 136 BAR_A_H seed are the sanctioned Bar A
 * figures, so 136 is never banned.
 */
export function hardCodedHideLiterals(sources: string[]): string[] {
  const banned: RegExp[] = [
    /\b84\s*px\b/,
    /\b86\s*px\b/,
    /\b88\s*px\b/,
    /\b92\s*px\b/,
    /\b5\.75\s*rem\b/,
    /\b100\s*px\b/,
    /\b101\s*px\b/,
    /\b108\s*px\b/,
    /\b116\s*px\b/,
    /\b128\s*px\b/,
    /\b140\s*px\b/,
    /\b152\s*px\b/,
    /\b8\.75\s*rem\b/,
    /=\s*84\b/,
    /=\s*92\b/,
    /=\s*108\b/,
    /=\s*128\b/,
    /=\s*140\b/,
    /=\s*152\b/,
  ];
  const hits: string[] = [];
  for (const source of sources) {
    const code = source.replace(COMMENT_PATTERN, "");
    for (const pattern of banned) {
      const hit = code.match(pattern);
      if (hit) hits.push(hit[0]);
    }
  }
  return hits;
}

/** Every `@media (forced-colors: active)` block in a stylesheet (brace-balanced). */
export function forcedColorsBlocks(css: string): string[] {
  const blocks: string[] = [];
  const pattern = /@media\s*\(\s*forced-colors\s*:\s*active\s*\)/g;
  let match = pattern.exec(css);
  while (match) {
    const open = css.indexOf("{", match.index);
    if (open < 0) break;
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") depth += 1;
      else if (css[i] === "}") {
        depth -= 1;
        if (depth === 0) {
          blocks.push(css.slice(open, i + 1));
          break;
        }
      }
    }
    match = pattern.exec(css);
  }
  return blocks;
}

/** Hide-hook sources that exist on disk (the hook itself is build work). */
export function hideHookSources(): string[] {
  const found: string[] = [];
  for (const rel of ["src/components/useHideTabBar.ts", "src/components/useHideTabBar.tsx", "src/components/tabbar-hide.ts"]) {
    try {
      found.push(readAppFile(rel));
    } catch {
      // Missing hook source: the behavioral gates already fail without it.
    }
  }
  return found;
}

export function isHidden(nav: HTMLElement): boolean {
  return normTranslate(navTranslate(nav)) === normTranslate(HIDE_TRANSLATE);
}

export function isShown(nav: HTMLElement): boolean {
  const t = normTranslate(navTranslate(nav));
  return t === "" || t === "none" || t === "translateY(0)" || t === "translateY(0px)" || t === "translateY(0%)";
}

/** Pretend the rendered band measures `px` (Bar B growth / spacing overrides). */
export function stubBarHeight(px: number): void {
  Object.defineProperty(primaryNav(), "offsetHeight", { configurable: true, get: () => px });
}

/**
 * Controllable ResizeObserver stand-in (jsdom ships none): install BEFORE
 * renderBar so the hook observes it, then `fire()` to deliver a growth
 * notification. `restore()` returns the previous global (if any).
 */
export function stubResizeObserver(): {
  fire: () => void;
  observed: () => Element[];
  restore: () => void;
} {
  const w = window as unknown as Record<string, unknown>;
  const prev = w["ResizeObserver"];
  const targets: Element[] = [];
  let callback: ResizeObserverCallback | null = null;
  class FakeResizeObserver {
    constructor(cb: ResizeObserverCallback) {
      callback = cb;
    }
    observe = (target: Element): void => {
      targets.push(target);
    };
    unobserve = (target: Element): void => {
      const at = targets.indexOf(target);
      if (at >= 0) targets.splice(at, 1);
    };
    disconnect = (): void => {
      targets.length = 0;
    };
  }
  w["ResizeObserver"] = FakeResizeObserver;
  return {
    fire: () => {
      // The hook reads the nav directly, so entries carry nothing.
      callback?.([], {} as ResizeObserver);
    },
    observed: () => [...targets],
    restore: () => {
      if (prev === undefined) delete w["ResizeObserver"];
      else w["ResizeObserver"] = prev;
    },
  };
}

/** The measured-H carrier the clearance formula reads (AH1 contract). */
export function barHeightVar(): string {
  return document.documentElement.style.getPropertyValue("--tabbar-h").trim();
}
