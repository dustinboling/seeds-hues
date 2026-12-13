/**
 * The list page (/account/lists/{listId}, UI-DESIGN §5 as amended): the
 * 48rem work queue — heading block (back, h1, silent C-14 summary, the
 * ordering line, C-15 honesty; NO status region), §7.2 groups with the
 * plate rail and reused ListingRows, the waiting-list handoff, inline
 * rename, the quiet delete zone, and the anchored removal notice with
 * Undo at the removed group's own slot (Q-1/B-1/B-7 as amended).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Sheet } from "../ui/Sheet";
import { FieldErrorLine } from "../ui/field-states";
import { ChevronLeftIcon } from "../icons";
import { ListingRow } from "../variety/ListingRow";
import { SignedOutFrame } from "../account/SignedOutFrame";
import { callApi } from "../account/api";
import { shortCommonName } from "../../lib/format";
import { trackWaitlistJoin } from "../../lib/analytics";
import {
  C10_ALERTS_DOOR,
  C11_REMOVE,
  C12_UNDO,
  C18_EMPTY_LIST,
  C4_HEADING,
  C19_JOIN_FAILED,
  C19_LOAD_LIST,
  C19_PICKER_TOGGLE,
  C19_RETRY,
  C20_DOOR,
  C20_NOT_FOUND,
  C21_OFFLINE,
  C3_GENERIC,
  C6_BACK,
  C8_LABEL,
  C9_JOIN,
  DELETE_BODY,
  DELETE_CANCEL,
  DELETE_COMMIT,
  DELETE_RESTING,
  DELETE_TITLE,
  EMPTY_LIST_DOORS,
  ORDERING_LINE,
  RENAME_CANCEL,
  RENAME_SAVE,
  c10Joined,
  c12AnnouncementTwin,
  c12RemovedTwin,
  c16ZeroSeller,
  C17_TERMINAL,
  c19RemoveFailed,
  c22Held,
  c15Honesty,
} from "./copy";
import { addToList, fetchListDetail, fetchLists, joinWaitlist, removeFromList, renameList, deleteList } from "./api";
import {
  duplicateLineFor,
  isOffline,
  isSessionExpired,
  orderDetailItems,
  validateListName,
  writeDeletedListName,
} from "./lib";
import type { WishlistDetail, WishlistDetailItem, WishlistList } from "./types";
import { CountsLine } from "./CountsLine";
import { WishlistRail } from "./WishlistRail";

type Phase = "loading" | "signed-out" | "ready" | "failed" | "not-found";

/** Layout effect on the client, passive on the server (React warns for a bare useLayoutEffect during SSR). */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface Notice {
  key: number;
  /** The removed item's index in the ordered list at removal time (the notice's slot). */
  index: number;
  /** True when the removed group was the last one (the notice itself is the focus landing). */
  last: boolean;
  item: WishlistDetailItem;
  listName: string;
}

type FocusIntent = { kind: "h2"; itemId: number } | { kind: "notice" } | { kind: "h1" } | { kind: "rename" } | null;

let noticeKey = 0;

interface ListState {
  phase: Exclude<Phase, "loading">;
  offline: boolean;
  detail: WishlistDetail | null;
}

/** The mount/retry read as data (no setters): callers commit it, the effect in .then like the index. */
async function readListState(numericId: number): Promise<ListState> {
  if (numericId < 0) return { phase: "not-found", offline: false, detail: null };
  const me = await callApi<{ signed_in: boolean }>("/api/v1/account/me", undefined, "GET");
  if (!me.ok && me.code === "network" && isOffline()) return { phase: "failed", offline: true, detail: null };
  if (!me.ok || !me.data.signed_in) return { phase: "signed-out", offline: false, detail: null };
  const r = await fetchListDetail(numericId);
  if (!r.ok && isSessionExpired(r.status)) return { phase: "signed-out", offline: false, detail: null };
  if (!r.ok && r.status === 404) return { phase: "not-found", offline: false, detail: null };
  if (!r.ok) return { phase: "failed", offline: r.code === "network" && isOffline(), detail: null };
  return { phase: "ready", offline: false, detail: r.data };
}

