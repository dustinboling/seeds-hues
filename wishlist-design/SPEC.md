# Wishlist design — resumed 2026-12-02 post-cutover at Dustin's direction (supersedes the 2026-11-23 pause)

**Seat:** Nadia, UX Design (author). **Status:** Design spec only. No code, no build.
**Product model (settled by Dustin, 2026-11-23 — not re-litigated here):** visitors save varieties to **multiple named lists** (Julie's use case: a fall list and a spring list, kept by flower farmers planning a season); each list shows, per variety, its sellers and stock state when the visitor is ready to order — **save now, find stock later.** Built on the existing visitor accounts (sign-in at `/account`, email + phone, no password). The SPA conversion it was sequenced behind went live 2026-12-02; this design is written against the live SPA (`app/` tree on `origin/main`), not the retired Next.js surfaces.
**Process ruling (Dustin, 2026-12-02):** no sign-off at any checkpoint. UX calls in this spec are **decided here** and recorded with their reasoning. Questions belonging to another seat are labeled with that seat and my recommendation; the coordinator routes them and folds the ruling back before the build brief. The design gate, build, and ship proceed on Quinn's verdict alone. **There are no open questions for Dustin in this spec.**
**Standing collaborators with slots in this spec:** Mina (UI design — visual values, §11.1), Wren (copy — every wording slot, §11.2), Ada (accessibility — floors stated, values hers, §11.3), Elena (art direction — one ruling, §11.4), Priya (catalog/data — schema review, §10.4). Quinn's design gate closes on this document (§13).
**Gate fixes, 2026-12-02 (Quinn design-gate HOLD return — `QA-GATE-design.md`):** this spec is amended in place for the findings owned by this seat — Q-1 anchored Undo (§3.6, §7.1 item 6), Q-2 merge-chain identity for writes (§7.5, §10.2), Q-3 rename and the document title (§6.3), Q-5 rename duplicate exclusion (§6.3), Q-6 picker in-session counts (§6.1), Q-7 list-page join outcomes (§2, §7.3), Q-8 no-JS return landing (§3.3 step 6, §10.2), Q-11 terminal-group order (§7.5). Each amended passage carries a short inline "Gate fix" note. All other sections are unchanged.
**House standards binding this spec:** US spelling; prices **never** shown anywhere; packet sizes shown where listings show them; phone-first (390px) with a proper desktop layout; SPA in-place updates, no page reloads; outbound listing links via `/go/{id}` in a new tab (`nofollow noopener noreferrer`); illustrations shown whole, never cropped, never hotlinked; no invented facts — a surface without a fact shows less.

---

## 1. The rules that govern this design

1. **A wishlist is an organizer, not an alert.** The directory already has exactly one alert system: the waiting list (per-variety stock alerts, joined on zero-seller variety pages, managed under Alerts in `/account`). The wishlist never sends an alert, never promises one, and never grows a second alert mechanism. It organizes saved varieties into named lists and shows each variety's sellers and stock state **as the listing data stands today**, for the moment the visitor returns ready to order. §2 states the coexistence contract in full; every surface in this spec is checked against it.
2. **One save pattern, learned once.** There is exactly one save control design and one list-picker pattern in the directory. It appears in full on the variety page (§5.1) and in its management form on the list pages (§6). Surfaces where the house's card anatomy forbids a save control do not get a variant invention — they get the variety page, one tap away, which is where the card was already taking the visitor (§5.2–§5.5, each ruled with its reasons).
3. **Private data stays in the private class.** Lists are per-account data in the same class as waiting lists: session-authenticated, `no-store`, never in the public API, the sync snapshot, sitemaps, or any prerendered/edge-cached HTML. The routes, payload discipline, and privacy guardrails in §9–§10 follow the shipped account system's own rules, not new ones.
4. **No dependency on Check Stock Now.** CSN is frozen and unbuilt (its brief and design set stand; migration 0019 was never applied). This design reads stock state from listing data exactly as the live variety and shop pages present it today — the shipped availability words and the day-granular checked date. Nothing here needs a live check, a freshness window, or a relative-time ladder. If CSN ships later, its control attaches to the shared listing card's stock line and reaches the list page by that route, with no wishlist redesign (§7.5).

---

## 2. Coexistence — account, waiting list, wishlist (normative)

Three different jobs live on one account. The spec states them side by side because the visitor will meet all three, sometimes on the same page:

| | Waiting list (shipped) | Wishlist (this spec) |
| --- | --- | --- |
| Job | "Tell me when this can be bought." | "Keep this with my season's varieties; show me where to buy it when I'm ready." |
| Unit | One variety, flat — no grouping | One variety **inside a named list**; a variety may sit in several lists |
| Join condition | The variety has **no sellers at all** (the join block renders only on zero-seller variety pages; the join endpoint refuses a listed variety — the floor's `already_listed` outcome) | Any published variety, with or without sellers, in stock or not |
| Behavior over time | Active: the system watches and sends an email/text when a seller lists the variety (Alerts in `/account`: Found / Waiting / Held) | Passive: nothing is sent, ever. State changes only because listing data changed since the last visit |
| Managed at | `/account` → Alerts | `/account` → Your lists, and `/account/lists…` (§4) |

**The handoff between them, ruled:**

- **On a list page, a saved variety with no sellers at all** offers the waiting list: a signed-in visitor who is not on that variety's waiting list sees a join action [COPY SLOT C-9] that calls the **existing** authed join seam (`POST /api/v1/account/waitlist/join`) in place — no navigation to the variety page, no second join form, no channel picker (the account's existing alert channels and preferences govern, exactly as a join from the variety page resolves for a signed-in visitor). A visitor already on the waiting list sees that state stated [COPY SLOT C-10] with a link to Alerts in `/account`. When a seller later lists the variety, the waiting list does its shipped job (alert + Found state in Alerts) **and** the variety's group on the list page simply starts showing listings — neither system mentions the other beyond the states above.
- **Join outcomes on the list page, mapped (Gate fix Q-7, 2026-12-02):** the join seam's shipped outcome vocabulary is wider than success/failure, and every outcome has a stated list-page rendering — no outcome falls through to a line that mis-states it. **Success:** the group shows the joined state [C-10] in place. **`already_listed`** (a seller listed the variety between the page loading and the join tap): this is the good outcome, not a failure — the group **refreshes in place to its listings state** (its listings render, and the group takes the §7.2 section position its listings earn), with **no failure line** and no invitation to retry a tap that cannot succeed. **Held / pending-verification outcomes** (the seam's held and pending states, for a signed-in visitor): the group renders a **stated held/pending state** — plainly not yet joined, with the Alerts door, so the visitor can see where that state lives [new copy slot — Wren words it; it is not C-10's joined line and not C-19's failure line]. It is never rendered as silent success and never as the generic try-again failure. **Generic failure** (network/server, no outcome code): §8.4's revert + the C-19 join failure line, as before.
- **A saved variety with sellers but none in stock** (all `sold_out` / `shop_closed` / `unknown`, or preorder-only — see the grouping rule in §7.2) gets **no** waiting-list offer. The shipped join gate is zero sellers, not zero stock, and this spec does not widen it: widening it would build the second alert system §1.1 forbids. The list page shows the listings as they stand (§7.3) and nothing more.
- **On the variety page**, the two controls never compete: the Save control sits in the page header (§5.1); the waiting-list block stays where it ships, inside "Where to buy," on zero-seller pages only. A visitor can save a zero-seller variety to a list **and** join its waiting list; the two acts are independent, and neither control's state changes the other's.
- **Account deletion** deletes the visitor's lists with everything else in the account (the shipped deletion copy already promises "your waiting lists and any queued alerts" go; the lists are added to what the deletion actually removes — §10.3 — and Wren's slot C-13 covers the sentence).

---

## 3. Jobs and primary flows (normative)

