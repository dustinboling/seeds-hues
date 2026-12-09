import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { flushSync } from "react-dom";

/**
 * Hide-on-scroll for the mobile tab bar (delta gate H1–H19, AH1–AH9, D-H1/D-H2
 * as reconciled 2026-12-08). The hook owns the run accumulator and every
 * suppression; the bar itself stays a rigid unit — the only DOM writes are
 * the nav's `data-tabbar-hidden` attribute (hide travel lives in CSS) and the
 * measured `--tabbar-h` on the document element (clearance reads it).
 *
 * Frozen mechanics (§1): 24px down hides below the top zone, 12px up shows,
 * a direction reversal opens a new run (erasing the opposing one), |d| > 300px
 * is a jump (resets, never hides), zones force visible, and focus/press/
 * keyboard suppress. Reconciliations the gate suite pins down:
 *
 * - Dwell (§1.4) is gesture-aware: any flip arms a 220ms opposite-dwell, but
 *   a run that OPENS inside the same gesture (within 100ms of the flip) stays
 *   eager — H4's -10/-2 return, D-H1's -12 return, and AH8's post-release +24
 *   all fire, while H5's lone -12 blip starting at 150ms waits out the dwell
 *   and a 2x yank (48 down / 24 up) always wins immediately.
 * - Zones gate FIRING on position, never accumulation or origin (§1.2's HIDE
 *   table: y > topZone with downRun ≥ 24; §1.1's accumulators carry no zone
 *   clause). A run that opens in the top zone fires once it carries past
 *   with a qualifying run (H1b from-top scrolls hide; H13's 130→160 hides
 *   at 160), while a run wholly inside the zone can never fire (H6, H13's
 *   110→140). Zone samples reset runs only on a flip (§1.2: every flip
 *   resets) or a jump landing (arrival, §1.6/§1.7); continuous visible
 *   samples carry their runs through the zone.
 * - Sub-2px samples cannot OPEN a run (rounding noise), but once a run is
 *   open every pixel counts toward it (H1's +23/+1 hides).
 * - Focus suppression arms only while the bar is SHOWN: a focusin on a hidden
 *   bar is a recovery gesture — it shows + snaps and returns to normal rules
 *   at once (H10's per-tab loop re-hides), while focus into a shown bar (or
 *   the search field) suppresses hides absolutely plus a 500ms grace (H11).
 *   Programmatic route focus on #main never arms the grace (H8 arrives
 *   decisive), and a repeat focusin for the settled target is not a new
 *   focus (synthetic doubles arm nothing).
 */
const HIDE_RUN = 24;
const SHOW_RUN = 12;
const HIDE_YANK = 48;
const SHOW_YANK = 24;
const DEAD_ZONE = 2;
const JUMP_PX = 300;
const DWELL_MS = 220;
const GESTURE_MS = 100;
const FOCUS_GRACE_MS = 500;
const PLATE_RISE_PX = 0;
const TOP_ZONE_PAD_PX = 16;
const BOTTOM_ZONE_PX = 2;
const KEYBOARD_DROP_PX = 100;
const BAR_A_H = 112;

export interface HideTabBar {
  navRef: RefObject<HTMLElement | null>;
  hidden: boolean;
  /** Focus-forced show: the transition stays suppressed until the next scroll. */
  snap: boolean;
  reducedMotion: boolean;
}

function now(): number {
  return Date.now();
}

