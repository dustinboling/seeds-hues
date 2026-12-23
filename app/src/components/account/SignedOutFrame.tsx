/**
 * The signed-out account frame, shared by /account and the lists routes
 * (SPEC §8.1): the SSR shell — never per-user content — with the create /
 * sign-in forms, an optional context line above the forms (the C-3 return
 * line), and the post-sign-in handoff the host route owns (reload in
 * place, or the return navigation). Extracted verbatim from AccountPage;
 * that surface's render is unchanged.
 */
import { ThemeArt } from "../ThemeArt";
import { CreateAccountForm } from "./CreateAccountForm";
import { SignInForm } from "./SignInForm";

export function SignedOutFrame({
  siteKey,
  deleted,
  contextLine,
  onSignedIn,
  navigateFn,
  nextOverride,
}: {
  siteKey: string | null;
  deleted: boolean;
  contextLine: string | null;
  onSignedIn: () => void;
  navigateFn?: (href: string) => void;
  nextOverride?: string | null;
}) {
  return (
    <article className="form-page" aria-labelledby="account-title">
      {/* Page head (spot-slots §3, §5): text first, then the decorative seed-packet organiser —
          beside it from md up, centred below the intro on phones. Signed-out render only; the
          signed-in panel above carries no painting and reserves no space for one. */}
      <div className="form-head-grid">
        <div>
          <h1 id="account-title" className="page-title">
            Your Flower Seed Directory account
          </h1>
          {deleted ? (
            <p role="status" className="card field-pad form-message">
              Your account and everything in it has been deleted.
            </p>
          ) : null}
          <p className="page-lede">
            An account lets you join waiting lists: we’ll text and email you when a seller lists a variety you’re after. No password — you sign in with your email and phone number.
          </p>
        </div>
        <div>
          <ThemeArt name="account-organizer" priority className="form-head-art" />
        </div>
      </div>
      {contextLine ? <p className="page-lede">{contextLine}</p> : null}
      <div className="account-cols">
        <section aria-labelledby="create-title" className="form-stack">
          <h2 id="create-title" className="section-heading">
            New here? Create an account
          </h2>
          <CreateAccountForm siteKey={siteKey} navigateFn={navigateFn} nextOverride={nextOverride} />
        </section>
        <section aria-labelledby="signin-title" className="form-stack">
          <h2 id="signin-title" className="section-heading">
            Already have one? Sign in
          </h2>
          <SignInForm siteKey={siteKey} onSignedIn={onSignedIn} />
          <p className="form-note">
            Changed your phone number? Create a fresh account and ask us (see <a href="/about">About</a>) to move your waiting lists across.
          </p>
        </section>
      </div>
    </article>
  );
}
