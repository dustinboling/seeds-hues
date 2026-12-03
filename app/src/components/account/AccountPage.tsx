import { useCallback, useEffect, useState } from "react";
import { callApi } from "./api";
import { AccountPanel } from "./AccountPanel";
import { SignedOutFrame } from "./SignedOutFrame";
import type { AlertItem, AccountPublicUser } from "./types";
import { C3_GENERIC, c3Named } from "../wishlist/copy";
import { SAVE_HASH } from "../wishlist/lib";
import type { WishlistList } from "../wishlist/types";

/**
 * The /account SPA surface (Bea §6.1): the signed-out frame
 * server-renders (crawlers always see it — no per-user content in the
 * shell); the client reads the session (GET /api/v1/account/me) and
 * swaps to the signed-in panel without a reload. Copy and structure
 * follow v2/app/account/page.tsx; the session read replaces the
 * server's getCurrentUserRow (the app never renders another user's
 * state into shared HTML).
 *
 * Wishlist return intent (SPEC §3.3): a validated ?return= renders the
 * C-3 context line above the forms (SSR-friendly — +data validates and
 * resolves the variety name). The save flag alone drives
 * navigate-on-success (§10.2 as amended): with it, sign-in and account
 * creation land back on the return path with the picker opening once;
 * without it (the no-JS floor, Q-8) the visitor stays on /account.
 */

type Session =
  | { status: "unknown" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: AccountPublicUser; alerts: AlertItem[]; lists: WishlistList[] | undefined };

export function AccountPage({
  siteKey,
  deleted: deletedInitial,
  returnTo = null,
  returnVarietyName = null,
  saveIntent = false,
  navigateFn = (href: string) => window.location.assign(href),
}: {
  siteKey: string | null;
  deleted: boolean;
  /** +data-validated ?return= (same-site absolute path) or null (plain /account). */
  returnTo?: string | null;
  /** The resolved variety name for a /variety/{slug} return (null → generic line). */
  returnVarietyName?: string | null;
  /** The JS-flow save flag: navigate-on-success (§10.2); absent in the no-JS floor. */
  saveIntent?: boolean;
  navigateFn?: (href: string) => void;
}) {
  const [session, setSession] = useState<Session>({ status: "unknown" });
  const [deleted, setDeleted] = useState(deletedInitial);

  const load = useCallback(async (): Promise<Session> => {
    const me = await callApi<{ signed_in: boolean; user?: AccountPublicUser }>("/api/v1/account/me", undefined, "GET");
    if (!me.ok || !me.data.signed_in || !me.data.user) {
      return { status: "signed-out" };
    }
    const [alerts, lists] = await Promise.all([
      callApi<AlertItem[]>("/api/v1/account/alerts", undefined, "GET"),
      callApi<WishlistList[]>("/api/v1/account/lists", undefined, "GET"),
    ]);
    return { status: "signed-in", user: me.data.user, alerts: alerts.ok ? alerts.data : [], lists: lists.ok ? lists.data : undefined };
  }, []);

  const reloadLists = useCallback(async (): Promise<void> => {
    const lists = await callApi<WishlistList[]>("/api/v1/account/lists", undefined, "GET");
    setSession((prev) => (prev.status === "signed-in" ? { ...prev, lists: lists.ok ? lists.data : undefined } : prev));
  }, []);

  useEffect(() => {
    let live = true;
    void load().then((next) => {
      if (live) setSession(next);
    });
    return () => {
      live = false;
    };
  }, [load]);

  const returnHref = returnTo && saveIntent ? `${returnTo}${SAVE_HASH}` : null;
  const signedIn = useCallback(() => {
    if (returnHref) {
      navigateFn(returnHref);
      return;
    }
    void load().then((next) => setSession(next));
  }, [load, navigateFn, returnHref]);

  if (session.status === "signed-in") {
    return (
      <article className="form-page" aria-labelledby="account-title">
        <AccountPanel
          user={session.user}
          alerts={session.alerts}
          lists={session.lists}
          onReloadLists={() => void reloadLists()}
          onChanged={() => {
            void load().then((next) => setSession(next));
          }}
          onDeleted={() => {
            setDeleted(true);
            setSession({ status: "signed-out" });
          }}
        />
      </article>
    );
  }

  return (
    <SignedOutFrame
      siteKey={siteKey}
      deleted={deleted}
      contextLine={returnTo ? (returnVarietyName ? c3Named(returnVarietyName) : C3_GENERIC) : null}
      onSignedIn={signedIn}
      navigateFn={navigateFn}
      nextOverride={returnHref}
    />
  );
}
