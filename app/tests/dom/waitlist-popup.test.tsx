// @vitest-environment jsdom
/**
 * Waitlist join pop-up (WP-1..WP-8): the enhanced signed-out resting
 * state collapses behind a "Join the waiting list" button opening a
 * public sheet dialog. The floor, non-resting landings, signed-in
 * states, and endpoints are untouched.
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WaitlistBlock } from "../../src/components/variety/WaitlistBlock";

interface MockRoute {
  status: number;
  json: unknown;
}

function mockFetch(routes: Record<string, MockRoute | MockRoute[]>) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  const queues: Record<string, MockRoute[]> = Object.fromEntries(
    Object.entries(routes).map(([k, v]) => [k, Array.isArray(v) ? [...v] : [v]]),
  );
  const fn = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    const body = init?.body ? (JSON.parse(init.body) as unknown) : undefined;
    calls.push({ url: String(url), method: init?.method ?? "GET", body });
    const path = String(url).split("?")[0]!;
    const queue = queues[path] ?? queues[String(url)];
    const route = queue && queue.length > 1 ? queue.shift()! : (queue?.[0] ?? { status: 404, json: { code: "not_found", detail: "no mock" } });
    return { ok: route.status >= 200 && route.status < 300, status: route.status, json: async () => route.json };
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

function mockTurnstile(token = "test-turnstile-token"): void {
  window.turnstile = {
    render: (_el: HTMLElement, opts: Record<string, unknown>) => {
      (opts.callback as (t: string) => void)(token);
      return "widget-1";
    },
    reset: () => {},
    remove: () => {},
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.turnstile;
  document.body.style.overflow = "";
});

/** Flush the Turnstile loader microtask + widget render + token callback. */
async function flushWidget(): Promise<void> {
  await act(async () => {});
}

const VARIETY = { slug: "cosmos-lonely-bloom", name: "Lonely Bloom", listed: false };

function signedOutStatus() {
  return {
    status: 200,
    json: { data: { signed_in: false, variety: VARIETY, on_list: false, turnstile_site_key: "test-site-key" } },
  };
}

function signedInStatus(overrides: Record<string, unknown> = {}) {
  return {
    status: 200,
    json: {
      data: {
        signed_in: true,
        variety: VARIETY,
        on_list: false,
        user: { name: "Willa Gardener", email_verified: true, sms_opt_in: true, alert_phone_verified: true, profile_complete: true },
        channels: ["email", "sms"],
        held: [],
        turnstile_site_key: "test-site-key",
        ...overrides,
      },
    },
  };
}

/** The invitation button (the floor submit shares the name — wait past it for this one). */
async function findJoinButton(): Promise<HTMLElement> {
  let invite: HTMLElement | undefined;
  await waitFor(() => {
    invite = screen
      .getAllByRole("button", { name: "Join the waiting list" })
      .find((b) => b.getAttribute("aria-haspopup") === "dialog");
    expect(invite, "invitation button with aria-haspopup=dialog").toBeDefined();
  });
  return invite!;
}

function backgroundInert(): boolean {
  return Array.from(document.body.children)
    .filter((el) => !el.classList.contains("sheet-dimmer"))
    .every((el) => el.hasAttribute("inert"));
}

describe("WP-1 resting renders", () => {
  it("signed-out resolved status renders the invitation with no inline fields or Turnstile", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    const { container } = render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const join = await findJoinButton();

    expect(screen.getByText("Join the waiting list — we’ll let you know when a seller lists Lonely Bloom.")).toBeDefined();
    expect(screen.getByText("You can also choose a text alert. One alert when it’s first found; leave the list any time.")).toBeDefined();
    expect(screen.getByText("Joining creates a free Flower Seed Directory account.")).toBeDefined();
    expect(join.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector(".card.waitlist-block")).toBeDefined();
    expect(document.getElementById("waitlist-block")).toBeDefined();

    // No form fields render inline in this state.
    expect(screen.queryByLabelText("Email")).toBeNull();
    expect(screen.queryByLabelText(/Phone/)).toBeNull();
    expect(screen.queryByText("How should we tell you?")).toBeNull();
    expect(container.querySelector(".turnstile-mount")).toBeNull();
    expect(document.querySelector(".turnstile-mount")).toBeNull();
  });

  it("pre-fetch render is the full floor form, exactly as base", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);

    // Synchronous: the status fetch has not resolved yet.
    expect((screen.getByLabelText("Email") as HTMLInputElement).id).toBe("waitlist-floor-email");
    expect((screen.getByLabelText(/Phone number/) as HTMLInputElement).id).toBe("waitlist-floor-phone");
    expect(screen.getByText("How should we tell you?")).toBeDefined();
    expect(screen.getByRole("button", { name: "Join the waiting list" }).getAttribute("aria-haspopup")).toBeNull();

    // And it collapses once the fetch resolves.
    await findJoinButton();
    expect(screen.queryByLabelText("Email")).toBeNull();
  });
});

