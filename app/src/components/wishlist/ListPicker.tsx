/**
 * The list picker (SPEC §6.1 as amended, UI-DESIGN §2): one component, two
 * presentations — the public Sheet family (trap, inert background, Esc /
 * scrim / swipe dismissal, focus return), sticky head + sticky create
 * footer, rows scrolling between. Rows are Alerts-row anatomy in the
 * pressed dress (B-5): whole-row aria-pressed toggles with text-carried
 * state, MRU-first, the fixed 52px View slot on in-list rows only.
 *
 * Toggling saves/removes immediately (no confirm, no Apply); row counts
 * are live in-session (Q-6: ±1 in place, reverting with the row on
 * failure); create-from-picker saves the variety into the new list in the
 * same act, the row born at 1. Announcements ride the picker's own hidden
 * polite region (Ada B2) — exactly one C-12 twin per toggle.
 */
import { useEffect, useRef, useState } from "react";
import { Sheet } from "../ui/Sheet";
import { FieldErrorLine } from "../ui/field-states";
import { CheckIcon } from "../icons";
import {
  C18_FULL,
  C19_CAP_ITEMS,
  C19_LOAD_INDEX,
  C19_PICKER_TOGGLE,
  C19_RETRY,
  C21_PICKER,
  C6_VIEW,
  C7_ADD,
  C7_SAVED,
  c12RemovedFromTwin,
  c12SavedTwin,
  c7Title,
} from "./copy";
import { addToList, removeFromList } from "./api";
import { formatPickerCount, isSessionExpired } from "./lib";
import type { WishlistList } from "./types";
import { CreateListForm } from "./CreateListForm";

export type PickerInitial = { lists: WishlistList[]; memberIds: number[] } | { loadError: "offline" | "failed" };

function isError(initial: PickerInitial): initial is { loadError: "offline" | "failed" } {
  return "loadError" in initial;
}

interface Row {
  list: WishlistList;
  /** The current optimistic membership (flips on tap, settles on the last state). */
  member: boolean;
  /** The in-session count (the server's deduped item_count, ±1 per toggle). */
  count: number;
}

