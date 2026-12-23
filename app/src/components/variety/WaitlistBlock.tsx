import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CODE_TTL_MINUTES } from "../../lib/accounts";
import { Turnstile } from "../ui/Turnstile";
import { Sheet } from "../ui/Sheet";
import { FieldErrorLine, FieldSummary, focusFailureTarget, syncFilledClass } from "../ui/field-states";
import { callApi, deliveryNote } from "../account/api";
import {
  FINISH_PROFILE_SUMMARY_HEADING,
  WAITLIST_JOIN_SUMMARY_HEADING,
  profileFailure,
  waitlistJoinFailure,
  type MappedFormFailure,
} from "../account/account-errors";
import { CodeEntry } from "../account/CodeEntry";
import { FinishProfileFields, profileBody } from "../account/FinishProfileFields";
import { SMS_CONSENT } from "../account/SignupFields";
import { trackWaitlistJoin } from "../../lib/analytics";
import {
  RESTING_FLOOR,
  WAITLIST_BLOCK_ID,
  type FloorChannel,
  type FloorCodeError,
  type FloorJoinError,
  type FloorState,
} from "../../lib/waitlist-floor";

/** Layout effect on the client, passive on the server (React warns for a bare useLayoutEffect during SSR). */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Channel = "email" | "sms";

type Status = {
  signed_in: boolean;
  variety: { slug: string; name: string; listed: boolean };
  on_list: boolean;
  user?: { name: string; email_verified: boolean; sms_opt_in: boolean; alert_phone_verified: boolean; profile_complete: boolean };
  channels?: Channel[];
  held?: string[];
  turnstile_site_key: string | null;
};

/** Alert channels in reader words: "email", "text", or "email and text" — never "sms", never "+". */
function channelsText(channels: readonly Channel[] | undefined): string {
  return (channels ?? []).map((c) => (c === "sms" ? "text" : "email")).join(" and ");
}

/** The API's held reasons run together, with the sentence's closing period added only if it is missing. */
function heldSentence(held: readonly string[]): string {
  const text = held.join(" ");
  return text.endsWith(".") ? text : `${text}.`;
}

// ─── Settled copy (SPEC §3.2.4/§3.2.5/§3.4.2, verbatim) + the build's flagged new strings ──

/** §3.2.4 — the recognized-contact transition. The email belongs to the submitter themselves. */
const recognizedCopy = (email: string) => `This email already has an account — we've sent a 6-digit code to ${email}. Enter it to join this waiting list.`;
/** §3.2.5 — the finish-your-account step. */
const FINISH_COPY = "Want to finish your account? A name and ZIP set your growing zone — you can do this any time, or not at all.";
/** §3.4.2 — the joined-and-verify floor state. */
const floorVerifyCopy = (varietyName: string) =>
  `You're on the waiting list for ${varietyName}. Alerts start once your email is confirmed — enter the 6-digit code from your email:`;

/** New strings this build adds beyond the spec's (flagged in the PR body, per the brief). */
const RECOGNIZED_HEADING = "Check your email for a code";
const FINISH_HEADING = "Finish your account";
const DIFFERENT_EMAIL = "Use a different email";
const FETCH_FAILED_NOTE = "We couldn't check your account status just now — you can still join the waiting list below.";
const PROFILE_SAVED_NOTE = "Your account details are saved.";
const FLOOR_SMS_TEXT = `We’ll text the phone number below (after a one-time code to confirm it). ${SMS_CONSENT}`;
const FLOOR_PHONE_LABEL = "Phone number (only needed for text alerts)";
const FLOOR_HELD_SENTENCE = "alerts are turned off for your account — turn them back on in your account";

const FLOOR_JOIN_FIELD_MESSAGES: Record<"email_invalid" | "phone_invalid", string> = {
  email_invalid: "Enter a valid email address.",
  phone_invalid: "Enter your phone number as a 10-digit US number.",
};

function floorJoinFormMessage(code: FloorJoinError, varietyName: string): string | null {
  if (code === "already_listed") return `Good news — ${varietyName} is already listed by a seller. Reload the page to see where to buy it.`;
  if (code === "rate_limited") return "That's a lot of requests in a short time — please wait a minute and try again.";
  if (code === "account_inactive") return "We couldn't join the waiting list with that email — please try again.";
  return null;
}

/**
 * The floor code forms reuse the CodeEntry sentences (COPY-3-3 §3.3)
 * wherever they fit; the three resend sentences are adapted because the
 * floor has no "Send a new code" button — re-submitting the join form is
 * the floor's re-issue path, and the copy says so.
 */
const FLOOR_CODE_MESSAGES: Record<FloorCodeError, string> = {
  code_invalid: "Enter the 6-digit code.",
  code_incorrect: "That code isn't right — check it and try again.",
  code_expired: "That code has expired — join the waiting list again to get a fresh one.",
  code_dead: "Too many wrong tries — that code no longer works. Join the waiting list again to get a fresh one.",
  no_code: "There's no active code — join the waiting list again to get one.",
  no_pending_join: "There’s no waiting-list join waiting for that code — join the list first, then enter the new code.",
};

