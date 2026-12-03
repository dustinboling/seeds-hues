// @vitest-environment jsdom
/**
 * SF-1: the public Sheet owns focus restoration. Rendering the primitive
 * from a focused trigger, every dismissal path must return focus to that
 * trigger on unmount — after the inert/scroll-lock teardown in the same
 * cleanup pass (restoring into a still-inert subtree is a no-op in a real
 * browser). Guards: a disconnected or <body> capture restores nothing.
 *
 * These tests are discriminating in jsdom (unlike WP-3) because they
 * exercise the primitive's unmount behaviour directly rather than the
 * consumer's inert-blocked synchronous focus() call.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "../../src/components/ui/Sheet";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.style.overflow = "";
});

/** A focused trigger opening the sheet, mirroring real click-to-open. */
function Harness({ dismissLabel = "Inside action" }: { dismissLabel?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open sheet
      </button>
      {open ? (
        <Sheet title="Test sheet" onClose={() => setOpen(false)}>
          <button type="button" onClick={() => setOpen(false)}>
            {dismissLabel}
          </button>
        </Sheet>
      ) : null}
    </>
  );
}

/** A harness whose trigger can leave the document while the sheet is open. */
function DisconnectHarness() {
  const [open, setOpen] = useState(false);
  const [triggerGone, setTriggerGone] = useState(false);
  return (
    <>
      {triggerGone ? null : (
        <button type="button" onClick={() => setOpen(true)}>
          Open sheet
        </button>
      )}
      {open ? (
        <Sheet title="Test sheet" onClose={() => setOpen(false)}>
          <button type="button" onClick={() => setTriggerGone(true)}>
            Remove trigger
          </button>
        </Sheet>
      ) : null}
    </>
  );
}

/** Focus the trigger, then open — a real click focuses the button first. */
async function openFromFocusedTrigger(): Promise<{ trigger: HTMLElement; dialog: HTMLElement }> {
  render(<Harness />);
  const trigger = screen.getByRole("button", { name: "Open sheet" });
  trigger.focus();
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  const dialog = (await screen.findByRole("dialog")) as HTMLElement;
  return { trigger, dialog };
}

describe("SF-1 primitive focus restoration", () => {
  it("Escape returns focus to the trigger", async () => {
    const { trigger, dialog } = await openFromFocusedTrigger();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("backdrop click returns focus to the trigger", async () => {
    const { trigger } = await openFromFocusedTrigger();
    fireEvent.click(document.querySelector(".sheet-dimmer")!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("the close control returns focus to the trigger", async () => {
    const { trigger, dialog } = await openFromFocusedTrigger();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("swipe-down from the head returns focus to the trigger", async () => {
    const { trigger, dialog } = await openFromFocusedTrigger();
    const head = dialog.querySelector(".sheet-head")!;
    fireEvent.touchStart(head, { touches: [{ clientY: 100 }] });
    fireEvent.touchEnd(head, { changedTouches: [{ clientY: 200 }] });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("a programmatic consumer close returns focus to the trigger", async () => {
    const { trigger, dialog } = await openFromFocusedTrigger();
    fireEvent.click(within(dialog).getByRole("button", { name: "Inside action" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("restores focus only after the inert teardown in the same cleanup", async () => {
    const { dialog } = await openFromFocusedTrigger();
    const inertPresentAtRestore: boolean[] = [];
    const rawFocus = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement, ...args: []) {
      if (this.textContent === "Open sheet") inertPresentAtRestore.push(document.querySelector("[inert]") !== null);
      return rawFocus.apply(this, args);
    });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(inertPresentAtRestore).toEqual([false]);
  });

  it("skips the restore quietly when the trigger left the document", async () => {
    render(<DisconnectHarness />);
    const trigger = screen.getByRole("button", { name: "Open sheet" });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove trigger" }));
    expect(trigger.isConnected).toBe(false);
    expect(() => fireEvent.keyDown(dialog, { key: "Escape" })).not.toThrow();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("skips the restore quietly when nothing held focus at open", async () => {
    render(<Harness />);
    (document.activeElement as HTMLElement | null)?.blur?.();
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(screen.getByRole("button", { name: "Open sheet" }));
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });
});
