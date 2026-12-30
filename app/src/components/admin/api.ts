/**
 * Browser-side JSON calls to the app's own admin handlers (the
 * review-decide and per-section action endpoints). Same-origin
 * relative paths, the Cloudflare Access cookie attached, no-store. The
 * handlers answer v2's sheet-JSON vocabulary ({ok, redirect?, message?,
 * errors?}) — the forms follow `redirect` on success and render
 * `message` with values preserved on failure.
 */

/**
 * Marks the call as a page's own, so an ended Cloudflare Access session
 * answers 401 instead of redirecting the call to a login page on another
 * origin (which a fetch can only report as "could not reach").
 */
const XHR = { "X-Requested-With": "XMLHttpRequest" } as const;
const SIGNED_OUT = "Your admin session ended. Reload the page to sign in again.";

export type AdminResult = { ok: true; redirect: string } | { ok: false; status: number; code: string; message: string };

export async function callAdmin(path: string, body: Record<string, unknown>): Promise<AdminResult> {
  try {
    const res = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...XHR },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; redirect?: string; code?: string; message?: string };
    if (res.ok && json.ok === true) return { ok: true, redirect: typeof json.redirect === "string" ? json.redirect : "" };
    if (res.status === 401) return { ok: false, status: 401, code: json.code ?? "signed_out", message: json.message ?? SIGNED_OUT };
    return { ok: false, status: res.status, code: json.code ?? "error", message: json.message ?? `Something went wrong (${res.status}).` };
  } catch {
    return { ok: false, status: 0, code: "network", message: "Could not reach The Flower Seed Directory. Check your connection and try again." };
  }
}

export type AdminGetResult<T> = { ok: true; data: T } | { ok: false; status: number; code: string; message: string };

export async function getAdmin<T = Record<string, unknown>>(path: string): Promise<AdminGetResult<T>> {
  try {
    const res = await fetch(path, { credentials: "same-origin", headers: { Accept: "application/json", ...XHR }, cache: "no-store" });
    const json = (await res.json().catch(() => ({}))) as { data?: T; code?: string; detail?: string } | null;
    if (res.status === 401) return { ok: false, status: 401, code: json?.code ?? "signed_out", message: json?.detail ?? SIGNED_OUT };
    if (!res.ok) return { ok: false, status: res.status, code: json?.code ?? "error", message: json?.detail ?? `Something went wrong (${res.status}).` };
    // ok demands the {data} envelope: the value may be an object, an array,
    // or null per the endpoint's contract, but the property must be present.
    // An envelope-less 200 is a loud bad_response, never { ok: true, data:
    // undefined } poisoning downstream state into an all-clear.
    if (json !== null && typeof json === "object" && "data" in json) return { ok: true, data: json.data as T };
    return { ok: false, status: res.status, code: "bad_response", message: "The directory didn’t answer properly. Try again." };
  } catch {
    return { ok: false, status: 0, code: "network", message: "Could not reach The Flower Seed Directory. Check your connection and try again." };
  }
}
