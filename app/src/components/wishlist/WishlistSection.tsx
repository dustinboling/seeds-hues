/**
 * The /account "Your wishlists" section (SPEC §4.3, UI-DESIGN §4): the
 * Alerts section's vocabulary mirrored — bare section, C-4 heading, C-5
 * intro, up to three rows in the .alerts-list dress, the C-6 text-link
 * door. A door, not a manager: creation and management live on the index
 * and the list pages. The name "wishlists" appears here and on the
 * index + their doors only (B-6); every other surface says list/lists.
 */
import { ChevronRightIcon } from "../icons";
import { C18_COMPACT, C18_START, C19_LOAD_INDEX, C19_RETRY, C4_HEADING, C5_INTRO, C6_VIEW_ALL } from "./copy";
import type { WishlistList } from "./types";
import { CountsLine } from "./CountsLine";

export function WishlistSection({ lists, onReload }: { lists: WishlistList[] | undefined; onReload: () => void }) {
  return (
    <section aria-labelledby="wishlists-title" className="form-stack-tight">
      <h2 id="wishlists-title" className="section-heading">
        {C4_HEADING}
      </h2>
      <p className="form-muted">{C5_INTRO}</p>
      {lists === undefined ? (
        <div>
          <p className="form-message-alert">{C19_LOAD_INDEX}</p>
          <div>
            <button type="button" className="btn btn-secondary" onClick={onReload}>
              {C19_RETRY}
            </button>
          </div>
        </div>
      ) : lists.length === 0 ? (
        <p className="card field-pad">
          {C18_COMPACT} <a href="/account/lists">{C18_START}</a>.
        </p>
      ) : (
        <>
          <ul className="alerts-list">
            {lists.slice(0, 3).map((list) => (
              <li key={list.id} className="wishlist-account-row">
                <div className="wishlist-row-main">
                  <a href={`/account/lists/${list.id}`} className="alerts-name wishlist-row-name">
                    {list.name}
                  </a>
                  <span className="alert-status">
                    <CountsLine n={list.item_count} ready={list.ready_count} />
                  </span>
                </div>
                <span className="wishlist-row-chevron" aria-hidden="true">
                  <ChevronRightIcon />
                </span>
              </li>
            ))}
          </ul>
          <a href="/account/lists">{C6_VIEW_ALL}</a>
        </>
      )}
    </section>
  );
}
