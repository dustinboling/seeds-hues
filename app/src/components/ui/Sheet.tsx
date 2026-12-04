import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject, type TouchEvent } from "react";
import { createPortal } from "react-dom";

/** Layout effect on the client, passive on the server (React warns for a bare useLayoutEffect during SSR). */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The public sheet/dialog family (waitlist pop-up RULINGS §2/§4, built to
 * the wishlist ADA-RULINGS A2 trap standard): phone bottom sheet, centered
 * dialog from 768px up. Generic — no consumer knowledge inside it.
 *
 * Semantics: role="dialog" + aria-modal, labelled by the visible heading
 * (aria-labelledby, never aria-label). Initial focus lands on the heading
 * (tabindex -1). A true focus trap cycles Tab/Shift+Tab inside the panel
 * (close, fields, fieldset radios, iframes such as Turnstile, submit); the
 * background is inert and page scroll is locked while open.
 *
 * Dismissal: Esc, backdrop click, the close control, and (touch) a
 * downward swipe starting in the handle/head region only — never from the
 * scrolling body. Close is exposed through onClose; on unmount this
 * primitive returns focus to the element that held it at open time (the
 * invoking trigger) — after the inert/scroll-lock teardown in the same
 * cleanup pass, because restoring into a still-inert subtree is a no-op
 * in a real browser. A disconnected or <body> capture restores nothing.
 * Consumers with deliberate non-trigger landings move focus in their own
 * post-close effects, which run after this restore and win.
 *
 * initialFocusRef overrides the heading landing (the admin Sheet's
 * precedent): the wishlist picker passes its create field in the
 * zero-lists state, and the list-deletion confirmation passes Cancel.
 */
export function Sheet({
  title,
  onClose,
  initialFocusRef,
  children,
}: {
  title: string;
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  children?: ReactNode;
}) {
  const titleId = useId();
  const dimmerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const swipeRef = useRef<{ y: number; fromHead: boolean } | null>(null);

  // The close callback stays fresh without re-subscribing the listeners.
  // A layout effect, so the fresh callback is committed synchronously with
  // the render — a passive effect flushes on the Scheduler and can lose a
  // race with a dismissal fired right after the commit (e.g. Escape after a
  // submit settles), invoking the previous render's stale guard.
  const closeRef = useRef(onClose);
  useIsomorphicLayoutEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Background inert + page scroll locked while open; both restored on unmount,
  // then focus returns to the opener. This effect runs before the initial-focus
  // effect below so the capture below sees the invoking trigger, not the sheet
  // heading; the restore runs after the teardown in the same cleanup pass, so
  // the target is no longer inert when focus lands (a real browser ignores
  // focus() into an inert subtree). Every dismissal path funnels through
  // unmount, so every path restores.
  useEffect(() => {
    const dimmer = dimmerRef.current;
    if (!dimmer) return;
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const siblings = Array.from(document.body.children).filter((el) => el !== dimmer);
    for (const el of siblings) el.setAttribute("inert", "");
    return () => {
      document.body.style.overflow = prevOverflow;
      for (const el of siblings) if (el.isConnected) el.removeAttribute("inert");
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) opener.focus();
    };
  }, []);

  // Initial focus: the dialog heading, so the name/context announces first —
  // or the consumer's override (the picker's create field, the confirm's
  // Cancel), which is mounted by the time this runs.
  useEffect(() => {
    (initialFocusRef?.current ?? headingRef.current)?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only, like the trap below
  }, []);

  // Esc dismissal + the focus trap (one document-level capture listener).
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);

  function onTouchStart(event: TouchEvent<HTMLDivElement>): void {
    const touch = event.touches[0];
    if (!touch) return;
    const target = event.target;
    swipeRef.current = {
      y: touch.clientY,
      fromHead: target instanceof Element && target.closest(".sheet-head, .sheet-handle") !== null,
    };
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>): void {
    const touch = event.changedTouches[0];
    const swipe = swipeRef.current;
    swipeRef.current = null;
    if (!touch || !swipe || !swipe.fromHead) return;
    if (touch.clientY - swipe.y > 48) closeRef.current();
  }

  return createPortal(
    <div ref={dimmerRef} className="sheet-dimmer" onClick={() => closeRef.current()} role="presentation">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="sheet"
        onClick={(event) => event.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id={titleId} ref={headingRef} tabIndex={-1} className="sheet-title">
            {title}
          </h2>
          <button type="button" className="sheet-close" onClick={() => closeRef.current()} aria-label="Close">
            ×
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