describe("WP-2 open + dialog semantics", () => {
  it("opens a labelled modal dialog with the shipped form, heading focus, inert background, and a working trap", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const join = await findJoinButton();
    fireEvent.click(join);

    const dialog = await screen.findByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const heading = document.getElementById(labelledBy!);
    expect(heading?.textContent).toBe("Join the waiting list");
    expect(document.activeElement).toBe(heading);
    expect(heading?.getAttribute("tabindex")).toBe("-1");
    expect(join.getAttribute("aria-expanded")).toBe("true");

    // The shipped form is inside: ids, labels, fieldset, consent, Turnstile.
    const inDialog = within(dialog as HTMLElement);
    expect((inDialog.getByLabelText("Email") as HTMLInputElement).id).toBe("waitlist-email");
    expect(inDialog.getByText("How should we tell you?").tagName).toBe("LEGEND");
    expect(inDialog.getByText("You can also choose a text alert. One alert when it’s first found; leave the list any time.")).toBeDefined();
    expect((dialog as HTMLElement).querySelector("form")?.getAttribute("aria-label")).toBe("Join the waiting list for Lonely Bloom");
    await flushWidget();
    expect((dialog as HTMLElement).querySelector(".turnstile-mount")).toBeDefined();
    expect(document.body.style.overflow).toBe("hidden");

    // Background is inert.
    expect(backgroundInert()).toBe(true);

    // The trap cycles: Tab from the last control returns to the first, Shift+Tab reverses.
    const close = inDialog.getByRole("button", { name: "Close" });
    const submit = inDialog.getByRole("button", { name: "Join the waiting list" });
    (submit as HTMLElement).focus();
    fireEvent.keyDown(submit, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    (close as HTMLElement).focus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(submit);
    // A mid-dialog Tab never lands on the page behind.
    const email = inDialog.getByLabelText("Email");
    (email as HTMLElement).focus();
    fireEvent.keyDown(email, { key: "Tab" });
    expect((dialog as HTMLElement).contains(document.activeElement)).toBe(true);
  });
});

describe("WP-3 pure-abandon close", () => {
  const paths = [
    ["Escape", (dialog: HTMLElement) => fireEvent.keyDown(dialog, { key: "Escape" })],
    ["backdrop click", () => fireEvent.click(document.querySelector(".sheet-dimmer")!)],
    ["close control", (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole("button", { name: "Close" }))],
  ] as const;

  for (const [name, dismiss] of paths) {
    it(`${name} closes, returns focus to Join, and preserves typed values for reopen`, async () => {
      mockTurnstile();
      mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
      render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
      const join = await findJoinButton();
      // A real click focuses the trigger first; fireEvent.click does not. The
      // primitive restores to the opener, so mirror the browser here.
      join.focus();
      fireEvent.click(join);
      const dialog = (await screen.findByRole("dialog")) as HTMLElement;
      await flushWidget();

      fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "ada@example.com" } });
      fireEvent.click(within(dialog).getByLabelText(/Email and text/));
      fireEvent.change(within(dialog).getByLabelText("Phone number"), { target: { value: "5035550100" } });

      dismiss(dialog);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(join);
      expect(join.getAttribute("aria-expanded")).toBe("false");
      expect(document.body.style.overflow).toBe("");
      expect(backgroundInert()).toBe(false);

      fireEvent.click(join);
      const reopened = (await screen.findByRole("dialog")) as HTMLElement;
      await flushWidget();
      expect((within(reopened).getByLabelText("Email") as HTMLInputElement).value).toBe("ada@example.com");
      expect((within(reopened).getByLabelText(/Email and text/) as HTMLInputElement).checked).toBe(true);
      expect((within(reopened).getByLabelText("Phone number") as HTMLInputElement).value).toBe("5035550100");
    });
  }

  it("swipe-down from the head dismisses; swipes from the scrolling body do not", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const join = await findJoinButton();
    // A real click focuses the trigger first; fireEvent.click does not. The
    // primitive restores to the opener, so mirror the browser here.
    join.focus();
    fireEvent.click(join);
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;

    const head = dialog.querySelector(".sheet-head")!;
    fireEvent.touchStart(head, { touches: [{ clientY: 100 }] });
    fireEvent.touchEnd(head, { changedTouches: [{ clientY: 200 }] });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(join);

    fireEvent.click(join);
    const reopened = (await screen.findByRole("dialog")) as HTMLElement;
    const email = within(reopened).getByLabelText("Email");
    fireEvent.touchStart(email, { touches: [{ clientY: 300 }] });
    fireEvent.touchEnd(email, { changedTouches: [{ clientY: 500 }] });
    expect(screen.getByRole("dialog")).toBeDefined();
  });

  it("validation failure never closes the sheet and entered values survive", async () => {
    mockTurnstile();
    mockFetch({
      "/api/v1/account/waitlist": signedOutStatus(),
      "/api/v1/account": { status: 400, json: { code: "validation_error", detail: "email: enter a valid email address; phone: enter your phone number" } },
    });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    fireEvent.click(await findJoinButton());
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    await flushWidget();

    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "bad" } });
    fireEvent.click(within(dialog).getByLabelText(/Email and text/));
    fireEvent.change(within(dialog).getByLabelText("Phone number"), { target: { value: "123" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);

    await within(dialog).findByText("Some fields need attention before joining the waiting list.");
    expect(screen.getByRole("dialog")).toBeDefined();
    expect((within(dialog).getByLabelText("Email") as HTMLInputElement).value).toBe("bad");
    expect((within(dialog).getByLabelText("Phone number") as HTMLInputElement).value).toBe("123");
  });
});

