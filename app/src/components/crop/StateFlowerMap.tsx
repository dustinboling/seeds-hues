/**
 * State-flower painted-map hero for /crop.
 *
 * Server-rendered floor first (complete before any JS: h2 → figure with
 * ONE inline SVG → caption bar → A–Z disclosure), then ONE enhancement
 * effect (delegated listeners on the figure, platform APIs only). All
 * artwork shares the single map.image URL (one request, one decode); all
 * treatments key off figure data attributes + per-group data hooks — no
 * per-state CSS, no per-state JS. Selection state lives here so it
 * survives CropIndex's Common/Latin re-render.
 *
 * Bundle discipline: this module imports values ONLY from react. Labels,
 * geometry, and the artwork URL arrive via the map prop (server payload /
 * HTML attributes) — never the JS bundle (see B-3/B-4).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { MapFlowerEntry, StateFlowerMapData } from "../../data/state-flowers";

const MAP_LABEL = "Map of the United States — select a state to see its state flower";
const IDLE_EYEBROW = "STATE FLOWERS";
const IDLE_MAIN = "Tap or hover a state to meet its flower.";
const RESTORE_KEY = "sfm-restore";

interface Cap {
  eyebrow: string;
  main: string;
  action: string;
  href: string | null;
  selected: boolean;
  swatch: { x: number; y: number } | null;
}

const idleCap = (): Cap => ({ eyebrow: IDLE_EYEBROW, main: IDLE_MAIN, action: "", href: null, selected: false, swatch: null });

const capOf = (entry: MapFlowerEntry): Cap => ({
  eyebrow: entry.eyebrow,
  main: entry.flower,
  action: entry.action,
  href: entry.link ? `/crop/${entry.link.slug}` : null,
  selected: true,
  swatch: entry.swatch,
});

const nbString = (entry: MapFlowerEntry): string =>
  (["u", "d", "l", "r"] as const)
    .map((k) => (entry.geo.nb[k] ? `${k}:${entry.geo.nb[k]}` : null))
    .filter((s): s is string => s !== null)
    .join(" ");

type Owner = "hover" | "focus" | "touch" | "list" | null;

export function StateFlowerMap({ map }: { map: StateFlowerMapData }) {
  const { entries, image, inset } = map;
  const members = new Set(inset.members);
  const [vx, vy, vw, vh] = inset.viewBox.split(" ").map(Number) as [number, number, number, number];
  const fx = inset.frame.x;
  const fy = inset.frame.y;
  const fw = inset.frame.w;
  const fh = inset.frame.h;

  const [enhanced, setEnhanced] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [focusCode, setFocusCode] = useState<string | null>(null);
  const [hoverCode, setHoverCode] = useState<string | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [departing, setDeparting] = useState(false);
  const [roving, setRoving] = useState("WA");
  const [enter, setEnter] = useState<string | null>(null);
  const [cap, setCap] = useState<{ front: 0 | 1; a: Cap; b: Cap }>({ front: 0, a: idleCap(), b: idleCap() });

  const sectionRef = useRef<HTMLElement | null>(null);
  const figureRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const nestedRef = useRef<SVGSVGElement | null>(null);
  const liveRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef(map);
  const selRef = useRef<string | null>(null);
  const ownerRef = useRef<Owner>(null);
  const frontRef = useRef<0 | 1>(0);
  const fadingRef = useRef(false);
  const capKeyRef = useRef("idle");
  const lastPointerRef = useRef("mouse");

  useEffect(() => {
    mapRef.current = map;
  });

  useEffect(() => {
    const figure = figureRef.current;
    const section = sectionRef.current;
    const svg = svgRef.current;
    if (!figure || !section || !svg) return;
    const data = mapRef.current;
    const lookup = new Map(data.entries.map((e) => [e.code, e]));
    setEnhanced(true);

    // Parsed once on enhancement: neighbors, hit rects, inset mapping.
    const nb = new Map<string, Partial<Record<"u" | "d" | "l" | "r", string>>>();
    for (const el of figure.querySelectorAll("[data-code][data-nb]")) {
      const table: Partial<Record<"u" | "d" | "l" | "r", string>> = {};
      for (const pair of (el.getAttribute("data-nb") ?? "").split(" ")) {
        const [k, v] = pair.split(":");
        if ((k === "u" || k === "d" || k === "l" || k === "r") && v) table[k] = v;
      }
      nb.set(el.getAttribute("data-code")!, table);
    }
    interface Rect {
      code: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }
    const rects: Rect[] = [];
    for (const el of figure.querySelectorAll("[data-code][data-bbox]")) {
      const code = el.getAttribute("data-code")!;
      const box = (el.getAttribute("data-obox") ?? el.getAttribute("data-bbox")!).split(",").map(Number);
      rects.push({ code, x: box[0]!, y: box[1]!, w: box[2]!, h: box[3]! });
    }
    const nested = nestedRef.current;
    const nestedMap = (() => {
      if (!nested) return null;
      const [nvx, nvy, nvw, nvh] = (nested.getAttribute("viewBox") ?? "").split(" ").map(Number);
      const nfx = Number(nested.getAttribute("x"));
      const nfy = Number(nested.getAttribute("y"));
      const nfw = Number(nested.getAttribute("width"));
      const nfh = Number(nested.getAttribute("height"));
      if (![nvx, nvy, nvw, nvh, nfx, nfy, nfw, nfh].every((n) => Number.isFinite(n))) return null;
      return { nvx: nvx!, nvy: nvy!, nvw: nvw!, nvh: nvh!, nfx, nfy, nfw, nfh };
    })();
    interface Hit {
      code: string;
      el: SVGPathElement;
      inset: boolean;
    }
    const hits: Hit[] = [...figure.querySelectorAll(".sfm-hit")].map((el) => ({
      code: el.closest("[data-code]")!.getAttribute("data-code")!,
      el: el as SVGPathElement,
      inset: nested !== null && nested.contains(el),
    }));
    // Evaluated per resolve (not once): late-attached geometry (and tests) must register.
    const geoApi = (): boolean => hits.some((h) => typeof h.el.isPointInStroke === "function");
    const areas = new Map(data.entries.map((e) => [e.code, e.geo.area]));
    const dispMain = new Map(data.entries.map((e) => [e.code, [e.geo.cx, e.geo.cy] as const]));
    const dispInset = new Map<string, readonly [number, number]>();
    if (nestedMap) {
      for (const code of data.inset.members) {
        const e = lookup.get(code)!;
        dispInset.set(code, [
          nestedMap.nfx + ((e.geo.cx - nestedMap.nvx) / nestedMap.nvw) * nestedMap.nfw,
          nestedMap.nfy + ((e.geo.cy - nestedMap.nvy) / nestedMap.nvh) * nestedMap.nfh,
        ]);
      }
    }

    const toOuter = (clientX: number, clientY: number): { x: number; y: number } => {
      try {
        if (typeof DOMPoint !== "undefined" && typeof svg.getScreenCTM === "function") {
          const ctm = svg.getScreenCTM();
          if (ctm) {
            const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
            return { x: p.x, y: p.y };
          }
        }
      } catch {
        /* rect-map fallback below */
      }
      const r = svg.getBoundingClientRect();
      const [vvx = 0, vvy = 0, vvw = 960, vvh = 600] = (svg.getAttribute("viewBox") ?? "").split(" ").map(Number);
      const s = Math.min(r.width / vvw, r.height / vvh) || 1;
      const ox = r.left + (r.width - vvw * s) / 2 - vvx * s;
      const oy = r.top + (r.height - vvh * s) / 2 - vvy * s;
      return { x: (clientX - ox) / s, y: (clientY - oy) / s };
    };

    /** Nearest painted shape wins (§5.4): geometry APIs where present, bbox fallback otherwise. */
    const resolve = (clientX: number, clientY: number): string | null => {
      const pt = toOuter(clientX, clientY);
      if (!geoApi()) {
        let best: string | null = null;
        let bestArea = Infinity;
        for (const r of rects) {
          if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
            const area = r.w * r.h;
            if (area < bestArea) {
              best = r.code;
              bestArea = area;
            }
          }
        }
        return best;
      }
      const toLocal = (h: Hit): { x: number; y: number } => {
        if (!h.inset || !nestedMap) return pt;
        return {
          x: nestedMap.nvx + ((pt.x - nestedMap.nfx) / nestedMap.nfw) * nestedMap.nvw,
          y: nestedMap.nvy + ((pt.y - nestedMap.nfy) / nestedMap.nfh) * nestedMap.nvh,
        };
      };
      const filled: Hit[] = [];
      const stroked: Hit[] = [];
      for (const h of hits) {
        const local = toLocal(h);
        let fill = false;
        let stroke = false;
        try {
          if (typeof h.el.isPointInFill === "function") fill = h.el.isPointInFill(local as DOMPoint);
        } catch {
          fill = false;
        }
        try {
          if (typeof h.el.isPointInStroke === "function") stroke = h.el.isPointInStroke(local as DOMPoint);
        } catch {
          stroke = false;
        }
        if (fill) filled.push(h);
        else if (stroke) stroked.push(h);
      }
      if (filled.length > 0) {
        filled.sort((a, b) => (areas.get(a.code) ?? 0) - (areas.get(b.code) ?? 0));
        return filled[0]!.code;
      }
      if (stroked.length === 0) return null;
      let best: string | null = null;
      let bestScore = Infinity;
      for (const h of stroked) {
        const c = (h.inset ? dispInset.get(h.code) : dispMain.get(h.code)) ?? dispMain.get(h.code)!;
        const score = Math.hypot(pt.x - c[0], pt.y - c[1]) - Math.sqrt(areas.get(h.code) ?? 0) / 4;
        if (score < bestScore) {
          best = h.code;
          bestScore = score;
        }
      }
      return best;
    };

    let hoverTimer: ReturnType<typeof setTimeout> | null = null;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let enterTimer: ReturnType<typeof setTimeout> | null = null;
    // rAF-coalesced hover: moves only record the latest point; one resolve per frame.
    let moveRaf = 0;
    let movePt: { x: number; y: number } | null = null;
    const clearHoverTimer = (): void => {
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    };
    const commitFade = (): void => {
      fadingRef.current = false;
      if (fadeTimer) {
        clearTimeout(fadeTimer);
        fadeTimer = null;
      }
    };
    const showCaption = (code: string | null): void => {
      const key = code ?? "idle";
      if (key === capKeyRef.current) return;
      capKeyRef.current = key;
      const content = code ? capOf(lookup.get(code)!) : idleCap();
      if (fadingRef.current) {
        // Mid-fade change: rewrite the incoming layer's target (last-write-wins, no queue).
        const front = frontRef.current;
        setCap((prev) => (front === 0 ? { ...prev, a: content } : { ...prev, b: content }));
        return;
      }
      fadingRef.current = true;
      const back = frontRef.current === 0 ? 1 : 0;
      setCap((prev) => (back === 0 ? { front: 0, a: content, b: prev.b } : { front: 1, a: prev.a, b: content }));
      frontRef.current = back;
      fadeTimer = setTimeout(commitFade, 250);
    };
    const select = (code: string, owner: Exclude<Owner, null>): void => {
      ownerRef.current = owner;
      clearHoverTimer();
      if (code !== selRef.current) {
        selRef.current = code;
        setSel(code);
        showCaption(code);
      }
      setHoverCode(owner === "hover" ? code : null);
    };
    const clearSel = (): void => {
      if (selRef.current === null) return;
      selRef.current = null;
      ownerRef.current = null;
      clearHoverTimer();
      setSel(null);
      setHoverCode(null);
      showCaption(null);
    };
    const clearIfOwner = (owner: Exclude<Owner, null>): void => {
      if (ownerRef.current === owner) clearSel();
    };
    const speak = (entry: MapFlowerEntry): void => {
      if (liveRef.current) liveRef.current.textContent = `${entry.flower} ${entry.action}`;
    };
    const writeRestore = (code: string): void => {
      try {
        sessionStorage.setItem(RESTORE_KEY, JSON.stringify({ code }));
      } catch {
        /* private mode: no restore */
      }
    };
    const activate = (code: string): void => {
      const entry = lookup.get(code);
      if (!entry?.link) return;
      const href = `/crop/${entry.link.slug}`;
      setPressed(code);
      setDeparting(true);
      writeRestore(code);
      let done = false;
      const fire = (): void => {
        if (done) return;
        done = true;
        import("vike/client/router")
          .then((m) => m.navigate(href))
          .catch(() => {
            window.location.assign(href);
          });
      };
      try {
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(fire);
          setTimeout(fire, 50);
        } else {
          setTimeout(fire, 0);
        }
      } catch {
        window.location.assign(href);
      }
    };

    const codeOf = (target: EventTarget | null): string | null => {
      const el = (target as Element | null)?.closest?.("[data-code]");
      if (!el || el.getAttribute("aria-hidden") === "true") return null;
      return el.getAttribute("data-code");
    };
    const focusControl = (code: string): void => {
      const el = figure.querySelector(`[data-code="${code}"][aria-label]`) as HTMLElement | null;
      el?.focus?.({ preventScroll: true });
      // Explicit (the focus event re-affirms idempotently): selection must
      // follow programmatic focus even where the event never fires.
      setRoving(code);
      setFocusCode(code);
      select(code, "focus");
    };

    const onPointerOver = (e: PointerEvent): void => {
      if (e.pointerType === "touch") return;
      const active = document.activeElement;
      if (active && active !== document.body && figure.contains(active)) return;
      const code = resolve(e.clientX, e.clientY);
      if (!code) return;
      select(code, "hover");
    };
    const dropMove = (): void => {
      movePt = null;
      if (moveRaf) {
        cancelAnimationFrame(moveRaf);
        moveRaf = 0;
      }
    };
    const flushMove = (): void => {
      moveRaf = 0;
      const pt = movePt;
      movePt = null;
      if (!pt) return;
      const active = document.activeElement;
      if (active && active !== document.body && figure.contains(active)) return;
      const code = resolve(pt.x, pt.y);
      if (!code) return;
      select(code, "hover");
    };
    const onPointerMove = (e: PointerEvent): void => {
      if (e.pointerType === "touch") return;
      movePt = { x: e.clientX, y: e.clientY };
      if (moveRaf) return;
      if (typeof requestAnimationFrame === "function") {
        moveRaf = requestAnimationFrame(flushMove);
      } else {
        flushMove();
      }
    };
    const onPointerOut = (e: PointerEvent): void => {
      if (e.relatedTarget instanceof Node && figure.contains(e.relatedTarget)) return;
      setPressed(null);
      dropMove();
      clearHoverTimer();
      hoverTimer = setTimeout(() => {
        hoverTimer = null;
        clearIfOwner("hover");
      }, 250);
    };
    const onPointerDown = (e: PointerEvent): void => {
      lastPointerRef.current = e.pointerType || "mouse";
      clearHoverTimer();
      setPressed(resolve(e.clientX, e.clientY));
    };
    const clearPressed = (): void => {
      setPressed(null);
    };
    const onClick = (e: MouseEvent): void => {
      const code = resolve(e.clientX, e.clientY);
      if (!code) return; // ocean tap inside the figure: no-op.
      const entry = lookup.get(code)!;
      const pt = (e as PointerEvent).pointerType || lastPointerRef.current || "mouse";
      const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
      if (!plain) {
        // Modifier/middle-click bypasses interception (open-in-new-tab preserved):
        // the pointer-transparent control never targets natively, so open it.
        select(code, pt === "touch" ? "touch" : "hover");
        if (entry.link && (e.metaKey || e.ctrlKey || e.button === 1)) {
          window.open(`/crop/${entry.link.slug}`, "_blank", "noopener");
        }
        return;
      }
      e.preventDefault();
      if (pt === "touch") {
        if (code === selRef.current) {
          if (entry.link) activate(code);
          else clearSel();
        } else {
          select(code, "touch");
        }
      } else if (entry.link) {
        select(code, "hover");
        activate(code);
      } else {
        select(code, "hover");
      }
    };
    const onAuxClick = (e: MouseEvent): void => {
      if (e.button !== 1) return;
      const code = resolve(e.clientX, e.clientY);
      const entry = code ? lookup.get(code) : null;
      if (code && entry?.link) {
        select(code, "hover");
        window.open(`/crop/${entry.link.slug}`, "_blank", "noopener");
      }
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      const code = codeOf(e.target);
      if (!code) return;
      const arrows: Record<string, "u" | "d" | "l" | "r"> = {
        ArrowUp: "u",
        ArrowDown: "d",
        ArrowLeft: "l",
        ArrowRight: "r",
      };
      const dir = arrows[e.key];
      if (dir) {
        e.preventDefault();
        const next = nb.get(code)?.[dir];
        if (!next) return;
        setRoving(next);
        focusControl(next);
        return;
      }
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        const next = e.key === "Home" ? "AL" : "WY";
        setRoving(next);
        focusControl(next);
        return;
      }
      if (e.key === "Escape") {
        clearSel();
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const entry = lookup.get(code)!;
        if (entry.link) activate(code);
        else {
          select(code, "focus");
          speak(entry);
        }
        return;
      }
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const letter = e.key.toLowerCase();
        const idx = data.entries.findIndex((en) => en.code === code);
        for (let k = 1; k <= data.entries.length; k++) {
          const cand = data.entries[(idx + k) % data.entries.length]!;
          if (cand.name.toLowerCase().startsWith(letter)) {
            setRoving(cand.code);
            focusControl(cand.code);
            break;
          }
        }
      }
    };
    const onFocusIn = (e: FocusEvent): void => {
      const code = codeOf(e.target);
      if (!code) return;
      clearHoverTimer();
      setRoving(code);
      setFocusCode(code);
      select(code, "focus");
    };
    const onFocusOut = (e: FocusEvent): void => {
      if (e.relatedTarget instanceof Node && figure.contains(e.relatedTarget)) return;
      setFocusCode(null);
    };
    const onDocPointerDown = (e: PointerEvent): void => {
      if (section.contains(e.target as Node)) return;
      clearSel();
    };
    const onCapTransitionEnd = (): void => {
      commitFade();
    };

    figure.addEventListener("pointerover", onPointerOver);
    figure.addEventListener("pointermove", onPointerMove);
    figure.addEventListener("pointerout", onPointerOut);
    figure.addEventListener("pointerdown", onPointerDown);
    figure.addEventListener("pointerup", clearPressed);
    figure.addEventListener("pointercancel", clearPressed);
    figure.addEventListener("click", onClick);
    figure.addEventListener("auxclick", onAuxClick);
    figure.addEventListener("keydown", onKeyDown);
    figure.addEventListener("focusin", onFocusIn);
    figure.addEventListener("focusout", onFocusOut);
    // Capture-phase twins (handlers are idempotent): jsdom fires focus
    // without focusin on programmatic SVG focus.
    figure.addEventListener("focus", onFocusIn, true);
    figure.addEventListener("blur", onFocusOut, true);
    document.addEventListener("pointerdown", onDocPointerDown);
    const layers = section.querySelectorAll(".sfm-caplayer");
    for (const layer of layers) layer.addEventListener("transitionend", onCapTransitionEnd);

    // List rows: hover/focus selects (owner list); buttons activate; links restore-write.
    const rowCleanups: (() => void)[] = [];
    for (const row of section.querySelectorAll<HTMLLIElement>("li.sfm-az-row")) {
      const code = row.getAttribute("data-code");
      const entry = code ? lookup.get(code) : null;
      if (!code || !entry) continue;
      const control = row.querySelector("a, button");
      if (!control) continue;
      const onEnter = (): void => select(code, "list");
      const onLeave = (): void => clearIfOwner("list");
      const onRowFocus = (): void => select(code, "list");
      const onRowClick = (ev: Event): void => {
        if (control.tagName === "A") {
          writeRestore(code);
          return; // native navigation proceeds.
        }
        ev.preventDefault();
        select(code, "list");
        speak(entry);
      };
      row.addEventListener("mouseenter", onEnter);
      row.addEventListener("mouseleave", onLeave);
      control.addEventListener("focus", onRowFocus);
      control.addEventListener("click", onRowClick);
      rowCleanups.push(() => {
        row.removeEventListener("mouseenter", onEnter);
        row.removeEventListener("mouseleave", onLeave);
        control.removeEventListener("focus", onRowFocus);
        control.removeEventListener("click", onRowClick);
      });
    }
    // Caption links navigate through the pressed flow (modifier clicks stay native).
    const onCaptionClick = (e: MouseEvent): void => {
      const anchor = (e.target as Element | null)?.closest?.(".sfm-caplink");
      if (!anchor) return;
      const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
      if (!plain) return;
      e.preventDefault();
      const code = selRef.current;
      if (code) activate(code);
    };
    section.addEventListener("click", onCaptionClick);

    // Back-return restoration (consumed, focus untouched, entrance skipped).
    let restored = false;
    try {
      const raw = sessionStorage.getItem(RESTORE_KEY);
      if (raw) {
        sessionStorage.removeItem(RESTORE_KEY);
        const parsed = JSON.parse(raw) as { code?: unknown };
        if (typeof parsed.code === "string" && lookup.has(parsed.code)) {
          select(parsed.code, "touch");
          restored = true;
        }
      }
    } catch {
      /* unreadable restore: idle */
    }

    // Bloom-in entrance: armed only with motion allowed, no restore, early mount.
    let observer: IntersectionObserver | null = null;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)")?.matches === true;
    const late = typeof performance !== "undefined" && performance.now() > 1200;
    if (!reduce && !restored && !late && typeof IntersectionObserver !== "undefined") {
      setEnter("armed");
      observer = new IntersectionObserver(
        (es) => {
          if (es.some((en) => en.isIntersecting)) {
            observer?.disconnect();
            observer = null;
            setEnter("run");
            enterTimer = setTimeout(() => setEnter("done"), 1100);
          }
        },
        { threshold: 0.25 },
      );
      observer.observe(figure);
    }

    return () => {
      figure.removeEventListener("pointerover", onPointerOver);
      figure.removeEventListener("pointermove", onPointerMove);
      figure.removeEventListener("pointerout", onPointerOut);
      figure.removeEventListener("pointerdown", onPointerDown);
      figure.removeEventListener("pointerup", clearPressed);
      figure.removeEventListener("pointercancel", clearPressed);
      figure.removeEventListener("click", onClick);
      figure.removeEventListener("auxclick", onAuxClick);
      figure.removeEventListener("keydown", onKeyDown);
      figure.removeEventListener("focusin", onFocusIn);
      figure.removeEventListener("focusout", onFocusOut);
      figure.removeEventListener("focus", onFocusIn, true);
      figure.removeEventListener("blur", onFocusOut, true);
      document.removeEventListener("pointerdown", onDocPointerDown);
      section.removeEventListener("click", onCaptionClick);
      for (const layer of layers) layer.removeEventListener("transitionend", onCapTransitionEnd);
      for (const cleanup of rowCleanups) cleanup();
      observer?.disconnect();
      dropMove();
      clearHoverTimer();
      if (fadeTimer) clearTimeout(fadeTimer);
      if (enterTimer) clearTimeout(enterTimer);
    };
    // One-shot enhancement: static payload lookups ride mapRef; re-renders flow through state.
  }, []);

  const varsFor = (entry: MapFlowerEntry): CSSProperties =>
    ({ "--cx": entry.geo.cx, "--cy": entry.geo.cy, "--col": entry.geo.col }) as CSSProperties;

  const layersFor = (entry: MapFlowerEntry, hitW: number): ReactNode => {
    const shape = `#sfm-p-${entry.code}`;
    const clip = `url(#clip-${entry.code})`;
    return (
      <>
        <use href={shape} className="sfm-base" />
        <g clipPath={clip}>
          <g className="sfm-art" aria-hidden="true">
            <image href={image} x={0} y={0} width={960} height={600} />
          </g>
        </g>
        <use href={shape} className="sfm-veil" />
        <use href={shape} className="sfm-shade" filter="url(#sfm-blur)" />
        <use href={shape} className="sfm-line" />
        <g className="sfm-ring" aria-hidden="true">
          <use href={shape} className="sfm-ring-halo" />
          <use href={shape} className="sfm-ring-core" />
        </g>
        <path className="sfm-hit" d={entry.geo.d} strokeWidth={hitW} strokeLinejoin="round" />
      </>
    );
  };

  const hooksFor = (entry: MapFlowerEntry): Record<string, string | undefined> => ({
    "data-sel": sel === entry.code ? "1" : undefined,
    "data-hover": hoverCode === entry.code ? "1" : undefined,
    "data-focus": focusCode === entry.code ? "1" : undefined,
    "data-pressed": pressed === entry.code ? "1" : undefined,
  });

  const semanticFor = (entry: MapFlowerEntry, obox?: string): ReactNode => {
    const tab = enhanced && entry.code === roving ? 0 : -1;
    const [bx, by, bw, bh] = entry.geo.bbox;
    const bbox = `${bx},${by},${bw},${bh}`;
    const props = {
      "data-code": entry.code,
      "aria-label": entry.a11y,
      tabIndex: tab,
      "data-nb": nbString(entry) || undefined,
      "data-bbox": bbox,
      "data-obox": obox,
      style: varsFor(entry),
      className: "sfm-state",
      ...hooksFor(entry),
    };
    const layers = layersFor(entry, entry.geo.hitW);
    return entry.link ? (
      <a key={entry.code} {...props} href={`/crop/${entry.link.slug}`}>
        {layers}
      </a>
    ) : (
      <g key={entry.code} {...props} role="button">
        {layers}
      </g>
    );
  };

  const dupFor = (entry: MapFlowerEntry): ReactNode => {
    const [bx, by, bw, bh] = entry.geo.bbox;
    return (
      <g
        key={`dup-${entry.code}`}
        data-code={entry.code}
        aria-hidden="true"
        data-bbox={`${bx},${by},${bw},${bh}`}
        style={varsFor(entry)}
        className="sfm-state"
        {...hooksFor(entry)}
      >
        {layersFor(entry, entry.geo.hitW)}
      </g>
    );
  };

  const oboxFor = (entry: MapFlowerEntry): string => {
    const [bx, by, bw, bh] = entry.geo.bbox;
    const x0 = fx + ((bx - vx) / vw) * fw;
    const x1 = fx + ((bx + bw - vx) / vw) * fw;
    const y0 = fy + ((by - vy) / vh) * fh;
    const y1 = fy + ((by + bh - vy) / vh) * fh;
    return `${Math.round(x0 * 10) / 10},${Math.round(y0 * 10) / 10},${Math.round((x1 - x0) * 10) / 10},${Math.round(
      (y1 - y0) * 10,
    ) / 10}`;
  };

  const capLayer = (side: 0 | 1, content: Cap): ReactNode => (
    <div className={cap.front === side ? "sfm-caplayer" : "sfm-caplayer sfm-caplayer-hidden"} data-side={side}>
      <div
        className="sfm-swatch"
        data-filled={content.swatch ? "1" : undefined}
        style={
          content.swatch
            ? { backgroundImage: `url("${image}")`, backgroundPosition: `${content.swatch.x}% ${content.swatch.y}%` }
            : undefined
        }
      />
      <div className="sfm-captext">
        <div className="sfm-eyebrow">
          {content.eyebrow}
          {content.selected ? <span className="sfm-rule" aria-hidden="true" /> : null}
        </div>
        <div className="sfm-capmain">{content.main}</div>
        <div className="sfm-capaction">
          {content.href ? (
            <a className="sfm-caplink" href={content.href}>
              {content.action}
            </a>
          ) : content.action ? (
            <span>{content.action}</span>
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <section className="sfm-hero" aria-labelledby="sfm-title" ref={sectionRef}>
      <h2 id="sfm-title" className="sfm-title">
        State flowers of the United States
      </h2>
      <figure
        className="sfm-figure"
        data-selected={sel ?? undefined}
        data-focused={focusCode ?? undefined}
        data-enter={enter ?? undefined}
        data-departing={departing ? "" : undefined}
        ref={figureRef}
      >
        <svg
          className="sfm-map"
          ref={svgRef}
          viewBox="0 0 960 600"
          width={960}
          height={600}
          role="group"
          aria-label={MAP_LABEL}
        >
          <defs>
            <filter id="sfm-blur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={3} />
            </filter>
            {entries.map((e) => (
              <path key={e.code} id={`sfm-p-${e.code}`} d={e.geo.d} />
            ))}
            {entries.map((e) => (
              <clipPath key={e.code} id={`clip-${e.code}`}>
                <use href={`#sfm-p-${e.code}`} />
              </clipPath>
            ))}
          </defs>
          <rect className="sfm-bg" x={0} y={0} width={960} height={600} />
          {entries.map((e) => (members.has(e.code) ? dupFor(e) : semanticFor(e)))}
          <svg
            ref={nestedRef}
            x={fx}
            y={fy}
            width={fw}
            height={fh}
            viewBox={inset.viewBox}
            aria-label="Northeast inset"
            role="group"
          >
            <rect className="sfm-window" x={vx} y={vy} width={vw} height={vh} />
            {entries.filter((e) => members.has(e.code)).map((e) => semanticFor(e, oboxFor(e)))}
          </svg>
          <g aria-hidden="true">
            <rect className="sfm-frame" x={fx} y={fy} width={fw} height={fh} />
            <rect className="sfm-keyline" x={fx + 4} y={fy + 4} width={fw - 8} height={fh - 8} />
            <rect className="sfm-inset-tab" x={fx + 6} y={fy + 6} width={164} height={22} />
            <text className="sfm-inset-label" x={fx + 14} y={fy + 21}>
              NORTHEAST — ENLARGED
            </text>
            <path className="sfm-leaders" d={inset.leaders} />
            {inset.dots.map(([dx, dy], i) => (
              <circle key={i} className="sfm-dot" cx={dx} cy={dy} r={1.1} />
            ))}
          </g>
        </svg>
      </figure>
      <div className="sfm-caption">
        {capLayer(0, cap.a)}
        {capLayer(1, cap.b)}
      </div>
      <div className="sfm-live sr-only" aria-live="polite" ref={liveRef} />
      <details className="sfm-az">
        <summary>All state flowers, A–Z</summary>
        <ul className="sfm-az-list">
          {entries.map((e) => (
            <li key={e.code} className="sfm-az-row" data-code={e.code}>
              {e.link ? (
                <a className="sfm-az-link" href={`/crop/${e.link.slug}`}>
                  {e.row}
                </a>
              ) : (
                <button className="sfm-az-btn" type="button">
                  {e.row}
                </button>
              )}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
