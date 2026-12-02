/**
 * getAdmin() envelope rule: a response is ok ONLY when it is HTTP-ok AND
 * its parsed body carries a `data` property (the value may be an object,
 * an array, or null per the endpoint's contract — the property must be
 * present). Anything else is a loud failure, never { ok: true, data:
 * undefined } poisoning downstream state (the 2026-12-02 empty-queue
 * defect's second hole).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAdmin } from "../../src/components/admin/api";

function mockFetchOnce(status: number, payload: unknown): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: status >= 200 && status < 300,
      status,
      json: async (): Promise<unknown> => payload,
    })),
  );
}

function mockFetchInvalidJson(status: number): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: status >= 200 && status < 300,
      status,
      json: async (): Promise<unknown> => {
        throw new Error("bad json");
      },
    })),
  );
}

function mockFetchNetworkDown(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new Error("down");
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getAdmin envelope rule", () => {
  it("a 200 with a data object is ok", async () => {
    mockFetchOnce(200, { data: { totalWaiting: 7 }, meta: {} });
    const r = await getAdmin<{ totalWaiting: number }>("/api/internal/admin/home");
    expect(r).toEqual({ ok: true, data: { totalWaiting: 7 } });
  });

  it("a 200 with a data array is ok", async () => {
    mockFetchOnce(200, { data: [] });
    const r = await getAdmin<unknown[]>("/api/internal/admin/crops");
    expect(r).toEqual({ ok: true, data: [] });
  });

  it("a 200 with data null is ok (null is a contracted value, not a missing envelope)", async () => {
    mockFetchOnce(200, { data: null });
    const r = await getAdmin<null>("/api/internal/admin/home");
    expect(r).toEqual({ ok: true, data: null });
  });

  it("a 200 with an envelope-less body is bad_response, never { ok: true, data: undefined }", async () => {
    mockFetchOnce(200, { meta: { generated_at: "2026-11-24T00:00:00.000Z" } });
    const r = await getAdmin("/api/internal/admin/home");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("bad_response");
      expect(r.status).toBe(200);
      expect(r.message.length).toBeGreaterThan(0);
    }
  });

  it("a 200 with an empty-object body is bad_response", async () => {
    mockFetchOnce(200, {});
    const r = await getAdmin("/api/internal/admin/home");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("bad_response");
  });

  it("a 200 with an unparseable body is bad_response", async () => {
    mockFetchInvalidJson(200);
    const r = await getAdmin("/api/internal/admin/home");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("bad_response");
  });

  it("a 200 with a null body is bad_response", async () => {
    mockFetchOnce(200, null);
    const r = await getAdmin("/api/internal/admin/home");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("bad_response");
  });

  it("a non-ok status still passes the backend's code + detail through", async () => {
    mockFetchOnce(401, { code: "signed_out", detail: "Your admin session ended. Sign in again to pick up where you left off." });
    const r = await getAdmin("/api/internal/admin/home");
    expect(r).toEqual({ ok: false, status: 401, code: "signed_out", message: "Your admin session ended. Sign in again to pick up where you left off." });
  });

  it("a dropped connection is the network failure in plain words", async () => {
    mockFetchNetworkDown();
    const r = await getAdmin("/api/internal/admin/home");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("network");
  });
});