describe("WP-4 recognized inside, stranded inline", () => {
  it("code state renders in the sheet, strands inline on close, and reopens at the alert step", async () => {
    mockTurnstile();
    const { calls } = mockFetch({
      "/api/v1/account/waitlist": signedOutStatus(),
      "/api/v1/account": { status: 200, json: { data: { recognized: true, email: "willa@example.com", delivery: "sent" } } },
      "/api/v1/account/waitlist/code": { status: 200, json: { data: { delivery: "sent" } } },
    });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const join = await findJoinButton();
    // Mirror a real click (which focuses the trigger): the primitive restores
    // to this opener on close, then the stranded effect must win over it.
    join.focus();
    fireEvent.click(join);
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    await flushWidget();
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "willa@example.com" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);

    // The code state renders INSIDE the sheet, focus to its heading.
    const codeHeading = await within(dialog).findByText("Check your email for a code");
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(within(dialog).getByText(/This email already has an account — we've sent a 6-digit code to willa@example.com/)).toBeDefined();
    expect(document.activeElement).toBe(codeHeading);
    expect(document.querySelector('[role="alert"]')).toBeNull();

    // Resend still works from inside the sheet.
    fireEvent.click(within(dialog).getByRole("button", { name: "Send a new code" }));
    await within(dialog).findByText("We’ve emailed you a 6-digit code.");
    expect(calls.filter((c) => c.url === "/api/v1/account/waitlist/code")).toHaveLength(1);

    // "Use a different email" inside the sheet returns to the alert step inside the sheet.
    fireEvent.click(within(dialog).getByRole("button", { name: "Use a different email" }));
    expect(within(dialog).getByLabelText("Email")).toBeDefined();
    expect(screen.getByRole("dialog")).toBeDefined();

    // Re-recognize, then close mid-code-entry: the code state strands inline.
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "willa@example.com" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);
    await within(dialog).findByText("Check your email for a code");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    const block = screen.getByTestId("waitlist-block");
    const inlineHeading = within(block).getByText("Check your email for a code");
    expect(document.activeElement).toBe(inlineHeading);
    expect(within(block).getByLabelText("6-digit code from your email")).toBeDefined();

    // From the stranded inline state, "Use a different email" reopens the sheet at the alert step.
    fireEvent.click(within(block).getByRole("button", { name: "Use a different email" }));
    const reopened = (await screen.findByRole("dialog")) as HTMLElement;
    expect(within(reopened).getByLabelText("Email")).toBeDefined();
  });
});

