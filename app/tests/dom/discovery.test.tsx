// @vitest-environment jsdom
/** The crop finder and the phone filter button as a visitor uses them. */
import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { PhoneFilters } from "../../src/components/browse/PhoneFilters";
import { CropIndex } from "../../src/components/crop/CropIndex";
import { parseCropFinder } from "../../src/lib/crop-finder";
import { HOME_CROPS_FIXTURE } from "../unit/home-fixtures";

const index = (search = "") => (
  <CropIndex crops={HOME_CROPS_FIXTURE} total={HOME_CROPS_FIXTURE.length} initialSort="common" initialFinder={parseCropFinder(search)} />
);
const cards = (root: ParentNode): string[] => [...root.querySelectorAll(".crop-card .crop-card-link")].map((a) => a.textContent!);

beforeEach(() => window.history.replaceState({}, "", "/crop"));

describe("crop finder", () => {
  it("filters in place, writes a shareable URL, and Back undoes it", () => {
    const ui = render(index());
    expect(cards(ui.container)).toHaveLength(9);
    fireEvent.change(screen.getByLabelText("Role in a bouquet"), { target: { value: "supporting" } });
    expect(cards(ui.container)).toEqual(["Cosmos", "Zinnia"]);
    expect(window.location.search).toBe("?role=supporting");
    expect(ui.container.querySelector(".crop-index-count")!.textContent).toBe("2 of 9 crops, alphabetical by common name.");
    window.history.replaceState({}, "", "/crop");
    fireEvent.popState(window);
    expect(cards(ui.container)).toHaveLength(9);
  });

  it("a zone labels every card and offers the two ways to narrow", () => {
    const ui = render(index());
    fireEvent.change(screen.getByLabelText("Your USDA zone"), { target: { value: "8" } });
    expect(cards(ui.container)).toHaveLength(9);
    expect(ui.container.querySelectorAll(".crop-card-zone")).toHaveLength(9);
    fireEvent.click(screen.getByRole("link", { name: /^Winter hardy \(/ }));
    expect(window.location.search).toBe("?zone=8&fit=hardy");
  });

  it("clears back to every crop and keeps focus on the finder", () => {
    const ui = render(index("?role=focal"));
    expect(cards(ui.container)).toEqual(["Dahlia"]);
    fireEvent.click(screen.getByRole("link", { name: "Clear all filters" }));
    expect(cards(ui.container)).toHaveLength(9);
    expect(document.activeElement).toBe(screen.getByLabelText("Role in a bouquet"));
  });

  it("says so when nothing matches", () => {
    const ui = render(index("?role=focal&season=cool"));
    expect(ui.container.querySelector('[data-testid="crop-empty"]')!.textContent).toContain("No crops match all of those together.");
  });

  it("works before hydration: a GET form with a submit button and the filtered list", () => {
    const html = renderToString(index("?role=focal"));
    expect(html).toContain('action="/crop"');
    expect(html).toContain("Show crops");
    expect(html).toContain("/crop/dahlia");
    expect(html).not.toContain('href="/crop/zinnia"');
  });
});

describe("phone filters", () => {
  it("opens and closes in place, returning focus to its button", () => {
    const ui = render(
      <PhoneFilters id="f" hydrated activeCount={2} doneText="Show 42 varieties">
        <button type="button">Hue</button>
      </PhoneFilters>,
    );
    const toggle = screen.getByRole("button", { name: /Filter and sort/ });
    expect(toggle.textContent).toContain("2 on");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(ui.container.querySelector(".phone-filters")!.getAttribute("data-open")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Show 42 varieties" }));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("is a link to the filters before hydration", () => {
    const html = renderToString(
      <PhoneFilters id="f" hydrated={false} activeCount={0} doneText="Show 1 variety">
        <a href="/x">x</a>
      </PhoneFilters>,
    );
    expect(html).toContain('href="#f"');
    expect(html).not.toContain("Show 1 variety");
  });
});
