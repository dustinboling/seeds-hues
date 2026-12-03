// @vitest-environment jsdom
/**
 * WL-3 signed-out flow: Save while signed out navigates to /account with a
 * validated return intent and the C-3 context line; after sign-in OR fresh
 * account creation the visitor lands back on the variety page with the
 * picker open exactly once and nothing auto-saved. Forged returns fall
 * back; the no-JS link carries no save flag and lands on /account.
 */
import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountPage } from "../../src/components/account/AccountPage";
import { CreateAccountForm } from "../../src/components/account/CreateAccountForm";
import { SaveControl } from "../../src/components/wishlist/SaveControl";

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
    calls.push({ url: String(url), method: init?.method ?? "GET", body: init?.body ? (JSON.parse(init.body) as unknown) : undefined });
    const queue = queues[String(url).split("?")[0]!] ?? queues[String(url)];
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
  window.location.hash = "";
});

const SLUG = "lonely-bloom";
const NAME = "Lonely Bloom";
const RETURN = `/variety/${SLUG}`;

function signedOutMembership(): MockRoute {
  return { status: 200, json: { data: { signed_in: false } } };
}

function signedInMembership(): MockRoute {
  return {
    status: 200,
    json: { data: { signed_in: true, variety: { slug: SLUG, name: NAME }, member_list_ids: [], lists: [] } },
  };
}

