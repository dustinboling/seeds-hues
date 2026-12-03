/**
 * The Save control (SPEC §5.1, UI-DESIGN §1): the variety page header's
 * save block — the shipped .btn btn-secondary verbatim + the bookmark
 * glyph, the saved dress in the pressed language, the reserved 72px block,
 * and the C-2 state summary updating in place. The variety page is the
 * ONLY save surface; no card anywhere carries this control (WL-4).
 *
 * SSR renders the no-JS floor: a plain link to /account?return=… (no save
 * flag) over an empty reserved summary box — the server cannot resolve
 * the session, so it claims nothing. The client resolves membership, then
 * renders the signed-in button (+ picker) or the signed-out link (with
 * the save flag, so the return reopens the picker exactly once).
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BookmarkIcon } from "../icons";
import { C1_SAVE, C2_NOT_SAVED } from "./copy";
import { fetchMembership } from "./api";
import { SAVE_HASH, formatSaveSummary, isOffline } from "./lib";
import type { WishlistList } from "./types";
import { ListPicker, type PickerInitial } from "./ListPicker";

type Resolved =
  | { signedIn: false }
  | { signedIn: true; lists: WishlistList[]; memberIds: number[] }
  | { signedIn: true; loadError: "offline" | "failed" };

const noopSubscribe = () => () => {};

export function SaveControl({ slug, varietyName }: { slug: string; varietyName: string }) {
  // Hydration-safe (the GuideTabs pattern): false on the server and during
  // hydration — the first client render matches SSR exactly (plain link, no
  // flag) — true once running in the browser, with no setState-in-effect.
  const js = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [resolved, setResolved] = useState<Resolved | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerInitial, setPickerInitial] = useState<PickerInitial | null>(null);
  const saveConsumed = useRef(false);

  useEffect(() => {
    let live = true;
    void fetchMembership(slug).then((r) => {
      if (!live) return;
      let next: Resolved;
      if ((r.ok && !r.data.signed_in) || (!r.ok && r.status === 401)) {
        next = { signedIn: false };
      } else if (r.ok && r.data.signed_in) {
        next = { signedIn: true, lists: r.data.lists, memberIds: r.data.member_list_ids };
      } else {
        // A failed membership read leaves the control working (SPEC
        // §5.1): neutral dress, and the picker re-reads on open.
        next = { signedIn: true, loadError: !r.ok && r.code === "network" && isOffline() ? "offline" : "failed" };
      }
      setResolved(next);
      // The return landing (SPEC §3.3 step 4): #save opens the picker exactly
      // once, with nothing auto-saved. The hash is consumed by replaceState —
      // no history entry, no second opening. It runs here, on the membership
      // read that resolves the session, so the picker opens on fresh data.
      if (saveConsumed.current) return;
      if (typeof window === "undefined" || window.location.hash !== SAVE_HASH) return;
      saveConsumed.current = true;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      if (!next.signedIn) return;
      setPickerInitial("loadError" in next ? { loadError: next.loadError } : { lists: next.lists, memberIds: next.memberIds });
      setPickerOpen(true);
    });
    return () => {
      live = false;
    };
  }, [slug]);

  /** Open the picker, re-reading membership first (SPEC §5.1). */
  async function open(): Promise<void> {
    const r = await fetchMembership(slug);
    if ((r.ok && !r.data.signed_in) || (!r.ok && r.status === 401)) {
      setResolved({ signedIn: false });
      return;
    }
    if (r.ok && r.data.signed_in) {
      const fresh = { lists: r.data.lists, memberIds: r.data.member_list_ids };
      setResolved({ signedIn: true, ...fresh });
      setPickerInitial(fresh);
      setPickerOpen(true);
      return;
    }
    // The re-read failed: open on the last-known state (loaded data
    // stays; writes will surface the failure in place).
    if (resolved && resolved.signedIn && !("loadError" in resolved)) {
      setPickerInitial({ lists: resolved.lists, memberIds: resolved.memberIds });
    } else {
      setPickerInitial({ loadError: !r.ok && r.code === "network" && isOffline() ? "offline" : "failed" });
    }
    setPickerOpen(true);
  }

  function retryOpen(): void {
    setPickerOpen(false);
    setPickerInitial(null);
    void open();
  }

  const memberNames =
    resolved && resolved.signedIn && !("loadError" in resolved)
      ? resolved.memberIds.map((id) => resolved.lists.find((l) => l.id === id)?.name).filter((n): n is string => n !== undefined)
      : [];
  const saved = memberNames.length > 0;
  const summary = resolved === null ? "" : resolved.signedIn && "loadError" in resolved ? C2_NOT_SAVED : formatSaveSummary(memberNames);
  // Raw (slugs are URL-safe): the no-JS floor reads /account?return=/variety/{slug} exactly.
  const returnHref = `/account?return=/variety/${slug}${js ? "&save=1" : ""}`;

  // Unknown session (SSR included) renders the signed-out link: the no-JS
  // floor, and the hydration-safe first paint. Only a known signed-in
  // session — or a failed read that leaves the control working — renders
  // the button that opens the picker.
  const control =
    resolved === null || !resolved.signedIn ? (
      <a className="btn btn-secondary save-control" href={returnHref}>
        <span className="save-control-glyph" aria-hidden="true">
          <BookmarkIcon />
        </span>
        {C1_SAVE}
      </a>
    ) : (
      <button type="button" className={`btn btn-secondary save-control${saved ? " save-control-saved" : ""}`} onClick={() => void open()}>
        <span className="save-control-glyph" aria-hidden="true">
          <BookmarkIcon />
        </span>
        {C1_SAVE}
      </button>
    );

  return (
    <div className="save-block">
      {control}
      <p className="save-summary">{summary}</p>
      {/* Ada B1: the variety page's persistent announcement region, present
          before any change and never remounted. Toggles speak through the
          picker's own in-panel region (B2) — this region stays silent so
          no change ever announces twice. */}
      <p aria-live="polite" aria-atomic="true" className="sr-only" data-testid="save-live-region">
        {""}
      </p>
      {pickerOpen && pickerInitial ? (
        <ListPicker
          varietySlug={slug}
          varietyName={varietyName}
          initial={pickerInitial}
          onMembershipChange={(lists, memberIds) => setResolved({ signedIn: true, lists, memberIds })}
          onSessionExpired={() => {
            setPickerOpen(false);
            setPickerInitial(null);
            setResolved({ signedIn: false });
          }}
          onRetry={retryOpen}
          onClose={() => {
            setPickerOpen(false);
            setPickerInitial(null);
          }}
        />
      ) : null}
    </div>
  );
}
