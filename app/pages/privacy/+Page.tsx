import { ContactLine } from "../../src/components/ContactLine";
import { formatFriendlyDate } from "../../src/lib/format";

// Build-time switches, the same vars src/lib/analytics.ts loads from: the
// page describes exactly what the build can load. Unset (dev, preview, CI)
// → the no-analytics sentence; set on the production build → the GA4 and
// Cloudflare Web Analytics disclosures.
const cfAnalyticsOn = Boolean(import.meta.env.VITE_CF_ANALYTICS_TOKEN?.trim());
const gaOn = Boolean(import.meta.env.VITE_GA_MEASUREMENT_ID?.trim());

/**
 * /privacy — ported from v2/app/privacy/page.tsx, then extended (Dec 2026)
 * with the GA4 + Cloudflare Web Analytics disclosures (pending Dustin's
 * review and any legal sign-off).
 */
export default function Page() {
  return (
    <article className="prose-plain" aria-labelledby="privacy-title">
      <h1 id="privacy-title">Privacy</h1>
      <p className="prose-lede">
        You can browse the whole directory without an account, and the site carries no advertising. An account is only
        needed to join waiting lists. This page describes everything the site does with data.
      </p>
      <h2>Accounts and waiting lists</h2>
      <p>
        An account holds your name, email, phone number and ZIP code. We use them to sign you in (your email and phone
        together are your sign-in — there is no password), to send you a one-time code that confirms your email (and, if
        you choose text alerts, your alert number), and to tell you when a variety you’re waiting for is listed by a
        farm. Your phone number and ZIP code are never shown publicly; the ZIP is used only to work out your USDA growing
        zone, which only you see. Waiting-list data is used for alerts and, as anonymous totals, to see which varieties
        are most wanted. We never sell or share account data, and it is never included in the public API or data
        downloads.
      </p>
      <p>
        Text alerts are opt-in, one text per variety when it is found; reply STOP to end them. Every alert email has a
        one-click unsubscribe for that variety and for all alerts, and our emails contain no tracking pixels.
      </p>
      <p>
        You can delete your account at any time from <a href="/account">your account page</a>; that removes your
        account, your sign-in sessions, your waiting lists, your wishlists and any queued alerts. If you send us a farm
        through Add Your Farm, those business details stay in our review queue.
      </p>
      <h2>Cookies</h2>
      <p>
        The site sets one cookie of its own, and only when you sign in: <code>sf_session</code>, which keeps you signed
        in for 30 days (it holds a random token, nothing else). Sign out to remove it.{" "}
        {gaOn
          ? "Google Analytics also sets first-party _ga cookies on seeds.hues.flowers, described under Analytics below. Nothing else is stored for tracking."
          : "Nothing is stored for tracking."}
      </p>
      <h2>Human check</h2>
      <p>
        The account, sign-in, waiting-list, Add Your Farm and report forms use Cloudflare Turnstile to confirm a person is
        sending them. Turnstile runs a privacy-preserving browser check and does not set advertising cookies.
      </p>
      <h2>Outbound-click counts</h2>
      <p>
        When you follow a link to a seller, your browser sends a small background message recording which seller and
        variety link was used, the link address and the time. It contains no cookie, no account, and no identifier for
        you, and it never delays the link. Shop buttons go through our own <code>/go/</code> links, which count the click
        the same cookie-free way before sending you on to the farm.
      </p>
      <h2>Analytics</h2>
      {gaOn ? (
        <>
          <p>
            We use Google Analytics 4, set up to be as privacy-friendly as it allows, to see in plain totals how the
            directory gets used — which varieties people look at, what they search for, and which shop links are
            helpful — so we can make it better for growers. It runs only on seeds.hues.flowers (never on admin pages),
            loads after the page has finished loading, and sets first-party <code>_ga</code> cookies for our Hues Seed
            Directory property. Google Signals and ads personalization (remarketing) are turned off, and Analytics
            data is kept for 14 months.
          </p>
          <p>
            We send six kinds of events: page views, variety views, directory searches, filter selections, outbound
            shop clicks, and confirmed waitlist signups. They carry page addresses, variety, crop and seller names in
            their web-address form, counts and stock status — never a price, and never anything that identifies you:
            no name, email, phone number, ZIP code or account details. Query strings on account pages and sign-in
            codes are removed, and a search that looks like an email or phone number is never sent. You can block or
            clear these cookies in your browser at any time, or use{" "}
            <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener noreferrer">
              Google’s opt-out browser add-on
            </a>
            .
          </p>
        </>
      ) : null}
      <p>
        {cfAnalyticsOn
          ? "We also use Cloudflare Web Analytics on seeds.hues.flowers, which measures page loads and site speed without cookies or cross-site tracking."
          : gaOn
            ? null
            : "No analytics script is currently loaded. If we enable Cloudflare Web Analytics (cookie-free page-view counts) this page will say so."}{" "}
        {gaOn ? "No other third-party trackers are used, and nothing is ever sold or used for advertising." : "No other third-party trackers are used."}
      </p>
      <h2>Server logs and abuse protection</h2>
      <p>
        The site runs on Cloudflare. Like any web host, Cloudflare processes IP addresses to deliver pages, block abuse
        and enforce the API rate limit (120 requests per minute per IP). We do not store IP addresses in our database
        (failed sign-in attempts are counted against a one-way hash, never the address itself).
      </p>
      <h2>Offline copy on your device</h2>
      <p>
        If you install the app or browse with a modern browser, a service worker keeps copies of pages you have viewed
        on your device so they work offline. You can clear them at any time in your browser’s site settings.
      </p>
      <h2>Contact</h2>
      <p>
        Questions: <ContactLine subject="Privacy question" />.
      </p>
      <p className="prose-meta">Last updated {formatFriendlyDate("2026-12-13")}.</p>
    </article>
  );
}
