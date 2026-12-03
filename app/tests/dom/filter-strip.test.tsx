// @vitest-environment jsdom
/**
 * Filter-strip scroll arrows (combined filter-UI fix, item A): on a
 * fine-pointer strip that overflows, both chevron buttons render in their
 * own reserved grid columns — DOM order left button → list → right button
 * — and scroll ~70% of the visible width. The at-end button keeps its full
 * silhouette and stays focusable via aria-disabled (never the native
 * disabled attribute, which would drop focus to <body> when it disables
 * under focus); its click is a no-op. A non-overflowing strip renders no
 * buttons and no modifier class.
 *
 * jsdom has no layout engine, so overflow is mocked by defining the
 * scroller's scroll metrics and firing a scroll event (the component
 * re-measures on scroll).
 */
import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FilterStrip } from "../../src/components/browse/FilterStrip";

function chips(n: number): React.ReactNode {
  return Array.from({ length: n }, (_, i) => (
    <li key={i} className="browse-chip-item">
      <a href={`#chip-${i}`} className="chip-filter">
        Chip {i}
      </a>
    </li>
  ));
}

function listOf(container: HTMLElement): HTMLUListElement {
  const ul = container.querySelector(".filter-strip-list");
  expect(ul).not.toBeNull();
  return ul as HTMLUListElement;
}

/** Mock the scroller geometry, then trigger the component's re-measure. */
function mockOverflow(ul: HTMLUListElement, geometry: { scrollWidth: number; clientWidth: number; scrollLeft: number }) {
  Object.defineProperty(ul, "scrollWidth", { value: geometry.scrollWidth, configurable: true });
  Object.defineProperty(ul, "clientWidth", { value: geometry.clientWidth, configurable: true });
  Object.defineProperty(ul, "scrollLeft", { value: geometry.scrollLeft, configurable: true, writable: true });
  fireEvent.scroll(ul);
}

describe("FilterStrip scroll arrows", () => {
  it("on an overflowing strip, both arrow buttons render with the scroll aria-labels", () => {
    const ui = render(<FilterStrip legend="Season">{chips(8)}</FilterStrip>);
    const ul = listOf(ui.container);
    mockOverflow(ul, { scrollWidth: 800, clientWidth: 300, scrollLeft: 100 });
    expect(ui.getByRole("button", { name: "Scroll Season left" })).toBeDefined();
    expect(ui.getByRole("button", { name: "Scroll Season right" })).toBeDefined();
  });

  it("DOM order is left button, list, right button (tab order follows the eye)", () => {
    const ui = render(<FilterStrip legend="Season">{chips(8)}</FilterStrip>);
    const ul = listOf(ui.container);
    mockOverflow(ul, { scrollWidth: 800, clientWidth: 300, scrollLeft: 100 });
    const root = ui.container.querySelector(".filter-strip");
    expect(root).not.toBeNull();
    const order = [...root!.children].map((el) =>
      el.classList.contains("filter-strip-btn-left")
        ? "left"
        : el.classList.contains("filter-strip-list")
          ? "list"
          : el.classList.contains("filter-strip-btn-right")
            ? "right"
            : "other",
    );
    expect(order.filter((x) => x !== "other")).toEqual(["left", "list", "right"]);
  });

  it("an overflowing strip carries the scrollable modifier class (the grid hook)", () => {
    const ui = render(<FilterStrip legend="Season">{chips(8)}</FilterStrip>);
    const ul = listOf(ui.container);
    mockOverflow(ul, { scrollWidth: 800, clientWidth: 300, scrollLeft: 100 });
    expect(ui.container.querySelector(".filter-strip")!.classList.contains("filter-strip--scrollable")).toBe(true);
  });

  it("clicking right scrolls ~70% of the visible width, clicking left scrolls back", () => {
    const ui = render(<FilterStrip legend="Season">{chips(8)}</FilterStrip>);
    const ul = listOf(ui.container);
    mockOverflow(ul, { scrollWidth: 800, clientWidth: 300, scrollLeft: 100 });
    const scrollBy = vi.fn();
    ul.scrollBy = scrollBy;
    fireEvent.click(ui.getByRole("button", { name: "Scroll Season right" }));
    expect(scrollBy).toHaveBeenCalledWith({ left: Math.round(300 * 0.7), behavior: "smooth" });
    fireEvent.click(ui.getByRole("button", { name: "Scroll Season left" }));
    expect(scrollBy).toHaveBeenCalledWith({ left: -Math.round(300 * 0.7), behavior: "smooth" });
  });

  it("at scroll start the left button is aria-disabled (not disabled), stays focusable, and clicks no-op", () => {
    const ui = render(<FilterStrip legend="Season">{chips(8)}</FilterStrip>);
    const ul = listOf(ui.container);
    mockOverflow(ul, { scrollWidth: 800, clientWidth: 300, scrollLeft: 0 });
    const left = ui.getByRole("button", { name: "Scroll Season left" }) as HTMLButtonElement;
    expect(left.getAttribute("aria-disabled")).toBe("true");
    expect(left.hasAttribute("disabled")).toBe(false);
    expect(left.disabled).toBe(false);
    left.focus();
    expect(document.activeElement).toBe(left);
    const scrollBy = vi.fn();
    ul.scrollBy = scrollBy;
    fireEvent.click(left);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("a non-overflowing strip renders no buttons and no modifier class", () => {
    const ui = render(
      <FilterStrip legend="Season">
        <li className="browse-chip-item">
          <a href="#only" className="chip-filter">
            Only
          </a>
        </li>
      </FilterStrip>,
    );
    const ul = listOf(ui.container);
    mockOverflow(ul, { scrollWidth: 200, clientWidth: 300, scrollLeft: 0 });
    expect(ui.container.querySelector(".filter-strip-btn")).toBeNull();
    expect(ui.queryByRole("button", { name: /Scroll Season/ })).toBeNull();
    expect(ui.container.querySelector(".filter-strip")!.classList.contains("filter-strip--scrollable")).toBe(false);
  });
});