type CreateJoinData = {
  recognized?: boolean;
  email?: string;
  delivery?: string | null;
  verification?: { email: string; phone: string | null };
  waitlist?: { error?: string; message?: string } | null;
};

/**
 * The waiting-list panel under "No sellers yet" on zero-seller variety
 * pages (design §4, rebuilt by Tranche 3.2, SPEC §3), ported from
 * v2/components/variety/WaitlistBlock.tsx. The page stays edge-cached;
 * this block asks /api/v1/account/waitlist for the visitor's state.
 *
 * The flow is variety → contact + channel → done (§3.2):
 *  - signed out → the alert step: email + channel choice ("Email only" /
 *    "Email and text", compact radio rows in a real fieldset) + phone iff
 *    text; one submit creates the minimal account AND joins in place. An
 *    existing email is recognized inline (code state, never an error,
 *    never a link away); after joining, an optional finish-your-account
 *    step offers the deferred name/ZIP/type below the alert status.
 *  - signed in, not on the list → one-click join;
 *  - on the list → the success moment (UX spec 2026-11-19 §3): a
 *    celebration on the paper ground (heading + per-state line), then a
 *    card with the next step and the leave / alerts actions. States, in
 *    precedence order: B/C unverified email (code entry; B carries this
 *    session's delivery status), D verified but alerts held, A verified
 *    and alerts on.
 * Focus moves to the success heading (or back to the join heading after
 * leaving, or to the recognized heading after the inline transition)
 * only after a user action in this session — never on page load.
 *
 * The no-JS floor (§3.4) is this same component's pre-fetch render,
 * server-rendered from the `floor` prop: the alert-step form as a plain
 * HTML form (its phone field visible and never `required`), the
 * verify/recognized code forms, the joined-and-active state, and the
 * error state in the enhanced form's error dialect. Hydration replaces
 * the floor only after the status fetch resolves; a failed fetch leaves
 * the floor on screen with a brief note. The listing-state gate stands
 * server-side: the block renders only on zero-seller variety pages.
 */
