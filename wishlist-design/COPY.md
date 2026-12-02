# Copy — Seed Directory wishlist (Wren, copywriting/storytelling — SPEC §11.2)

**Seat:** Wren, Copywriting & Storytelling. **Status:** Final wording for the design set — no sign-off checkpoint, nothing escalated (Dustin's 2026-12-02 process rule). Quinn's design gate reviews this set afterward.
**Inputs:** Nadia's `SPEC.md` §11.2 slots C-1…C-21, read against the sections each slot points into (§2 coexistence, §3 flows, §4.3 account section, §5.1 save control, §6 picker/create/rename/delete, §7 list page, §8 states); Mina's `UI-DESIGN.md` (where each string sits — the Save summary's reserved 20px line, the picker rows and footer, the index cards' count line); Priya's `DATA-RULINGS.md` (caps: 50 lists / 500 items; codes `list_limit_reached` / `list_item_limit_reached`).
**Voice sources — shipped wording on `origin/main`, quoted as evidence (the main tree sits on a stale branch; all read via `git show origin/main:…`):**

- The variety page's honesty sentence (`VarietyView.tsx`, `.honesty-line`): *"Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the shop, not here."*
- The zero-seller family (`app/src/lib/zero-seller.ts`): canonical *"No seller found selling {name} yet."*; short form *"No sellers yet"*.
- Alerts' intro in `/account` (`AccountPanel.tsx`): *"The varieties you've asked us to find. When a seller lists one, we send a text (if you've switched texts on) and an email."*
- Account deletion, shipped: *"This permanently deletes your account, your waiting lists and any queued alerts. It can't be undone."*
- Waiting-list join, shipped (`WaitlistBlock.tsx`): button *"Join the waiting list"*; joined heading *"You're on the waiting list for {varietyName} — glad to have you here."*; the *"Your alerts"* door to `/account`; fetch-failure honesty: *"We couldn't check your account status just now — you can still join the waiting list below."*
- Browse failure line, shipped on four surfaces (`SearchBrowse` / `HomeBrowse` / `CropDetailBrowse` / `SellerBrowse`): *"That filter didn't apply — you're still seeing the previous results. Try again."*
- The sr-only pattern, shipped (`AccountPanel.tsx` Alerts rows): visible *"Leave list"* + sr-only *" for {variety name}"*.
- `/offline`, shipped — the promise C-21 must **not** borrow: *"Pages you have already opened still work offline — showing the last version we saved."*

House rules applied throughout: US spelling; curly apostrophes and quotes, as the shipped copy uses; prices never stated as present here — they live at the shops; plain, warm, farmer-literate voice; no invented facts (the only numbers in this set are Priya's confirmed caps).

---

## Feature-name ruling (SPEC §11.2 hands this seat the call)

**Ruled: the visitor-facing feature name is "Your wishlists."** It is the account section heading (C-4) and the lists-index page title. Everywhere else, the working noun stays **"list / lists"** — the visitor's own list names do the naming from there ("Saved in Fall planting", never "Saved in the Fall planting wishlist"), and no single list is ever called "a wishlist".

Reasoning, in order of weight:

1. **The word "lists" is already spent in the account — on the waiting list.** Shipped `AccountPanel` copy, in the alert-preferences note, reads: *"All waiting-list alerts are turned off. Your lists are kept."* There, "your lists" means the visitor's *waiting* lists. Heading the new section "Your lists" — placed, by SPEC §4.3, immediately after Alerts — would put two different features under near-identical names on the same panel, blurring exactly the organizer-vs-alert distinction C-5 exists to teach.
2. **Growers already know the word.** Nadia's own §4.1 invokes Jakob's Law for account-housed collections: saved-variety collections at the seed shops growers use are called wishlists. The name arrives pre-taught; "Your lists" would have to be taught from zero, against point 1's headwind.
3. **The plural carries the model.** The settled product model is *multiple named lists* (Julie's fall list and spring list). Singular "Wishlist" implies the one default bucket PB-1 rejected; **"Your wishlists"** — plural, possessive — says several, yours, named by you, before a single control is read.
4. **The rename is copy-only, as SPEC promised.** No structure changes: routes, the picker, and the list pages already speak of "lists" generically, and this ruling keeps that generic noun in every control and sentence. Only the two naming surfaces (account heading, index title) and the doors that point at them (C-6 family) take the feature name.

---

## The slots

### C-1 — Save control label (variety page, SPEC §5.1)

> **Save to a list**

One label in both states (Mina §1.2: the button's text is state-invariant; C-2 carries the state). It names the act and the destination without promising a default list that does not exist.

### C-2 — Save control state summary (the reserved line under the button, Mina §1.3)

| State | Wording |
| --- | --- |
| In no list | **Not saved to a list yet** |
| In exactly one list | **Saved in {list name}** — e.g. *Saved in Fall planting* |
| In two or more lists | **Saved in {n} lists** — e.g. *Saved in 2 lists* |

The count form is 16 characters at n=2 — well inside Mina's 34-character one-line reserve. The named form is SPEC-fixed; with a list name near the 60-character cap it will wrap inside its min-height box rather than fit the reserve — see the note to Quinn at the end.

### C-3 — Sign-in context lines (SPEC §3.3, §8.4)

- Variety-named form (return intent from a variety page):
  > **Sign in to save {varietyName} to a list.**
- Generic form (the lists routes, signed out or session expired):
  > **Sign in to see your wishlists.**

The session-expired transition (§8.4) reuses whichever form matches the surface the visitor is on — named on the variety page, generic on a lists route. No third form.

### C-4 — Account section heading (SPEC §4.3)

> **Your wishlists**

The feature-name ruling, applied. The same words are the lists-index page title (`/account/lists`, Mina §3.1).

### C-5 — Account section intro (one sentence, against Alerts' shipped intro)

> **The varieties you're keeping, in lists you name — we don't send alerts for these; open a list when you're ready to order and see who sells each one.**

Written to sit directly under Alerts' *"The varieties you've asked us to find. When a seller lists one, we send…"* — the parallel opening ("The varieties you…") makes the adjacency teach: Alerts is *asked us to find / we send*; this section is *you're keeping / we don't send*. The same sentence, verbatim, is the lists-index intro line (Mina §3.1 places the C-5 family there) — one intro for the feature in both homes.

### C-6 — View-all link (account section → `/account/lists`)

> **See all your wishlists**

**C-6 family — the other doors:**

- List-page back line (SPEC §7.1, Mina §5.1): **All wishlists** — Nadia's structural placeholder was "All lists"; the feature-name ruling renames it, copy-only, so the door back names the page it returns to.
- Picker row "View" link (Mina §2.3's reserved 52px slot; Nadia ruling on its existence in parallel — supplied so the set is complete either way): visible **View**; the shipped sr-only pattern carries the destination — announced name **View {list name}**, with *" {list name}"* in the sr-only span.

### C-7 — Picker heading (SPEC §6.1)

> **Save {varietyName}**

Act and variety, nothing else: the rows below are visibly the visitor's named lists, so a "…to a list" tail would be throat-clearing — and wrong in spirit, since the picker saves to *several* lists at once. Companion strings the picker needs, same slot family:

- Row state word, variety in the list: **Saved**
- Row state word, variety not in the list: **Add**

  (Both fit Mina's fixed 3.25rem state slot; state is also carried by the check glyph and the pressed dress — never by these words alone.)
- Row count line: the C-14 count forms, count segment only (no ready segment in the picker).

### C-8 — Create form (one set: picker footer, lists index, no-lists state — SPEC §6.2)

- Field label: **Name your list**
- Submit: **Create list** — in the picker, creating also saves the variety into the new list in the same act (SPEC §3.2 step 4); the label stays on the list act because the same form serves the index, where nothing is being saved, and the picker's result is immediately visible as the new row in its Saved dress.
- **Hint posture (per §6.2): no standing hint.** The field ships bare; the 60-character limit is spoken only when approached or passed, and errors are inline, input always preserved:
  - Submitted empty: **Enter a name for your list.**
  - Over the limit: **List names can be up to 60 characters.**
  - Duplicate (case-insensitive; names the existing list, per §6.2): **You already have a list named “{existing list name}”.**

### C-9 — Waiting-list join action (list page, zero-seller group — SPEC §2, §7.3)

> **Join the waiting list**

The shipped button's words, unchanged — one join pattern, learned once, on both surfaces. No explanatory tail: C-16's sentence directly above the button already says there are no sellers, and the variety page's longer heading form ("…we'll let you know when a seller lists {name}") would duplicate the Alerts teaching the account section owns.

### C-10 — Joined state (list page, zero-seller group)

> **You're on the waiting list for {varietyName}.** — followed by the link **Your alerts** (to `/account`)

Mirrors the shipped joined block's own door ("Your alerts", `WaitlistBlock`) and the account section's name. The shipped celebration's tail ("— glad to have you here") belongs to the moment of joining on the variety page; on a list page the visitor may have joined months ago, so the state is stated plainly, in the past's own tense.

### C-11 — Remove action (list-page group header, SPEC §3.6, §7.1)

- Visible label: **Remove**
- Announced name, via the shipped sr-only pattern: **Remove {varietyName} from this list** — visible *"Remove"* + sr-only *" {varietyName} from this list"*.

One short visible word, as Mina's header composition requires; the variety and the list are both in the announced name, matching the Alerts rows' "Leave list for {name}" discipline.

### C-12 — Status-line family (SPEC §3.4, §3.6, §8.4; the list-page removal status renders in the anchored notice at the removed group's own place — SPEC §3.6 / §7.1 item 6 as amended, Gate fix Q-1)

- Removed, with Undo (list page — the anchored removal notice, at the removed variety's own place in the list):
  - Visible form (in the notice, beside the button): **{varietyName} removed from {list name}. Undo is here if you need it.** — Undo button: **Undo**
  - Announcement twin (the list page's one announcement per removal): **{varietyName} removed from {list name}. Undo is available at its place in the list.**
  - *Gate fix Q-1, 2026-12-02:* both forms now state that Undo is available and where — in the notice where the variety was, not at the top of the page. The picker twins below are a different act (toggling off in the picker carries no Undo) and are unchanged.
- List deleted (status line on the lists index after delete-and-navigate):
  > **“{list name}” deleted.**
- Save announcements' written twins (what the variety page's persistent live region announces, once per deliberate change — §11.3(b); the visible state itself is C-2's line):
  - Toggled on: **{varietyName} saved in {list name}.**
  - Toggled off: **{varietyName} removed from {list name}.**
  - Created-from-picker: the *saved in* twin above — creating and saving are one act ending in the saved state, so they announce as one.
- Join from a list page (§2 handoff): the written twin is C-10's line, which replaces the button in place.

### C-13 — Account-deletion sentence, updated (SPEC §2)

> **This permanently deletes your account, your waiting lists, your wishlists and any queued alerts. It can't be undone.**

The shipped sentence with one item inserted in its own enumeration — nothing else reworded. "Waiting lists" and "wishlists" now sit side by side in the account's own words, which is the distinction stated one last time at the moment it matters most.

### C-14 — List summary line (list page heading block; index cards; account rows — SPEC §7.1, Mina §§3.2, 4.2, 5.1)

Full form (list page, index card, account row — the ready segment takes Mina's emphasis rule):

| Counts | Wording |
| --- | --- |
| n varieties, r ready, both plural | **{n} varieties · {r} ready to order** — e.g. *12 varieties · 5 ready to order* |
| n = 1 | **1 variety · {r} ready to order** |
| r = 1 | **{n} varieties · 1 ready to order** |
| r = 0 | **{n} varieties · 0 ready to order** (segment present, unemphasized — Mina §3.2) |
| Empty list (n = 0) | **0 varieties** (SPEC §8.2's form; no ready segment — there is nothing to be ready) |

Count-only form (picker rows, C-7 family): **{n} varieties** / **1 variety** / **0 varieties**.

"Ready to order" is §7.2's definition — at least one listing in stock — in the visitor's words; preorders do not count as ready, and the line never claims more than the groups below it show.

### C-15 — List-page honesty line (SPEC §7.1)

> **Stock is as last seen when we checked each shop — it may have changed since. Prices are shown at the shop, not here.**

**Ruled: the variety page's shipped sentence, verbatim.** Its structure already states exactly the two facts SPEC §7.1 requires (stock is as-of each shop's check; prices live at the shops), and the per-listing "Checked {date}" lines on this page carry the as-of detail. One honesty sentence, word-identical on both surfaces, is worth more than a list-page variant: a returning grower meets the same plain statement they read when they saved, and the directory never has two wordings of one promise to drift apart.

### C-16 — Zero-seller group sentence (list page, section 3 — SPEC §7.3)

> **No seller found selling {varietyName} yet.**

The shipped family's canonical form (`zeroSellerSentence`), unadapted beyond the name substitution the function itself performs. The group header above it already names the variety; the sentence keeps the name anyway, because the shipped pattern does — the sentence must stand alone in reading order, exactly as it does under the variety page's own heading.

### C-17 — Terminal-group statement (variety no longer in the catalog — SPEC §7.5)

> **No longer in the directory.**

Plain, final, no apology and no plumbing. "Directory" is the product's own word for itself (the shipped "Directory summary" label); the stepped-down name and missing rail (Mina §5.4) carry the rest.

### C-18 — No-lists empty state (SPEC §8.2 — one breath, seasons example)

Full form (lists index; picker zero-lists main area):

> **Keep each season's varieties in its own list — fall in one, spring in another — and see who sells them when you're ready to order.**

One sentence: the model (named lists), the example (Julie's seasons), and the payoff (sellers shown at ordering time) — and no alert promised anywhere in it. The create form follows in the state itself, per §8.2.

Compact form (account section's no-lists card, Mina §4.3 — statement plus inline link, on the Alerts empty card's pattern):

> **You haven't made a list yet. Name one for a season — fall, spring — and save varieties to it as you browse. [Start a list]** (link to `/account/lists`)

Companion — the empty-*list* state (SPEC §8.2, Mina §5.7), same family:

> **Nothing saved here yet. Varieties you save to this list will show up here.**
> Doors: **Browse varieties** (`/variety`) · **Browse crops** (`/crop`)

### C-19 — Failure-line family (SPEC §8.4; voice precedent: the browse surfaces' shipped failure line)

**Action failures** — the optimistic change reverts; the line lands beside the control that caused it; the retry is the same control tapped again. Each follows the precedent's rhythm: what didn't happen — the true state now — *Try again.*

- Picker toggle: **That change didn't save — the list is as it was. Try again.**
- Remove, on the list page: **That change didn't save — {varietyName} is still on this list. Try again.**
- Waiting-list join, on the list page: **That join didn't go through — you're not on the waiting list yet. Try again.**
- Create, server/network failure (validation failures are C-8's inline lines): **That list wasn't created — try again.** (Input preserved, per §6.2.)

**Load failures** — on the `WaitlistBlock` fetch-failure honesty pattern ("couldn't check… just now"), with a Retry action (`.btn btn-secondary`, Mina §3.4):

- Lists index / account section: **We couldn't load your lists just now.** — Retry: **Try again**
- List page: **We couldn't load this list just now.** — Retry: **Try again**

**Cap limits** (Priya's DATA-RULINGS Q-D1: 50 lists per account, 500 items per list; codes `list_limit_reached` / `list_item_limit_reached` map to these lines and nothing else). The numbers are stated — they are the fact, and a limit line without its number sends the visitor guessing:

*Gate fix Q-9, 2026-12-02 (confirmation, per Priya's DATA-RULINGS Q-D1 rule 6):* the two cap lines below are the referenced lines for **both** codes — `list_limit_reached` renders the lists-cap line and `list_item_limit_reached` renders the items-cap line — on **every** surface and every control that can produce a cap-coded 409, the picker toggle included, landing in place beside the control that caused it. A cap-coded failure **never** renders the try-again family above (not the picker-toggle line, not any other action-failure line): retrying cannot succeed against a full cap, and the cap lines say what can — delete a list, or remove some varieties.

- Lists cap: **You already have 50 lists, the most an account can hold. Delete one before making another.**
- Items cap: **This list already holds 500 varieties, the most a list can hold. Remove some before adding more.**

### C-20 — List not-found line (SPEC §8.5)

> **That list isn't here.** — link: **Go to your wishlists** (to `/account/lists`)

No cause is guessed at: the same state serves a deleted list, a wrong link, and another account's id, and the line confirms nothing about any of them.

### C-21 — Offline line, private routes (SPEC §8.6)

> **You're offline — your lists need a connection, so we can't show them right now.** — Retry: **Try again**

It borrows nothing from `/offline`: no page here has been saved on the device, and the line says so by saying what *is* true — lists live in the account, and the account needs a connection. Companion form, the picker opened offline on a cached variety page (§8.6 — the connection problem stated in place of the list rows):

> **You're offline — saving needs a connection. Try again when you're back.**

Writes attempted offline on an already-open list page fail under C-19's action-failure lines; nothing is queued, and no line in this set ever suggests otherwise.

### C-22 — Join held / pending-verification state (list page, zero-seller group — SPEC §2, §7.3)

> **Your join for {varietyName} is held, waiting for confirmation — you're not on the waiting list yet.** — followed by the link **Your alerts** (to `/account`)

*Gate fix Q-7, 2026-12-02 (new slot):* surface is the list page's zero-seller group (§7.3, section 3), in the same in-place position as C-10; trigger is a signed-in visitor tapping C-9's join action and the shipped join seam returning a held / pending-verification outcome. The state is stated as held — deliberately **not** C-10's joined line (no false success: she is not on the list yet) and **not** C-19's join failure line (no try-again invitation: retapping cannot complete a held join). The door is C-10's own **Your alerts** link, where the held state and its confirmation live in `/account`. No alert is promised for the wishlist itself — this is the waiting list's shipped held state, stated on this surface.

---

## Companion lines (unnumbered in §11.2; Mina/SPEC left the wording to this seat)

- **Delete-list confirmation body** (SPEC §6.4 facts; Mina §5.6 — buttons are the shipped **Cancel** / **Delete**, Cancel focused first):
  > **Delete “{list name}”? The list goes away for good. Its varieties stay in the directory and in any other list they're on — and you can save any of them again.**
- **Rename form actions** (Mina §5.5): the shipped pair **Save** / **Cancel** — no new words.
- **Lists-index heading**: C-4's **Your wishlists** (see C-4).
- **List-page ordering line** (heading block, directly under the C-14 summary line — the page's one signal of its ready-first order, SPEC §7.2):
  > **This list runs ready-first: ready to order, then not ready, then no sellers yet — A–Z within each.**
  - *Gate fix Q-4, 2026-12-02:* worded as the heading-block line. **Dependency, flagged for reconciliation before re-gate:** Mina's joint decision (visible section headings vs. this line) was not yet recorded in `UI-DESIGN.md` when this pass was made, so the line version is the primary as instructed; if Mina records visible headings instead, her heading words are SPEC §7.2's section names — **Ready to order** / **Not ready** / **No sellers yet** — and this line is withdrawn.

---

## Notes for Quinn's gate — where structure forced a compromise

1. **C-2, named form vs. Mina's one-line reserve.** SPEC fixes the one-list summary as the *named* form ("Saved in Fall planting"), and §6.2 allows names to 60 characters; Mina's reserved line is sized for ≤34-character strings. A long-named single list will wrap the summary onto a second line inside its min-height box (growth, not clipping or overlap). The wording follows SPEC; the gate should eyeball one 60-character-name case at 390px.
2. **C-5 is one long sentence (~150 characters) because SPEC fixes it at one sentence** carrying two facts (the organizer job *and* the no-alerts distinction) in `.form-muted` at 0.875rem. It wraps to roughly three lines under Alerts' two-sentence intro. I kept the spec's one-sentence structure and spent the length on the parallel opening, which is what makes the distinction land; splitting it is a one-word edit if the gate prefers two sentences.
3. **C-13's "your waiting lists, your wishlists"** reads as a near tongue-twister. It is deliberate: collapsing the pair (e.g. "your lists") would blur the two systems in the one sentence where a departing visitor is told exactly what is being deleted. Flagged so the gate hears it as a choice, not an oversight.
4. **C-15 is a ruling of *no* adaptation** (verbatim shipped sentence). If the gate wants list-page-specific flavor, this is the slot to reopen — my reasoning is recorded at the slot.
5. **A shipped-copy collision found while grounding C-4 (outside my slots, for the record):** `AccountPanel`'s alert-preferences note — *"All waiting-list alerts are turned off. Your lists are kept."* — uses "your lists" to mean waiting lists. My feature-name ruling routes around it, but the line itself will sit one panel away from a "Your wishlists" heading. A future one-word fix (*"Your waiting lists are kept."*) removes the last ambiguity; it is shipped copy, not a C-slot, so I have not rewritten it here.

*— Wren, Copywriting & Storytelling. Playbook: `specialist_copywriting_storytelling/SKILL.md` read in full — the Seed Directory is the Hues lane's directory voice as shipped: plain, warm, farmer-literate, first-person-plural where the house speaks ("we checked", "we don't send"), facts before flourish, every claim in this set traceable to SPEC, DATA-RULINGS, or a shipped string quoted above. No code was written or changed; this file is the deliverable and is intentionally uncommitted — the coordinator handles records.*