describe("reopen-then-abandon (repair addendum 1)", () => {
  const paths = [
    ["Escape", (dialog: HTMLElement) => fireEvent.keyDown(dialog, { key: "Escape" })],
    ["backdrop click", () => fireEvent.click(document.querySelector(".sheet-dimmer")!)],
    ["close control", (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole("button", { name: "Close" }))],
  ] as const;

  /** Drive to the reopened sheet: open → recognized → strand inline → "Use a different email". */
  async function reachReopenedSheet(): Promise<{ join: HTMLElement; dialog: HTMLElement }> {
    mockTurnstile();
    mockFetch({
      "/api/v1/account/waitlist": signedOutStatus(),
      "/api/v1/account": { status: 200, json: { data: { recognized: true, email: "willa@example.com", delivery: "sent" } } },
    });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const join = await findJoinButton();
    join.focus();
    fireEvent.click(join);
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    await flushWidget();
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "willa@example.com" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);
    await within(dialog).findByText("Check your email for a code");

    // Close mid-code-entry: the code state strands inline, focus to its heading.
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    const block = screen.getByTestId("waitlist-block");
    expect(document.activeElement).toBe(within(block).getByText("Check your email for a code"));

    // "Use a different email" reopens the sheet at the alert step. The clicked
    // button unmounts in the same commit the Sheet mounts, so the primitive's
    // opener capture reads <body> and its restore skips — the reopen path the
    // primitive cannot cover alone. A real click focuses the button first.
    const different = within(block).getByRole("button", { name: "Use a different email" });
    different.focus();
    fireEvent.click(different);
    const reopened = (await screen.findByRole("dialog")) as HTMLElement;
    expect(within(reopened).getByLabelText("Email")).toBeDefined();
    return { join: await findJoinButton(), dialog: reopened };
  }

  for (const [name, dismiss] of paths) {
    it(`${name} from the reopened sheet returns focus to Join`, async () => {
      const { join, dialog } = await reachReopenedSheet();
      dismiss(dialog);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(join);
      expect(join.getAttribute("aria-expanded")).toBe("false");
    });
  }
});

describe("WP-5 success", () => {
  it("direct join from the sheet closes it and lands focus on the success heading", async () => {
    mockTurnstile();
    mockFetch({
      "/api/v1/account/waitlist": [
        signedOutStatus(),
        signedInStatus({
          on_list: true,
          user: { name: "", email_verified: false, sms_opt_in: false, alert_phone_verified: false, profile_complete: true },
          channels: [],
          held: ["Verify your email (enter the 6-digit code we emailed you)"],
        }),
      ],
      "/api/v1/account": { status: 201, json: { data: { verification: { email: "sent", phone: null }, waitlist: { joined: true } } } },
    });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const directJoin = await findJoinButton();
    // Mirror a real click (which focuses the trigger): the primitive restores
    // to this opener on close, then the success effect must win over it.
    directJoin.focus();
    fireEvent.click(directJoin);
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    await flushWidget();
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "ada@example.com" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);

    await screen.findByText("You’re on the waiting list for Lonely Bloom — glad to have you here.");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement?.id).toBe("waitlist-success-title");
    expect(screen.getByText("One last step so your alerts can reach you")).toBeDefined();
  });

  it("in-sheet code verification closes the sheet and lands focus on the success heading", async () => {
    mockTurnstile();
    const { calls } = mockFetch({
      "/api/v1/account/waitlist": [signedOutStatus(), signedInStatus({ on_list: true })],
      "/api/v1/account": { status: 200, json: { data: { recognized: true, email: "willa@example.com", delivery: "sent" } } },
      "/api/v1/account/waitlist/verify": {
        status: 200,
        json: { data: { variety: VARIETY.slug, joined: true, on_list: true, channels: ["email"], held: [], email_verified: true } },
      },
    });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    const verifyJoin = await findJoinButton();
    // Mirror a real click (which focuses the trigger): the primitive restores
    // to this opener on close, then the success effect must win over it.
    verifyJoin.focus();
    fireEvent.click(verifyJoin);
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    await flushWidget();
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "willa@example.com" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);

    await within(dialog).findByText("Check your email for a code");
    const codeInput = within(dialog).getByLabelText("6-digit code from your email");
    fireEvent.change(codeInput, { target: { value: "123456" } });
    fireEvent.submit(codeInput.closest("form")!);

    await screen.findByText("You’re on the waiting list for Lonely Bloom — glad to have you here.");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement?.id).toBe("waitlist-success-title");
    const verifies = calls.filter((c) => c.url === "/api/v1/account/waitlist/verify");
    expect(verifies).toHaveLength(1);
    expect(verifies[0]!.body).toEqual({ email: "willa@example.com", code: "123456" });
  });
});