export function useHideTabBar(pathname: string): HideTabBar {
  const navRef = useRef<HTMLElement | null>(null);
  const [hidden, setHidden] = useState(false);
  const [snap, setSnap] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Refs mirror the state handlers read, so listeners never go stale.
  // Band growth is tracked by ResizeObserver as well as window resize, so
  // 1.4.12 spacing growth lands with no resize (AH9); the plate never reads
  // --tabbar-h, so observing the nav cannot feed back (H14).
  const hiddenRef = useRef(false);
  const snapRef = useRef(false);
  const lastY = useRef(0);
  const runDir = useRef(0);
  const runStartAt = useRef(0);
  const downRun = useRef(0);
  const upRun = useRef(0);
  const lastFlipAt = useRef<number | null>(null);
  const measuredH = useRef(BAR_A_H);
  const focusInNav = useRef(false);
  const textEntry = useRef(false);
  const focusGraceUntil = useRef(0);
  const lastFocusTarget = useRef<EventTarget | null>(null);
  const pressed = useRef(false);
  const keyboardOpen = useRef(false);
  const closedHeight = useRef(0);

  const resetRuns = useCallback((): void => {
    runDir.current = 0;
    downRun.current = 0;
    upRun.current = 0;
  }, []);

  const setHiddenBoth = useCallback((next: boolean): void => {
    if (hiddenRef.current === next) return;
    hiddenRef.current = next;
    setHidden(next);
  }, []);

  const clearSnap = useCallback((): void => {
    if (!snapRef.current) return;
    snapRef.current = false;
    setSnap(false);
  }, []);

  // Arrival (H8): every route change lands visible with a clean slate. Runs on
  // mount too, where it is a no-op over the initial state.
  useEffect(() => {
    resetRuns();
    lastFlipAt.current = null;
    focusInNav.current = false;
    textEntry.current = false;
    focusGraceUntil.current = 0;
    lastFocusTarget.current = null;
    pressed.current = false;
    clearSnap();
    setHiddenBoth(false);
  }, [pathname, resetRuns, clearSnap, setHiddenBoth]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navRef.current;

    // Change-guarded: an unchanged height writes nothing, so growth
    // notifications settle instead of echoing (H17) and a repeated observe
    // callback can never ratchet the var. Nothing inside the nav reads
    // --tabbar-h (clearance lives on html + footer only), so the write below
    // cannot resize the measured box — the feedback loop is closed by
    // construction, and this guard is belt-and-braces.
    const measure = (): number => {
      const h = nav?.offsetHeight ?? 0;
      const next = h > 0 ? h : BAR_A_H;
      if (next === measuredH.current) return next;
      measuredH.current = next;
      document.documentElement.style.setProperty("--tabbar-h", `${next}px`);
      return next;
    };

    const maxScroll = (): number =>
      Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);

    lastY.current = window.scrollY;
    closedHeight.current = window.innerHeight;
    measure();

    const onScroll = (): void => {
      const raw = window.scrollY;
      // Rubber-band clamp (§1.5): overscroll pins to an edge so no run accrues.
      const y = Math.min(Math.max(raw, 0), maxScroll());
      const prevY = lastY.current;
      const d = y - prevY;
      lastY.current = y;
      clearSnap();

      const h = measuredH.current;
      const topZone = h + PLATE_RISE_PX + TOP_ZONE_PAD_PX;
      // Zones force visible ahead of every other rule (jumps included) and
      // block firing by position — but they do not erase carried runs: §1.1
      // accumulates with no zone clause, so only a flip (§1.2) or a jump
      // landing (arrival, §1.6/§1.7) resets here. An actual zone flip arms
      // the gesture clock like any other flip.
      if (y <= topZone || y >= maxScroll() - BOTTOM_ZONE_PX) {
        if (Math.abs(d) > JUMP_PX) resetRuns();
        if (hiddenRef.current) {
          resetRuns();
          lastFlipAt.current = now();
          setHiddenBoth(false);
        }
        return;
      }
      if (Math.abs(d) > JUMP_PX) {
        resetRuns();
        return;
      }
      if (
        keyboardOpen.current ||
        pressed.current ||
        focusInNav.current ||
        textEntry.current ||
        now() < focusGraceUntil.current
      ) {
        resetRuns();
        return;
      }
      if (d === 0) return;
      // Fresh noise opens no run; an open run counts every pixel (H1's +1).
      if (runDir.current === 0 && Math.abs(d) < DEAD_ZONE) return;

      // Dwell gate, shared by both flips: free before the first flip and past
      // the dwell, eager inside the opening gesture, yanked past 2x always.
      const gateOpen = (run: number, yank: number): boolean => {
        if (lastFlipAt.current === null) return true;
        const sinceFlip = now() - lastFlipAt.current;
        if (sinceFlip >= DWELL_MS) return true;
        if (run >= yank) return true;
        return runStartAt.current - lastFlipAt.current < GESTURE_MS;
      };

      if (d > 0) {
        if (runDir.current <= 0) {
          runDir.current = 1;
          runStartAt.current = now();
        }
        downRun.current += d;
        upRun.current = 0;
        // Positional gate (§1.2): in-zone samples return above, so y is past
        // the zone on every sample that reaches this firing check.
        if (
          !hiddenRef.current &&
          downRun.current >= HIDE_RUN &&
          gateOpen(downRun.current, HIDE_YANK)
        ) {
          resetRuns();
          lastFlipAt.current = now();
          setHiddenBoth(true);
        }
        return;
      }
      if (runDir.current >= 0) {
        runDir.current = -1;
        runStartAt.current = now();
      }
      upRun.current += -d;
      downRun.current = 0;
      if (!hiddenRef.current) return;
      if (upRun.current >= SHOW_RUN && gateOpen(upRun.current, SHOW_YANK)) {
        resetRuns();
        lastFlipAt.current = now();
        setHiddenBoth(false);
      }
    };

    const onResize = (): void => {
      // Keyboard open/close (H12): a large viewport-height drop is the keyboard,
      // never scroll intent — no flip, no accumulation across the session.
      const inner = window.innerHeight;
      if (inner < closedHeight.current - KEYBOARD_DROP_PX) {
        keyboardOpen.current = true;
      } else {
        if (inner > closedHeight.current) closedHeight.current = inner;
        keyboardOpen.current = false;
      }
      // Growth while hidden (H14) re-measures the same frame and resets runs.
      measure();
      resetRuns();
    };

    const onNavFocusIn = (event: FocusEvent): void => {
      if (hiddenRef.current) {
        // Recovery gesture: snap visible in the first painted frame (flushSync
        // lands the DOM before paint) and return to normal rules at once — no
        // suppression arms, so the next scrolls behave like any other (H10).
        resetRuns();
        hiddenRef.current = false;
        snapRef.current = true;
        lastFlipAt.current = now();
        lastFocusTarget.current = event.target;
        flushSync(() => {
          setHidden(false);
          setSnap(true);
        });
        return;
      }
      if (event.target === lastFocusTarget.current) return;
      lastFocusTarget.current = event.target;
      focusInNav.current = true;
      focusGraceUntil.current = now() + FOCUS_GRACE_MS;
    };

    const onNavFocusOut = (event: FocusEvent): void => {
      lastFocusTarget.current = null;
      const next = event.relatedTarget;
      if (next instanceof Node && nav?.contains(next)) return;
      focusInNav.current = false;
    };

    const onDocFocusIn = (event: FocusEvent): void => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || nav?.contains(target)) return;
      // The main landmark takes programmatic route/skip focus, never user
      // dwelling — it arms no grace, so arrivals stay decisive (H8).
      if (target.id === "main") return;
      if (target === lastFocusTarget.current) return;
      lastFocusTarget.current = target;
      // Any outside focusin starts the grace; text entry suppresses while held.
      focusGraceUntil.current = now() + FOCUS_GRACE_MS;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        textEntry.current = true;
      }
    };

    const onDocFocusOut = (event: FocusEvent): void => {
      lastFocusTarget.current = null;
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        textEntry.current = false;
      }
    };

    const onPointerDown = (): void => {
      pressed.current = true;
    };
    const onPointerUp = (): void => {
      pressed.current = false;
    };

    // Content-driven growth (AH9/H14): 1.4.12 spacing overrides and text
    // growth resize the band with no window resize, so the measured H is
    // observed directly — clearance and zones track it without a resize.
    // Transforms never resize the layout box, so hiding/showing fires
    // nothing here (H17); a changed height resets runs like onResize (H14).
    const growth =
      typeof ResizeObserver !== "undefined" && nav ? new ResizeObserver(() => {
        const before = measuredH.current;
        if (measure() !== before) resetRuns();
      }) : null;
    growth?.observe(nav as HTMLElement);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    nav?.addEventListener("focusin", onNavFocusIn);
    nav?.addEventListener("focusout", onNavFocusOut);
    document.addEventListener("focusin", onDocFocusIn);
    document.addEventListener("focusout", onDocFocusOut);
    nav?.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    // AH4 script branch: the driven part consults matchMedia itself and swaps
    // instantly at every setting (the CSS branch is the shipped global rule).
    // matchMedia is absent in some embeddings (plain jsdom included) — the bar
    // then runs the full-motion branch and the CSS rule still governs.
    const query =
      typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const applyReduced = (): void => {
      if (query) setReducedMotion(query.matches);
    };
    applyReduced();
    query?.addEventListener("change", applyReduced);

    return () => {
      growth?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      nav?.removeEventListener("focusin", onNavFocusIn);
      nav?.removeEventListener("focusout", onNavFocusOut);
      document.removeEventListener("focusin", onDocFocusIn);
      document.removeEventListener("focusout", onDocFocusOut);
      nav?.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      query?.removeEventListener("change", applyReduced);
    };
  }, [resetRuns, setHiddenBoth, clearSnap]);

  return { navRef, hidden, snap, reducedMotion };
}
