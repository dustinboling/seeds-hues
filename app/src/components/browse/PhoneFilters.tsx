/**
 * Filters and sort behind one button on phones, so results are on the
 * first screen; from 768px up the wrapper is inert and the filters sit in
 * the page as before. One copy of the controls in both cases: the button
 * opens them in place, so a tapped chip keeps its focus, state and count.
 *
 * Before hydration the button is a link to the filters' own fragment and
 * :target opens them, so the filters work without JavaScript.
 */
import { useState, type ReactNode } from "react";

export function PhoneFilters({
  id,
  hydrated,
  activeCount,
  doneText,
  children,
}: {
  /** The filter body's id (the no-JS fragment and aria-controls target). */
  id: string;
  hydrated: boolean;
  /** How many filters are on, shown on the button. */
  activeCount: number;
  /** The closing button's text, e.g. "Show 42 varieties". */
  doneText: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const toggleId = `${id}-toggle`;
  const label = (
    <>
      Filter and sort
      {activeCount > 0 ? <span className="phone-filters-count">{activeCount} on</span> : null}
    </>
  );
  const close = (): void => {
    setOpen(false);
    const toggle = document.getElementById(toggleId);
    toggle?.focus();
    toggle?.scrollIntoView?.({ block: "start" });
  };
  return (
    <div className="phone-filters" data-open={hydrated ? open : undefined}>
      {hydrated ? (
        <button
          type="button"
          id={toggleId}
          className="btn btn-secondary phone-filters-toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
        >
          {label}
        </button>
      ) : (
        <a className="btn btn-secondary phone-filters-toggle" href={`#${id}`} data-vike="false">
          {label}
        </a>
      )}
      <div id={id} className="phone-filters-body">
        {children}
        {hydrated ? (
          <button type="button" className="btn btn-primary phone-filters-done" onClick={close}>
            {doneText}
          </button>
        ) : null}
      </div>
    </div>
  );
}
