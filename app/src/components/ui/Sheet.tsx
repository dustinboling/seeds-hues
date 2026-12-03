import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type TouchEvent } from "react";
import { createPortal } from "react-dom";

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
 * scrolling body. Close is exposed through onClose; where focus lands
 * after close is the consumer's call — this primitive never moves focus
 * on unmount and never forces it to <body> on any path.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children?: ReactNode }) {
  const titleId = useId();
  const dimmerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const swipeRef = useRef<{ y: number; fromHead: boolean } | null>(null);

  // The close callback stays fresh without re-subscribing the listeners. A layout
  // effect (not a passive one): a dismissal fired in the first task after a commit —
  // e.g. Escape right after an async submit settles — must see the fresh callback,
  // and passive effects can lag a task behind under load.
  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Initial focus: the dialog heading, so the name/context announces first.
  useEffect(() => {
    headingRef.current?.focus();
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

  // Background inert + page scroll locked while open; both restored on unmount.
  useEffect(() => {
    const dimmer = dimmerRef.current;
    if (!dimmer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const siblings = Array.from(document.body.children).filter((el) => el !== dimmer);
    for (const el of siblings) el.setAttribute("inert", "");
    return () => {
      document.body.style.overflow = prevOverflow;
      for (const el of siblings) if (el.isConnected) el.removeAttribute("inert");
    };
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
