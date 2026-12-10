// @vitest-environment jsdom
/**
 * /crop without the state-flower map hero (removal acceptance 3).
 *
 * CropIndex takes no mapData prop: the A–Z index (count line, selector,
 * bar, letter groups) renders in full with no hero and no intro paragraph.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CropIndex } from "../../src/components/crop/CropIndex";
import { azFixtureCrops } from "../unit/crop-index-fixtures";

describe("CropIndex with no mapData prop", () => {
  it("renders the full A–Z index with no hero and no intro paragraph", () => {
    render(<CropIndex crops={azFixtureCrops()} total={16} initialSort="common" />);
    // The index itself: count line, selector, bar, letter groups.
    expect(
      screen.getByText("16 crops in the directory, alphabetical by common name."),
    ).toBeDefined();
    expect(screen.getByRole("group", { name: "Alphabetize crops by" })).toBeDefined();
    expect(
      screen.getByRole("navigation", { name: "Browse crops by letter" }),
    ).toBeDefined();
    expect(document.querySelectorAll("section.crop-group")).toHaveLength(9);
    // No hero, no intro: the map and its lead-in copy are gone.
    expect(document.querySelector(".sfm-hero")).toBeNull();
    expect(document.querySelector(".sfm-figure")).toBeNull();
    expect(document.querySelector(".crop-index-intro")).toBeNull();
    expect(screen.queryByText(/Every state flower/)).toBeNull();
    expect(screen.queryByText(/Tap a state/)).toBeNull();
  });
});