describe("WP-6 floor landings", () => {
  it("verify landing renders the code form inline with JS on, never behind the button", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} floor={{ kind: "verify", codeError: null }} />);
    // Pre-fetch floor.
    expect(screen.getByLabelText("6-digit code from your email")).toBeDefined();
    await act(async () => {});
    // Enhanced render: inline, no invitation button anywhere.
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(document.querySelector('[aria-haspopup="dialog"]')).toBeNull();
    expect(screen.getByTestId("waitlist-block")).toBeDefined();
  });

  it("recognized landing renders the code state inline with JS on", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(
      <WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} floor={{ kind: "recognized", email: "willa@example.com", codeError: null }} />,
    );
    expect(screen.getByLabelText("6-digit code from your email")).toBeDefined();
    await screen.findByRole("button", { name: "Send a new code" });
    expect(document.querySelector('[aria-haspopup="dialog"]')).toBeNull();
    expect(screen.getByText(/This email already has an account — we've sent a 6-digit code to willa@example.com/)).toBeDefined();
  });

  it("active landing renders the joined state inline with JS on", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(
      <WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} floor={{ kind: "active", channels: ["email", "sms"], held: false }} />,
    );
    expect(screen.getByText("You’re on the waiting list for Lonely Bloom — glad to have you here.")).toBeDefined();
    await act(async () => {});
    expect(document.querySelector('[aria-haspopup="dialog"]')).toBeNull();
  });

  it("error landing renders the full form inline with JS on, values preserved", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": signedOutStatus() });
    render(
      <WaitlistBlock
        varietySlug={VARIETY.slug}
        varietyName={VARIETY.name}
        floor={{ kind: "error", errors: ["email_invalid", "phone_invalid"], email: "bad", channel: "sms", phone: "123" }}
      />,
    );
    expect((screen.getByLabelText("Email") as HTMLInputElement).id).toBe("waitlist-floor-email");
    await act(async () => {});
    // Enhanced error render: the inline form (not the invitation), values carried.
    expect(document.querySelector('[aria-haspopup="dialog"]')).toBeNull();
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("bad");
  });

  it("fetch failure keeps the full floor form on screen", async () => {
    mockTurnstile();
    mockFetch({ "/api/v1/account/waitlist": { status: 500, json: { code: "error", detail: "boom" } } });
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    await screen.findByText("We couldn't check your account status just now — you can still join the waiting list below.");
    expect((screen.getByLabelText("Email") as HTMLInputElement).id).toBe("waitlist-floor-email");
    expect(document.querySelector('[aria-haspopup="dialog"]')).toBeNull();
  });
});

describe("WP-8 busy close guard", () => {
  it("close requests during an in-flight submit do not close the sheet", async () => {
    mockTurnstile();
    let resolveJoin!: (v: { ok: boolean; status: number; json: () => Promise<unknown> }) => void;
    const gate = new Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>((res) => {
      resolveJoin = res;
    });
    const statusBefore = signedOutStatus();
    const statusAfter = signedInStatus({ on_list: true });
    let statusCalls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, _init?: { method?: string; body?: string }) => {
        const path = String(url).split("?")[0]!;
        if (path === "/api/v1/account/waitlist") {
          statusCalls += 1;
          const route = statusCalls > 1 ? statusAfter : statusBefore;
          return { ok: true, status: 200, json: async () => route.json };
        }
        if (path === "/api/v1/account") return gate;
        return { ok: false, status: 404, json: async () => ({ code: "not_found", detail: "no mock" }) };
      }),
    );
    render(<WaitlistBlock varietySlug={VARIETY.slug} varietyName={VARIETY.name} />);
    fireEvent.click(await findJoinButton());
    const dialog = (await screen.findByRole("dialog")) as HTMLElement;
    await flushWidget();
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "ada@example.com" } });
    fireEvent.submit(within(dialog).getByLabelText("Email").closest("form")!);

    await within(dialog).findByRole("button", { name: "Joining…" });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(document.querySelector(".sheet-dimmer")!);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog")).toBeDefined();

    await act(async () => {
      resolveJoin({ ok: true, status: 201, json: async () => ({ data: { verification: { email: "sent", phone: null }, waitlist: { joined: true } } }) });
    });
    await screen.findByText("You’re on the waiting list for Lonely Bloom — glad to have you here.");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