export function ListPicker({
  varietySlug,
  varietyName,
  initial,
  onMembershipChange,
  onSessionExpired,
  onRetry,
  onClose,
}: {
  varietySlug: string;
  varietyName: string;
  initial: PickerInitial;
  /** Sync the Save control's summary behind the picker (member set + lists). */
  onMembershipChange: (lists: WishlistList[], memberIds: number[]) => void;
  onSessionExpired: () => void;
  /** Re-read membership (the load-failure Retry); the parent passes fresh props. */
  onRetry: () => void;
  onClose: () => void;
}) {
  const [rows, setRowsState] = useState<Row[] | null>(() =>
    isError(initial) ? null : initial.lists.map((list) => ({ list, member: initial.memberIds.includes(list.id), count: list.item_count })),
  );
  // Render-committed mirror for the async toggle continuations below.
  const rowsRef = useRef<Row[] | null>(rows);
  const setRows = (next: Row[] | null): void => {
    rowsRef.current = next;
    setRowsState(next);
  };
  const [failure, setFailure] = useState<{ listId: number; line: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const createFieldRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const focusRowRef = useRef<number | null>(null);
  // Per-row request generation: rapid toggles settle on the last state —
  // only the latest response per row may move it; stale ones are ignored.
  const seqRef = useRef(new Map<number, number>());
  // Last server-confirmed membership per row: a failed latest toggle
  // reverts to exactly this (member + count together).
  const baseRef = useRef(
    new Map<number, { member: boolean; count: number }>(
      isError(initial) ? [] : initial.lists.map((list) => [list.id, { member: initial.memberIds.includes(list.id), count: list.item_count }]),
    ),
  );

  // C-d: a created row takes focus once it is rendered.
  useEffect(() => {
    const id = focusRowRef.current;
    if (id === null) return;
    focusRowRef.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-list-id="${id}"]`)?.focus();
  });

  function sync(next: Row[]): void {
    onMembershipChange(
      next.map((r) => ({ ...r.list, item_count: r.count })),
      next.filter((r) => r.member).map((r) => r.list.id),
    );
  }

  async function toggle(target: Row): Promise<void> {
    const listId = target.list.id;
    const intent = !target.member;
    const seq = (seqRef.current.get(listId) ?? 0) + 1;
    seqRef.current.set(listId, seq);
    // Optimistic: the row flips and its count moves ±1 in the same frame.
    setRows((rowsRef.current ?? []).map((r) => (r.list.id === listId ? { ...r, member: intent, count: r.count + (intent ? 1 : -1) } : r)));
    setFailure(null);
    const r = intent ? await addToList(listId, varietySlug) : await removeFromList(listId, varietySlug);
    if (seqRef.current.get(listId) !== seq) return;
    if (!r.ok && isSessionExpired(r.status)) {
      onSessionExpired();
      return;
    }
    if (!r.ok) {
      // Revert the row AND its count to the last confirmed state (§8.4).
      const base = baseRef.current.get(listId)!;
      setRows((rowsRef.current ?? []).map((row) => (row.list.id === listId ? { ...row, member: base.member, count: base.count } : row)));
      setFailure({ listId, line: r.code === "list_item_limit_reached" ? C19_CAP_ITEMS : C19_PICKER_TOGGLE });
      return;
    }
    baseRef.current.set(listId, { member: intent, count: target.count + (intent ? 1 : -1) });
    sync(rowsRef.current ?? []);
    setAnnouncement(intent ? c12SavedTwin(varietyName, target.list.name) : c12RemovedFromTwin(varietyName, target.list.name));
  }

  async function created(list: WishlistList): Promise<void> {
    // Create-from-picker saves the variety into the new list in the same
    // act: the create POST already succeeded (the form owns it); this is
    // the save half, and its failure is a toggle-class failure on a row
    // that truthfully exists — the row renders at 0 with the mapped line.
    const r = await addToList(list.id, varietySlug);
    if (!r.ok && isSessionExpired(r.status)) {
      onSessionExpired();
      return;
    }
    const member = r.ok;
    baseRef.current.set(list.id, { member, count: member ? 1 : 0 });
    setRows([{ list, member, count: member ? 1 : 0 }, ...(rowsRef.current ?? [])]);
    sync(rowsRef.current ?? []);
    if (member) {
      setAnnouncement(c12SavedTwin(varietyName, list.name));
      focusRowRef.current = list.id;
    } else {
      setFailure({ listId: list.id, line: r.code === "list_item_limit_reached" ? C19_CAP_ITEMS : C19_PICKER_TOGGLE });
    }
  }

  if (rows === null) {
    const loadError = (initial as { loadError: "offline" | "failed" }).loadError;
    return (
      <Sheet title={c7Title(varietyName)} onClose={onClose}>
        {loadError === "offline" ? (
          <p className="picker-status">{C21_PICKER}</p>
        ) : (
          <>
            <p className="picker-status">{C19_LOAD_INDEX}</p>
            <div>
              <button type="button" className="btn btn-secondary" onClick={onRetry}>
                {C19_RETRY}
              </button>
            </div>
          </>
        )}
      </Sheet>
    );
  }

  const zeroLists = rows.length === 0;

  return (
    <Sheet title={c7Title(varietyName)} onClose={onClose} initialFocusRef={zeroLists ? createFieldRef : undefined}>
      <div ref={rootRef}>
        <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="picker-live-region">
          {announcement}
        </div>
        {zeroLists ? (
          <>
            <p className="picker-teaching">{C18_FULL}</p>
            <CreateListForm
              idPrefix="picker-create"
              lists={[]}
              onCreated={(list) => void created(list)}
              onSessionExpired={onSessionExpired}
              inputRef={createFieldRef}
            />
          </>
        ) : (
          <>
            <ul className="picker-rows">
              {rows.map((row) => (
                <li key={row.list.id} className={`picker-row${row.member ? " picker-row-pressed" : ""}`}>
                  <button
                    type="button"
                    data-list-id={row.list.id}
                    className="picker-toggle"
                    aria-pressed={row.member}
                    aria-describedby={failure?.listId === row.list.id ? "picker-toggle-error" : undefined}
                    onClick={() => void toggle(row)}
                  >
                    <span className="picker-row-main">
                      <span className="picker-row-name">{row.list.name}</span>
                      {/* Leading spaces (the shipped sr-only pattern): the toggle's announced
                          name reads "name count state" in every engine, spacing included. */}
                      <span className="picker-row-count"> {formatPickerCount(row.count)}</span>
                    </span>
                    <span className="picker-check" aria-hidden="true">
                      {row.member ? <CheckIcon /> : null}
                    </span>
                    <span className="picker-state"> {row.member ? C7_SAVED : C7_ADD}</span>
                  </button>
                  <span className="picker-view-slot">
                    {row.member ? (
                      <a className="picker-view-link" href={`/account/lists/${row.list.id}`}>
                        {C6_VIEW}
                        <span className="sr-only"> {row.list.name}</span>
                      </a>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
            {failure ? <FieldErrorLine id="picker-toggle-error" message={failure.line} /> : null}
            <div className="picker-footer">
              <CreateListForm
                idPrefix="picker-create"
                lists={rows.map((r) => r.list)}
                onCreated={(list) => void created(list)}
                onSessionExpired={onSessionExpired}
              />
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
