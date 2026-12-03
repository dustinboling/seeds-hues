// @vitest-environment jsdom
/**
 * Admin polish Build 1 repair (Quinn HOLD on PR #111, F1/F2) — rendered-DOM
 * cascade outcomes, not stylesheet text.
 *
 * The build's unit tests pin stylesheet *text*, so they stayed green while
 * both deliverables below were absent in the rendered product: a lower-
 * specificity rule won the cascade (F1), and a tied rule in a later
 * stylesheet won the order tiebreak (F2). These tests load the REAL shipped
 * stylesheets in the REAL page import order (admin.css first, forms.css
 * second — the code and statistics pages import them in that order) and
 * assert getComputedStyle on the REAL component markup, so this defect
 * class cannot pass silently again.
 */
import { readFileSync } from "node:fs";
import { URL as NodeURL, fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import CodePage from "../../pages/admin/sign-in-code/+Page";
import type { Data as CodeData } from "../../pages/admin/sign-in-code/+data";
import { StatisticsView } from "../../src/components/admin/StatisticsView";

vi.mock("vike-react/useData", () => ({
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  useData: () => (globalThis as unknown as { __codeData: CodeData }).__codeData,
}));

// NodeURL: the jsdom global URL builds objects fileURLToPath rejects.
const APP_ROOT = fileURLToPath(new NodeURL("../..", import.meta.url));

beforeAll(() => {
  // One <style> per sheet, in the pages' real import order: the F2 defect
  // IS the order tiebreak, so collapsing the sheets would void the test.
  for (const rel of ["src/components/admin/admin.css", "src/forms.css"]) {
    const style = document.createElement("style");
    style.textContent = readFileSync(`${APP_ROOT}/${rel}`, "utf8");
    document.head.appendChild(style);
  }
  (globalThis as unknown as { __codeData: CodeData }).__codeData = {
    email: "dustin@hues.flowers",
    next: "/admin",
    sent: false,
    error: null,
    tries: null,
  };
});

describe("F1: statistics numeric columns right-align in the rendered DOM", () => {
  it("th and td carrying the numeric class compute text-align right + tabular-nums", () => {
    render(
      <StatisticsView
        range="7d"
        signal="views"
        show={10}
        period={{ words: "Nov 17 – Nov 23, 2026", caption: "Last 7 days · Nov 17 – Nov 23, 2026" }}
        cards={[]}
        popularity={{
          signal: "views", title: "Most viewed varieties", valueLabel: "Views",
          rows: [{ rank: 1, slug: "cosmos-candy-stripe", name: "Candy Stripe", crop: "Cosmos", value: 120, movement: { kind: "up", text: "▲ 1" } }],
          shown: 1, total: 1, thin: false, thinLine: null, emptyLine: "No views recorded in this period.", soldOutLine: null, caption: "Last 7 days", error: false,
        }}
      />,
    );
    const table = screen.getByRole("table");
    const numericHeaders = table.querySelectorAll("thead th.admin-table-num");
    const numericCells = table.querySelectorAll("tbody td.admin-table-num");
    expect(numericHeaders.length, "numeric th elements exist").toBeGreaterThan(0);
    expect(numericCells.length, "numeric td elements exist").toBeGreaterThan(0);
    for (const el of [...numericHeaders, ...numericCells]) {
      const style = getComputedStyle(el);
      expect(style.getPropertyValue("text-align")).toBe("right");
      expect(style.getPropertyValue("font-variant-numeric")).toBe("tabular-nums");
    }
    // The name column keeps the base table dress: left-aligned.
    const nameCell = screen.getByRole("rowheader", { name: "Candy Stripe · Cosmos" });
    expect(getComputedStyle(nameCell).getPropertyValue("text-align")).toBe("left");
  });
});

describe("F2: code field renders at the specified 20px in the rendered DOM", () => {
  it("the code input computes 20px font / 7px letter-spacing with the cascade order intact", () => {
    render(<CodePage />);
    const input = screen.getByLabelText("6-digit code");
    expect(input.classList.contains("field"), "public field primitive class").toBe(true);
    expect(input.classList.contains("admin-code-field"), "admin code dress class").toBe(true);
    const style = getComputedStyle(input);
    expect(style.getPropertyValue("font-size")).toBe("20px");
    expect(style.getPropertyValue("letter-spacing")).toBe("7px");
    // Retentions: every other code-field value already computed correctly.
    expect(style.getPropertyValue("font-weight")).toBe("600");
    expect(style.getPropertyValue("text-align")).toBe("center");
    expect(style.getPropertyValue("font-variant-numeric")).toBe("tabular-nums");
    expect(style.getPropertyValue("max-width")).toBe("256px");
  });
});
