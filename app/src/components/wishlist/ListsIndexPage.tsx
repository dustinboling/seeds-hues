/**
 * The lists index (/account/lists, UI-DESIGN §3): the private route in the
 * /account class — signed-out frame or the visitor's own lists, whole-card
 * links in the 1/2/3 grid, the ready count as each card's single accent,
 * the C-8 create form, the C-18 no-lists state with the family's
 * empty-no-sellers presentation, and the index's own reserved status
 * region for delete landings (C-b: focus to the h1).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ThemeArt } from "../ThemeArt";
import { SignedOutFrame } from "../account/SignedOutFrame";
import { callApi } from "../account/api";
import {
  C18_FULL,
  C19_LOAD_INDEX,
  C19_RETRY,
  C21_OFFLINE,
  C3_GENERIC,
  C4_HEADING,
  C5_INTRO,
  c12ListDeleted,
} from "./copy";
import { fetchLists } from "./api";
import { isOffline, isSessionExpired, readDeletedListName } from "./lib";
import type { WishlistList } from "./types";
import { CountsLine } from "./CountsLine";
import { CreateListForm } from "./CreateListForm";

/** Layout effect on the client, passive on the server (React warns for a bare useLayoutEffect during SSR). */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "ready"; lists: WishlistList[]; deletedName: string | null }
  | { kind: "failed"; offline: boolean };

async function readState(): Promise<Exclude<State, { kind: "loading" }>> {
  const me = await callApi<{ signed_in: boolean }>("/api/v1/account/me", undefined, "GET");
  if (!me.ok && me.code === "network" && isOffline()) return { kind: "failed", offline: true };
  if (!me.ok || !me.data.signed_in) return { kind: "signed-out" };
  const lists = await fetchLists();
  if (!lists.ok && isSessionExpired(lists.status)) return { kind: "signed-out" };
  if (!lists.ok) return { kind: "failed", offline: lists.code === "network" && isOffline() };
  return { kind: "ready", lists: lists.data, deletedName: readDeletedListName() };
}

export function ListsIndexPage({ siteKey }: { siteKey: string | null }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const focusCardRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setState(await readState());
  }, []);

  useEffect(() => {
    let live = true;
    void readState().then((next) => {
      if (live) setState(next);
    });
    return () => {
      live = false;
    };
  }, []);

  // C-b: a delete landing moves focus to the index h1. A layout effect:
  // focus must land synchronously with the commit that renders the landing,
  // so a poll of the new DOM never observes it with focus still behind.
  const landedRef = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (state.kind === "ready" && state.deletedName && !landedRef.current) {
      landedRef.current = true;
      h1Ref.current?.focus();
    }
  });

  // C-d: a created card takes focus once it is rendered (layout, as C-b).
  useIsomorphicLayoutEffect(() => {
    const id = focusCardRef.current;
    if (id === null) return;
    focusCardRef.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-card-id="${id}"]`)?.focus();
  });

  async function created(list: WishlistList): Promise<void> {
    const lists = await fetchLists();
    if (!lists.ok && isSessionExpired(lists.status)) {
      setState({ kind: "signed-out" });
      return;
    }
    if (!lists.ok) {
      setState({ kind: "failed", offline: lists.code === "network" && isOffline() });
      return;
    }
    focusCardRef.current = list.id;
    setState({ kind: "ready", lists: lists.data, deletedName: null });
  }

  if (state.kind === "loading") {
    return (
      <article className="form-page" aria-labelledby="wishlists-title" aria-busy="true">
        <h1 id="wishlists-title" className="page-title">
          {C4_HEADING}
        </h1>
        <p className="sr-only">Loading your lists…</p>
        <ul className="wishlist-grid" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="wishlist-grid-item">
              <span className="card field-pad wishlist-card" style={{ display: "block" }}>
                <span className="wishlist-skel-line" style={{ display: "block", height: "1.5rem", width: "60%" }} />
                <span className="wishlist-skel-line" style={{ display: "block", height: "1.25rem", width: "45%", marginTop: "0.25rem" }} />
              </span>
            </li>
          ))}
        </ul>
      </article>
    );
  }

  if (state.kind === "signed-out") {
    return (
      <SignedOutFrame
        siteKey={siteKey}
        deleted={false}
        contextLine={C3_GENERIC}
        onSignedIn={() => void load()}
        nextOverride="/account/lists"
      />
    );
  }

  if (state.kind === "failed") {
    return (
      <article className="form-page" aria-labelledby="wishlists-title">
        <h1 id="wishlists-title" className="page-title">
          {C4_HEADING}
        </h1>
        <p className="form-message-alert">{state.offline ? C21_OFFLINE : C19_LOAD_INDEX}</p>
        <div>
          <button type="button" className="btn btn-secondary" onClick={() => void load()}>
            {C19_RETRY}
          </button>
        </div>
      </article>
    );
  }

  const { lists, deletedName } = state;
  return (
    <article className="form-page" aria-labelledby="wishlists-title" ref={rootRef}>
      <h1 id="wishlists-title" ref={h1Ref} tabIndex={-1} className="page-title">
        {C4_HEADING}
      </h1>
      <p className="form-muted wishlist-index-intro">{C5_INTRO}</p>
      <div role="status" className="wishlist-status">
        {deletedName ? c12ListDeleted(deletedName) : null}
      </div>
      {lists.length === 0 ? (
        <div>
          <p className="wishlist-empty-copy">{C18_FULL}</p>
          <ThemeArt name="empty-no-sellers" className="art-frame wishlist-empty-art" />
          <div className="card field-pad wishlist-empty-create">
            <CreateListForm
              idPrefix="index-create"
              lists={lists}
              onCreated={(list) => void created(list)}
              onSessionExpired={() => setState({ kind: "signed-out" })}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="card field-pad wishlist-empty-create">
            <CreateListForm
              idPrefix="index-create"
              lists={lists}
              onCreated={(list) => void created(list)}
              onSessionExpired={() => setState({ kind: "signed-out" })}
            />
          </div>
          {lists.length === 0 ? null : (
            <ul className="wishlist-grid">
              {lists.map((list) => (
                <li key={list.id} className="wishlist-grid-item">
                  <a data-card-id={list.id} className="card card-hover wishlist-card" href={`/account/lists/${list.id}`}>
                    <span className="wishlist-card-name">{list.name}</span>
                    <span className="wishlist-card-counts">
                      <CountsLine n={list.item_count} ready={list.ready_count} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </article>
  );
}