describe("WL-3 signed-out flow", () => {
  it("SSR (no-JS floor): Save is a plain link to /account?return=… with NO save flag", () => {
    const html = renderToString(<SaveControl slug={SLUG} varietyName={NAME} />);
    expect(html).toContain(`<a `);
    expect(html).toContain(`href="/account?return=/variety/${SLUG}"`);
    expect(html).not.toContain("save=1");
    expect(html).toContain("Save to a list");
  });

  it("signed out with JS: Save links to /account with the validated return + save flag", async () => {
    mockFetch({ "/api/v1/account/lists/membership": signedOutMembership() });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);
    const link = (await screen.findByRole("link", { name: "Save to a list" })) as HTMLAnchorElement;
    const url = new URL(link.href);
    expect(url.pathname).toBe("/account");
    expect(url.searchParams.get("return")).toBe(RETURN);
    expect(url.searchParams.get("save")).toBe("1");
  });

  it("the /account surface shows the C-3 named context line above the shipped forms", async () => {
    mockFetch({ "/api/v1/account/me": { status: 200, json: { data: { signed_in: false } } } });
    render(<AccountPage siteKey={null} deleted={false} returnTo={RETURN} returnVarietyName={NAME} saveIntent={true} />);
    const line = await screen.findByText("Sign in to save Lonely Bloom to a list.");
    expect(line).toBeDefined();
    // Above the forms: it precedes both section headings in document order.
    const create = screen.getByRole("heading", { name: "New here? Create an account" });
    expect(line.compareDocumentPosition(create) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("after sign-in with the save flag, the visitor navigates back once (return + #save)", async () => {
    mockTurnstile();
    mockFetch({
      "/api/v1/account/me": { status: 200, json: { data: { signed_in: false } } },
      "/api/v1/account/sign-in": { status: 200, json: { data: { next: "/account" } } },
    });
    const navigateFn = vi.fn();
    render(
      <AccountPage siteKey="test-site-key" deleted={false} returnTo={RETURN} returnVarietyName={NAME} saveIntent={true} navigateFn={navigateFn} />,
    );
    await act(async () => {});
    fireEvent.change(document.getElementById("signin-email") as HTMLInputElement, { target: { value: "julie@example.com" } });
    fireEvent.change(document.getElementById("signin-phone") as HTMLInputElement, { target: { value: "(503) 555-0100" } });
    fireEvent.submit((document.getElementById("signin-email") as HTMLElement).closest("form")!);

    await waitFor(() => {
      expect(navigateFn).toHaveBeenCalledTimes(1);
    });
    expect(navigateFn).toHaveBeenCalledWith(`${RETURN}#save`);
  });

  it("after fresh account creation with the save flag, verify lands back on the variety page", async () => {
    mockTurnstile();
    const navigateFn = vi.fn();
    mockFetch({
      "/api/v1/account": { status: 201, json: { data: { verification: { email: "sent", phone: null }, next: "/account" } } },
      "/api/v1/account/email/verify": { status: 200, json: { data: { email_verified: true } } },
    });
    render(<CreateAccountForm siteKey="test-site-key" navigateFn={navigateFn} nextOverride={`${RETURN}#save`} />);
    await act(async () => {});
    fireEvent.change(document.getElementById("create-name") as HTMLInputElement, { target: { value: "Julie" } });
    fireEvent.change(document.getElementById("create-email") as HTMLInputElement, { target: { value: "julie@example.com" } });
    fireEvent.change(document.getElementById("create-phone") as HTMLInputElement, { target: { value: "(503) 555-0100" } });
    fireEvent.change(document.getElementById("create-zip") as HTMLInputElement, { target: { value: "97205" } });
    fireEvent.submit((document.getElementById("create-name") as HTMLElement).closest("form")!);

    await screen.findByText("Your account is ready and you’re signed in.");
    fireEvent.change(document.getElementById("signup-code") as HTMLInputElement, { target: { value: "123456" } });
    fireEvent.submit((document.getElementById("signup-code") as HTMLElement).closest("form")!);
    await waitFor(() => {
      expect(navigateFn).toHaveBeenCalledWith(`${RETURN}#save`);
    });
  });

  it("the return landing opens the picker exactly once and auto-saves nothing", async () => {
    window.location.hash = "#save";
    const replaceState = vi.spyOn(window.history, "replaceState");
    const { calls } = mockFetch({ "/api/v1/account/lists/membership": signedInMembership() });
    render(<SaveControl slug={SLUG} varietyName={NAME} />);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeDefined();
    // The hash is consumed (replaceState: no history entry), so a second opener finds nothing.
    await waitFor(() => {
      expect(replaceState).toHaveBeenCalled();
    });
    expect(window.location.hash).toBe("");
    expect(calls.filter((c) => c.url === "/api/v1/account/lists/items/add")).toHaveLength(0);
    expect(calls.filter((c) => c.url === "/api/v1/account/lists/items/remove")).toHaveLength(0);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    replaceState.mockRestore();
  });

  it("a forged return renders plain /account (no context line) and stays after sign-in", async () => {
    mockTurnstile();
    mockFetch({
      "/api/v1/account/me": [
        { status: 200, json: { data: { signed_in: false } } },
        { status: 200, json: { data: { signed_in: true, user: { name: "Julie", email: "j@example.com" } } } },
      ],
      "/api/v1/account/sign-in": { status: 200, json: { data: { next: "/account" } } },
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": { status: 200, json: { data: [] } },
    });
    const navigateFn = vi.fn();
    // +data validates before render: a forged return arrives here as null (plain /account).
    render(<AccountPage siteKey="test-site-key" deleted={false} returnTo={null} saveIntent={false} navigateFn={navigateFn} />);
    await screen.findByRole("heading", { name: "New here? Create an account" });
    expect(screen.queryByText(/Sign in to save/)).toBeNull();
    expect(screen.queryByText("Sign in to see your wishlists.")).toBeNull();

    fireEvent.change(document.getElementById("signin-email") as HTMLInputElement, { target: { value: "julie@example.com" } });
    fireEvent.change(document.getElementById("signin-phone") as HTMLInputElement, { target: { value: "(503) 555-0100" } });
    fireEvent.submit((document.getElementById("signin-email") as HTMLElement).closest("form")!);
    await screen.findByText("Hello, Julie");
    expect(navigateFn).not.toHaveBeenCalled();
  });

  it("Q-8: return WITHOUT the save flag serves the context line only — after sign-in the visitor stays on /account", async () => {
    mockTurnstile();
    mockFetch({
      "/api/v1/account/me": [
        { status: 200, json: { data: { signed_in: false } } },
        { status: 200, json: { data: { signed_in: true, user: { name: "Julie", email: "j@example.com" } } } },
      ],
      "/api/v1/account/sign-in": { status: 200, json: { data: { next: "/account" } } },
      "/api/v1/account/alerts": { status: 200, json: { data: [] } },
      "/api/v1/account/lists": { status: 200, json: { data: [] } },
    });
    const navigateFn = vi.fn();
    render(
      <AccountPage siteKey="test-site-key" deleted={false} returnTo={RETURN} returnVarietyName={NAME} saveIntent={false} navigateFn={navigateFn} />,
    );
    expect(await screen.findByText("Sign in to save Lonely Bloom to a list.")).toBeDefined();

    fireEvent.change(document.getElementById("signin-email") as HTMLInputElement, { target: { value: "julie@example.com" } });
    fireEvent.change(document.getElementById("signin-phone") as HTMLInputElement, { target: { value: "(503) 555-0100" } });
    fireEvent.submit((document.getElementById("signin-email") as HTMLElement).closest("form")!);
    // Stays: the signed-in panel (with its Your wishlists landing) swaps in; no navigation.
    await screen.findByText("Hello, Julie");
    expect(navigateFn).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Your wishlists" })).toBeDefined();
  });

  it("lists-route returns use the generic C-3 form", async () => {
    mockFetch({ "/api/v1/account/me": { status: 200, json: { data: { signed_in: false } } } });
    render(<AccountPage siteKey={null} deleted={false} returnTo="/account/lists" returnVarietyName={null} saveIntent={true} />);
    expect(await screen.findByText("Sign in to see your wishlists.")).toBeDefined();
  });
});
