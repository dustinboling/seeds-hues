import { CONFLICT_OF_INTEREST, TRADEMARK_DISCLAIMER } from "../../site";

/**
 * The admin shell's footer: the site's policy sentences, carried on
 * every admin page exactly as the public footer carries them (the
 * trademark disclaimer, the conflict-of-interest line, and the
 * no-prices sentence — the directory's policies do not stop at the
 * admin door, and the no-price guard pins the sentence's presence on
 * every rendered shell). Slim by design: the admin header above
 * carries identity and the way back; this is the policy block and the
 * shell's contentinfo landmark.
 */
export function AdminFooter() {
  return (
    <footer className="admin-footer">
      <div className="admin-footer-inner">
        <p>{TRADEMARK_DISCLAIMER}</p>
        <p>{CONFLICT_OF_INTEREST}</p>
        <p>No prices are shown. Every listing shows its stock state as last seen and the date it was last checked. No checkout — every Shop button goes straight to the seller.</p>
      </div>
    </footer>
  );
}