### 3.1 Jobs

- **J-1 — Save while planning.** Browsing varieties weeks before ordering, a grower keeps the varieties for a season together, under the season's name, without acting on stock yet.
- **J-2 — Order from the list.** Returning at ordering time, the grower opens one list and works down it: for each variety, who sells it, who has it in stock **now** (as last checked), and one tap out to the shop.
- **J-3 — Keep several seasons apart.** Fall and spring lists (Julie's case) stay separate; the same variety can belong to both without duplicating or moving.
- **J-4 — Prune.** Varieties drop off a list as plans change; lists themselves are created, renamed, and deleted as seasons turn over.

### 3.2 Flow F-1 — Save a variety (signed in)

1. On `/variety/{slug}`, the visitor taps **Save** [C-1] in the page header (§5.1). The control acknowledges within the instantaneous band (its state/pressed dress changes on tap; no spinner for a local read).
2. The **list picker** opens (§6.1): on phone a bottom sheet, on desktop a centered dialog — one component, two presentations. It lists every list the visitor owns, most recently used first, each row a toggle showing whether **this variety** is in that list.
3. Tapping a list row toggles membership **in place and immediately** (optimistic, §8.4): the row's state flips, the Save control's summary line on the page behind updates ("Saved in 2 lists" form, [C-2]), and a persistent live region announces the change once (§11.3). Tapping the same row again removes the variety from that list — the picker is the add **and** remove path from the variety page; there is no separate remove control there.
4. **Create from the picker:** the picker's footer carries the new-list field (§6.2). Creating a list from the picker saves the variety into it in the same act — the visitor never creates an empty list as a detour mid-save — and the new row is born showing **1 variety** (Gate fix Q-6; the in-session count rule is §6.1).
5. Dismissing the picker (scrim, close control, Escape, swipe-down on phone) returns focus to the Save control, with all toggles as they stand. There is no Apply/Confirm step: every toggle already happened (control and freedom; no recall trap).

### 3.3 Flow F-2 — Save a variety (signed out) → sign-in → return

1. The Save control renders for signed-out visitors in its neutral state (the variety page is a public, edge-cached document; the control's client layer resolves the session the way `WaitlistBlock` already does — a failed or pending session read never hides the control).
2. Tapping Save signed out does **not** open the picker. It navigates to `/account` carrying a **return intent**: the variety's path plus a save flag (seam in §10.2 — `/account` gains a validated `?return=` parameter; only same-site absolute paths are honored, anything else falls back to plain `/account`).
3. The account surface is the shipped one — create account or sign in (email + phone, 6-digit code, no password) — with one addition: a context line above the forms stating why they're here [C-3] ("sign in to save {variety} to a list" form). No new form, no shortened variant.
4. On successful sign-in **or** account creation, the account surface navigates back to the variety page with the save flag set; the variety page opens its picker automatically, once, with the visitor now signed in. The save itself is **not** auto-applied — the visitor still picks the list (their lists may not be the ones a guess would choose, and an account created seconds ago has none — the picker's create-first state, §8.2, is the designed landing).
5. If the visitor abandons sign-in (back button, closes the tab), nothing is saved and nothing is queued. The intent is a URL parameter, not stored state; it expires with the navigation.
6. **No-JS floor (Gate fix Q-8, 2026-12-02 — one landing, stated here and in §10.2):** signed out, the Save control is a plain link to `/account?return=/variety/{slug}` (no save flag — without JavaScript there is no picker to reopen). The `?return=` value is used only for the §3.3 step 3 context line; **after sign-in or account creation the visitor stays on `/account`, whose own Your lists section (§4.3) is the landing — there is no onward navigation back to the variety page in the no-JS case.** Signed in without JavaScript, the control does not render (the picker is an enhanced surface; §8.6 states the floor honestly rather than faking one).

### 3.4 Flow F-3 — Create, rename, delete a list

- **Create** happens in exactly two places: the picker's footer (§3.2 step 4) and the lists index (§4.2), both using the one create form (§6.2). There is no create affordance on the account panel — the panel links to the index (§4.3).
- **Rename** happens on the list page (§6.3): an inline edit (the list name becomes a field in place, Save/Cancel beside it), never a separate settings page. Rename is also offered on the index card's overflow actions if Mina's composition has room — optional there, mandatory on the list page.
- **Delete** happens on the list page (§6.4): a named-consequence confirmation (the design's one destructive confirmation — deleting a list cannot be undone), then navigation to the lists index with a status line naming what was deleted. Deleting a list never touches the varieties, the catalog, other lists containing the same varieties, or any waiting-list membership.

### 3.5 Flow F-4 — One variety in several lists

Membership is per (list, variety) with no cross-list coupling: adding to Spring never removes from Fall; removing from Fall never touches Spring. The picker's per-list toggles (§3.2) are the whole interaction — there is no "move" operation in this design (move = remove + add, two taps in the same picker; a dedicated move control is scope the job does not need).

### 3.6 Flow F-5 — Remove a variety from a list

On the list page, each variety group carries a **Remove** action [C-11] (44px target, in the group's header row — §7.1). Removal is immediate and in place: the group leaves the list and the list's counts update. No confirmation: the act is reversible in the moment, so the design does not interrupt it — and reversibility is only real if Undo is where the removal happened, which is the placement ruled next.

**Undo placement (Gate fix Q-1, 2026-12-02 — placement ruling, mine; Mina composes it):** Undo does **not** live in the heading block. On removal, an **anchored removal notice** takes the removed group's own place in the group flow: a compact in-flow notice at exactly the position the group occupied, carrying the removal status text and the **Undo** action [C-12 family]. Because Remove sits in the group's header row, the notice lands where the visitor's eyes and thumb already are — visible in the current screenful at the moment of the act, at any depth in the list, with no scrolling to the page top. The notice remains until the visitor navigates away or removes another variety (a second removal replaces the notice at the new position; one level of undo, session-scoped, in-page only — it re-adds the same variety to the same list; it is not a history system). There is exactly one Undo affordance for a removal — the anchored notice's; the heading block carries no remove/Undo status (§7.1 item 6 as amended).

**Focus after removal, re-stated against this placement (Gate fix Q-1):**

- **First or middle group removed:** focus lands on the **next group's heading** (`<h2>`), as before — the work queue advances. The anchored notice sits immediately before that heading in reading and tab order, so **Undo is one Shift+Tab from the focus landing** and sits directly above the landed heading in the same screenful.
- **Last group removed (other groups remain):** there is no next heading, and landing on the list `<h1>` would scroll the visitor away from the notice at the foot — so focus lands on the **anchored notice itself** (`tabindex="-1"`, not on the Undo button), at the position the visitor was already working. **Undo is the next tab stop (one Tab)** from that landing. This is a stated exception to the earlier never-land-on-the-status-region rule, made because the notice is now at the act's own position rather than at the page top.
- **Only group removed (the list is now empty):** focus lands on the **list `<h1>`**; the page has collapsed to heading block + anchored notice + the §8.2 empty-list body, so the notice sits directly below the heading in the same screenful and Undo is in view at the landing.
- **Undo itself** restores the group at its §7.2 position and lands focus on the restored group's heading, as before.

**Announcement (Gate fix Q-1):** the C-12 removal announcement twin must state that **Undo is available and where it is** — at the removed variety's own place in the list (Wren words the twin to say so; the twin is the only announcement per removal, per the announcement mechanics in force).

### 3.7 Flow F-6 — View a list and act on stock

1. The visitor opens the list (from `/account`, the lists index, or the picker's "view list" link on a saved row).
2. The page groups and orders varieties by orderability (§7.2) so the ready-to-order varieties come first — the list's job at ordering time is a work queue, not an archive.
3. Each variety group shows **every published listing** for that variety as the shipped listing card (§7.3), in-stock first (the detail payload's own order), each with its `/go/{id}` pill. The visitor taps out to the shop, buys there, returns, and works down. Returning to the list restores scroll position (standard SPA back behavior; the list page is a route, and nothing in this design resets it).
4. Nothing on the list page re-checks stock, and nothing claims freshness beyond the checked date each listing already prints (§1.4).

---

## 4. Routes, surfaces, and navigation (normative)

### 4.1 The nav ruling — wishlist gets **no** tab-bar or header-nav presence; it lives under Account

**Decided (UX call, mine):** the bottom tab bar stays exactly Home / Crops / Varieties / Sellers / Search, and the desktop header nav stays Crops / Varieties / Sellers / Search / Add Your Farm. Reasons, in order of weight:

1. **The tab bar is full.** Platform guidance and the playbook both hold phone tab bars to three to five destinations; the bar has five. A sixth destination either shrinks every target or displaces Search — and Search is a top directory job while the wishlist is an account job.
2. **The wishlist is account data, and the account already has two doors.** The header's account icon (every width) and the menu's "My Account" item both lead to `/account`, where lists get a first-class section (§4.3). A signed-out visitor has no lists to navigate to; a nav slot that is empty or a sign-in prompt for most visitors fails the information-scent test for a primary slot.
3. **Frequency and depth fit the account home.** Julie's flow is sessional — plan in bursts, order in bursts — not a per-visit destination like Search. Account-housed collections are also the pattern growers already know from every seed shop they use (Jakob's Law): saved lists live under the account, not beside the catalog.

What the wishlist **does** get: a section on `/account` (§4.3), its own routes under the account (§4.2), an entry in the header **menu** is **not** added (the menu mirrors account destinations through "My Account"; a second account-adjacent item is clutter — recorded as considered and rejected), and contextual doors where the job happens: the Save control itself, the picker's view-list links, and the account section.

### 4.2 Routes (all private, all SPA surfaces)

| Route | Surface | Rendering class |
| --- | --- | --- |
| `/account/lists` | Lists index — every list, its counts, create form | Same as `/account`: prerender off, `Cache-Control: no-store`, robots-disallowed, SSR shell carries the signed-out frame only; the client resolves the session and renders the visitor's own data. Never edge-cached, never in a sitemap. |
| `/account/lists/{listId}` | One list — the list page (§7) | Same class as above. `{listId}` is the list's numeric id: these are private, unindexed surfaces, so the canonical spec's "IDs never appear in **public** URLs" rule is not engaged; a slug derived from an editable name would break on every rename. A list id that is not the visitor's own, or does not exist, renders the same not-found state (§8.5) — the surface never confirms another account's data exists. |
| `/account` (existing) | Gains the Your lists section (§4.3) | Unchanged class. |

No public route is added. Nothing wishlist-related is prerendered, and no per-user content ever enters shared HTML — the `/account` shell discipline (`AccountPage`'s client session read) is the pattern both new routes follow.

### 4.3 The account panel section

`AccountPanel` gains a **Your lists** section [C-4 heading] placed **immediately after Alerts** — the two "my varieties" sections sit together so their difference is taught by adjacency: Alerts is introduced by its shipped line about varieties "you've asked us to find"; the lists section's intro line [C-5] states the organizer job and the no-alerts distinction in one sentence. The section shows: up to three lists (most recently updated first) with name + variety count + ready-to-order count (§7.2's definition), a link to `/account/lists` [C-6], and — when the visitor has no lists — the no-lists empty state in its compact form (§8.2) with the create action linking to the index (creation itself lives on the index and in the picker, §3.4). The section renders inside the signed-in panel only; the signed-out frame is unchanged apart from the §10.2 return-intent context line when present.

---

## 5. The save control — placement ruling per surface (normative)

The constraint, restated from the preserved research and verified against the live SPA code: browse/search variety cards are **whole-card links** (one `<a>` to `/variety/{slug}` — `VarietyCard` browse context, and the search result row's single `search-result-link`), and a save control cannot be a nested interactive element inside that link. Shop cards are deliberately **not** whole-card links and carry action footers (`VarietyCard` shop context; `SPEC-GRID-CARD.md` §3.4). The one-card-anatomy rule means any card change is a global change. Rulings:

### 5.1 Variety page (`/variety/{slug}`) — **the save surface. Full control.**

The Save control lives in the **page header**, directly under the answer sentence and above "About" — visible before any scrolling, before the sellers, and (on zero-seller pages) before the waiting-list block, so the two systems' order on the page matches §2's teaching order: organize first, alert second. Anatomy:

- A button [C-1] with its state summary line [C-2]: neutral ("Save to a list" form) when the variety is in no list; named ("Saved in Fall planting" / "Saved in 2 lists" forms) when it is. State is never carried by the icon or color alone — the summary line is text.
- Activating it opens the picker (§3.2, §6.1). The control is a client-layer component on the SSR page, following `WaitlistBlock`'s exact precedent: the server document is unchanged and edge-cacheable; the component resolves session + membership client-side; a failed membership read leaves the control working (the picker re-reads on open, §8.4).
- The control's target is ≥44px on both axes; its placement must not shift layout when the membership state lands (space reserved — Mina's values, §11.1; CLS discipline per the playbook).

### 5.2 Browse grids — `/variety`, crop pages, series pages, variety-page sibling grids — **no save control on the card. Ruled.**

These all render `VarietyCard` in browse context: one whole-card link. A save control is therefore impossible inside the card, and the two workarounds are rejected on the record:

- **Nested button inside the link** — invalid HTML, a focus/announcement tangle, and a guaranteed Ada fail. Not considered further.
- **Sibling overlay button** (absolutely positioned over the card's corner, outside the `<a>` in the DOM) — rejected for four reasons: (a) it shrinks and ambiguates the card's one tap target at exactly the corner a thumb lands on, buying mis-taps to the variety page and accidental saves in both directions; (b) it forks the card anatomy — browse cards would carry chrome shop cards and skeletons must mirror, against the one-anatomy ruling this house has already paid for once; (c) in a 2-column phone grid it puts a 44px control on a ~175px card whose art is the product — the control would sit on the plate; (d) screen-reader order puts a per-card save action before the card's own name in reading flow, twenty-four times a page. The cost is real but bounded — saving from a grid costs one tap into the variety page, whose back path returns to the same scroll position in the grid (the browse surfaces' shipped behavior) — and it is the same cost the house already accepted when it made the card one link. **Decided (UX call, mine): grids stay clean; the variety page is the save surface.**

### 5.3 Search results (`/search`, and the search autocomplete if it lists varieties) — **no save control. Ruled.**

Result rows are single links in a grouped list; the §5.2 reasoning applies whole, plus one more: search is a find-it surface mid-task, and its rows carry match context ("also sold as") that a save control would crowd out at phone width. Save path: result → variety page → Save. **Decided (UX call, mine).**

### 5.4 Shop pages (`/seller/{slug}`) — **no save control on the shop card in this build. Ruled.**

The shop card is not a whole-card link, so a control is *legal* here — and is still declined, for the reasons the CSN spec already established on this card: the footer holds exactly two elements (Report, and the `/go/` pill that must stay the card's loudest action), and a third element crowds a 2-column phone cell and competes with the buying action. The card's variety-name link leads to the save surface. A shopper working a seller's catalog saves from the variety page and returns — the shop grid's in-place state and scroll survive the round trip. **Decided (UX call, mine), recorded as the ruling most likely to be revisited with use data: if growers are observed saving heavily while shopping a single seller, the revisit question goes to Mina and me jointly, not to a build improvisation.**

### 5.5 Seller index cards, state pages, homepage — **no save control.**

Seller cards are not variety surfaces (and are themselves stretched links); homepage packet cards are crop doors. Neither carries variety saving. No reasoning beyond §5.2's is needed.

### 5.6 The list pages themselves

Saving is not offered from a list page (the visitor is already inside the organizer; adding "save this variety again" chrome to a group whose membership is the page's premise is noise). Cross-list copying is the picker on the variety page (§3.5). Ruled, no slot.

---

## 6. The picker, the create form, and list management (normative)

### 6.1 The list picker (one component)

- **Contents, top to bottom:** heading naming the act and the variety [C-7]; the list rows; the create footer (§6.2); a close control. Each list row: list name, variety count, and a toggle state showing this variety's membership — the whole row is the toggle target (≥44px tall), `aria-pressed` semantics, state carried by the toggle dress **and** a text state word (never color alone).
- **Order:** most recently used (created, renamed, or item-changed) first — the list a planner is actively building is the probable target (Serial Position + recognition over recall).
- **Behavior:** toggles act immediately (§3.2 step 3); there is no confirm; rapid repeated toggles settle on the last state (the shared in-place discipline); a failed toggle reverts its row and states the failure in the picker (§8.4).
- **Row counts, in-session (Gate fix Q-6, 2026-12-02):** picker row counts are **live in-session**. Toggling a variety into a list updates that row's variety count **in place, +1**; toggling it out updates it **−1**; a failed toggle **reverts the count with the row** (§8.4). The count is the same deduped `item_count` the lists read reports (Priya's count definition, DATA-RULINGS C-5) — the in-session value and the server value are one number, never two. A list **created from the picker** is born showing **1 variety** — the variety saved into it in the same act (§3.2 step 4) — never 0.
- **Presentation:** bottom sheet on phone (drag handle, swipe-down dismisses), centered dialog on desktop; focus is trapped inside while open, lands on the heading (or the create field in the zero-lists state, §8.2) on open, and returns to the Save control on close. Visual dress is Mina's (§11.1); behavior is this section's.

### 6.2 The create form (one form, two homes)

One name field + one submit [C-8], used identically in the picker's footer and on the lists index. Name rules (**decided, UX calls, mine**, validated identically client- and server-side):

- Required; leading/trailing whitespace trimmed; 1–60 characters after trimming (60 fits "Fall planting — succession beds" class names at phone width without truncation in list rows; the limit is stated in the field's hint only when approached/exceeded — error copy is Wren's slot within these rules).
- **Unique per visitor, case-insensitively.** A duplicate is an inline field error naming the existing list — never a silent rename, never a "Fall planting (2)". Two lists a grower cannot tell apart by name are a data error the design prevents, not a state it renders. (Rename's application of this rule excludes the list being renamed — §6.3, Gate fix Q-5.)
- Any other characters are the visitor's business (Postel's Law): no character whitelist beyond what storage and rendering safely accept.

### 6.3 Rename (inline, on the list page)

The list page's heading row carries a Rename action that swaps the name for the create form's field (prefilled, same validation, §6.2 — with the one rename-specific exception below) with Save/Cancel in place. Saving updates the heading and every count line in place — no reload. **The document title does NOT change on rename (Gate fix Q-3, 2026-12-02):** list-page titles are the generic surface name and never carry the visitor's list name (§9), before and after a rename alike — this sentence is the one statement of that behavior, and no reading of this section may reintroduce a title update. Cancel restores the name untouched. A failed rename keeps the typed value and shows the error beside the field (never clear a user's input on failure).

**Rename duplicate rule (Gate fix Q-5, 2026-12-02):** rename's duplicate check (§6.2's case-insensitive uniqueness) **excludes the list being renamed**. Saving an **unchanged name succeeds**, and a **case-only rename** ("fall" → "Fall") **succeeds**, updating the name as typed. A collision with a **different** list's name still fails inline per §6.2 / C-8, with the typed value preserved.

### 6.4 Delete (confirmation, on the list page)

Delete sits at the **foot** of the list page, visually quiet, away from the ordering actions (a destructive control does not sit where a jolted thumb lands mid-work). Activating it opens a confirmation (sheet/dialog, same component family as the picker) that names the list, states the consequence in plain terms — the list goes away, its varieties stay in the catalog and in any other list, nothing is un-saveable-forever because any variety can be saved again — and offers Delete / Cancel, with Cancel as the initial focus and the safe default. Confirming deletes, navigates to `/account/lists`, and shows the index's status line naming the deleted list [C-12 family]. No undo is offered for list deletion (the confirmation is the protection, per the playbook's destructive-action rule).

---

## 7. The list page (normative)

Route `/account/lists/{listId}`. One job: **work this list at ordering time.**

### 7.1 Anatomy, top to bottom (phone; desktop per §7.4)

1. **Breadcrumb/back line** to `/account/lists` ("All lists" form, [C-6 family]) — the page's one navigation duty besides the shell's.
2. **List heading block:** the list name as `<h1>`; beneath it the summary line — variety count + ready-to-order count ("12 varieties · 5 ready to order" form, [C-14]) as a **persistent live region** (`aria-live="polite"`, `aria-atomic="true"`, present before any change, updated in text and never remounted — the house live-region discipline); Rename action (§6.3).
3. **The honesty line**, adapted from the variety page's shipped sentence in structure (Wren's slot C-15): stock is as last seen when each shop was checked; prices live at the shops. This line is load-bearing — a list is revisited days or weeks after saving, and the page must say plainly that its stock is as-of the printed check dates, not live.
4. **Variety groups** (§7.2 order), each group:
   - **Group header row:** variety plate thumbnail (tier resolution per §11.4 — Elena's ruling; the fallback if she rules against a rail is name-only, and the layout must not depend on the art), variety name as `<h2>` linking to `/variety/{slug}`, crop common-name line, Latin line when the crop carries one (verbatim, the card's rule), and the group's **Remove** action (§3.6).
   - **The group's body**, by the variety's listing state (§7.3).
5. **Delete list** (§6.4) at the foot.
6. **Anchored removal notice (Gate fix Q-1, 2026-12-02 — replaces this item's former heading-block status region):** the remove/Undo status [C-12 family] renders **in the group flow, at the removed group's own position** (§3.6's placement ruling), as a compact in-flow notice carrying the removal text and the Undo action. It is **not** in the heading block, and the heading block carries no remove/Undo status; other action feedback stays in place beside its control (§8.4). Mina composes the notice (her §5.1 status-region composition moves to this anchored position); the announcement mechanics in force apply to it as the list page's removal announcer.

### 7.2 Grouping and sorting (**decided, UX calls, mine**)

Groups are ordered in three sections, in this order, under no visible section headings in v1 (the order itself plus each group's own stock lines carry the meaning; headings are Mina/Wren's joint call if the page reads unclear in Quinn's drives — the *order* is not reopened by that call):

1. **Ready to order** — varieties with at least one listing whose availability is `in_stock`. (`preorder` does **not** count as ready: a preorder cannot be ordered for delivery now; it groups in section 2, and its listings still show their Preorder word.)
2. **Not ready** — varieties with at least one published listing but none `in_stock` (all sold out / shop closed / unknown / preorder-only).
3. **No sellers yet** — varieties with zero published listings.

Within a section: **variety name A–Z** (the name the visitor saved by; crop is the subline, not the sort key — a season list mixes crops by design). Within a group: the listings in the detail payload's own order — **in-stock first, then seller name** — which the variety page already ships; the list page does not re-sort what it borrows. There is **no user-facing sort or filter control** on the list page in this design (decided: a planning list is tens of varieties, not hundreds; the section order already answers the only ordering question the job asks — "what can I order?" — and filter chrome on a private list is the choice-overload failure at small scale). Pagination: none — the full list renders (a list is bounded by its cap, §10.4); if a list is long, the sections keep it scannable.

### 7.3 What each group body shows, by state

- **Has listings (sections 1–2):** every published listing rendered as the **shipped variety-context listing card** (`ListingRow` — seller name as heading linking to `/seller/{slug}`, Small Farm badge, location, the stock line — dot + availability word + "· Checked {date}" / "· Not yet checked" — packet sizes via `PacketList` where the listing carries them, notes where present, Report link, and the "Visit shop →" pill through `/go/{id}`, new tab, never disabled even when sold out, with the sold-out dress exactly as shipped). **Reuse is the ruling**: the list page introduces no new listing presentation, no condensed row, and no per-listing stock invention. Prices appear nowhere, as everywhere.
- **No sellers yet (section 3):** the zero-seller sentence pattern the variety page ships (variety-named, [C-16] adapted by Wren from the shipped `zeroSellerSentence` family) **plus the waiting-list handoff of §2**: join action if not joined [C-9]; joined state + Alerts link if joined [C-10]. Every join outcome on this surface renders per §2's outcome mapping (Gate fix Q-7): `already_listed` refreshes the group in place to its listings state with no failure line, and held/pending-verification outcomes render their stated state — never silent success, never the generic try-again line. No listings, no stock words — there is nothing to state stock about, and the page does not pretend otherwise.

### 7.4 Desktop layout

Same anatomy, one column of groups at the variety page's readable measure, centered in the content column — the list page is a working document, not a dashboard; a two-column group layout would break the top-to-bottom work-queue reading and split each variety's listings across columns. The index (§8.2) is where desktop width is spent (a 2–3 column card grid there). Mina confirms measures (§11.1); the one-column ruling is structural and mine.

### 7.5 Catalog changes under a saved variety (normative)

- **Variety merged:** the catalog merges duplicates into a survivor (`ApiVarietyStatus` precedent: merged slugs name their survivor). A saved item pointing at a merged variety **resolves to the survivor on read**: the group shows the survivor's name, page link, and listings. No visitor action, no "moved" notice — the variety they meant is the variety shown (the merge already decided identity; surfacing plumbing would be noise). If the survivor is *also* in the same list, the two items render as **one group** (the read model dedupes by resolved variety; the stored duplicate is a data-hygiene matter for the build's read path, invisible to the visitor).
- **Identity resolution for writes (Gate fix Q-2, 2026-12-02):** resolution through merge chains is not read-only. **Add, remove, and membership all resolve the supplied slug/id through the merge chain to the target variety before any stored row is matched** (the seams state this in §10.2, agreeing with Priya's seam contracts in DATA-RULINGS). Concretely: membership for a variety is membership of its **resolved** identity (a list holding a merged stored row contains the survivor); an add of a merged slug adds the survivor; and **remove deletes the stored row(s) in that list that resolve to the target variety** — so removing a merged group removes its stored row, and removing a deduped group (a merged row and a directly saved survivor rendering as one group) deletes **both** stored rows, or the group would silently persist. Every rendered group — merged, deduped, or terminal — is removable exactly as specified; there is no rendered state whose only action is a Remove that cannot be carried out.
- **Variety retired / removed from the catalog / seller-less by removal:** distinct from zero-seller. If the variety itself no longer resolves (unknown/removed), the group renders in a **terminal state**: the saved name as last known (the item read carries the variety's name snapshot for exactly this case — §10.1), a plain statement that it is no longer in the catalog [C-17], no link (a dead `/variety/` link is a 404 dressed as navigation), no listings, and **Remove** as its only action. These groups sort **after** section 3, **ordered among themselves by snapshot name A–Z** (Gate fix Q-11, 2026-12-02 — the name the group renders is its sort key, matching §7.2's within-section rule). A terminal group has no slug to send, so its Remove works by stored identity: the detail payload carries the group's **stored `variety_id` and item id** (§10.2), and the remove seam accepts that identifier (Gate fix Q-2). The page never silently drops a saved variety — a planner who saved 12 varieties and sees 11 has been lied to by omission.
- **Variety loses all sellers (was listed, now zero published listings):** not a special state — it is section 3, with the waiting-list handoff. The design does not distinguish "never had sellers" from "lost them"; the listing data is the whole truth the page claims.
- **Seller removed:** the listing simply stops being published; groups re-derive from current listings on every read. No per-listing tombstones.

---

## 8. States — empty, loading, error, offline (normative)

### 8.1 Signed-out states

- `/account/lists…` signed out: the SSR signed-out frame (create / sign-in forms, the `/account` pattern) with the §3.3 context line where a return intent exists; after sign-in the surface swaps in place to the visitor's lists (the `AccountPage` load pattern — no reload).
- The variety-page Save control signed out: §3.3.

### 8.2 Empty states

- **No lists (index + account section + picker):** one designed state in three sizes. It teaches the model in one breath — named lists, seasons as the example [C-18] — and offers the create form **in the state itself** (the index form; in the picker, the create field takes the picker's main area, not its footer, when no lists exist — the first-save landing of §3.3 step 4). No illustration is specified by this spec; whether the state carries ThemeArt is Elena/Mina's call within the existing empty-state art family (`empty-no-sellers`, `empty-search` precedents).
- **Empty list (a list with no varieties):** the list page renders its heading block and summary ("0 varieties" form), the create-time truth that a list starts empty, and two doors: browse varieties (`/variety`) and the crops index — plus Rename/Delete still available. It does **not** show the section scaffolding or a fake group.
- **All-saved-varieties terminal** (every group in §7.5's terminal state): the page still renders all groups with their Remove actions; no special page-level state.

### 8.3 Loading states

- **Lists index / list page first load:** the session read + lists read resolve client-side over the SSR shell. The content region shows a **skeleton matching the coming layout** (index: card-shaped blocks; list page: heading block + group blocks with listing-card shapes) — genuine full-page load band only, geometry matched so nothing shifts when data lands (playbook skeleton discipline). The shell (header, tab bar) never skeletons; it is already on screen.
- **Variety-page Save control:** renders immediately in neutral dress; membership state fills in when its read lands, in reserved space (no shift). If the read is slow, the control stays tappable and the picker re-reads on open.
- **In-place actions** (toggle, remove, rename, join): no spinners, no skeletons — optimistic or immediate local updates with the §8.4 failure path. Sub-second actions get no loading theatre.

### 8.4 Error states

- **Action failure** (toggle/remove/rename/create/join fails — network or server): the optimistic change **reverts visibly**, and the failure is stated **in place**, beside the control that caused it, in plain language with the retry being the same control tapped again [C-19 family — Wren's wording over this structure; the browse surfaces' shipped failure-line pattern ("That filter didn't apply — you're still seeing the previous results. Try again.") is the voice precedent]. Nothing blanks, nothing navigates away, no error codes.
- **Page load failure** (lists read fails): the content region shows the failure state — plain statement + a Retry action that re-reads in place — following the `WaitlistBlock` fetch-failure precedent ("couldn't check… you can still…" honesty pattern). The shell and any already-rendered account chrome stay.
- **Session expired mid-use** (a write answers 401): the surface transitions to its signed-out state **in place** with the context line [C-3 family] and, on the variety page, the return intent preserved so re-sign-in lands the visitor back where they were. Work already saved server-side is untouched; the failed write follows §8.4's revert rule.
- **Name validation failure:** inline, beside the field, input preserved (§6.2–§6.3).

### 8.5 Not-found state

A list id that doesn't exist or isn't the visitor's (§4.2) renders one state: a plain "that list isn't here" message [C-20] + a link to `/account/lists`. It does not redirect silently (a silent redirect hides whether the link or the account was wrong) and never renders any other account's data or name.

### 8.6 Offline and PWA behavior

- **Private data is never cached for offline.** Lists are `no-store`, excluded from the sync snapshot and from any service-worker runtime cache of API responses (the privacy guardrail, §10.3). The installed PWA therefore has no offline copy of a list, and this design does not create one: account data's only home is the account (the playbook's warning against a PWA being the sole home for losable data cuts the other way here — the server is the home, and it is the right one).
- **Offline visit to a lists route:** the app shell renders (precached) and the content region shows the offline state — the `/offline` page's own words are the precedent ("Pages you have already opened still work offline" does **not** apply to private pages, and the state must not borrow that promise): a plain statement that lists need a connection, with a Retry that re-reads when connectivity returns [C-21]. A lists page already open when the connection drops keeps showing its loaded data with the same statement appearing if the visitor attempts a write.
- **Writes attempted offline** fail under §8.4 (revert + in-place statement). They are **not queued** (decided, UX call, mine): a queued save that syncs hours later into possibly-renamed lists manufactures exactly the silent-state-surprise the feedback rules forbid, and no offline write queue exists anywhere in the account system today to build on honestly. Revisit only if a house offline-queue pattern is ever built for account data generally.
- **Public surfaces offline** (the variety page from cache): the Save control's membership read fails → the control renders neutral and the picker, if opened, states the connection problem in place of the list rows (§8.4 pattern). Saving offline is not offered as a promise the design cannot keep.

### 8.7 The no-JavaScript floor, stated honestly

Public pages keep their shipped no-JS behavior untouched. The wishlist is an account feature behind a session the client resolves; without JavaScript there is no session read and therefore no truthful lists rendering. The floor is: signed-out Save = a link to `/account?return=…` (§3.3 step 6); the lists routes without JavaScript render the SSR signed-out frame, which is the same frame a crawler sees — a signed-in no-JS visitor is told, in that frame's own terms, nothing false (the frame offers sign-in; it does not claim they have no lists). No fake floor (a form-post wishlist duplicating the account system's whole write path) is designed: the waitlist's no-JS floor exists because its join is a public-page act; saving is an account act, and the account surface itself is already a client surface. Recorded as a deliberate, reasoned exception for Quinn's gate to test as stated, not as an oversight.

---

## 9. Privacy, caching, and indexing discipline (normative)

- Lists routes and APIs: `Cache-Control: no-store`, robots-disallowed, absent from sitemaps and `llms.txt`, never prerendered — the `/account` config is copied, not adapted.
- No list name, item, or count appears in any public payload, page, meta tag, or analytics page-view path. List-page document titles use the generic surface name, **not** the visitor's list name (a title is shoulder-surfable and history-visible in a way the page body, behind a session, is not) — the list name appears in the page body only. (**Decided, UX call, mine.**)
- Demand instrumentation: the build may count aggregate wishlist events (saves, list creations, `/go/` clicks already log their own `page_type`) under the existing demand-data rules (no per-user reporting surface is designed or implied).

---

## 10. Data needs and API seams (normative inputs to the build)

Additive only, under the standing pre-authorization for additive schema. Shapes follow the live system's own conventions (integer catalog ids, ISO-8601 UTC text timestamps, the `{ data, meta }` envelope, `application/problem+json` errors, session cookie `sf_session`, same-origin assertion on cookie-authenticated writes, every account response `no-store`).

### 10.1 Schema sketch (D1, next migration in sequence at build time)

```sql
CREATE TABLE wishlist_lists (
  id              INTEGER PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id),
  name            TEXT NOT NULL,             -- as typed, trimmed (§6.2)
  name_normalized TEXT NOT NULL,             -- lowercased/trimmed; uniqueness scope below
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL              -- bumped on rename and on any item add/remove
);
CREATE UNIQUE INDEX wishlist_lists_user_name_uq
  ON wishlist_lists (user_id, name_normalized);
CREATE INDEX wishlist_lists_user_idx ON wishlist_lists (user_id, updated_at);

CREATE TABLE wishlist_items (
  id               INTEGER PRIMARY KEY,
  list_id          INTEGER NOT NULL REFERENCES wishlist_lists(id),
  variety_id       INTEGER NOT NULL,         -- NO foreign key: the catalog importer deletes and
                                             -- re-creates catalog rows with the same ids (the
                                             -- migration-0008 precedent for account data)
  variety_name     TEXT NOT NULL,            -- snapshot of the saved name, for §7.5's terminal state
  created_at       TEXT NOT NULL
);
CREATE UNIQUE INDEX wishlist_items_list_variety_uq
  ON wishlist_items (list_id, variety_id);
CREATE INDEX wishlist_items_list_idx ON wishlist_items (list_id, created_at);
```

Notes for the build: no `updated_seq`/sync columns — these tables are **private** (see §10.3) and never enter the snapshot. No soft-delete: list deletion and item removal are hard deletes (undo is session-scoped and client-held, §3.6). Cascade behavior follows the account system's service-layer pattern (account deletion removes the visitor's rows explicitly, as it does waiting-list entries).

### 10.2 API seams (all under the existing account write router, `/api/v1/account/…`)

| Seam | Shape | Returns / notes |
| --- | --- | --- |
| `GET /account/lists` | session | Every list: `id`, `name`, `item_count`, `ready_count` (varieties with ≥1 `in_stock` listing, §7.2), `updated_at`. Ordered `updated_at` desc. |
| `POST /account/lists` | `{ name }` | Creates; 201-class success with the list. Duplicate name → problem+json (`code` for the §6.2 duplicate case) the form maps to its inline error. |
| `POST /account/lists/rename` | `{ list_id, name }` | Same validation + duplicate rule as create. |
| `POST /account/lists/delete` | `{ list_id }` | Deletes the list and its items. Not the visitor's list → the §8.5-equivalent problem response (no existence leak). |
| `GET /account/lists/detail?list={id}` | session | One list + its items **resolved for render**: per item, the resolved variety (survivor resolution, §7.5) as the existing variety summary shape, its published listings as the **one public listing shape** (`ApiPublicListing` — the same payload `ListingRow` consumes, in-stock first), the visitor's waiting-list membership for zero-listing varieties, and the terminal flag + snapshot name for unresolvable varieties. **Every item also carries its stored `variety_id` and its item `id`** — for terminal groups in particular, this is the identifier their Remove sends, since no slug exists (Gate fix Q-2). The read model computes §7.2's sections server-side or client-side — the payload must carry everything either needs (availability per listing is sufficient). |
| `POST /account/lists/items/add` | `{ list_id, variety }` (slug, the `waitlist/join` body precedent) | **The slug resolves through the merge chain to its survivor before any row is matched or written** (Gate fix Q-2, §7.5); the stored row is the resolved variety's. Idempotent: adding an existing member (by resolved identity) is a success no-op (a retried toggle must never error). Unknown variety → problem response. |
| `POST /account/lists/items/remove` | `{ list_id, variety }` | Idempotent mirror of add, with the identity rule stated in full (Gate fix Q-2, §7.5): **`variety` may be a slug, a stored `variety_id`, or an item `id`** (the terminal-group form the detail payload supplies); a slug/id **resolves through the merge chain before any row is matched**, and remove **deletes every stored row in the list that resolves to the target variety** (a deduped group's merged + survivor rows delete together). No matching row → success no-op. |
| `GET /account/lists/membership?variety={slug}` | session | The variety-page read: which of the visitor's lists contain the variety (list ids), plus the list summaries the picker needs (id, name, item_count) so opening the picker is one read, not two. **The slug resolves through the merge chain first; membership is by resolved identity** (Gate fix Q-2) — a list whose stored row is a merged variety counts as containing its survivor. Signed-out → the existing `me`-style `{ signed_in: false }` shape, not an error. |

Route-literal note: the account router's patterns are literal segments (`waitlist/join`, `waitlist/leave` are the precedent); if the detail/membership reads fit that router better as literal paths with query parameters (as sketched) than as path parameters, the build folds them accordingly — the **contracts** above are normative, the literal spelling is the build's. `/account` also gains the §3.3 return-intent handling: accept `?return=`, validate to a same-site absolute path, carry it through the sign-in/create completion client-side, and navigate on success. **Scope (Gate fix Q-8, 2026-12-02): the navigate-on-success behavior applies only to the JavaScript flow (the return intent carrying the save flag, §3.3 steps 2–4). The no-JS link's `?return=` (no save flag) is honored for the context line only — after sign-in/create the visitor stays on `/account`, whose Your lists section is the landing (§3.3 step 6); §10.2 grants no navigation in that case.** The existing waitlist floor's return conventions are the precedent to mirror.

### 10.3 Privacy guardrails (build requirements, testable)

- Both tables join `PRIVATE_ACCOUNT_TABLES` and are asserted absent from the sync snapshot, sync changes, and every public API response (the `account-privacy` guardrail test family extends to cover them).
- Account deletion removes the visitor's `wishlist_lists` + `wishlist_items` rows in the same operation that removes waiting-list entries.
- No wishlist field enters any public payload type (`app/src/data/types.ts` public shapes stay wishlist-free; the account wire types live with the account types, as `AlertItem` does).

### 10.4 Questions for Priya (catalog/data) — with my recommendations

- **Q-D1 — Caps.** This spec designs no user-facing cap (a season list is tens of varieties; §7.2 declines pagination). If the data layer wants a guardrail cap, my recommendation: **50 lists per account, 500 items per list**, enforced server-side with a problem response the UI maps to a plain limit line [C-19 family] — high enough that no real planner meets it, low enough to bound abuse. **Seat: Priya** (data), with the build's agreement; the UX behavior at the cap is specced here so her number needs no design return trip.
- **Q-D2 — `ready_count` cost.** The index's ready count requires a listings join per list. My recommendation: compute it in the lists read (bounded by Q-D1's caps); if she measures it as a problem, the fallback is dropping `ready_count` from the **index cards only** (the list page computes its own summary from its detail read regardless) — the account section keeps it only if the index keeps it. **Seat: Priya.**

---

## 11. Collaborator slots

### 11.1 Mina (UI design) — visual values, hers to rule

Save control dress and icon/glyph choice (the state must remain text-carried, §5.1); picker sheet/dialog composition, list-row toggle dress, and the picker's create-footer layout; lists index card composition and its desktop grid measures; list-page group header composition (incl. the plate rail's size **if** Elena's §11.4 ruling admits one) and section spacing; skeleton geometries for §8.3; the summary line's typographic treatment; rename field's in-place dress; delete zone's quiet dress. No new tokens are proposed by this spec; if her composition needs one, it is flagged in her pass. **My recommendations where I hold one:** the picker rows should reuse the account surfaces' existing row/button vocabulary rather than inventing a toggle component language; the Save control should read as a secondary action (the `/go/` pill remains every page's loudest element).

### 11.2 Wren (copy) — wording slots, hers to rule

All strings below are **slots**: this spec fixes their structure and facts, not their final words. Structural placeholders in §§2–8 are marked [C-n].

- **C-1** Save control label (neutral state). **C-2** Save control state summary (one-list-named and multi-list-count forms). **C-3** Sign-in context line with return intent (variety-named form + the lists-route generic form). **C-4/C-5/C-6** Account lists section: heading, one-sentence intro stating the organizer job and the no-alerts distinction against Alerts' shipped intro, and the view-all link. **C-7** Picker heading (variety-named). **C-8** Create form: field label, hint posture (§6.2), submit label — one set for both homes. **C-9** Waiting-list join action on a list-page zero-seller group. **C-10** Joined state line + Alerts link wording. **C-11** Remove action label (group header; must name the variety to assistive tech via the shipped sr-only pattern). **C-12** Status-line family: removed-with-Undo, list-deleted, saved/unsaved announcements' written twins. **C-13** Account-deletion sentence update to include lists. **C-14** List summary line (variety count + ready count forms, singular/plural). **C-15** List-page honesty line (variety page's shipped sentence is the voice source). **C-16** Zero-seller group sentence (shipped `zeroSellerSentence` family). **C-17** Terminal-group statement (no-longer-in-catalog). **C-18** No-lists empty state (seasons example; one breath, per §8.2). **C-19** Failure-line family (action revert, load failure, cap limit — browse failure lines are the voice precedent). **C-20** List not-found line. **C-21** Offline-state line for private routes (must not borrow `/offline`'s cached-pages promise). Also: the feature's **name in navigation/account contexts** — "Your lists" is this spec's structural label; if Wren rules "wishlists" belongs in the visitor-facing name, the rename is copy-only and lands in her pass without structural consequence.

### 11.3 Ada (accessibility) — floors stated, values hers

(a) Picker: dialog semantics, focus trap, initial focus (§6.1), focus return to the Save control, Escape/scrim dismissal, `aria-pressed` row toggles with text-carried state. (b) Announcements: the list page's summary line and the variety page's save feedback are persistent live regions, updated once per deliberate change, never remounted, announcing no intermediate states (the house dynamic discipline). (c) Focus landing after group removal (§3.6's stated exception) and after list deletion (index heading). (d) Heading order: list name `<h1>`, variety names `<h2>` on the list page; account section heading order preserved with the new section inserted after Alerts. (e) Stock state never color-alone — inherited from `ListingRow` (dot + word + date); the section order (§7.2) must not be the only carrier of readiness — it is not: every listing prints its own word. (f) All targets ≥44px both axes, measured in the DOM; focus never obscured by the tab bar or sheet. (g) 320px width and 200% text: picker, index, and list page reflow without horizontal scroll; the sheet at 200% text must scroll internally rather than clip its create footer. (h) Screen-reader pass over F-1/F-5/F-6: every control's announced name matches its visible label (Remove carries its variety via the sr-only pattern). (i) Forced-colors survival of the toggle and sold-out dresses.

### 11.4 Elena (art direction) — one ruling asked

**The list-page group header's art.** My recommendation: a small plate rail in the group header, resolving by the unified card's tier order (variety plate → crop plate → designed pod placeholder → in-frame stem), shown whole — recognition is the list page's scanning aid, and a season list is re-read many times. The counter-consideration is hers to weigh: at rail size the shop grid's diagnosis (§2.1 of the grid-card delta — a thumbnail does not register as the product's picture) applies, and the list page's art is a wayfinding device, not a product image. If she rules against the rail, §7.1's name-only fallback stands and no other section changes. **Seat: Elena**, with Mina executing whichever dress results.

---

## 12. Pushback and decided calls — the record

- **PB-1 — Against a default list.** The familiar pattern (auto-create one "Wishlist" bucket, save in one tap) was considered and rejected: the settled model is *multiple named lists*, and a default bucket teaches the wrong model on the first save, then has to be un-taught when the visitor meets the picker. The cost — the first save includes naming a list — is paid once, inside the picker, at the moment the naming means something (§8.2). **Decided (UX call, mine).**
- **PB-2 — Against save buttons on cards.** §5.2/§5.4 hold the full reasoning. Recorded here so the gate sees it as a decision with a price named, not an omission: the price is one extra tap from any grid; the purchase is a valid, un-forked card anatomy and an un-crowded shop footer.
- **PB-3 — Against list-page sort/filter chrome and manual reordering.** §7.2. A planner's list is worked top-down by readiness; drag reordering would also owe a pointer alternative and a persistence model for zero measured demand. If real lists prove long and mixed, the revisit is a sort control under the playbook's local-scope rules — a future delta, not a v1 improvisation.
- **PB-4 — Against extending the waiting list to sold-out varieties from the list page.** §2. It is the single most tempting scope growth in this design ("I'm watching this variety — tell me when it's back") and it is a second alert system wearing the first one's clothes. The shipped gate (zero sellers) stands.
- **PB-5 — Against sharing/public lists.** No share link, no public list page, no list in search or sitemaps. Nothing in the settled model asks for it, and it would break §9's privacy class. Not an open question; out of scope by the model's own terms.
- **Decided-call index** (each stated at its section): nav placement (§4.1); route shape + id-in-URL (§4.2); save placement per surface (§5.1–§5.6); name rules (§6.2); section order + A–Z within sections + no sort chrome (§7.2); one-column desktop list page (§7.4); survivor resolution + terminal state (§7.5); no offline write queue (§8.6); generic document titles (§9); caps recommendation (§10.4, Priya's seat to confirm).

---

## 13. Acceptance checks — for Quinn's design gate, then the build gate (series WL)

Design-gate checks are marked (D); the rest run against the build in a fresh scratch worktree, real-browser drives at 390px first, then 820px and 1280px, per the standing gate method.

- **WL-1 (D) — Coexistence stated and kept:** the spec's §2 contract matches the shipped system (join gate = zero sellers, verified against `WaitlistBlock`'s render condition and the join endpoint's `already_listed` outcome); no surface in the spec offers an alert the shipped system cannot send.
- **WL-2 — Save flow (F-1):** signed in on a variety page, Save opens the picker; toggling two lists saves to both (membership read + list pages agree); toggling one off removes from that list only; the page's state summary updates in place with no reload, no scroll loss, focus returning to Save on close.
- **WL-3 — Signed-out flow (F-2):** signed out, Save navigates to `/account?return=/variety/{slug}` with the context line; after sign-in and after fresh account creation, the visitor lands back on the variety page with the picker open; abandoning sign-in saves nothing; a forged `return` (external URL) falls back to plain `/account`.
- **WL-4 — Card constraint:** rendered DOM of `/variety`, a crop page, a series page, a sibling grid, `/search`, and a shop page contains **zero** save controls inside or over variety cards; `VarietyCard` in both contexts is byte-identical to pre-build.
- **WL-5 — List page stock truth:** on a fixture list holding one ready, one sold-out-only, one preorder-only, and one zero-seller variety, groups render in §7.2's section order (A–Z inside sections); every listing card matches its variety page's card for the same listing (stock word, checked date, packets, pill target `/go/{id}`, new tab); no price string anywhere in rendered output or payloads (grep + rendered check).
- **WL-6 — Waiting-list handoff:** the zero-seller group offers join when unjoined (join completes in place via the shipped seam; Alerts in `/account` then shows the variety); joined state shows when joined; a sold-out-only group shows **no** join affordance.
- **WL-7 — Catalog change:** a fixture merged variety renders as its survivor (and dedupes against a directly saved survivor in the same list); a fixture removed variety renders the terminal state with its snapshot name, no link, Remove only, sorted last.
- **WL-8 — List management:** create (picker + index), rename inline, and delete-with-confirmation all behave per §6; duplicate name (case-variant) is refused inline with input preserved at both create homes and rename; deleting a list leaves other lists, waiting-list memberships, and the catalog untouched.
- **WL-9 — Remove + undo (F-5):** removing a group updates counts and the live summary once; Undo restores the same variety to the same list; focus lands per §3.6 in first/middle/last group cases.
- **WL-10 — States:** no-lists, empty-list, signed-out-lists-route, load-failure-with-retry, and not-found states each render as §8 specifies; the offline drive (airplane mode mid-session) shows loaded data, refuses writes with the in-place failure, and offers no queued save; a lists route visited cold offline shows the §8.6 state, not the `/offline` page's cached-pages promise.
- **WL-11 — Privacy:** both wishlist tables are in `PRIVATE_ACCOUNT_TABLES` and absent from snapshot/sync/public payloads (guardrail tests); lists routes answer `no-store` and are absent from sitemaps; account deletion removes the fixture account's lists; another account's list id renders §8.5's state with no name or count leaked; list-page document title contains no list name.
- **WL-12 — In-place discipline:** picker toggles, rename, remove, and join fire no page-view beacons, create no history entries, and announce exactly once per deliberate change through persistent live regions; rapid toggle sequences settle on the last state; a failed toggle reverts its row with the in-place failure line.
- **WL-13 — Accessibility floor inputs for Ada:** keyboard-only drive of F-1/F-3/F-5 with visible, unobscured focus throughout; screen-reader pass over the picker (toggle names/states) and one list page (headings, stock words, pill purposes); all interactive targets DOM-measured ≥44px on both axes; 320px + 200% text reflow on picker, index, and list page with no horizontal scroll and no clipped sheet footer; forced-colors pass on toggles and sold-out cards.
- **WL-14 (D) — No CSN dependency:** nothing in the build brief derivable from this spec requires CSN's tables, endpoint, freshness window, or relative-time formatting; every stock string on the list page is a string the shipped site already renders.

---

*— Nadia, UX Design. Evidence: playbook `specialist_ux_ui_design/SKILL.md` read in full (heuristics, laws of UX, WCAG 2.2 AA floors, PWA/offline discipline, and the 2026-11-20 in-place/dynamic training pass). Ground truth from `origin/main` via `git show` (the main working tree sits on a stale branch): `SPEC-CANONICAL.md` §§1–3 (product, data model, API + auth — noting the live system has since diverged from the canonical text where the code says so: accounts and waiting lists shipped post-launch under migration 0008, and the account API lives under `/api/v1/account/*`); `backlog-2026-11-21/PROGRAM.md` lines 255–265 (the 2026-11-23 sequencing ruling + pause this spec resumes from); `shop-design/SPEC-GRID-CARD.md` §3.4 (shop card not a whole-card link; footer contract) and §4.1 (one-card-anatomy ruling); SPA code — `app/src/components/account/AccountPage.tsx` + `AccountPanel.tsx` + `api.ts` + `types.ts` (session read via `GET /api/v1/account/me`, Alerts section + `AlertItem` Found/Waiting/Held states, deletion scope), `app/pages/account/+config.ts` (no-store, prerender off), `app/src/components/variety/VarietyCard.tsx` (browse = whole-card link; shop = heading link + footer), `VarietyView.tsx` (header anatomy; `WaitlistBlock` rendered only when `listings.length === 0`; honesty line; in-stock-first listing order), `WaitlistBlock.tsx` (client session resolution on an edge-cached page; `already_listed` join outcome; fetch-failure honesty pattern), `ListingRow.tsx` (the listing card this spec reuses whole: stock line, `PacketList`, `/go/{id}` pill, sold-out dress), `AvailabilityBadge.tsx` (`AVAILABILITY_LABEL` — In stock / Sold out / Preorder / Shop closed / Unknown), `app/src/components/search/SearchBrowse.tsx` (result rows are single links), `app/src/components/TabBar.tsx` + `HeaderNav.tsx` + `HeaderMenu.tsx` + `SiteHeader.tsx` (the five-tab bar, header nav, account icon, "My Account" menu item), `app/pages/offline/+Page.tsx` (the offline promise §8.6 must not borrow), `v2/migrations/0008_accounts_waitlists.sql` + `0016_waitlist_pending_joins.sql` and `v2/lib/db/schema.ts` (private account tables, no-FK catalog-id precedent, `PRIVATE_ACCOUNT_TABLES`), `v2/lib/api/account-routes.ts` (literal route patterns, `sf_session` cookie, same-origin writes, `waitlist/join` + `waitlist/leave` seams), `app/src/data/types.ts` (`ApiPublicListing`, `ApiVarietyListItem`, `ApiVarietyStatus` merged-survivor precedent); `stock-check-design/SPEC.md` §§0–1 + `muse-tasks/stock-check-build.md` (CSN frozen, unbuilt, migration 0019 never applied — the stock language this spec aligns to is the **shipped** line CSN's §1.1 documents, not any CSN state). No code was written or changed by this spec, and no other specialist was dispatched — Mina, Wren, Ada, Elena, and Priya hold the slots at §§10.4 and 11, routed by the coordinator.*
