# Seed Directory Admin — Full Audit + Polish Plan (2026-12-02)

**Commission:** Dustin (voice call, 2026-12-02) — the new seeds admin "looks a little wonky"; full audit, make it look really polished. No sign-off: the team decides and ships.
**Role split (Dustin's ruling):** Mina = functional audit ONLY (no design). Elena = owner of all visual design. Thea (typography) and Iris (colour) review Elena's §4/§5. Quinn gates the build.
**Sources:** [MINA-FUNCTIONAL-AUDIT.md](MINA-FUNCTIONAL-AUDIT.md) (2 Critical, 9 Major, 8 Minor + states inventory) · [ELENA-DESIGN-TREATMENT.md](ELENA-DESIGN-TREATMENT.md) (visual audit A1–A8, treatment, designed states, quick/bigger split).
**Baseline that must not regress (live-proven 2026-12-02):** queue counts — home total 1,156 (= 1,155 review_items + 1 pending farm submission); duplicates 2; listings 1,149; reports 4; seller candidates 1. Sign-in relay + fail-loud (PRs #98/#100/#103). Prices never shown anywhere, admin included. WCAG 2.2 AA floor.

---

## Ranked findings (combined)

### Critical
1. **Review detail pane never loads** (Mina F1; live-confirmed twice). Clicking an item sets `&item=…`; the pane renders the queue's empty message forever — no item can be decided in the new admin. Mechanism = separate fix lane (in flight). Acceptance (Mina): the pane's three states — nothing selected / queue genuinely empty / item selected (loading → detail or error) — must never share one message. Design (Elena §3.1): four dresses that cannot be confused — geometry-matched skeleton (loading), centred prompt carrying the real queue count (no selection; never the words "nothing waiting"), danger-dress error that states "The queue is fine — N items are still waiting", and the empty state moved into the list pane with an all-clear card in the pane.
2. **Home phantom/vanishing sections** (Mina F2; live-confirmed). Post-sign-in landing showed a "Data" panel (17 sellers / 1,157 listings / 14 crops / 7,000 varieties) and "Decisions made so far" (4/4/0) matching nothing real (truth: 83 / 1,546 / 124 / 869; 164 resolved), then both vanished on later loads. Neither panel exists in current source — deployed surface and source disagree; fix lane verifies what is deployed. Functional requirement (Mina): one home read, truthful, stable across loads; no silently vanishing sections. Includes closing the in-source masking hole: a failed statistics snapshot is swallowed server-side (`.catch(() => null)`) and home renders the section heading over nothing; home snapshot cards must render the per-card error state Statistics already has. Design (Elena §3.2): Data becomes one catalog strip card ("The directory in numbers", number-over-label cells) that renders whole-or-skeleton-or-error — never partially, never absent; Decisions stays the Recent decisions panel with its count line bound to the same successful read as its rows.

### Major (functional — Mina)
3. **F3 — Confirmations built, never wired.** Decide/action handlers return redirect + status sentence + `after` advance cursor; no page container consumes them. Every action ends in a silent reload; already-decided/stale outcomes strand the user on a dead item's live controls. Fix: containers pass `status`; Review preselects the next waiting item; stale outcomes advance with their sentence.
4. **F4 — Review queues capped at the first 25** of up to 1,149; no Show more (backend window exists; pane hardcodes `show="25"`).
5. **F5 — Decided segment lies and dead-ends.** Inactive segment's chip shows a fabricated "(0)"; decided items open nothing; decided history (pages of 20) has no pagination. Counts + pagination = quick; read-only decided detail = bigger.
6. **F6 — Catalog lists capped at 50 rows** (Listings 1,546 / Varieties 869 / Accounts unreachable past 50); statistics rankings cap at 10 with no widen control (designed `?show=25` exists).
7. **F7 — Listings status chips designed, no UI** (All / Active / Sold out / Retired round-trip as `?chip=`; only a search box renders).
8. **F8 — Search/filter state invisible and unclearable.** Search boxes come back empty; seller/variety/crop filters apply silently; empty copy blames unseen "filters".
9. **F9 — No loading state anywhere.** Every container renders blank mid-read; home renders headings over empty sections. Elena's skeleton dresses (§3.1 + list skeletons) are the pattern.
10. **F10 — Phone detail panes are dead ends.** No back-to-list control in any of the five master–detail sections; the installed PWA has no browser back. Back control must restore list, filters, scroll.
11. **F11 — Accounts: farm-owner grant cannot be revoked** in the UI (backend `farm_revoke` exists).

### Major (visual — Elena)
12. **Near-miss inconsistency is the "wonky"** (A1–A3): nine ad-hoc spacing steps; six border radii (shared `.card` 18px vs admin 12px vs rows 8px); type scale with 15px/17px classes beside 16px body; `.admin-title` and `.admin-title-lg` are the identical style, and pane titles shout at page-title size (28px) — hierarchy inversion in master–detail.
13. **One measured WCAG failure** (A5): gold-ink `#86691f` on its tint `#f7edd3` = **4.44:1** (< 4.5 AA) — and gold is currently the dress for errors, warnings and alerts alike; the real danger token is used only as a button fill. Cure in §5: error always wears the danger family; two additive token proposals (below).
14. **Muddy value structure** (A4, A6, A7): cards separate from ground only by a 1.35:1 hairline + faint shadow; the detail pane has no container while the list pane is all containers; four different count dresses and three different "active" dresses across screens; hub queue cards bury their count (the page's key number) as a 15px prose line; status words in rows are plain text while "Small Farm" gets a badge.

### Minor (functional — Mina F12–F19, condensed)
Sheets don't trap/return focus (F12, AA risk) · hand-added variety alias can't be removed though backend supports it (F13) · duplicate-decision controls stay live mid-submit, no busy label (F14) · report pane's "fix it in Sellers" has no link to the seller's admin record (F15) · phone tab bar shows no current location inside More sections (F16) · code page degrades ungracefully with no email in hand; resend lacks a busy state (F17) · sellers list filters (badge/state/sort) designed, no controls — deferred by design (F18) · accounts detail never shows the join date it already fetches (F19).

### Sound — no work (verified by Mina)
Sign-in/code flow (plain-language errors, tries-left, fail-loud relay intact) · no-access screens · the form/sheet error-and-consequence pattern · sellers detail content · statistics page structure · ErrorCard pattern · role-gated navigation ("act = absent") · no-prices rule across every payload · shell structure and target sizes.

---

## Design decisions of record (Elena)

- **Tailwind Plus: port the patterns, not the framework, this pass.** The app has zero Tailwind and a tested JSON→CSS token pipeline; introducing Tailwind now creates two token sources of truth and puts preflight's blast radius on shared public-site primitives. Catalyst/Application UI patterns are mapped per surface (SidebarLayout→rail, divided lists→the five list panes, Dialog→Sheet, Stats anatomy→snapshot/catalog cards, segmented Tabs→Waiting/Decided, simple-card→sign-in, Badge→counts/status, description lists→detail panes, Table→statistics). Revisit trigger stated: SPA-programme Tailwind standardisation or the admin's next structural rebuild → adopt with `@theme inline` over the same tokens. (This sequences Dustin's 2026-12-01 "apply it afterwards" directive behind the token pipeline it must map onto; recorded openly per Elena's treatment §2.1.)
- **One system:** 4pt spacing rhythm (4/8/12/16/24/32); radius scale 8/12/999 with an admin-scoped `.card` override at 12px; one "current" dress (accent-tint + strong text + 3px left bar); one count-badge anatomy (waiting/neutral/absent-for-zero); one stat-card anatomy shared by Hub and Statistics.
- **Type (§4, for Thea):** Source Sans 3 only; page title 24/600 (pane 20/600) — Thea rules on Elena's accepted alternative (28/24/20); 15px/17px classes retired; tabular-nums universal on numerals; code field returns to Source Sans (was ui-monospace).
- **Colour (§5, for Iris):** state meanings get one dress each (error = danger family always; gold = caution only). **Two additive token proposals, flagged not made:** `--sys-color-danger-tint #fbeae7` (danger on it 7.66:1) and `--sys-color-accent-ink-strong #775c17` (5.41:1 on ink tint; cures the 4.44 failure without touching the load-bearing ink token). Focus-visible spec: 2px `--sys-color-focus` (7.68:1 on ground).

## Open reviews
- **Thea (§4) and Iris (§5) reviews were not obtained in this session** — the coordinator's subagent spawning failed structurally after Mina and Elena completed ("reservation owner is terminal"). Elena's §4/§5 stand as the design of record meanwhile; the two token additions in Build 1 are conditioned on Iris's review (or Hue's routing of it) before the bench implements them. Hue to route both reviews from the main session.

## Build sequencing (Phase 2)
- **Fix lane first / in parallel-safe scopes only.** The pane-mechanism + home-sections fix lane owns `app/pages/admin/review/+Page.tsx`, the home read, and ReviewView/HubView render branches. Polish builds must not collide with its PRs.
- **Build 1 — visual quick polish** (brief: `muse-tasks/admin-polish-build-1.md`): Elena §6 quick items 1–8 + the §3.1/§3.2 state CLASSES (item 9, CSS only). Scope deliberately excludes ReviewView/HubView structure (fix-lane territory) — covers admin.css system fixes, AdminShell, SignIn, Sheet, StatisticsView, Banner, MoreView, shared classes. Base = latest origin/main at build start; if the fix lane has merged, build on top of it.
- **Build 2 — functional wiring** (Mina quick-fixes): F3 status/advance consumption, F4 show-more, F5 counts + pagination, F6 list windows, F7 listings chips, F8 filter-state surfacing, F9 loading wiring (on Build 1's skeleton classes), F10 phone back controls, F11 farm revoke, F12 sheet focus trap/return, F13 alias remove, F14 duplicate busy state, F15 seller-record link, F16 More-tab current state, F17 code-page guards, F19 join date. F2's snapshot masking hole: verify closed by the fix lane; Build 2 is the backstop.
- **Build 3 — bigger visual moves** (Elena §6 bigger 1–3): divided-card list conversion + segmented-control component across the five sections; detail-pane container conversion; hub rebuild to stat anatomy incl. catalog strip (depends on the home read exposing truthful counts/states).
- **Deferred by design:** Tailwind adoption (trigger in §2.1), an icon language (directory-wide project only), F18 sellers filters (when triage load grows), F5's read-only decided detail (rides Build 3's pane work if not sooner).
- Every build: fresh bench dispatch, discriminating tests first, Quinn gate with real-render proof at iPad (1180×834) + phone (390) widths, merge, deploy `seeds-hues-app`, live verify against the baseline counts above, records the same day. Watchdog: `seeds-bench-watchdog` already covers this repo.
