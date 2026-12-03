# Waitlist pop-up — design rulings (2026-12-02)

**Commission:** Dustin (voice, 2026-12-02): the waiting-list form on zero-seller variety pages is "just huge" — collapse it to a "Join the waiting list" button that opens the form as a pop-up. No sign-off at any checkpoint; the team decides, Quinn gates.

**Ownership (coordinator determination, 2026-12-02):** this is the shipped waiting list (`app/src/components/variety/WaitlistBlock.tsx` — per-variety stock alerts), NOT the wishlist. The wishlist SPEC §2 defines the waiting list as the separate, already-shipped alert system; its variety-page surface is a Save control in the page header, and its list-page handoff calls only the existing join endpoint. The two lanes share exactly one thing: the public sheet/dialog pattern (§4 below), which this build establishes and the wishlist build adopts.

**Seats:** Nadia (UX), Ada (accessibility — binding conditions), Elena (visual design). Reconciliations between seats are the coordinator's, recorded inline as [reconciled].

---

## 1. What changes (Nadia, confirmed)

Only the **enhanced, signed-out, resting state** of the waitlist block changes. In place of the inline form, the block (same `.card waitlist-block`, same `#waitlist-block` anchor, same position in "Where to buy") renders exactly:

1. The existing heading, verbatim: "Join the waiting list — we'll let you know when a seller lists {variety}."
2. The existing sub copy, verbatim: "You can also choose a text alert. One alert when it's first found; leave the list any time."
3. The account note, verbatim, kept inline (Nadia amendment): "Joining creates a free Seed Directory account." — a material fact about the act, known before the tap, not first revealed inside the pop-up.
4. One primary button, label verbatim "Join the waiting list" (one act, one name everywhere), `aria-haspopup="dialog"`, `aria-expanded` tracking, ≥44px.

Everything else is presentation/containment only: fields, validation, error dialect, submit, endpoints, and success behavior are functionally identical to today's alert step. No new copy anywhere (the pop-up title is the existing button string).

## 2. The pop-up (one shared public sheet family)