export function WaitlistBlock({ varietySlug, cropSlug = "", varietyName, floor = RESTING_FLOOR }: { varietySlug: string; cropSlug?: string; varietyName: string; floor?: FloorState }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [joinBusy, setJoinBusy] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  /** The email code's DeliveryStatus from this session's account creation (not an address). */
  const [createdDelivery, setCreatedDelivery] = useState<string | null>(null);
  /** The alert step's channel choice. The phone field reveals for "sms" only. */
  const [channel, setChannel] = useState<FloorChannel>(floor.kind === "error" ? floor.channel : "email");
  /** The recognized contact's email + delivery note, once the join submit recognizes them. */
  const [recognized, setRecognized] = useState<{ email: string; delivery: string | null } | null>(null);
  /** Escape hatch from the recognized state back to the alert step (a mistyped email). */
  const [showAlertForm, setShowAlertForm] = useState(false);
  /** The join sheet is open (resting invitation only — never for floor landings or signed-in states). */
  const [sheetOpen, setSheetOpen] = useState(false);
  /** Closed mid-code-entry: the in-session code state now renders inline (stranded). */
  const [stranded, setStranded] = useState(false);
  const [joinFailure, setJoinFailure] = useState<MappedFormFailure>({ fields: [], form: null });
  const [finishDismissed, setFinishDismissed] = useState(false);
  const [profileFailureState, setProfileFailureState] = useState<MappedFormFailure>({ fields: [], form: null });
  /**
   * What the visitor typed into the floor form before the status fetch
   * resolved, carried into the enhanced form so the enhancement never
   * eats it. Initialized from the server-rendered error floor's
   * preserved values when there is one. (The channel choice is the
   * shared `channel` state above — one choice across the floor/enhanced
   * swap.)
   */
  const [floorValues, setFloorValues] = useState<{ email: string; phone: string }>(() => ({
    email: floor.kind === "error" ? floor.email : "",
    phone: floor.kind === "error" ? floor.phone : "",
  }));

  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((n) => n + 1), []);

  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const joinHeadingRef = useRef<HTMLHeadingElement>(null);
  const recognizedHeadingRef = useRef<HTMLHeadingElement>(null);
  /** The in-sheet code heading (one of the two recognized headings renders at a time). */
  const sheetCodeHeadingRef = useRef<HTMLHeadingElement>(null);
  /** The alert step's email field (in-sheet or inline — one renders at a time). */
  const alertEmailRef = useRef<HTMLInputElement>(null);
  /** "Use a different email" into the sheet lands focus on the email field. */
  const alertReturnRef = useRef(false);
  /** The resting invitation's Join button — the reopen-then-abandon landing. */
  const joinButtonRef = useRef<HTMLButtonElement>(null);
  /**
   * Set when the stranded inline state reopens the sheet: the clicked button
   * unmounts in the same commit the Sheet mounts, so the primitive's opener
   * capture reads <body> and its restore skips. A pure abandon from the
   * reopened sheet is then a resting-invitation abandon — land on Join.
   */
  const reopenedRef = useRef(false);
  const joinSummaryRef = useRef<HTMLDivElement | null>(null);
  const profileSummaryRef = useRef<HTMLDivElement | null>(null);
  /** The floor's server-rendered summaries are never focus targets (no focus move on load). */
  const floorSummaryRef = useRef<HTMLDivElement | null>(null);
  const pendingFocusRef = useRef<"success" | "join" | null>(null);

  useEffect(() => {
    let live = true;
    void callApi<Status>(`/api/v1/account/waitlist?variety=${encodeURIComponent(varietySlug)}`, undefined, "GET").then((r) => {
      if (!live) return;
      if (r.ok) setStatus(r.data);
      else setFetchFailed(true);
    });
    return () => {
      live = false;
    };
  }, [varietySlug, version]);

  // Focus rescue after an in-session transition: the control that held focus has unmounted.
  // A layout effect, so the landing is synchronous with the commit — a passive effect
  // flushes on the Scheduler, which can lose a race with MutationObserver-driven
  // findBy* queries (and their follow-up focus assertions) under load, stranding
  // focus on <body>. This still runs after the Sheet primitive's unmount restore
  // (an earlier commit, or a guarded no-op when batched into this one), so the
  // deliberate heading landing wins either way.
  useIsomorphicLayoutEffect(() => {
    if (!status) return;
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    if (pending === "success" && status.on_list) successHeadingRef.current?.focus();
    if (pending === "join" && status.signed_in && !status.on_list) joinHeadingRef.current?.focus();
  }, [status]);

  // The recognized-contact transition moves focus to the code state's heading — the block's
  // deliberate-focus discipline, after this session's join submit (never on page load). The
  // heading lives in the sheet for in-sheet joins, inline for inline joins. A layout
  // effect, like the pending-focus rescue above: the submit settles outside act, and a
  // passive effect can lose the race with MutationObserver-driven findBy* queries (and
  // their follow-up focus assertions), leaving focus on the sheet heading.
  useIsomorphicLayoutEffect(() => {
    if (recognized) (sheetCodeHeadingRef.current ?? recognizedHeadingRef.current)?.focus();
  }, [recognized]);

  // Closing mid-code-entry strands the code state inline — focus follows it there.
  useEffect(() => {
    if (stranded) recognizedHeadingRef.current?.focus();
  }, [stranded]);

  // "Use a different email" into the sheet lands on the email field (the next act is typing).
  useEffect(() => {
    if (alertReturnRef.current && sheetOpen && recognized === null) {
      alertReturnRef.current = false;
      alertEmailRef.current?.focus();
    }
  }, [sheetOpen, recognized]);

  // Reopen-then-abandon (repair addendum 1): the primitive's restore skipped
  // (its opener capture read <body> — the reopening button unmounted in the
  // mount commit), so this consumer landing covers the pure abandon: the
  // block is back at its resting invitation, and RULINGS lands an abandon
  // with no state change on the Join button. Runs after the primitive's
  // unmount restore (a guarded no-op on this path). Stranded and success
  // landings clear the flag on their paths and win.
  useEffect(() => {
    if (sheetOpen || !reopenedRef.current) return;
    reopenedRef.current = false;
    if (recognized || stranded) return;
    joinButtonRef.current?.focus();
  }, [sheetOpen, recognized, stranded]);

  const joinEntries = joinFailure.fields.map((f) => ({ fieldId: f.key === "phone" ? "waitlist-phone" : "waitlist-email", message: f.message }));
  const showJoinSummary = joinFailure.form !== null || joinEntries.length >= 2;
  useEffect(() => {
    if (!showJoinSummary && joinEntries.length === 0) return;
    focusFailureTarget(joinSummaryRef.current, joinEntries, joinFailure.form);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- entries/showJoinSummary derive from joinFailure
  }, [joinFailure]);

  const profileEntries = profileFailureState.fields.map((f) => ({ fieldId: `waitlist-finish-${f.key}`, message: f.message }));
  const showProfileSummary = profileFailureState.form !== null || profileEntries.length >= 2;
  useEffect(() => {
    if (!showProfileSummary && profileEntries.length === 0) return;
    focusFailureTarget(profileSummaryRef.current, profileEntries, profileFailureState.form);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- entries/showProfileSummary derive from profileFailureState
  }, [profileFailureState]);

  async function join() {
    setActionBusy(true);
    setError(null);
    const r = await callApi("/api/v1/account/waitlist/join", { variety: varietySlug });
    setActionBusy(false);
    if (!r.ok) setError(r.message);
    else {
      pendingFocusRef.current = "success";
      trackWaitlistJoin({ varietySlug, cropSlug, channel: "account" });
    }
    load();
  }

  async function leave() {
    setActionBusy(true);
    setError(null);
    const r = await callApi("/api/v1/account/waitlist/leave", { variety: varietySlug });
    setActionBusy(false);
    if (!r.ok) setError(r.message);
    else {
      setNote(`You’ve left the waiting list for ${varietyName}.`);
      pendingFocusRef.current = "join";
    }
    load();
  }

  /**
   * The alert step's submit: one request creates the minimal account
   * (contact + channel alone) and joins in place. An existing email is
   * never an error — the block transitions in place to the
   * recognized-contact code state.
   */
  async function createAndJoin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setJoinBusy(true);
    setJoinFailure({ fields: [], form: null });
    setError(null);
    const r = await callApi<CreateJoinData>("/api/v1/account", {
      email: String(form.get("email") ?? "").trim(),
      sms_opt_in: channel === "sms",
      ...(channel === "sms" ? { phone: String(form.get("phone") ?? "") } : {}),
      join_variety: varietySlug,
      ...(token ? { turnstile_token: token } : {}),
    });
    setJoinBusy(false);
    if (!r.ok) {
      setJoinFailure(waitlistJoinFailure(r.status, r.code, r.message));
      setReset((n) => n + 1);
      return;
    }
    if (r.data.recognized) {
      setRecognized({ email: r.data.email ?? "", delivery: r.data.delivery ?? null });
      return;
    }
    if (r.data.waitlist?.error) setError(r.data.waitlist.message ?? "We couldn’t add you to this list.");
    else trackWaitlistJoin({ varietySlug, cropSlug, channel });
    setCreatedDelivery(r.data.verification?.email ?? null);
    // A successful join closes the sheet; the celebration renders inline (pendingFocus below).
    reopenedRef.current = false;
    setSheetOpen(false);
    setStranded(false);
    pendingFocusRef.current = "success";
    load();
  }

  /** The finish-your-account step's save: the deferred profile, together or piecemeal. */
  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileBusy(true);
    setProfileFailureState({ fields: [], form: null });
    const r = await callApi("/api/v1/account/profile", profileBody(new FormData(e.currentTarget)));
    setProfileBusy(false);
    if (!r.ok) {
      setProfileFailureState(profileFailure(r.status, r.code, r.message));
      return;
    }
    setNote(PROFILE_SAVED_NOTE);
    load();
  }

  function handleVerified() {
    setRecognized(null);
    setShowAlertForm(false);
    reopenedRef.current = false;
    setSheetOpen(false);
    setStranded(false);
    pendingFocusRef.current = "success";
    load();
  }

  /** Carry the floor form's typed values into the shared state the enhanced form reads. */
  function syncFloorValues(e: FormEvent<HTMLFormElement>) {
    const form = new FormData(e.currentTarget);
    setFloorValues({ email: String(form.get("email") ?? ""), phone: String(form.get("phone") ?? "") });
    const c = form.get("channel");
    if (c === "email" || c === "sms") setChannel(c);
  }

  /**
   * Every sheet dismissal path lands here. Close requests are ignored
   * while a submit is in flight; a mid-code-entry close strands the code
   * state inline (focus follows it there via the stranded effect, which
   * wins over the reopen landing); a pure abandon returns focus to the
   * Join button via the Sheet primitive's unmount restore — or via the
   * reopen landing when the primitive's capture read <body> (a reopened
   * sheet). No synchronous focus() here, which would fire while the Join
   * button's subtree is still inert. Typed values already sit in the
   * shared value-carry state, so reopening restores them.
   */
  function requestClose() {
    if (joinBusy) return;
    if (recognized) {
      reopenedRef.current = false;
      setSheetOpen(false);
      setStranded(true);
      return;
    }
    setSheetOpen(false);
  }

  /** From the stranded inline code state, back into the sheet at the alert step. */
  function differentEmailFromInline() {
    if (recognized) {
      setRecognized(null);
      setStranded(false);
      setShowAlertForm(true);
      alertReturnRef.current = true;
      reopenedRef.current = true;
      setSheetOpen(true);
    } else {
      setRecognized(null);
      setShowAlertForm(true);
    }
  }

  /** Inside the sheet, back to the alert step without leaving the sheet. */
  function differentEmailInSheet() {
    setRecognized(null);
    setShowAlertForm(true);
    alertReturnRef.current = true;
  }

  if (status?.variety.listed) return null;

  const noteBlock = note ? (
    <p role="status" className="form-message">
      {note}
    </p>
  ) : null;
  const errorBlock = error ? (
    <p role="alert" className="form-message-alert">
      {error}
    </p>
  ) : null;

  const joinEmailError = joinFailure.fields.find((f) => f.key === "email")?.message ?? null;
  const joinPhoneError = joinFailure.fields.find((f) => f.key === "phone")?.message ?? null;
  const profileErrors = Object.fromEntries(profileFailureState.fields.map((f) => [f.key, f.message]));

  const showFinish = Boolean(status && status.signed_in && status.on_list && status.user?.profile_complete === false && !finishDismissed);
  const finishStep = showFinish ? (
    <div className="waitlist-finish">
      <h5 className="form-heading-sm">{FINISH_HEADING}</h5>
      <p className="form-note">{FINISH_COPY}</p>
      <form onSubmit={saveProfile} aria-busy={profileBusy || undefined} className="form-stack" aria-label={`${FINISH_HEADING} for ${varietyName}`}>
        {showProfileSummary ? <FieldSummary heading={profileFailureState.form ?? FINISH_PROFILE_SUMMARY_HEADING} entries={profileEntries} summaryRef={profileSummaryRef} /> : null}
        <FinishProfileFields idPrefix="waitlist-finish" errors={profileErrors} />
        <div className="form-row">
          <button type="submit" className="btn btn-primary" disabled={profileBusy}>
            {profileBusy ? "Saving…" : "Save"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setFinishDismissed(true)}>
            Not now
          </button>
        </div>
      </form>
    </div>
  ) : null;

  if (status && status.signed_in && status.on_list) {
    const unverified = status.user?.email_verified === false;
    const held = status.held ?? [];
    const channels = channelsText(status.channels);

    let celebration: ReactNode;
    let nextTitle: string;
    let nextBody: ReactNode = null;

    if (unverified) {
      // States B (createdDelivery set this session) and C (returning, nothing sent this session).
      celebration = (
        <p className="waitlist-celebration-copy">
          Your place is saved now, and once your email is confirmed we’ll send one alert when a seller first lists {varietyName} — until
          then, alerts are held.
        </p>
      );
      nextTitle = "One last step so your alerts can reach you";
      nextBody = (
        <>
          {createdDelivery === "sent" ? (
            <p className="form-note">
              Enter the 6-digit code from that email in the box below — that’s how we know this address is yours, and your alerts can
              reach you.
            </p>
          ) : createdDelivery === "mail_not_configured" ? (
            <p className="form-note">
              We can’t email your code just yet, so there’s nothing to check in your inbox. Your place on the list is safe — ask for a new
              code from this page or your account later, once email sending is switched on.
            </p>
          ) : null}
          <CodeEntry
            channel="email"
            idPrefix="waitlist-email"
            initialNote={createdDelivery !== null ? deliveryNote(createdDelivery, "email") : null}
            onVerified={handleVerified}
          />
        </>
      );
    } else if (held.length > 0) {
      // State D: verified, alerts held for another reason — the API's strings, verbatim.
      celebration = <p className="waitlist-celebration-copy">Your place is saved, and your alerts are waiting for now: {heldSentence(held)}</p>;
      nextTitle = "Why your alerts are held";
    } else {
      // State A: verified, alerts genuinely on.
      celebration = (
        <>
          <p className="waitlist-celebration-copy">
            When a seller first lists {varietyName}, we’ll send you one alert by {channels} — and that’s all.
          </p>
          <p className="form-muted">Alerts on: {channels}.</p>
        </>
      );
      nextTitle = "Your waiting list";
    }

    return (
      <div className="waitlist-joined" data-testid="waitlist-block" id={WAITLIST_BLOCK_ID}>
        {/* Celebration — on the PAPER ground: no .card, no border, no background. */}
        <section aria-labelledby="waitlist-success-title" className="waitlist-celebration">
          <h3 id="waitlist-success-title" ref={successHeadingRef} tabIndex={-1} className="waitlist-success-title">
            You’re on the waiting list for {varietyName} — glad to have you here.
          </h3>
          {celebration}
        </section>
        <section aria-labelledby="waitlist-next-title" className="card waitlist-next">
          <h4 id="waitlist-next-title" className="form-heading-sm">
            {nextTitle}
          </h4>
          {nextBody}
          <div className="form-row">
            <button type="button" className="btn btn-secondary" onClick={leave} disabled={actionBusy}>
              Leave the waiting list
            </button>
            <a href="/account" className="btn btn-secondary">
              Your alerts
            </a>
          </div>
          {finishStep}
        </section>
        {noteBlock}
        {errorBlock}
      </div>
    );
  }

  // ─── The no-JS floor (§3.4): plain HTML forms, server-rendered from the `floor` prop ──

  const floorJoinErrors: FloorJoinError[] = floor.kind === "error" ? floor.errors : [];
  const floorEmailError = floorJoinErrors.includes("email_invalid") ? FLOOR_JOIN_FIELD_MESSAGES.email_invalid : null;
  const floorPhoneError = floorJoinErrors.includes("phone_invalid") ? FLOOR_JOIN_FIELD_MESSAGES.phone_invalid : null;
  const floorFormMessage = floorJoinErrors.map((c) => floorJoinFormMessage(c, varietyName)).find((m) => m !== null) ?? null;
  const floorJoinEntries = [
    ...(floorEmailError ? [{ fieldId: "waitlist-floor-email", message: floorEmailError }] : []),
    ...(floorPhoneError ? [{ fieldId: "waitlist-floor-phone", message: floorPhoneError }] : []),
  ];
  const floorJoinValues = floor.kind === "error" ? { email: floor.email, channel: floor.channel, phone: floor.phone } : { email: "", channel: "email" as FloorChannel, phone: "" };

  const floorJoinForm = (
    <form
      method="post"
      action="/api/v1/account/waitlist/join-form"
      onChange={syncFloorValues}
      className="waitlist-form"
      aria-label={`Join the waiting list for ${varietyName}`}
    >
      {floorFormMessage || floorJoinEntries.length >= 2 ? (
        <FieldSummary heading={floorFormMessage ?? WAITLIST_JOIN_SUMMARY_HEADING} entries={floorJoinEntries} summaryRef={floorSummaryRef} />
      ) : null}
      <p className="waitlist-account-note">Joining creates a free Flower Seed Directory account.</p>
      <input type="hidden" name="variety" value={varietySlug} />
      <div className="waitlist-field">
        <label htmlFor="waitlist-floor-email" className="waitlist-label">
          Email
        </label>
        <input
          id="waitlist-floor-email"
          name="email"
          type="email"
          required
          maxLength={320}
          autoComplete="email"
          defaultValue={floorJoinValues.email}
          aria-invalid={floorEmailError ? true : undefined}
          aria-describedby={floorEmailError ? "waitlist-floor-email-error" : undefined}
          className={`field${floorJoinValues.email !== "" ? " field-filled" : ""}`}
        />
        {floorEmailError ? <FieldErrorLine id="waitlist-floor-email-error" message={floorEmailError} /> : null}
      </div>
      <fieldset className="waitlist-channels">
        <legend className="waitlist-label">How should we tell you?</legend>
        <label className="waitlist-channel">
          <input type="radio" name="channel" value="email" id="waitlist-floor-channel-email" defaultChecked={floorJoinValues.channel === "email"} />
          <span>Email only</span>
        </label>
        <label className="waitlist-channel">
          <input type="radio" name="channel" value="sms" id="waitlist-floor-channel-sms" defaultChecked={floorJoinValues.channel === "sms"} aria-describedby="waitlist-floor-sms-consent" />
          <span>
            Email and text
            <span id="waitlist-floor-sms-consent" className="waitlist-consent">
              {FLOOR_SMS_TEXT}
            </span>
          </span>
        </label>
      </fieldset>
      <div className="waitlist-field">
        <label htmlFor="waitlist-floor-phone" className="waitlist-label">
          {FLOOR_PHONE_LABEL}
        </label>
        <input
          id="waitlist-floor-phone"
          name="phone"
          type="tel"
          maxLength={32}
          autoComplete="tel-national"
          inputMode="tel"
          defaultValue={floorJoinValues.phone}
          aria-invalid={floorPhoneError ? true : undefined}
          aria-describedby={floorPhoneError ? "waitlist-floor-phone-hint waitlist-floor-phone-error" : "waitlist-floor-phone-hint"}
          className={`field${floorJoinValues.phone !== "" ? " field-filled" : ""}`}
        />
        <span id="waitlist-floor-phone-hint" className="field-hint">
          US number. Your email + phone are how you sign in — there’s no password. We never show your phone number.
        </span>
        {floorPhoneError ? <FieldErrorLine id="waitlist-floor-phone-error" message={floorPhoneError} /> : null}
      </div>
      <div>
        <button type="submit" className="btn btn-primary">
          Join the waiting list
        </button>
      </div>
    </form>
  );

  // A code form holds one field, so a code failure is always the single-error case: the
  // inline line is the whole treatment, no summary box (SPEC §4.2.2; Ruling 9's "for a single
  // error, the block's error state").
  const floorCodeForm = (email: string | null, codeError: FloorCodeError | null) => (
    <form method="post" action="/api/v1/account/waitlist/verify-form" className="waitlist-form" aria-label="Verify your email">
      <input type="hidden" name="variety" value={varietySlug} />
      {email !== null ? <input type="hidden" name="email" value={email} /> : null}
      <div className="waitlist-field">
        <label htmlFor="waitlist-floor-code" className="waitlist-label">
          6-digit code from your email
        </label>
        <div className="form-row">
          <input
            id="waitlist-floor-code"
            name="code"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={codeError ? true : undefined}
            aria-describedby={codeError ? "waitlist-floor-code-hint waitlist-floor-code-error" : "waitlist-floor-code-hint"}
            className="field field-code"
          />
          <button type="submit" className="btn btn-primary">
            Verify
          </button>
        </div>
        <span id="waitlist-floor-code-hint" className="field-hint">
          It works for {CODE_TTL_MINUTES} minutes.
        </span>
        {codeError ? <FieldErrorLine id="waitlist-floor-code-error" message={FLOOR_CODE_MESSAGES[codeError]} /> : null}
      </div>
    </form>
  );

  if (!status) {
    // Before the status fetch resolves — and forever without JavaScript, or when the fetch
    // fails — the block IS the floor: the server-rendered state, never a loading shell.
    let floorBody: ReactNode;
    if (floor.kind === "verify" || floor.kind === "recognized") {
      const email = floor.kind === "recognized" ? floor.email : null;
      floorBody = (
        <>
          <h3 id="waitlist-code-title" className="waitlist-title">
            {RECOGNIZED_HEADING}
          </h3>
          <p className="form-note">{floor.kind === "recognized" ? recognizedCopy(email as string) : floorVerifyCopy(varietyName)}</p>
          {floorCodeForm(email, floor.codeError)}
          {floor.kind === "recognized" ? (
            <p className="form-note">
              <a href={`/variety/${varietySlug}`}>{DIFFERENT_EMAIL}</a>
            </p>
          ) : null}
        </>
      );
    } else if (floor.kind === "active") {
      const channels = floor.channels.map((c) => (c === "sms" ? "text" : "email")).join(" and ");
      floorBody = (
        <>
          <h3 id="waitlist-success-title" className="waitlist-success-title">
            You’re on the waiting list for {varietyName} — glad to have you here.
          </h3>
          {floor.held || channels === "" ? (
            <p className="waitlist-celebration-copy">
              Your place is saved, and your alerts are waiting for now: {FLOOR_HELD_SENTENCE}.
            </p>
          ) : (
            <>
              <p className="waitlist-celebration-copy">
                When a seller first lists {varietyName}, we’ll send you one alert by {channels} — and that’s all.
              </p>
              <p className="form-muted">Alerts on: {channels}.</p>
            </>
          )}
          <p className="form-note">
            <a href="/account">Your alerts</a>
          </p>
        </>
      );
    } else {
      floorBody = (
        <>
          <h3 id="waitlist-title" ref={joinHeadingRef} tabIndex={-1} className="waitlist-title">
            Join the waiting list — we’ll let you know when a seller lists {varietyName}.
          </h3>
          <p className="waitlist-sub">You can also choose a text alert. One alert when it’s first found; leave the list any time.</p>
          {fetchFailed ? (
            <p role="status" className="form-note">
              {FETCH_FAILED_NOTE}
            </p>
          ) : null}
          {floorJoinForm}
        </>
      );
    }
    const labelledBy = floor.kind === "verify" || floor.kind === "recognized" ? "waitlist-code-title" : floor.kind === "active" ? "waitlist-success-title" : "waitlist-title";
    return (
      <section aria-labelledby={labelledBy} className="card waitlist-block" data-testid="waitlist-block" id={WAITLIST_BLOCK_ID}>
        {floorBody}
      </section>
    );
  }

  if (status.signed_in) {
    // Signed in, not on the list (§3.2.6): one-click join, unchanged.
    return (
      <section aria-labelledby="waitlist-title" className="card waitlist-block" data-testid="waitlist-block" id={WAITLIST_BLOCK_ID}>
        <h3 id="waitlist-title" ref={joinHeadingRef} tabIndex={-1} className="waitlist-title">
          Join the waiting list — we’ll let you know when a seller lists {varietyName}.
        </h3>
        <p className="waitlist-sub">You can also choose a text alert. One alert when it’s first found; leave the list any time.</p>
        {noteBlock}
        <div className="form-row">
          <button type="button" className="btn btn-primary" onClick={join} disabled={actionBusy}>
            Join the waiting list
          </button>
          <a href="/account">Text alerts and settings</a>
        </div>
        {errorBlock}
      </section>
    );
  }

  // Signed out, status resolved: the recognized-contact code state (§3.2.4) — reached either by
  // this session's join submit or by landing on the recognized floor with JavaScript on — or
  // the alert step.
  const continuity = !showAlertForm && floor.kind === "recognized" ? { email: floor.email, delivery: null as string | null } : null;
  const rec = recognized ?? continuity;
  // An in-session recognized contact renders inside the open sheet; the stranded (closed
  // mid-code-entry) and floor-continuity code states render inline, exactly as shipped.
  const sheetCode = recognized !== null && sheetOpen && !stranded;
  if (rec && !sheetCode) {
    return (
      <section aria-labelledby="waitlist-code-title" className="card waitlist-block" data-testid="waitlist-block" id={WAITLIST_BLOCK_ID}>
        <h3 id="waitlist-code-title" ref={recognizedHeadingRef} tabIndex={-1} className="waitlist-title">
          {RECOGNIZED_HEADING}
        </h3>
        <p className="form-note">{recognizedCopy(rec.email)}</p>
        <CodeEntry
          channel="email"
          idPrefix="waitlist-recognized"
          initialNote={rec.delivery !== null ? deliveryNote(rec.delivery, "email") : null}
          onVerified={handleVerified}
          unauth={{ email: rec.email, verifyPath: "/api/v1/account/waitlist/verify", resendPath: "/api/v1/account/waitlist/code" }}
        />
        <p className="form-note">
          <button type="button" className="underline" onClick={differentEmailFromInline}>
            {DIFFERENT_EMAIL}
          </button>
        </p>
        {errorBlock}
      </section>
    );
  }

  // The alert step (§3.2.1): email + channel choice, nothing else. No name, no ZIP, no account
  // type on this step. One form, two mount points — inside the sheet for the resting
  // invitation, inline for non-resting floor landings. The change sync keeps the shared
  // value-carry state fresh so a sheet close loses nothing.
  const alertStepForm = (
    <form
      onSubmit={createAndJoin}
      onChange={syncFloorValues}
      aria-busy={joinBusy || undefined}
      className="waitlist-form"
      aria-label={`Join the waiting list for ${varietyName}`}
    >
      {showJoinSummary ? <FieldSummary heading={joinFailure.form ?? WAITLIST_JOIN_SUMMARY_HEADING} entries={joinEntries} summaryRef={joinSummaryRef} /> : null}
      <p className="waitlist-account-note">Joining creates a free Flower Seed Directory account.</p>
      <div className="waitlist-field">
        <label htmlFor="waitlist-email" className="waitlist-label">
          Email
        </label>
        <input
          id="waitlist-email"
          ref={alertEmailRef}
          name="email"
          type="email"
          required
          maxLength={320}
          autoComplete="email"
          defaultValue={floorValues.email}
          aria-invalid={joinEmailError ? true : undefined}
          aria-describedby={joinEmailError ? "waitlist-email-error" : undefined}
          onBlur={syncFilledClass}
          onChange={syncFilledClass}
          className={`field${floorValues.email !== "" ? " field-filled" : ""}`}
        />
        {joinEmailError ? <FieldErrorLine id="waitlist-email-error" message={joinEmailError} /> : null}
      </div>
      <fieldset className="waitlist-channels">
        <legend className="waitlist-label">How should we tell you?</legend>
        <label className="waitlist-channel">
          <input type="radio" name="channel" value="email" id="waitlist-channel-email" checked={channel === "email"} onChange={() => setChannel("email")} />
          <span>Email only</span>
        </label>
        <label className="waitlist-channel">
          <input
            type="radio"
            name="channel"
            value="sms"
            id="waitlist-channel-sms"
            checked={channel === "sms"}
            onChange={() => setChannel("sms")}
            aria-describedby="waitlist-sms-consent"
          />
          <span>
            Email and text
            <span id="waitlist-sms-consent" className="waitlist-consent">
              {FLOOR_SMS_TEXT}
            </span>
          </span>
        </label>
      </fieldset>
      {channel === "sms" ? (
        <div className="waitlist-field">
          <label htmlFor="waitlist-phone" className="waitlist-label">
            Phone number
          </label>
          <input
            id="waitlist-phone"
            name="phone"
            type="tel"
            required
            maxLength={32}
            autoComplete="tel-national"
            inputMode="tel"
            defaultValue={floorValues.phone}
            aria-invalid={joinPhoneError ? true : undefined}
            aria-describedby={joinPhoneError ? "waitlist-phone-hint waitlist-phone-error" : "waitlist-phone-hint"}
            onBlur={syncFilledClass}
            onChange={syncFilledClass}
            className={`field${floorValues.phone !== "" ? " field-filled" : ""}`}
          />
          <span id="waitlist-phone-hint" className="field-hint">
            US number. Your email + phone are how you sign in — there’s no password. We never show your phone number.
          </span>
          {joinPhoneError ? <FieldErrorLine id="waitlist-phone-error" message={joinPhoneError} /> : null}
        </div>
      ) : null}
      <Turnstile siteKey={status.turnstile_site_key} onToken={setToken} resetKey={reset} action="waitlist-join" />
      <div>
        <button type="submit" className="btn btn-primary" disabled={joinBusy}>
          {joinBusy ? "Joining…" : "Join the waiting list"}
        </button>
      </div>
      </form>
  );

  // Non-resting floor landings (verify / recognized-dismissed / active / error): the alert
  // step renders inline, exactly as shipped — the collapse is resting-only.
  if (floor.kind !== "resting") {
    return (
      <section aria-labelledby="waitlist-title" className="card waitlist-block" data-testid="waitlist-block" id={WAITLIST_BLOCK_ID}>
        <h3 id="waitlist-title" ref={joinHeadingRef} tabIndex={-1} className="waitlist-title">
          Join the waiting list — we’ll let you know when a seller lists {varietyName}.
        </h3>
        <p className="waitlist-sub">You can also choose a text alert. One alert when it’s first found; leave the list any time.</p>
        {noteBlock}
        {alertStepForm}
        {errorBlock}
      </section>
    );
  }

  // The collapsed resting invitation: heading, sub, account note, and one button. The join
  // flow mounts inside the sheet while it is open — the alert step, or the in-session
  // recognized code state (same CodeEntry props as the inline rendering).
  return (
    <section aria-labelledby="waitlist-title" className="card waitlist-block" data-testid="waitlist-block" id={WAITLIST_BLOCK_ID}>
      <h3 id="waitlist-title" ref={joinHeadingRef} tabIndex={-1} className="waitlist-title">
        Join the waiting list — we’ll let you know when a seller lists {varietyName}.
      </h3>
      <p className="waitlist-sub">You can also choose a text alert. One alert when it’s first found; leave the list any time.</p>
      {noteBlock}
      <p className="waitlist-account-note">Joining creates a free Flower Seed Directory account.</p>
      <div>
        <button
          type="button"
          ref={joinButtonRef}
          className="btn btn-primary waitlist-join-btn"
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          onClick={() => setSheetOpen(true)}
        >
          Join the waiting list
        </button>
      </div>
      {sheetOpen ? null : errorBlock}
      {sheetOpen ? (
        <Sheet title="Join the waiting list" onClose={requestClose}>
          <p className="waitlist-sub">You can also choose a text alert. One alert when it’s first found; leave the list any time.</p>
          {recognized ? (
            <>
              <h3 ref={sheetCodeHeadingRef} tabIndex={-1} className="waitlist-title">
                {RECOGNIZED_HEADING}
              </h3>
              <p className="form-note">{recognizedCopy(recognized.email)}</p>
              <CodeEntry
                channel="email"
                idPrefix="waitlist-recognized"
                initialNote={recognized.delivery !== null ? deliveryNote(recognized.delivery, "email") : null}
                onVerified={handleVerified}
                unauth={{ email: recognized.email, verifyPath: "/api/v1/account/waitlist/verify", resendPath: "/api/v1/account/waitlist/code" }}
              />
              <p className="form-note">
                <button type="button" className="underline" onClick={differentEmailInSheet}>
                  {DIFFERENT_EMAIL}
                </button>
              </p>
            </>
          ) : (
            alertStepForm
          )}
          {errorBlock}
        </Sheet>
      ) : null}
    </section>
  );
}
