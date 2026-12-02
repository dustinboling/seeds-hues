# Seed Directory Admin — Functional Audit

**Auditor:** Mina, UX/UI specialist seat — FUNCTION ONLY (Dustin's role split, 2026-12-02). Every finding states the user goal, what happens today, and what correct behavior is. No visual treatments, styling, or layout designs are proposed here; those belong to Elena.
**Subject:** the admin SPA in `dustinboling/seeds-hues`, code read on `origin/main` (commit `825890d`). Surfaces audited end to end: sign-in + code, admin home, review queues + decision pane, statistics, sellers, varieties, listings, accounts, More, shell navigation, error/status banners, no-access.
**Method:** hands-on reasoning as a user with a goal, iPad-first (rail band ≥744px, iPad band to 1180px), phone second. Every flow walked in every state: empty, loading, error, success, stale. Evidence is file/line on `origin/main` plus the two live-verified defects supplied by the lead. No live sign-in was attempted; live signed-in checks remain the lead's.
**Baseline held:** queue counts (home total 1,156; duplicates 2; listings 1,149; reports 4; seller candidates 1), the sign-in relay and fail-loud error behavior, and the no-prices-anywhere rule were all re-verified against the code below and are not regressed by anything in this audit.

Severity key — **Critical:** a core task is impossible or the surface actively misleads. **Major:** a task is blocked, requires an undiscoverable workaround, or presents wrong state as fact. **Minor:** friction, inconsistency, or a missing nicety with a workable path around it. Tags: **quick-fix** = the machinery already exists and only needs wiring/surfacing; **bigger-move** = new behavior or a new control family.

---

## Critical

### F1. Review: selecting a queue item never loads its decision pane — no review item can be decided
- **Surface:** Review — queue list + "Make a decision" pane (`app/pages/admin/review/+Page.tsx`, `app/src/components/admin/ReviewView.tsx`).
- **User goal:** Open a waiting item, read the evidence, and approve / reject / merge / dismiss it.
- **Current behavior (live-verified 2026-12-02):** Clicking an item (duplicates review-1242/1243, listings) sets `&item=…` and highlights the card; after a 10s wait the decision region still shows the queue's empty message ("Nothing waiting in Duplicate varieties."), with no details, no controls, and no error. The lead's code note (detail fetched inside a `useEffect` whose deps are `[queue]` only, `+Page.tsx:32–84`) is the mechanism and is owned by a separate lane; the functional failure is total: the admin's central job — deciding — cannot be done in the new admin at all.
- **Correct behavior:**
  - Selecting an item loads that item's detail into the pane: who/what it concerns, the evidence (listing, variety, reporter words, comparison), and the decision controls for its type, with the item's position shown ("3 of 12" — the rank data already exists in the detail read).
  - While the detail is loading, the pane shows a loading state for the pane only; the list stays put and the selected card stays highlighted.
  - If the detail read fails, the pane shows an error with a retry that re-reads that item — never the queue's empty message, and never a silent blank.
  - The pane has three distinct states that must never be confused: (a) nothing selected yet → a "pick an item" prompt; (b) queue genuinely empty → the queue's all-clear line; (c) item selected → loading, then detail or error. Today (a) and (c)-loading both render (b)'s text, which is why the defect reads as "the queue is empty" while items sit in the list beside it. Sellers, Varieties, Listings and Accounts already implement state (a) correctly ("Select a seller to inspect them." — `SellersView.tsx:113` and siblings); Review is the only section that does not.
  - Everything downstream of the pane was audited as if the pane loads (see F3–F5, F14, and the sound-notes on DecideForms): the decide forms, reason sheets, duplicate choice, and report actions are functionally complete and correctly wired to real item ids (the detail payload carries its `ref`, `v2/lib/admin/review-service.ts:77`). Once the pane loads, decisions can be made — but F3 and F4 must land with it or the flow still strands the user.
- **Severity:** Critical. **Tag:** quick-fix (mechanism lane already owns it; the state definitions above are the acceptance test).

### F2. Admin home: numbers that match nothing real, and sections that vanish between loads
- **Surface:** Admin home (`app/src/components/admin/HubView.tsx`, `app/pages/admin/index/+Page.tsx`).
- **User goal:** Land after sign-in and trust what the home screen says about what needs doing and how the directory stands.
- **Current behavior (live-verified 2026-12-02):** On the post-sign-in landing, a "Data" section showed 17 sellers / 1,157 listings / 14 crops / 7,000 varieties and a "Decisions made so far" section showed 4 total / 4 approve / 0 reject. Production truth is 83 sellers, 1,546 listings, 124 crops, 869 varieties, 164 resolved review items. On later loads in the same session both sections were entirely absent. In the current source neither panel exists at all: home renders queue cards, the "How the site is doing" snapshot, Most wanted, and Recent decisions (`HubView.tsx:100–168`), all from the single `/api/internal/admin/home` read (`v2/lib/api/internal-admin-routes.ts:131–152`). So what was served live matches nothing in the codebase — the deployed surface and the source disagree, and the numbers a returning admin saw were fabricated in effect, whatever the cause.
- **Correct behavior (functional requirement):**
  - Every number on home comes from the one home read, at load time, from production data. The same session, reloaded, shows the same sections with the same numbers (changed only by real work done in between).
  - No section may silently vanish. A section whose read fails shows an error in its place (the home read already fails loud as a whole — `index/+Page.tsx:44–46` — and that behavior is correct and must be kept); a section with genuinely nothing to show renders its designed empty line.
  - One masking hole exists in current source and must close: if the statistics snapshot fails server-side it is swallowed (`.catch(() => null)`, `internal-admin-routes.ts:139`) and home renders the "How the site is doing" heading over an empty body with no explanation. Likewise the home snapshot cards ignore the per-card error state that the Statistics page renders (`HubView.tsx:48–71` has no error branch; `StatisticsView.tsx:103–105` does). A failed card on home must say it didn't load, exactly as it does on Statistics.
  - If catalog totals or decision totals are wanted on home, they must be added to the home read as real counts. Until then, their absence is correct and any appearance of them is a defect by definition.
- **Severity:** Critical — wrong numbers on a trust surface do more damage than a missing feature; an admin who catches one invented count stops believing the queue counts too, and the queue counts are the product. **Tag:** bigger-move (verify what is actually deployed against source; close the snapshot masking hole).

---

## Major

### F3. After any decision or action, the designed confirmation never appears — and the review flow doesn't advance
- **Surface:** All sections; worst in Review.
- **User goal:** Do a thing, be told plainly that it happened and what it did, and be placed at the next piece of work.
- **Current behavior:** The confirmation system is fully built and fully unwired. The decide handler answers every decision with a redirect carrying a status code and an `after` cursor naming the item just decided (`app/src/server/admin-handlers.ts:192,215,243`); the libraries turn those codes into plain sentences ("Published on X's public page.", "That one was already decided by Ruth.", `app/src/lib/admin/review.ts:305–343` and the per-section status-line functions); every view can render the line (`StatusBanner`). But no page container reads the status parameters or passes a `status` prop — checked across all admin `+data.ts`/`+Page.tsx` files: zero pass it. The user is navigated (full reload) to a screen that says nothing about what just happened. The `after` cursor is likewise dropped, so after a decision the pane does not advance to the next waiting item.
  - The two safety outcomes are actively harmful today: "already decided" and "variety changed while you were deciding" return as failures to the form (`admin-handlers.ts:248–255`), and the form layer keeps only the message — the user is left sitting on a stale item's live decision controls with an error line, and can click again and loop. The designed behavior (move on, with the status sentence) is in the redirect they already receive and discard.
  - The same dead confirmation applies to seller edits, classification, notes, deactivate/remove/reactivate, alias add, listing retire/restore, and role/farm-owner changes: every action ends in a silent full reload.
- **Correct behavior:** After a successful action, land where the handler's redirect points, show its status sentence at the top of the destination (role="status", as designed), and in Review preselect the next waiting item after the decided one (the `after` cursor defines "next": the first still-waiting item behind the decided item in oldest-first order). Already-decided and stale outcomes take the same path — advance with their sentence — never an inline error on a dead item. A genuinely failed action keeps the current behavior: error in place, values preserved (that part works, see Sound notes).
- **Severity:** Major. **Tag:** quick-fix (all machinery exists; the pages must consume it).

### F4. Review queues: only the first 25 items are reachable — no "Show more"
- **Surface:** Review — all four queues.
- **User goal:** Work the queue in order, and reach any waiting item — including one I can't decide yet but need to look at.
- **Current behavior:** The queue read honors a `show` window (25 by default, clamped 25–200, `internal-admin-routes.ts:97`) and the shared library states the intended interaction: "Initial list window (≤ 50); 'Show more' appends one window at a time" (`app/src/lib/admin/review.ts:55`). No Show more control exists anywhere in `ReviewView.tsx`, and the pane hardcodes `show = "25"` into every decision's context (`ReviewView.tsx:597`), so even a hand-built URL with a larger window is reset by the first decision. Consequence at production scale: the listings queue holds 1,149 waiting items; items 26+ are invisible until everything ahead of them is decided. An item the reviewer wants to skip (only duplicate holds have a Skip action) blocks the view of everything behind it.
- **Correct behavior:** A Show more control at the foot of the list appends the next window in place (list grows, scroll and selection stay), the count line keeps showing the true total ("Waiting (1,149)"), and the chosen window survives decisions and segment switches.
- **Severity:** Major. **Tag:** quick-fix (backend window exists; the control and the ctx pass-through are the work).

### F5. The Decided segment misreports both counts and cannot show a decided item
- **Surface:** Review — Waiting/Decided segment (`ReviewView.tsx:100–139`, `review/+Page.tsx:47–68`).
- **User goal:** Check what has already been decided, confirm a decision landed, and re-read a decided item.
- **Current behavior — three defects in one segment:**
  1. **False counts.** The segment chips render `Waiting ({total})` and `Decided ({decidedTotal})`, but each total is only fetched while its own segment is active. On the Waiting segment the Decided chip reads "Decided (0)"; on the Decided segment the Waiting chip reads "Waiting (0)" — with 1,149 listings actually waiting. Both are presented as fact.
  2. **Decided items open nothing.** Clicking a decided row sets `&item=…` and highlights it, but the page deliberately skips the detail read in decided mode (`review/+Page.tsx:71`), so the pane falls through to the queue's "Nothing waiting…" text (see F1, state confusion). There is no way to inspect a past decision — who decided, when, what outcome beyond the one-line label, or the reason recorded.
  3. **No pagination.** Decided history is served in pages of 20 (`internal-admin-routes.ts:205`, `DECIDED_PAGE_SIZE`); the UI renders page 1 and offers no way to page further. With 164 resolved items, most of the record is unreachable.
- **Correct behavior:** Both segment counts are true at all times (fetch both totals regardless of the active segment, or label the inactive segment without a number — never a fabricated 0). Selecting a decided item shows a read-only detail: the item, its outcome, who decided it and when, and the recorded reason where one exists; no decision controls. Paging through decided history works (previous/next at minimum), preserving queue and page in the URL.
- **Severity:** Major. **Tag:** bigger-move (read-only decided detail is new surface; counts and pagination are quick-fix).

### F6. Catalog lists stop at 50 rows with no way to see more; statistics rankings stop at 10
- **Surface:** Listings (1,546 total), Varieties (869), Accounts; Statistics popularity.
- **User goal:** Reach the record I'm looking for when search alone doesn't land it; browse past the first screen of a ranking.
- **Current behavior:** The list reads window at 50 (`LISTING_WINDOW`/`VARIETY_WINDOW`/`ACCOUNT_WINDOW` = 50, rounded up to a 500 cap via `?show=`) and the views render exactly the rows returned with a total line ("1,546 listings") and no Show more, no pagination, nothing (`ListingsView.tsx`, `VarietiesView.tsx`, `AccountsView.tsx`). The total line advertises 1,546 records the screen cannot reach. Statistics is the same shape at ranking scale: rankings default to 10, `?show=25` widens them by design (`app/src/lib/admin/statistics.ts:18`), the data even carries `shown`/`total` — and no control offers the wider view.
- **Correct behavior:** Each list grows in place by windows (same interaction as F4) until the total is reachable, or pages explicitly; the statistics ranking offers its designed wider view where the caption reports more rows than are shown. Search stays the primary tool; the window is the floor that guarantees every record is reachable.
- **Severity:** Major. **Tag:** quick-fix.

### F7. Listings: the designed status filters (All / Active / Sold out / Retired) have no controls
- **Surface:** Listings.
- **User goal:** "Show me the retired listings" / "which of this seller's listings are sold out" — routine triage on a 1,546-row list.
- **Current behavior:** The backend parses a status chip (`all | active | sold_out | retired`, `v2/lib/admin/listings.ts:7,52–53`) and every row already carries its status word. `ListingsView.tsx` renders only a search box. The filter exists everywhere except where the user can touch it; finding retired listings today means searching and scrolling a 50-row window (see F6).
- **Correct behavior:** The four status chips sit with the search, reflect the active filter in the URL (they already round-trip as `?chip=`), and combine with search and the seller/variety filters.
- **Severity:** Major. **Tag:** quick-fix.

### F8. Active search and filter state is invisible — and cannot be cleared
- **Surface:** Sellers, Varieties, Listings, Accounts search; Listings seller/variety filters; Varieties crop filter.
- **User goal:** Know what I'm looking at, refine it, or get back to everything.
- **Current behavior:** Every search box submits and then comes back empty — no view keeps the submitted term in the box (the inputs carry no value from the URL in `SellersView.tsx:88`, `VarietiesView.tsx:81`, `ListingsView.tsx:76`, `AccountsView.tsx:79`). Cross-links filter silently: "See all in Listings" from a seller lands on a listings list filtered to that seller with no indication anywhere — the count line reads as if it were the whole directory, and there is no control to clear it. The varieties list filtered by crop (from the Crops tab) likewise never names the crop. The empty states then blame the invisible state: "No listings match these filters" — filters the user cannot see, edit, or remove (recognition-over-recall violation, and a recall trap by construction).
- **Correct behavior:** A submitted search term stays in its box; any active filter (search, seller, variety, crop) is named on the list with a one-tap clear that returns to the unfiltered list; the count line distinguishes "N of M total" while filtered.
- **Severity:** Major. **Tag:** quick-fix.

### F9. No loading state anywhere — every read is a blank screen until it lands
- **Surface:** All sections.
- **User goal:** Know the app heard me and is working, especially on a farm connection.
- **Current behavior:** Every page container renders literally nothing in the content region while its reads are in flight (e.g. `listings/+Page.tsx:78`, `sellers/+Page.tsx:79`, `review/+Page.tsx:101` render `null`; home renders headings over empty sections, `HubView` with `loaded=false`). There is no spinner, skeleton, or "Loading…" anywhere in the admin. On a slow connection the admin is a navigation shell around a void, indistinguishable from a hang — and in the review pane the wait is worse than blank: it shows the wrong message (F1). The playbook budgets are explicit: feedback within ~0.1s for acknowledgment, a visible progress state for anything approaching a second, and never a blind wait.
- **Correct behavior:** Each region that is loading shows a loading indicator in that region (list region and pane region independently), keeping already-loaded content visible during refreshes rather than blanking it. Fast reads need nothing; anything still pending after a brief beat must be visibly pending.
- **Severity:** Major. **Tag:** bigger-move (one shared pattern, applied per region).

### F10. Phone: detail panes are a dead end — no way back to the list
- **Surface:** Review, Sellers, Varieties, Listings, Accounts on phone (<744px).
- **User goal:** Open an item, finish with it, return to the list where I was.
- **Current behavior:** On phone, selecting an item hides the list entirely and shows only the detail (`ReviewView.tsx:601–605` and the identical pattern in the other four views). No back control exists in any detail pane. The installed app has no browser chrome and no browser back button; the only escapes are the bottom tab bar (which lands on the section root — Review loses the queue, Sellers/Varieties/Listings lose search and scroll position) or the OS back gesture, which the app must not depend on as its only path. The playbook rule for installed apps is explicit: the app itself provides a way back from every screen.
- **Correct behavior:** Every phone detail pane carries a visible back-to-list control that returns to the same list, same queue/filter/search, same scroll position, with nothing decided or half-entered lost.
- **Severity:** Major (phone is the secondary surface, but on it the primary flows are one-way). **Tag:** quick-fix.

### F11. Accounts: a farm-owner grant cannot be undone
- **Surface:** Accounts — Farm owner (`AccountsView.tsx:117–127`).
- **User goal:** Fix a mistaken grant, or move farm ownership when a seller changes hands.
- **Current behavior:** Once an account is a farm owner, the detail shows "Owner of X." and no control of any kind. The backend already supports revocation (`farm_revoke`, `internal-admin-routes.ts:697–700`); the UI never calls it. A wrong grant is permanent from inside admin — the only fix is outside the tool the admin was given.
- **Correct behavior:** A farm owner's record offers a revoke action with the same consequence-naming confirm pattern the other destructive actions use; after revoking, the grant form returns.
- **Severity:** Major. **Tag:** quick-fix.

---

## Minor

### F12. Sheets don't manage focus completely
- **Surface:** `Sheet.tsx` (every sheet: reasons, edit, classify, danger confirms, role, alias).
- **Current behavior:** Esc and dimmer-click close, and focus moves into the sheet (`Sheet.tsx:11–19`) — good bones. But focus is not trapped (Tab walks into the dimmed page behind), focus is not returned to the button that opened the sheet on close, and the initial focus lands on the × close button (first focusable in the panel) rather than the task's first field — danger sheets excepted, which deliberately focus Cancel. A keyboard or screen-reader user can lose their place on every sheet, several times a session.
- **Correct behavior:** Focus stays inside the open sheet, starts on the first field (or Cancel for danger confirms, as today), and returns to the invoking control on close.
- **Severity:** Minor (WCAG 2.2 AA floor risk on focus order/visibility keeps it from being cosmetic). **Tag:** quick-fix.

### F13. Varieties: a manually added alias cannot be removed
- **Surface:** Varieties — Other names (`VarietiesView.tsx:138–167`).
- **Current behavior:** Admins can add an alias but no alias of any kind shows a remove control. Decision-created aliases are intentionally control-free (noted in the view as RA-1), but a typo'd hand-added alias also lives in search forever. The backend supports removal (`alias_remove`, `internal-admin-routes.ts:640–644`).
- **Correct behavior:** Hand-added aliases carry a remove action; decision-created aliases stay control-free per RA-1.
- **Severity:** Minor. **Tag:** quick-fix.

### F14. Duplicate decision: controls stay live while a decision is submitting
- **Surface:** Review — Duplicate pane (`DecideForms.tsx:202–282`).
- **Current behavior:** While a duplicate decision posts, only its own submit button disables. The "It's a duplicate / Not a duplicate" toggles and Skip stay enabled, so the choice can be flipped mid-submit; the confirm buttons also show no busy label, unlike every other form in the admin ("Working…", "Saving…", "Retiring…"). Low harm — the posted action is the one captured at submit — but the surface can show one choice's panel while another action lands.
- **Correct behavior:** While any decision in the pane is in flight, the pane's other decision controls disable, and the submitting button shows its busy label.
- **Severity:** Minor. **Tag:** quick-fix.

### F15. Reports: the "fix it in Sellers" instruction has no link
- **Surface:** Review — Report pane, free-form corrections (`ReviewView.tsx:520`).
- **Current behavior:** For a free-form seller correction, the pane tells the admin "To apply this correction, edit the seller from their record in Sellers" — and stops. The seller's name is on the same pane (with a link to their *public* page) but nothing links to their admin record, so the user must navigate to Sellers and search by hand, carrying the correction's content in memory.
- **Correct behavior:** The instruction links directly to that seller's admin record; the report stays open in Review for the dismiss/confirm step afterward.
- **Severity:** Minor. **Tag:** quick-fix.

### F16. Phone tab bar shows no current location inside More sections
- **Surface:** AdminShell phone tabs (`AdminShell.tsx:66–95`).
- **Current behavior:** The tab bar holds Home, Review, Sellers, Stats, More. Inside Listings, Varieties, or Accounts (reached via More), no tab is marked current — not even More, which is where the user "is". Orientation is lost exactly on the sections the tab bar hides.
- **Correct behavior:** While in a More-held section, the More tab carries the current state.
- **Severity:** Minor. **Tag:** quick-fix.

### F17. Sign-in code page degrades ungracefully without an email; resend has no busy state
- **Surface:** Sign-in code (`app/pages/admin/sign-in-code/+Page.tsx`).
- **Current behavior:** Arriving at the code step directly (bookmark, back button after expiry) renders "We sent a 6-digit code to **.**" with an empty hidden email and a Verify form that cannot succeed; the only honest path is the "Use a different email" link. Separately, "Send a new code" is the one submit in the sign-in flow with no busy state, so a double-tap double-submits (the server's resend limits answer with the correct plain-language message, which is why this stays Minor).
- **Correct behavior:** With no email carried in, the code step says no code is in flight and routes the user to step 1 as its primary action. The resend button busies like every other submit.
- **Severity:** Minor. **Tag:** quick-fix.

### F18. Sellers: designed list filters (badge / state / sort) have no controls
- **Surface:** Sellers list.
- **Current behavior:** The list read accepts badge, state, and sort parameters (`v2/lib/admin/sellers.ts:56`); the UI offers search only. At 83 sellers, search plus scanning covers today's need, so this is recorded as a gap, not a pain point — it becomes Major the day the seller count or triage load grows.
- **Correct behavior:** When triage needs it: small-farm/state filters and a sort control over the existing parameters.
- **Severity:** Minor. **Tag:** bigger-move (deliberately deferred).

### F19. Accounts detail never shows the join date it already fetches
- **Surface:** Accounts detail (`AccountsView.tsx:47–58,93–131`).
- **Current behavior:** The detail read returns `joinedAt`; the pane renders name, email, role, status, farm owner, and waitlists — never the join date, the one fact that answers "is this a new signup or an old account?" at a glance.
- **Correct behavior:** Show the join date in the detail header line with the other identity facts.
- **Severity:** Minor. **Tag:** quick-fix.

---

## What is sound — no work needed

- **Sign-in and code flow.** Plain-language errors for every failure (send failed, missing email, resend too soon / limit, code expired / dead / incorrect), tries-left counted down on wrong codes, expired-session and signed-out states stated in words, email preserved across errors, paste and password managers unimpeded (`autoComplete="email"` / `"one-time-code"`), only the submit button busies. The fail-loud relay behavior from PRs #98/#100/#103 is intact in the handlers. This surface is finished.
- **No-access screen.** Leaks nothing (no counts, no section names), explains the likely cause (wrong email for the role), and offers both recovery paths. The reviewer variant for Accounts is equally clean, and role-gated navigation follows the "act = absent" rule exactly (`auth.ts:103–105`) — reviewers never see Accounts anywhere, including More.
- **The form/sheet pattern as a whole.** Every action form in Sellers, Varieties, Listings, Accounts, and the decide family follows the same contract: errors render in place with entered values preserved, destructive actions name their consequence and count before confirming ("Their page and 14 listings will come off the public site."), granting Admin takes its extra confirm, an admin cannot change their own role, and a variety with live listings cannot be removed — the block is stated in words with the count instead of an error after the fact. This is the strongest pattern in the admin; F3 is about the missing success half of the same contract, not the forms themselves.
- **Sellers detail content.** Identity, classification, public-page link only when actually listed, internal notes correctly fenced ("never shown on the public site") and available to both roles, deactivated state bannered with its one-tap restore for admins. Nothing functionally missing here beyond F3/F8/F9/F10.
- **Statistics page structure.** Range and signal are URL state with honest captions, per-card error and no-data states are rendered (including the designed Visitors no-data line), rankings carry proper empty lines per signal, and fruitless searches get their own table. Its only gaps are the shared ones: F6 (widen control) and F9 (loading).
- **Error cards.** The `ErrorCard` pattern (what didn't load, the server's plain message, retry preserving the full URL including queue and selection) is correct everywhere it is used; the gap is that loading (F9) and the review pane's non-error states (F1) don't meet the same standard.
- **Prices.** Verified across every surface and payload: no price field is read, rendered, or accepted anywhere in admin. The rule holds.
- **Targets and navigation mechanics.** Buttons, tabs (56px), and row links meet the 44px house minimum in the stylesheet; the rail/tab badge announces the review total to assistive tech (`aria-label="Review, N waiting"`); queue cards on home are whole-card links with counts and oldest-age. The shell's structure is sound — its findings are F10/F16, both about phone detail screens, not the shell itself.
- **More view.** Complete for its job: the three overflow sections, identity, role, sign-out. Nothing missing.

---

## States inventory

For each surface: **●** state exists and behaves · **○** state missing · **✗** state exists but wrong/misleading.

| Surface | Empty | Loading | Error | Success |
|---|---|---|---|---|
| Sign-in (email step) | n/a | ● busy label | ● in place, values kept | ● advances to code step |
| Sign-in (code step) | ✗ no-email arrival shows a phantom send (F17) | ● busy label (resend: ○, F17) | ● plain language + tries left | ● lands on `next` |
| Admin home | ● all-clear + empty lines, gated on a successful read | ✗ headings over empty sections (F9) | ● whole-read ErrorCard; ✗ snapshot failure masked (F2) | n/a |
| Review — queue list | ● pane carries the all-clear on iPad; ✗ phone list shows no all-clear | ○ blank region (F9) | ● ErrorCard | n/a |
| Review — decision pane | ✗ empty text used for no-selection and loading (F1) | ○ none — shows wrong text instead (F1) | ● ErrorCard when the read reports failure | ✗ status line never rendered (F3) |
| Review — Decided segment | ● rows render | ○ blank region (F9) | ● ErrorCard | ✗ decided items open nothing; counts false (F5) |
| Review — decide forms/sheets | n/a | ● busy labels (duplicates: ✗ partial, F14) | ● in place, values kept | ✗ silent reload, no sentence (F3) |
| Statistics | ● per-signal empty lines | ○ blank regions (F9) | ● per-region ErrorCard + per-card error | n/a |
| Sellers — list | ● count line + pane empty text | ○ blank region (F9) | ● ErrorCard | n/a |
| Sellers — detail | ● correct "select a seller" state | ○ pane blank while loading | ● pane ErrorCard | ✗ silent reload after actions (F3) |
| Varieties — list/detail/crops | ● correct empty + select states | ○ blank regions (F9) | ● ErrorCards | ✗ silent reload (F3) |
| Listings — list/detail | ● correct empty + select states | ○ blank regions (F9) | ● ErrorCards | ✗ silent reload (F3) |
| Accounts — list/detail | ● correct empty + select states | ○ blank regions (F9) | ● ErrorCards | ✗ silent reload (F3) |
| More | n/a | n/a (static) | n/a | n/a |
| No-access | n/a | n/a | ● it is the error state, done well | n/a |
| Sheets (shared) | n/a | ● busy labels | ● in place | ✗ focus not returned (F12) |

**Reading of the table:** error handling is the admin's strength — fail-loud everywhere, in plain language. The systematic holes are the other three columns: loading exists nowhere, action success is confirmed nowhere, and the review pane's empty state is doing three jobs and doing two of them wrong.