- **Form factor:** phone (<768px) bottom sheet; ≥768px centered dialog, max-width 560px. iPad landscape is a named check width — the centered dialog is correct there.
- **A new public primitive** (`app/src/components/ui/`), built to Ada's A2 standard. The admin `Sheet.tsx` is explicitly forbidden for public surfaces (no trap, no focus return) and stays admin-only, untouched.
- **Semantics (Ada, binding):** `role="dialog"` + `aria-modal="true"`; `aria-labelledby` to the dialog's single visible heading — no `aria-label`. Heading text: "Join the waiting list" [reconciled: Ada + Elena short form governs over Nadia's full-sentence title; the sub copy rides as the first body line, so the context Nadia required is present in the dialog]. The form's shipped `aria-label` ("Join the waiting list for {varietyName}") is unchanged.
- **Focus (Ada, binding):** a true focus trap (Tab/Shift+Tab cycle inside, including close control, fields, radio fieldset, the Turnstile iframe when it takes focus, submit); background `inert`; page scroll locked. **Initial focus: the dialog heading** (`tabindex="-1"`) [reconciled: Ada governs over Nadia's email-field landing — it matches the block's settled heading-focus discipline and announces the dialog's name/context; first Tab stop after the heading is the first control in DOM order]. No focus move on page load, ever — the dialog opens only from the button.
- **Dismissal:** Esc (anywhere in the dialog), close control (real button, accessible name "Close", in the tab cycle), backdrop click (backdrop is presentational only), and on phone swipe-down from the handle/head only — never from the scrolling form body or the Turnstile. Instant, no animation (the app ships no sheet animation; none is invented). Close requests are ignored while a submit is in flight.
- **Focus landings (Ada's general rule, binding): focus follows the state the user lands in** — dismissal with the underlying state unchanged → focus returns to the invoking Join button; dismissal after a state change (the code state now renders inline) → focus lands on that state's heading; successful join → the pop-up closes and focus goes to the joined/success heading inline (the block's existing `pendingFocus` discipline). No path leaves focus on `<body>` or a removed node.

## 3. Flow containment (Nadia, confirmed; Ada concurring)

- The alert step → recognized-contact swap happens **inside** the pop-up (focus to the code state's heading inside, per the existing discipline). "Use a different email" inside the pop-up returns to the alert step inside the pop-up.
- **Successful join closes the pop-up**; the joined celebration + next-step surface renders inline exactly as shipped. The finish-profile step, Leave, and code entry for an unverified joined user are status surfaces — inline only, never in the pop-up.
- **Closing mid-code-entry strands the code state inline** (the load-bearing rule): the block renders the recognized code state inline, focus to its heading; closing never invalidates the sent code, never clears the resend path, and the TTL keeps running from issue. From that inline code state, "Use a different email" reopens the pop-up at the alert step.
- **Closing mid-alert-step loses nothing:** typed email/phone and the channel choice are preserved (the existing floor→enhanced value-carry discipline extended to the pop-up) and restored on reopen. No confirmation on close.
- **Validation errors stay inside the pop-up:** it never closes on failure; the existing FieldSummary/first-field focus discipline runs against the pop-up's contents; the panel's scroll container — not the page — scrolls the summary into view (`scroll-padding` ≥ the sticky head's height); Turnstile resets as today; entered values survive.
- **Code-entry mechanics are container-independent:** CodeEntry's resend, delivery notes, TTL copy, and verified handling behave identically in the pop-up and inline — one code path, two renderings.

## 4. Visual treatment (Elena, binding; values from wishlist-design/UI-DESIGN §2.1)

New **generic public classes** in `forms.css`: `.sheet-dimmer`, `.sheet`, `.sheet-head`, `.sheet-title`, `.sheet-close`, `.sheet-body` — the public Sheet family's first ship. The wishlist picker adopts these classes verbatim (its §2.1 values stand; only class provenance changes). Neither surface may fork the geometry. No new design tokens; admin classes never load on public routes and are never used.

- Dimmer: fixed inset 0, `rgb(0 0 0 / 0.4)` exactly; no blur/tint/gradient. Phone: flex align-end; panel width 100%, radius 12px 12px 0 0, `padding-bottom: env(safe-area-inset-bottom)`. Desktop: align-center, dimmer padding 2rem; panel width 100%, max-width 560px, radius 12px.
- Panel: ground `--comp-sheet-background` (= `--sys-color-surface`); no shadow; max-height **90dvh** [reconciled: Elena + UI-DESIGN §2.1 govern over Nadia's ~92dvh phone figure]; panel is the scroll container (`overflow-y: auto`). Panel carries a 1px transparent border in normal mode so forced-colors mode renders a real edge (Ada §5.4) without changing the flat look.
- Drag handle, phone only: 36×4px, radius 999px, `--sys-color-border-strong`, margin 0.5rem auto 0, `aria-hidden`; not rendered on desktop.
- Head: sticky top, panel ground, padding 1rem 1.25rem, border-bottom 1px `--sys-color-border`. Title `.sheet-title`: Fraunces 1.25rem/600, `--sys-color-text`, "Join the waiting list". Close `.sheet-close`: 44×44px minimum, no border/background, `×` at 1.5rem/line-height 1, `--sys-color-text-soft`, head's right edge. No new glyph.
- Body: padding 1.25rem all sides, panel ground — **no nested card, border, or inner background**; the sheet is the container. `.waitlist-form`, `.waitlist-field`, `.waitlist-channels` and all field/error/summary dresses are kept byte-for-byte; the in-form submit stays `.btn btn-primary`.
- Inline card: `.card waitlist-block` dress unchanged (surface ground, 1px `--sys-color-border`, 18px radius, shipped card shadow, 1rem padding, 0.75rem stack gap) — the card is what groups the invitation against the neighbouring art; the block is allowed to be short, nothing is added to fill the space. Button `.btn btn-primary`, **full-width <768px**, content-width left-aligned ≥768px.
- Recognized/code and error states render inside the sheet body under the same head; the celebration never renders inside the sheet.

## 5. The floor (Ada Ruling 2, binding; Nadia Addition 1 concurring)

- The **no-JS / pre-fetch floor does not collapse**: the server-rendered resting floor remains today's full inline form. Progressive enhancement only — if JS mounts and the status fetch resolves to signed-out resting, the button replaces the form; if JS fails, the fetch fails, or the dialog fails to mount, the inline form remains. **The prerender never ships button-only** (Quinn's raw-HTML JS-disabled gate depends on it, and the floor's `#waitlist-block` redirect landing must have the form to land on).
- Fetch failure keeps the full floor form + the fetch-failed note on screen, exactly as today (unknown status never collapses — it could hide the only working join path). No skeleton, no interim shell.
- **Non-resting floor landings always render inline, never behind the button:** `?waitlist=verify`, `recognized`, `active`, `error` render exactly as today in both floor and enhanced renders. A returning visitor lands *on* the code form / error state in the initial viewport — code states are time-sensitive (TTL) and arrive by server redirect.
- Signed-in states are untouched: not-on-list keeps its heading + one-click join inline (no pop-up — it has no form); on-list keeps the celebration + next-step card inline. The listed gate stands (a listed variety renders no block). The block does not move: same section, position, card, `id`. The floor→remainder collapse happens once, at fetch resolution — no re-swap on re-renders that don't change the state class.

## 6. Turnstile (Ada Ruling 4)

Shipped component, unchanged: no `aria-hidden`, no tab-order removal, no custom label. Containment only — it sits inside the trap and the trap tolerates focus passing into its iframe and back; its challenge is never clipped by the scrolling region or obscured by the sticky head; verification outcomes continue to be conveyed in text outside the iframe, as today. The widget mounts with the form inside the sheet (the resting page carries no Turnstile iframe).

## 7. Size / reflow (Ada Ruling 5, binding)

At 320 CSS px, 200% resize, and 1.4.12 text-spacing overrides: no horizontal scrolling, no clipped content, one-column reflow inside the dialog. The dialog body is the single vertical scrolling region; head + close stay visible at all scroll positions and at short landscape heights; focused controls scroll fully into view inside the region (never under the sticky head or the keyboard zone, as far as layout controls it) with ring clearance in the region's padding. Targets: 44px height for the Join button, close control, submit, and each radio row's full label area (2.5.8's 24px is the floor, not the target). Long variety names wrap in the heading (no truncation). Forced-colors: real border edge, real outline focus (≥3:1), never shadow/background alone. Any entry animation is removed or reduced under `prefers-reduced-motion` (the design specifies none).

## 8. Quinn's gate proof list (from the three seats)

Keyboard-only pass: open → fill → error → recognized → close-stranded-inline → complete, focus visible and never on `<body>`; the same flow at 390px (sheet) and iPad landscape (dialog); a no-JS load showing the full floor form; a `?waitlist=error` landing rendering inline with its errors intact; 320px/400% with the dialog scrolled to its last field.