export function ListPage({
  siteKey,
  listId,
  navigateFn = (href: string) => window.location.assign(href),
}: {
  siteKey: string | null;
  listId: string;
  navigateFn?: (href: string) => void;
}) {
  const numericId = /^\d{1,12}$/.test(listId) ? Number(listId) : -1;
  const [phase, setPhase] = useState<Phase>("loading");
  const [offline, setOffline] = useState(false);
  const [detail, setDetail] = useState<WishlistDetail | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [removeError, setRemoveError] = useState<{ itemId: number; line: string } | null>(null);
  const [undoError, setUndoError] = useState<string | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [knownLists, setKnownLists] = useState<WishlistList[] | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [joinState, setJoinState] = useState<Record<number, "joining" | "joined" | "held" | "failed" | "refresh-failed">>({});

  const rootRef = useRef<HTMLElement | null>(null);
  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const renameFieldRef = useRef<HTMLInputElement | null>(null);
  const renameButtonRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const focusIntent = useRef<FocusIntent>(null);

  const readDetail = useCallback(async (): Promise<void> => {
    const next = await readListState(numericId);
    setOffline(next.offline);
    setDetail(next.detail);
    setPhase(next.phase);
  }, [numericId]);

  useEffect(() => {
    let live = true;
    void readListState(numericId).then((next) => {
      if (!live) return;
      setOffline(next.offline);
      setDetail(next.detail);
      setPhase(next.phase);
    });
    return () => {
      live = false;
    };
  }, [numericId]);

  // Consume focus intents after the render that honors them committed.
  // A layout effect: focus must land synchronously with the commit that
  // renders its target, so an async settle (Undo) can never paint — or
  // poll — the new DOM with focus still on the old landing.
  useIsomorphicLayoutEffect(() => {
    const intent = focusIntent.current;
    if (!intent) return;
    focusIntent.current = null;
    if (intent.kind === "notice") noticeRef.current?.focus();
    else if (intent.kind === "h1") h1Ref.current?.focus();
    else if (intent.kind === "rename") renameButtonRef.current?.focus();
    else rootRef.current?.querySelector<HTMLElement>(`#group-h2-${intent.itemId}`)?.focus();
  });

  // Entering rename mode focuses the field.
  useEffect(() => {
    if (renaming) renameFieldRef.current?.focus();
  }, [renaming]);

  if (phase === "loading") {
    return (
      <article className="form-page" aria-busy="true">
        <p className="sr-only">Loading this list…</p>
        <div aria-hidden="true">
          <div className="wishlist-list">
            <span className="wishlist-skel-line" style={{ display: "block", height: "44px", width: "7rem" }} />
            <span className="wishlist-skel-line" style={{ display: "block", height: "2.25rem", width: "55%", marginTop: "1rem" }} />
            <span className="wishlist-skel-line" style={{ display: "block", height: "1.3rem", width: "40%", marginTop: "0.625rem" }} />
            <span className="wishlist-skel-line" style={{ display: "block", height: "1.25rem", width: "60%", marginTop: "0.5rem" }} />
            <span className="wishlist-skel-line" style={{ display: "block", height: "1.375rem", width: "100%", marginTop: "0.625rem" }} />
            {Array.from({ length: 3 }, (_, g) => (
              <div key={g} className="wishlist-group">
                <div className="wishlist-group-head">
                  <span className="wishlist-rail wishlist-skel-rail" />
                  <div className="wishlist-group-main">
                    <span className="wishlist-skel-line" style={{ display: "block", height: "1.5rem", width: "50%" }} />
                    <span className="wishlist-skel-line" style={{ display: "block", height: "1.25rem", width: "35%", marginTop: "0.125rem" }} />
                  </div>
                  <span className="wishlist-skel-btn" style={{ display: "block", width: "88px", height: "44px" }} />
                </div>
                <div className="wishlist-group-body listing-stack">
                  {Array.from({ length: 2 }, (_, c) => (
                    <div key={c} className="listing-card">
                      <span className="wishlist-skel-line" style={{ display: "block", height: "1.5rem", width: "55%" }} />
                      <span className="wishlist-skel-line" style={{ display: "block", height: "1.25rem", width: "40%", marginTop: "0.25rem" }} />
                      <span className="wishlist-skel-line" style={{ display: "block", height: "1.25rem", width: "50%", marginTop: "0.375rem" }} />
                      <span style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem" }}>
                        <span className="wishlist-skel-pill" style={{ display: "block", width: "7.5rem", height: "44px" }} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </article>
    );
  }

  if (phase === "signed-out") {
    return (
      <SignedOutFrame
        siteKey={siteKey}
        deleted={false}
        contextLine={C3_GENERIC}
        onSignedIn={() => void readDetail()}
        nextOverride={`/account/lists/${listId}`}
      />
    );
  }

  if (phase === "not-found") {
    return (
      <article className="form-page" aria-labelledby="wishlist-missing-title">
        <h1 id="wishlist-missing-title" className="page-title">
          {C20_NOT_FOUND}
        </h1>
        <p>
          <a href="/account/lists">{C20_DOOR}</a>
        </p>
      </article>
    );
  }

  if (phase === "failed" || !detail) {
    return (
      <article className="form-page" aria-labelledby="wishlist-failed-title">
        <h1 id="wishlist-failed-title" className="page-title">
          {C4_HEADING}
        </h1>
        <p className="form-message-alert">{offline ? C21_OFFLINE : C19_LOAD_LIST}</p>
        <div>
          <button type="button" className="btn btn-secondary" onClick={() => void readDetail()}>
            {C19_RETRY}
          </button>
        </div>
      </article>
    );
  }

  const items = orderDetailItems(detail.items);
  const readyCount = items.filter((i) => !i.terminal && i.listings.some((l) => l.availability === "in_stock")).length;

  async function remove(item: WishlistDetailItem, index: number, total: number): Promise<void> {
    const d = detail;
    if (!d) return;
    const varietyName = item.terminal || !item.variety ? item.variety_name : item.variety.varietyName;
    const ordered = orderDetailItems(d.items.filter((i) => i.id !== item.id));
    const last = index >= total - 1;
    const key = ++noticeKey;
    const prevNotice = notice;
    setNotice({ key, index, last: last && total > 1, item, listName: d.list.name });
    setDetail({ ...d, items: d.items.filter((i) => i.id !== item.id) });
    setRemoveError(null);
    setUndoError(null);
    // Focus landings (Ada C-a as amended): first/middle → the next
    // group's h2; last (others remain) → the notice container itself;
    // only group → the list h1.
    if (total === 1) focusIntent.current = { kind: "h1" };
    else if (last) focusIntent.current = { kind: "notice" };
    else focusIntent.current = { kind: "h2", itemId: ordered[index]!.id };
    // Remove always sends the stored variety id: merged rows answer to
    // their survivor through the seam's identity resolution, and terminal
    // groups have no slug at all (Q-2/BB-1).
    const r = await removeFromList(d.list.id, item.variety_id);
    if (!r.ok && isSessionExpired(r.status)) {
      setNotice(null);
      setPhase("signed-out");
      return;
    }
    if (!r.ok) {
      // Revert idempotently: only this removal's own group moves, and the
      // notice it replaced is restored (a failed second removal does not
      // eat the earlier notice).
      setDetail((prev) => (prev && !prev.items.some((i) => i.id === item.id) ? { ...prev, items: [...prev.items, item] } : prev));
      setNotice((prev) => (prev && prev.key === key ? prevNotice : prev));
      setRemoveError({ itemId: item.id, line: c19RemoveFailed(varietyName) });
    }
  }

  async function undo(): Promise<void> {
    if (!notice || undoBusy) return;
    const d = detail;
    if (!d) return;
    setUndoBusy(true);
    setUndoError(null);
    const target = notice.item;
    const identifier = target.terminal || !target.variety ? target.variety_id : target.variety.slug;
    const r = await addToList(d.list.id, identifier);
    setUndoBusy(false);
    if (!r.ok && isSessionExpired(r.status)) {
      setPhase("signed-out");
      return;
    }
    if (!r.ok) {
      // The only state-true C-19 member for a reverted undo: the list is
      // as it was before the tap, and Undo itself is the retry.
      setUndoError(C19_PICKER_TOGGLE);
      return;
    }
    setDetail((prev) => (prev ? { ...prev, items: [...prev.items, target] } : prev));
    setNotice(null);
    focusIntent.current = { kind: "h2", itemId: target.id };
  }

  function startRename(): void {
    const d = detail;
    if (!d) return;
    setRenameValue(d.list.name);
    setRenameError(null);
    setRenaming(true);
    void fetchLists().then((r) => {
      setKnownLists(r.ok ? r.data : []);
    });
  }

  async function saveRename(): Promise<void> {
    const d = detail;
    if (!d) return;
    const checked = validateListName(renameValue);
    if (!checked.ok) {
      setRenameError(checked.error);
      renameFieldRef.current?.focus();
      return;
    }
    const r = await renameList(d.list.id, checked.name);
    if (!r.ok && isSessionExpired(r.status)) {
      setPhase("signed-out");
      return;
    }
    if (!r.ok && r.code === "duplicate_list_name") {
      setRenameError(duplicateLineFor(knownLists ?? [], checked.name, d.list.id));
      renameFieldRef.current?.focus();
      return;
    }
    if (!r.ok) {
      // No C-slot names a rename failure; the generic in-place revert
      // line is the state-true member (the name is as it was, Save retries).
      setRenameError(C19_PICKER_TOGGLE);
      renameFieldRef.current?.focus();
      return;
    }
    setDetail((prev) => (prev ? { ...prev, list: r.data } : prev));
    setRenaming(false);
    setRenameError(null);
    focusIntent.current = { kind: "rename" };
  }

  async function commitDelete(): Promise<void> {
    if (deleteBusy) return;
    const d = detail;
    if (!d) return;
    setDeleteBusy(true);
    setDeleteError(null);
    const r = await deleteList(d.list.id);
    setDeleteBusy(false);
    if (!r.ok && isSessionExpired(r.status)) {
      setConfirmingDelete(false);
      setPhase("signed-out");
      return;
    }
    if (!r.ok) {
      setDeleteError(C19_PICKER_TOGGLE);
      return;
    }
    writeDeletedListName(d.list.name);
    navigateFn("/account/lists");
  }

  async function refreshAfterJoin(item: WishlistDetailItem): Promise<void> {
    const d = detail;
    if (!d) return;
    const fresh = await fetchListDetail(d.list.id);
    if (fresh.ok) {
      setDetail(fresh.data);
      setJoinState((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      focusIntent.current = { kind: "h2", itemId: item.id };
    } else if (isSessionExpired(fresh.status)) {
      setPhase("signed-out");
    } else {
      setJoinState((prev) => ({ ...prev, [item.id]: "refresh-failed" }));
    }
  }

  async function join(item: WishlistDetailItem): Promise<void> {
    if (!item.variety || joinState[item.id] === "joining") return;
    const slug = item.variety.slug;
    setJoinState((prev) => ({ ...prev, [item.id]: "joining" }));
    const r = await joinWaitlist(slug);
    if (!r.ok && isSessionExpired(r.status)) {
      setPhase("signed-out");
      return;
    }
    if (!r.ok && r.code === "already_listed") {
      // The good outcome: a seller listed the variety mid-tap. The group
      // refreshes in place to its listings state — no failure line, no
      // retry invitation for a tap that cannot succeed. If the refresh
      // itself fails, the honest line is the load line (the join
      // succeeded; the list did not reload) with a Retry that refetches.
      await refreshAfterJoin(item);
      return;
    }
    if (r.ok && r.data.held && r.data.held.length > 0) {
      setJoinState((prev) => ({ ...prev, [item.id]: "held" }));
      return;
    }
    if (r.ok) {
      if (item.variety) trackWaitlistJoin({ varietySlug: slug, cropSlug: item.variety.plant.slug, channel: "account" });
      setJoinState((prev) => ({ ...prev, [item.id]: "joined" }));
      return;
    }
    setJoinState((prev) => ({ ...prev, [item.id]: "failed" }));
  }

  function groupName(item: WishlistDetailItem): string {
    return item.terminal || !item.variety ? item.variety_name : item.variety.varietyName;
  }

  function renderHandoff(item: WishlistDetailItem): ReactNode {
    const name = groupName(item);
    const state = joinState[item.id];
    const joined = state === "joined" || (state === undefined && item.on_waitlist);
    if (state === "held") {
      return (
        <p className="alert-status">
          <span>{c22Held(name)}</span> <a href="/account">{C10_ALERTS_DOOR}</a>
        </p>
      );
    }
    if (joined) {
      return (
        <p className="alert-status">
          <span>{c10Joined(name)}</span> <a href="/account">{C10_ALERTS_DOOR}</a>
        </p>
      );
    }
    if (state === "refresh-failed") {
      return (
        <>
          <p className="form-message-alert">{C19_LOAD_LIST}</p>
          <div>
            <button type="button" className="btn btn-secondary" onClick={() => void refreshAfterJoin(item)}>
              {C19_RETRY}
            </button>
          </div>
        </>
      );
    }
    const joinErrorId = `wishlist-join-error-${item.id}`;
    return (
      <>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={state === "joining"}
          aria-describedby={state === "failed" ? joinErrorId : undefined}
          onClick={() => void join(item)}
        >
          {C9_JOIN}
        </button>
        {state === "failed" ? (
          <p id={joinErrorId} className="form-message-alert" style={{ marginTop: "0.5rem" }}>
            {C19_JOIN_FAILED}
          </p>
        ) : null}
      </>
    );
  }

  function renderGroup(item: WishlistDetailItem): ReactNode {
    const name = groupName(item);
    const h2id = `group-h2-${item.id}`;
    const failed = removeError?.itemId === item.id ? removeError : null;
    return (
      <section key={item.id} className="wishlist-group">
        <div className="wishlist-group-head">
          {!item.terminal && item.variety ? <WishlistRail variety={item.variety} /> : null}
          <div className="wishlist-group-main">
            <h2 id={h2id} tabIndex={-1} className={`wishlist-group-name${item.terminal ? " wishlist-terminal-name" : ""}`}>
              {item.terminal || !item.variety ? name : <a href={`/variety/${item.variety.slug}`}>{name}</a>}
            </h2>
            {!item.terminal && item.variety ? (
              <>
                <p className="wishlist-group-crop">{shortCommonName(item.variety.plant.commonName)}</p>
                {item.variety.plant.latinName ? (
                  <p className="wishlist-group-latin">
                    <i>{item.variety.plant.latinName}</i>
                  </p>
                ) : null}
              </>
            ) : (
              <p className="wishlist-terminal-statement">{C17_TERMINAL}</p>
            )}
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            aria-describedby={failed ? `wishlist-remove-error-${item.id}` : undefined}
            onClick={() => void remove(item, items.findIndex((i) => i.id === item.id), items.length)}
          >
            {C11_REMOVE}
            <span className="sr-only"> {`${name} from this list`}</span>
          </button>
        </div>
        {failed ? <FieldErrorLine id={`wishlist-remove-error-${item.id}`} message={failed.line} /> : null}
        {item.terminal ? null : item.listings.length > 0 ? (
          <div className="wishlist-group-body listing-stack">
            {item.listings.map((listing) => (
              <ListingRow key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <div className="wishlist-group-body">
            <p className="wishlist-zero-copy">{c16ZeroSeller(name)}</p>
            <div className="wishlist-handoff">{renderHandoff(item)}</div>
          </div>
        )}
      </section>
    );
  }

  function renderNotice(): ReactNode {
    if (!notice) return null;
    const name = groupName(notice.item);
    return (
      <div key={notice.key} ref={noticeRef} role="status" tabIndex={notice.last ? -1 : undefined} className="wishlist-notice">
        <p className="wishlist-notice-text" aria-hidden="true">
          {c12RemovedTwin(name, notice.listName)}
        </p>
        <span className="sr-only">{c12AnnouncementTwin(name, notice.listName)}</span>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={undoBusy}
          aria-describedby={undoError ? "wishlist-undo-error" : undefined}
          onClick={() => void undo()}
        >
          {C12_UNDO}
        </button>
      </div>
    );
  }

  // A failed Undo states its line directly below the notice (§8.4 in
  // place) — beside the Undo that caused it, never after the groups.
  function renderUndoError(): ReactNode {
    return undoError ? <FieldErrorLine key="undo-error" id="wishlist-undo-error" message={undoError} /> : null;
  }

  const blocks: ReactNode[] = [];
  items.forEach((item, index) => {
    if (notice && notice.index === index) {
      blocks.push(renderNotice());
      blocks.push(renderUndoError());
    }
    blocks.push(renderGroup(item));
  });
  if (notice && notice.index >= items.length) {
    blocks.push(renderNotice());
    blocks.push(renderUndoError());
  }

  return (
    <article className="form-page" aria-labelledby="wishlist-list-title" ref={rootRef}>
      <div className="wishlist-list">
        <header>
          <a className="wishlist-back" href="/account/lists">
            <ChevronLeftIcon />
            {C6_BACK}
          </a>
          <div className="wishlist-head-row">
            {renaming ? (
              <div className="wishlist-rename">
                <div className="form-row">
                  <label htmlFor="wishlist-rename-field" className="sr-only">
                    {C8_LABEL}
                  </label>
                  <input
                    id="wishlist-rename-field"
                    ref={renameFieldRef}
                    type="text"
                    autoComplete="off"
                    maxLength={80}
                    value={renameValue}
                    aria-invalid={renameError ? true : undefined}
                    aria-describedby={renameError ? "wishlist-rename-error" : undefined}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="field wishlist-rename-field"
                  />
                  <button type="button" className="btn btn-secondary" onClick={() => void saveRename()}>
                    {RENAME_SAVE}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setRenaming(false);
                      setRenameError(null);
                      focusIntent.current = { kind: "rename" };
                    }}
                  >
                    {RENAME_CANCEL}
                  </button>
                </div>
                {renameError ? <FieldErrorLine id="wishlist-rename-error" message={renameError} /> : null}
              </div>
            ) : (
              <>
                <h1 id="wishlist-list-title" ref={h1Ref} tabIndex={-1} className="page-title wishlist-title">
                  {detail.list.name}
                </h1>
                <button ref={renameButtonRef} type="button" className="btn btn-secondary" onClick={startRename}>
                  Rename
                </button>
              </>
            )}
          </div>
          <p className="wishlist-summary">
            <CountsLine n={items.length} ready={readyCount} />
          </p>
          <p className="wishlist-ordering">{ORDERING_LINE}</p>
          <p className="wishlist-honesty">{c15Honesty()}</p>
        </header>

        {blocks}

        {items.length === 0 ? (
          <div className="wishlist-empty-list">
            <p className="wishlist-empty-list-copy">{C18_EMPTY_LIST}</p>
            <div className="form-row wishlist-empty-list-doors">
              {EMPTY_LIST_DOORS.map((door) => (
                <a key={door.href} className="btn btn-secondary" href={door.href}>
                  {door.label}
                </a>
              ))}
            </div>
          </div>
        ) : null}

        <div className="wishlist-delete-zone">
          <button type="button" className="btn btn-secondary" onClick={() => {
            setDeleteError(null);
            setConfirmingDelete(true);
          }}>
            {DELETE_RESTING}
          </button>
        </div>
      </div>

      {confirmingDelete ? (
        <Sheet title={DELETE_TITLE(detail.list.name)} onClose={() => setConfirmingDelete(false)} initialFocusRef={cancelRef}>
          <p className="wishlist-confirm-body">{DELETE_BODY(detail.list.name)}</p>
          {deleteError ? <FieldErrorLine id="wishlist-delete-error" message={deleteError} /> : null}
          <div className="form-row wishlist-confirm-actions">
            <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={() => setConfirmingDelete(false)}>
              {DELETE_CANCEL}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={deleteBusy}
              aria-describedby={deleteError ? "wishlist-delete-error" : undefined}
              onClick={() => void commitDelete()}
            >
              {DELETE_COMMIT}
            </button>
          </div>
        </Sheet>
      ) : null}
    </article>
  );
}
