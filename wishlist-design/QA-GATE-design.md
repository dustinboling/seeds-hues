# QA gate — Seed Directory wishlist, DESIGN gate (Quinn, quality assurance)

**Seat:** Quinn, Quality Assurance (independent; no part of this set is my work). **Date:** 2026-12-02.
**Set under gate:** `SPEC.md` (Nadia), `UI-DESIGN.md` (Mina, incl. Nadia's appended rulings), `COPY.md` (Wren), `ADA-RULINGS.md` (Ada), `ART-RULING.md` (Elena), `DATA-RULINGS.md` (Priya), `COLOR-RULING.md` (Iris).
**Method:** full read of the set; every flow driven on paper, step by step, as the persona the spec names — Julie, a flower farmer planning a fall list and a spring list, saving weeks before ordering and returning to work the list at ordering time (cognitive walkthrough + heuristic pass, single evaluator — see Coverage Ledger); cross-document sweep for names, counts, routes, codes, and behaviors; ground-truth spot checks against `origin/main` via `git show` (the working tree sits on a stale branch).
**Axes, kept separate (house W2):** Severity = defect impact on the scale below. Evidence = directly observed in the documents / measured from `origin/main` / inferred from a paper drive — labeled per item. Coverage = ledger at the end. Verdict = this page's decision and its conditions. Nothing unfinished is priced as a defect; every finding below is a defect in the set as written.

---

## Verdict: **HOLD**

The design's core is sound — the coexistence contract is true to the shipped system (WL-1 passes), there is no Check Stock Now dependency (WL-14 passes), Elena's five art checks pass, Ada's floor is clean, Priya's data rulings and Iris's color ruling contradict nothing. The set is held on three Major findings, each a place where the documents as written will confuse, strand, or mislead Julie when built exactly as specified:

- **Q-1 (Major)** — Remove's Undo lives only in the heading block at the top of the list page; for any removal below the first screenful of a working list it is unseen and effectively unreachable, which silently cancels §3.6's "no confirmation because it is reversible in the moment" bargain.
- **Q-2 (Major)** — The remove seam's identity is underspecified for the two states §7.5 itself creates: a merged variety and a terminal variety may have no buildable removal path, stranding groups whose only promised action is Remove.
- **Q-3 (Major)** — SPEC §6.3 says rename updates "the document title"; SPEC §9 and Ada (d) forbid the list name in the document title. A builder reading §6.3 alone ships a privacy-class leak.

On HOLD the findings return to their owning makers automatically; the set re-gates on the fixes. No finding below requires rethinking the design — Q-1 is a placement fix, Q-2 a seam sentence, Q-3 a one-line text correction. The Minor and Trivial findings ride the same return round so the set that re-gates is self-consistent.

**Findings count: 12 — Major 3, Minor 7, Trivial 2.** (Usability severities also given on Nielsen's 0–4 scale where the finding is a usability defect; single-evaluator ratings, reasoning stated.)

---

## 1. The design-gate acceptance checks, run as written

### WL-1 (D) — Coexistence stated and kept: **PASS**

Evidence: directly observed in the set + measured against `origin/main`.

- Join gate = zero sellers, as SPEC §2 states: `VarietyView.tsx` on `origin/main` renders `WaitlistBlock` only inside the `v.listings.length === 0` branch; `WaitlistBlock.tsx` maps the join endpoint's `already_listed` outcome ("Good news — {variety} is already listed by a seller…"), and `v2/lib/api/account-routes.ts` carries that outcome for the join seam. SPEC §2's table and handoff match both.
- No surface in the set offers an alert the shipped system cannot send: the only alert-adjacent act anywhere is the §2/§7.3 handoff, which calls the existing authed `POST /api/v1/account/waitlist/join` seam in place, on zero-seller groups only. Sold-out / preorder-only groups get no join offer (§2, PB-4) — checked against every surface description in SPEC §§4–7, UI-DESIGN §§2–5, and COPY C-9/C-10. The wishlist itself sends nothing, ever, in every document.
- COPY's actual words survive contact with the contract: C-5 states the no-alerts distinction in the same breath as the organizer job and sits directly under Alerts' shipped intro, whose wording Wren quotes accurately (verified in `AccountPanel.tsx`). C-18 promises sellers shown at ordering time, no alert. C-13 enumerates "your waiting lists, your wishlists" as distinct items. No C-slot promises, implies, or names an alert for a wishlist. **The coexistence contract holds in the copy, not only in the spec.**
- One seam-level gap in the handoff's *outcome* mapping (not the contract) is finding Q-7.

### WL-14 (D) — No CSN dependency: **PASS**

Evidence: directly observed across the set.

- Every stock string the design uses is a string the shipped site already renders: the `AvailabilityBadge` labels on `origin/main` are exactly In stock / Sold out / Preorder / Shop closed / Unknown, with the day-granular "Checked {date}" / "Not yet checked" line from `ListingRow`. SPEC §7.3 reuses `ListingRow` whole; UI-DESIGN §12 item 15 forbids touching it.
- Nothing in SPEC §10's schema or seams, Priya's corrected sketch, or any ruling references CSN's tables, endpoint, freshness window, or relative-time formatting. No relative-time ladder appears in any C-slot.
- Priya's C-7 migration flag (0019 reserved by CSN; wishlist takes 0020 if the reservation stands) is a sequencing caution, not a dependency — the design builds identically under either number. Ground-truth note: the highest migration on `origin/main` is verified `0018_seller_shop_contact_locations.sql` (0019 was indeed never applied); the *reservation* itself I could not find stated in the CSN set on `origin/main` — Priya's conditional phrasing ("if that reservation still stands at build time… the build confirms") already covers this, and it is carried as build-brief note B-9, not a finding.

---

## 2. Elena's five art checks — results

Evidence grade for all five: design-stage — judged from the documents' specified geometry and dress (directly observed in UI-DESIGN/ART-RULING/ADA-RULINGS); there is no build to render yet, so checks 1 and 4 carry a mandatory rendered re-run at the build gate (already implied by ADA-11 and WL-5's rendered drives; the build brief must name them Elena 1 and Elena 4 explicitly).

1. **Squint discrimination at 390px — PASS (design).** Rail is 112×56px at phone (UI-DESIGN §5.3, inside Elena's 96–128px band), top-aligned, on paper ground, with the Fraunces 1.25rem `<h2>` as the header's text mass and Remove at the right. Adjacent groups with different crop plates differ in color mass/silhouette; the rail cannot out-shout the name (56px wide, no border weight beyond the 8px-radius frame, quieter than any listing card below). The known limit is honestly carried in the set: same-crop tier-2 groups share identical rails and are discriminated by name — Elena's own ruling assigns that job to the name, and the drive agrees it works, because Julie saved those varieties by name and scans by name.
2. **No crop / no shift — PASS.** `object-fit: contain`, whole plate, never `object-cover` (UI-DESIGN §5.3, §12 item 11); one fixed box per breakpoint across all tiers; the §6.2 skeleton's rail box is byte-identical in size to the loaded box. No layout shift path exists in the documents.
3. **Terminal-group image absence — PASS.** UI-DESIGN §5.4: no rail, no placeholder, no frame box on terminal groups; difference carried by missing rail + stepped-down name + C-17 text (three channels — Ada §1(e) concurs).
4. **320px rail-drop — PASS, as conditioned by Ada G1.** UI-DESIGN §5.3's squeeze rule drops the rail before the name truncates or Remove shrinks; Ada G1 hardens it to a rule: at 320 CSS px the rail does not render, full stop. The build follows Ada's wording where the two differ in firmness (carried as B-3).
5. **Empty-state art placement — PASS.** `empty-no-sellers` at the family's shipped 220px `.art-frame` presentation on the lists index only (UI-DESIGN §3.4); no art in the account compact form (§4.3), the picker zero-lists state (§2.6), or the empty-list state (§5.7) — all four placements match Elena Ruling 2 exactly, including her one-line extension to the empty list.

---

## 3. Ada's inherited failure — scoping confirmed, with one precision

**Confirmed: `.badge-unknown` at 4.44:1 is NOT a wishlist surface, and Ada's scoping stands.** Measured on `origin/main`: the badge component renders on the homepage (`app/pages/index/+Page.tsx`, unknown availability) and, in the same `.badge-unknown` dress, as the "Held" badge inside the **Alerts** section of `AccountPanel.tsx`. Neither is a wishlist surface; list-page groups reuse `ListingRow`, whose unknown state is the status *word* (accent-ink on surface, 5.09:1, passing), and the new "Your wishlists" section contains no badge at all.

Precision for the record, not a dispute: the Held instance sits on the same `/account` page, one section above where "Your wishlists" will be inserted, so Julie will see the failing pair on the page the wishlist joins. It remains a pre-existing shipped defect, not introduced or relied on by this design, and it does not block this gate. It is carried in the backlog list (N-2) with Ada's computed fix value (#83651F on the same tint = 4.68:1, Iris to confirm the hue step when the backlog item is taken).

Ada's nine binding conditions (§4 of her file) are all accepted without amendment and carried verbatim into the build-brief list in §8 below — with one exception of *reasoning*, not of rule: her C-a note that Undo "is one Shift+Tab / a short navigation away" does not survive the flow drive (see Q-1). Her focus-landing rules themselves stand.

Wren's four compromises, for my eye as requested: **(1) C-2 long-name wrap — accepted** (Ada G6 rules it floor-clean growth; the 60-character eyeball is added to WL-2 in §7). **(2) C-5 one long sentence — accepted**; in the account-panel drive it reads as one taught contrast against Alerts' intro, and the parallel opening does the work; splitting remains Wren's option, recorded in backlog N-3, not a finding. **(3) C-13 tongue-twister — accepted as deliberate**; collapsing the pair would be the defect. **(4) C-15 verbatim — accepted**; one honesty sentence, word-identical on both surfaces, is the right call. Her note 5 (shipped "Your lists are kept." meaning waiting lists) is agreed and backlogged (N-1).

Iris's COLOR-RULING: **confirmed, no contradiction anywhere in the set.** Mina §5.6, Ada §2.4 (all named pairs pass), and Wren's delete confirmation words all implement the same ruling — quiet `.btn-secondary` at rest, `.btn-primary` commit in the confirmation, `--sys-color-danger` nowhere on a public wishlist surface.

Priya's rulings spot-verified against `origin/main`: `visibleListingCounts` and the `visibleListing` predicate exist as she cites them in `v2/lib/repositories/waitlist.ts` / `catalog-read.ts`; `PRIVATE_ACCOUNT_TABLES` in `v2/lib/db/schema.ts` currently lists the account tables she extends; `account-privacy.test.ts` asserts `ACCOUNT_TABLE_EXPORTS` equality exactly as C-8 describes; production-migration history was not re-verified (it is a build-time operation, and C-7(b)'s warning is the correct posture regardless).

---

## 4. Flow drives — Julie, on paper, step by step

Persona and goals are Julie's as the spec states them: plan fall and spring lists while browsing (J-1/J-3), return weeks later and work a list top-down at ordering time (J-2), prune as plans change (J-4). Viewport of the drive: 390px phone first, per house standard. Each drive records what she sees, what she believes, and where the design breaks that belief.

### F-1 — Save while planning (signed in)

Julie is on a dahlia variety page. Under the answer sentence she finds **Save to a list** with a quiet line under it, "Not saved to a list yet" — she understands the act and the current state before tapping (walkthrough Q1–Q3: yes). Tap → the bottom sheet rises, heading "Save {variety}", focus on the heading, her lists most-recently-used first, each row a whole-row toggle reading "Add" or "Saved" with a check. She taps "Fall planting": the row flips to its pressed dress in the same frame, the hidden region speaks "{variety} saved in Fall planting." once, and she believes — correctly — that it is saved. She also taps "Spring beds" (F-4: the same variety now sits in both; nothing about Fall changed). Escape returns focus to the Save button; the line under it now reads "Saved in 2 lists." **Drive result: works.** Two in-session details are underspecified and become Q-6 (the rows' variety-count lines: after her tap, does "Fall planting · 12 varieties" become 13 in front of her, and does a list she creates from this picker show 1 variety — the one she just saved — or 0?).

### F-2 — Save signed out → sign-in → return

Signed out, the Save button is present in neutral dress; tapping it takes her to `/account` with the line "Sign in to save {variety} to a list." above the shipped forms — she knows why she is here. She enters email + phone, enters the 6-digit code, and lands back on the variety page with the picker already open; because this account is seconds old, she lands in the zero-lists state: teaching line, then the create field with focus in it. She names "Fall planting," taps Create list, and the variety is saved into it in the same act; focus moves to the new row's toggle, already pressed, and its name + state announce the completed act. **Drive result: works, and the first-save cost PB-1 accepted is paid exactly once, at the moment the name means something.** Two seams under the drive are thinner than the flow above them: the no-JS variant's landing contradicts itself between §3.3 step 6 and §10.2 (Q-8), and the save flag's round-trip encoding is left to the build where WL-3's own wording omits it (§7 amendment).

### F-3 — Create, rename, delete

Create from the lists index is the same form she met in the picker — label, field, "Create list" — learned once. Rename on the list page swaps the `<h1>` for the prefilled field in place; Save/Cancel beside it; a failed rename keeps her typing and says why beside the field. **Drive result: works**, except at the boundary she will plausibly hit in her second season: renaming "fall" to "Fall" (a capitalization fix), or tapping Save on an unchanged name — the set never says the duplicate check excludes the list being renamed (Q-5). Delete sits at the page foot, quiet, behind a confirmation that names the list, states what survives, and focuses Cancel first; confirming lands her on the index, focus on its `<h1>`, with ""Fall planting" deleted." spoken and shown. The dress is Iris's ruling and it reads correctly — a tidy-up act, not a hazard. **Works.**

### F-4 — One variety in several lists

Covered inside F-1: per-(list, variety) membership, no move operation, no cross-list coupling. Removing from Fall inside the picker leaves Spring untouched, and the summary count decrements. **Works.**

### F-5 — Remove a variety from a list, with Undo

Julie is pruning "Fall planting" at her kitchen table. The list has 14 varieties; with listing cards, the page is many screenfuls long. She scrolls to the ninth group and taps **Remove**. The group vanishes; focus lands on the tenth group's heading, as §3.6 rules; the counts at the top of the page update — off-screen, where she cannot see them. She immediately realizes that variety was her backup for the shady bed and wants it back. The design's promise is that removal needs no confirmation *because* "a status line with an Undo action remains." That status line is in the heading block, at the very top of the page, several screenfuls above her. Nothing where she is standing says Undo exists, says where it is, or offers it. The announcement twin she would have heard on a screen reader — "{varietyName} removed from Fall planting." — doesn't mention Undo either. Her practical recovery is to leave the list, open the variety page, and re-save it through the picker: the reversible act has become a five-step errand, and a less determined planner concludes removal is permanent and stops pruning freely — the exact behavior the no-confirmation ruling was designed to protect. **Drive result: FAILS at the point of use for any removal below the first screenful. → Q-1 (Major).** A second stranding waits in the same flow for merged and terminal groups (Q-2).

### F-6 — Open a list and order from it

Weeks later Julie opens "Fall planting" from the account section (Alerts first, then "Your wishlists" — the adjacency teaches the difference before she taps anything; C-5's sentence seals it). The list page: back line, her list's name, "14 varieties · 5 ready to order," the status region (empty, reserved), and the honesty line she already knows word-for-word from variety pages. She works down: ready varieties first, each group a plate rail + name + the same listing cards she knows, "Visit shop →" opening a new tab so the list — and her place in it — never moves. A zero-seller group offers "Join the waiting list"; one she joined months ago states "You're on the waiting list for {variety}." with a "Your alerts" door. **Drive result: works.** One learnability wrinkle: nothing on the page says the order is ready-first, so the first time a sold-out Aster sits below an in-stock Zinnia, the A–Z she expects appears broken and the variety reads as missing until she scrolls into the next invisible section (Q-4, Minor — §7.2 explicitly leaves this call to my drive, and my drive says the page needs the signal). One race in the handoff mis-states her state if it fires (Q-7).

### States sweep (§8), driven briefly

No-lists (index / account / picker): one state, three sizes, art only at the destination size — taught in one breath, create form inside the state. Empty list: heading, "0 varieties," two doors, Rename/Delete intact. Load failure: plain line + Retry in place, shell untouched. Not-found: "That list isn't here." + door to the index, leaking nothing. Offline cold: the private-routes line that pointedly does not borrow `/offline`'s cached-pages promise. Offline mid-session: loaded data stays, writes revert with the in-place failure, nothing queues — and no line anywhere suggests otherwise. Session expired mid-use: in-place transition to the signed-out frame with return intent — specified in §8.4 but absent from the WL series (amended, §7). **All states are designed; none is a fake floor. §8.7's no-JS reasoning is honest and I accept it as stated.**

---

## 5. Findings

Severity scale (house): Blocker / Critical / Major / Minor / Trivial. Nielsen ratings added for usability findings. Every finding names its owner and its re-gate criterion — the exact evidence the re-gate will check.

### Q-1 — Undo for a removal is placed where the remover cannot see or reach it
- **Severity:** Major (Nielsen 3 — frequency: every removal below the first screenful of any real list; impact: the recovery the design promises is undiscoverable at the point of need; persistence: recurs on every long list). **Evidence:** directly observed in the documents; impact inferred from the F-5 paper drive.
- **Where:** SPEC §3.6 + §7.1 item 6; UI-DESIGN §5.1 (status region reserved in the heading block); ADA-RULINGS C-a (the claim that Undo is "a short navigation away") and B3; COPY C-12 (removal twin).
- **Failure as Julie meets it:** see F-5. Removal's safety rests on in-the-moment reversibility (§3.6: "No confirmation: the act is reversible in the moment"), but the Undo control renders only in the heading block at the page top, the live announcement doesn't mention it, and focus lands on the next group's `<h2>` — from a middle group, reaching the status region by keyboard means tabbing backward through every earlier group's links, Remove buttons, and shop pills. Ada's C-a rationale ("one Shift+Tab / a short navigation away") is true only for the first group and, via the `<h1>` landing, the last.
- **Expected vs actual:** expected — the person who just removed a variety can see that Undo exists and reach it without leaving her place in the queue. Actual — for most positions in a list of realistic length, she can do neither.
- **Owner:** Nadia (placement ruling, §7.1) with Mina (composition); Ada to correct C-a's rationale; Wren if the announcement twin changes.
- **Re-gate criterion:** the set specifies an Undo affordance within reach of the act — e.g. status/Undo rendered at or anchored to the removed group's position, or an equivalent mechanism the makers defend — the C-12 removal twin states that Undo is available (and, if it is not adjacent, where), and the focus rule is re-stated for first/middle/last removals against the new placement. WL-9 is amended (§7) to drive a middle-group removal on a ≥10-group fixture at 390px and assert Undo is visible without scrolling to the page top, or reachable in ≤2 tab stops from the post-removal focus landing.

### Q-2 — Merged and terminal varieties have no specified removal path; groups can strand
- **Severity:** Major. **Evidence:** directly observed (the seam text) + state-transition analysis.
- **Where:** SPEC §7.5, §10.2 (`items/add` and `items/remove` take `{ list_id, variety }`, with "slug" pinned only on the add row, by the `waitlist/join` precedent); DATA-RULINGS C-5/C-6 (resolver defined for reads and counts; writes not covered).
- **Failure as Julie meets it:** a variety she saved is merged into a survivor, or removed from the catalog entirely. Its group renders — survivor dress, or terminal dress whose *only* action is Remove (§7.5). But the stored item points at the old `variety_id`; the terminal variety has no slug left to send; the merged variety's page slug resolves to a different stored id than the row she is removing. The set never states that add/remove/membership resolve through the merge chain, nor what identifier a terminal group's Remove sends. A builder implementing the seams literally — slug in, exact-row delete — ships groups that cannot be removed from the picker, from the list page, or at all: a state with no way out, on the page whose whole job is pruning.
- **Expected vs actual:** expected — every rendered group is removable through the seams as specified. Actual — removal is specified only for the happy identity case (stored id = current variety).
- **Owner:** Priya (seam identity + resolver scope for writes) with Nadia (§7.5/§10.2 text).
- **Re-gate criterion:** the set states, for add, remove, and membership: slugs/ids resolve through merge chains before any row is matched; remove deletes the stored row(s) resolving to the target variety; the detail payload carries whatever identifier a terminal group's Remove needs (stored `variety_id` or item id) and the remove seam accepts it. WL-7 is amended (§7) to drive picker toggle-off of a merged variety, list-page Remove of a merged group, and Remove of a terminal group, with counts re-checked after each.

### Q-3 — §6.3 puts the list name in the document title; §9 forbids it
- **Severity:** Major (privacy class; the fix is one line, the leak if built from §6.3 alone is a broken §9 promise — list name exposed to browser history and shoulder-surfing on a private surface). **Evidence:** directly observed contradiction.
- **Where:** SPEC §6.3 ("Saving updates the heading, the document title, and every count line in place") vs SPEC §9 ("List-page document titles use the generic surface name, **not** the visitor's list name") and ADA-RULINGS (d) (ruled: privacy call stands; "the build must not 'helpfully' restore the list name to the title").
- **Failure as Julie meets it:** none directly — the failure is a builder's coin-flip at the exact point the privacy class is load-bearing. The set's rule is that a builder reading only these files never has to guess; here two normative sentences guess opposite ways.
- **Owner:** Nadia (spec text correction).
- **Re-gate criterion:** §6.3 no longer claims a document-title update on rename (the generic title does not change when a list is renamed — that is the correct behavior, stated once). WL-11 already tests the title; §7 adds the rename-then-check-title case to it explicitly.

### Q-4 — The list page never signals its ready-first order; varieties read as missing
- **Severity:** Minor (Nielsen 2, borderline 3 — first ordering visit only; she recovers by scrolling, and per-group stock words explain each group once found; the confusion repeats for every returning planner's first order run). **Evidence:** inferred from the F-6 paper drive.
- **Where:** SPEC §7.2 (no visible section headings in v1; "headings are Mina/Wren's joint call if the page reads unclear in Quinn's drives" — this drive is that call, and it reads unclear at the section boundaries).
- **Failure as Julie meets it:** expecting one A–Z list, she looks for a variety alphabetically, doesn't find it in its letter's place (it sits in a later invisible section), and momentarily believes the list lost it — on the page §7.5 elsewhere refuses to lie by omission about exactly that fear.
- **Owner:** Mina/Wren jointly (per §7.2's own delegation); Ada if headings are chosen (heading outline in her §5 changes).
- **Re-gate criterion:** the set carries one ordering signal — visible section headings with Ada's outline updated, or a Wren line in the heading block stating the ready-first order — and the re-gate drive on the WL-5 mixed fixture confirms a first-time reader can predict where a sold-out variety sits before scrolling.

### Q-5 — Rename's duplicate rule doesn't exclude the list being renamed
- **Severity:** Minor. **Evidence:** directly observed omission; boundary case.
- **Where:** SPEC §6.2–§6.3 ("same validation"); DATA-RULINGS C-2 (unique index as arbiter).
- **Failure as Julie meets it:** she renames "fall" to "Fall" to fix capitalization, or opens Rename and taps Save unchanged, and is told "You already have a list named "fall"." — an error naming her own list as its obstacle, with no path forward except inventing a different name.
- **Owner:** Priya (service rule) with Nadia.
- **Re-gate criterion:** the set states rename's duplicate check excludes the list being renamed (unchanged save and case-only rename succeed; a collision with a *different* list still errors per C-8). WL-8 amended (§7).

### Q-6 — Picker row counts have no in-session update rule
- **Severity:** Minor. **Evidence:** directly observed omission across SPEC §6.1, UI-DESIGN §2.3–§2.4, DATA-RULINGS Q-D2/C-5.
- **Where:** the picker row carries a variety-count line (§6.1 contents), but no document states that toggling a variety updates that row's count (±1, reverting on failure), or what count a row created from the picker shows.
- **Failure as Julie meets it:** she adds a variety to "Fall planting · 12 varieties" and the row still says 12 while claiming "Saved" — or creates "Spring beds" from the picker and watches its row announce the save while reading "0 varieties." Two numbers on one row disagree, and she stops trusting both.
- **Owner:** Nadia/Mina (behavior + composition), Priya (count definition — the same deduped `item_count` as C-5).
- **Re-gate criterion:** the set states picker counts are live in-session: toggle updates the row's count in place (and reverts with the row on failure); a create-from-picker row is born showing 1 variety. WL-2 amended (§7).

### Q-7 — List-page join outcomes other than success are unmapped
- **Severity:** Minor (the main case is a race; frequency low, misstatement real). **Evidence:** directly observed — SPEC §2/§7.3 and COPY C-19 specify success and generic failure only; the shipped seam's outcome vocabulary (observed in `WaitlistBlock.tsx`) is wider.
- **Where:** SPEC §2 handoff; COPY C-19 join failure line.
- **Failure as Julie meets it:** between the list page loading and her tapping "Join the waiting list," a seller lists the variety. The seam answers `already_listed`. Mapped to the only join failure line the set gives her — "That join didn't go through — you're not on the waiting list yet. Try again." — she is told something false (she is not on it because it is now *buyable*, the good outcome) and invited to retry a tap that can never succeed, while the group in front of her still shows no listings. Held/pending-verification join outcomes for a signed-in visitor are likewise unspecified on this surface.
- **Owner:** Nadia (outcome mapping) with Wren (any new line).
- **Re-gate criterion:** the set maps each shipped join outcome on the list page: `already_listed` refreshes the group in place to its listings state (no failure line); held/pending states render a stated state, not silent success. WL-6 amended (§7).

### Q-8 — The no-JS return landing contradicts itself
- **Severity:** Minor. **Evidence:** directly observed contradiction.
- **Where:** SPEC §3.3 step 6 (no-JS: no save flag; "after sign-in the account page's own lists section is the landing") vs §10.2 (`/account` accepts `?return=`, validates it, and navigates on successful sign-in/create — with no no-JS exception stated).
- **Failure as the builder meets it:** the two sections instruct different landings for the same visitor. Either is defensible; the set must pick one, because WL-3 cannot test both.
- **Owner:** Nadia.
- **Re-gate criterion:** one landing is stated for the no-JS case and §10.2's return handling is scoped to match; WL-3 amended to include the no-JS drive (§7).

### Q-9 — At the items cap, a picker toggle maps to the wrong failure line
- **Severity:** Minor (frequency very low by Priya's own headroom analysis; the misstatement is total when it fires). **Evidence:** directly observed mapping gap — SPEC §10.4 + DATA-RULINGS Q-D1 rule 2 give the 409 code `list_item_limit_reached`; COPY C-19 writes the correct cap line; but SPEC §8.4's action-failure structure is the only behavior a toggle knows, and its line is "That change didn't save — the list is as it was. Try again."
- **Failure as Julie meets it:** (hypothetical power user at 500 varieties) every retry fails identically while the copy insists retrying is the remedy — heuristic 9, an error she cannot diagnose or recover from.
- **Owner:** Priya/Wren (code-to-line mapping, stated once for all surfaces).
- **Re-gate criterion:** the set states cap-coded failures on *any* control (picker toggle included) render the C-19 cap lines and never the try-again family. Covered at the build gate by new WL-15 (§7).

### Q-10 — Membership seam: order and resolver scope unstated
- **Severity:** Minor. **Evidence:** directly observed omission in SPEC §10.2's membership row; DATA-RULINGS Q-D2/C-5 mandate one shared resolver for "the lists read and the detail read" — membership is a third read and is not named.
- **Failure as the builder meets it:** the picker must list lists most-recently-used first (§6.1) with counts; the membership payload's ordering and whether its `item_count` is the deduped C-5 count or a stored-row count are both left to inference. Two reasonable builds disagree with the index card for the same account at the same moment — the exact cross-surface count contradiction Priya's mandate exists to prevent.
- **Owner:** Priya.
- **Re-gate criterion:** membership is named inside the shared-resolver mandate, and its payload is stated to be ordered `updated_at DESC, id DESC` with C-5 counts.

### Q-11 — Terminal groups' internal order is unspecified
- **Severity:** Trivial. **Evidence:** directly observed — SPEC §7.2 pins A–Z within sections 1–3; §7.5 places terminal groups after section 3 without an internal order.
- **Owner:** Nadia. **Re-gate criterion:** one clause (snapshot-name A–Z is the obvious ruling) in §7.5. Rides the return round; never blocks alone.

### Q-12 — Empty-list count wording differs between Mina's composition and Wren's table
- **Severity:** Trivial. **Evidence:** directly observed — UI-DESIGN §3.2 describes the index counts line as two segments with a ready segment; COPY C-14's table (which governs the words, and whose header claims the index card) rules n=0 renders the single segment "0 varieties."
- **Owner:** Mina (one clarifying clause in §3.2) — Wren's table already states the correct words.
- **Re-gate criterion:** §3.2 notes the n=0 single-segment exception. Rides the return round; never blocks alone.

---

## 6. Cross-check sweep — what agreed (so the re-gate needn't re-litigate it)

- **Names:** "Your wishlists" is used exactly where Wren's ruling puts it (C-4 heading + index title, C-3 generic, C-6 doors, C-20 link) and nowhere a single list is meant; every other surface speaks "list/lists." Routes `/account/lists` and `/account/lists/{listId}` are identical in SPEC §4.2, UI-DESIGN §§3/5, COPY, and ADA-RULINGS §5. No document invents a public route.
- **Counts:** 50 lists / 500 items — identical in SPEC §10.4 (recommendation), DATA-RULINGS Q-D1 (confirmed, 409 codes `list_limit_reached` / `list_item_limit_reached`), and COPY C-19 (the same codes, the same numbers in the lines). Name limit 60 characters — SPEC §6.2, COPY C-8, ADA G4/G6 all agree. `ready_count` definition (≥1 visible `in_stock` listing, preorder excluded, deduped resolved identity) is one definition across SPEC §7.2, DATA-RULINGS Q-D2/C-5, COPY C-14, and UI-DESIGN §§3.2/4.2/5.1 emphasis rules.
- **Behaviors:** picker = one component, two presentations, immediate toggles, no confirm (SPEC §6.1 = UI-DESIGN §2 = Nadia's appended rulings, which resolve Mina's §11 items 1–2 without residue: picker rows accepted as composed; the View slot stands and §6.1 is amended by that ruling — Wren's "View {list name}" and Ada's A5/(f) condition both build on the amended text, no document still treats §6.1 as exhaustive). Delete = quiet at rest, Cancel-focused confirmation, `.btn-primary` commit (SPEC §6.4 = UI-DESIGN §5.6 = COLOR-RULING = ADA §2.4). Focus landings, live-region mechanics, and heading order are Ada's B/C/(d) assignments, which supersede the two parenthetical designations in SPEC §7.1 and UI-DESIGN §1.3 — that supersession is explicit in Ada §4 item 1 and is binding, not a contradiction (carried as B-1).
- **Privacy class (§9/§10.3) — complete except Q-3:** no-store + robots + sitemap/`llms.txt` absence; no list data in public payloads, sync snapshot, or service-worker cache; `PRIVATE_ACCOUNT_TABLES` + `ACCOUNT_TABLE_EXPORTS` + snapshot absence asserted by the guardrail test family (C-8 names the exact files); account deletion removes both tables inside `deleteUserCascade` (C-3); another account's id renders the same not-found state with no name/count leak (§8.5, WL-11); generic document titles (§9, Ada (d)); aggregate-only demand instrumentation with no per-user surface. The one hole in the class was §6.3's sentence — Q-3.

---

## 7. The WL series — sufficiency judgment and amendments (binding on the build gate)

WL-1 and WL-14 ran at this gate (PASS, §1). **WL-13 is confirmed replaced by Ada's ADA-1…ADA-15**: I checked the replacement item by item against the draft — keyboard drives (ADA-1/2/4), screen-reader pass (ADA-5/7/8), DOM-measured targets including the conditioned View link at 52×44 (ADA-9), rendered contrast spot-verification (ADA-10), 320px + 200% + spacing overrides (ADA-11/12), forced-colors (ADA-13), reduced motion (ADA-14), color-vision simulation (ADA-15) — the replacement covers every element of the draft and adds what it missed. The build gate runs ADA-1…ADA-15, not WL-13.

The remaining checks are sufficient in scope but several are under-stated for the defects this gate found. Amendments (additions in the build gate's copy of the series; nothing is removed):

- **WL-2** — add: picker row counts update in place on toggle and revert on failure (per Q-6's fix); a list created from the picker shows its row at 1 variety; the 60-character-name C-2 case eyeballed at 390px (Wren compromise 1 — two-line growth, no overlap with About).
- **WL-3** — add: forged-return variants beyond a plain external URL (protocol-relative `//…`, encoded separators) fall back to plain `/account`; the no-JS signed-out drive lands where Q-8's fix states; the save flag's encoding is the build's, but the *outcome* (picker opens once, nothing auto-saved) is asserted for both sign-in and fresh creation.
- **WL-5** — add: count agreement at one moment across index card, account row, list-page summary, and rendered group count on the same fixture, including a merged-duplicate fixture (Priya C-5's equality, asserted, not assumed).
- **WL-6** — add (per Q-7's fix): the `already_listed` race (seller lists the variety between page load and join tap) refreshes the group to its listings state with no failure line; a held-state signed-in join renders its stated state.
- **WL-7** — extend (per Q-2's fix): picker toggle-off of a merged variety; list-page Remove of a merged group; Remove of a terminal group; counts and membership re-read after each.
- **WL-8** — add (per Q-5's fix): unchanged-name rename save succeeds; case-only rename succeeds; rename to *another* list's name (case-variant) still refuses inline with input preserved.
- **WL-9** — strengthen (per Q-1's fix): the fixture is a ≥10-group list; removals are driven at first, middle, and last positions at 390px; Undo must be visible without scrolling to the page top or reachable in ≤2 tab stops from the post-removal focus landing, per the placement the makers adopt.
- **WL-10** — add: session-expiry mid-use drive (a write answering 401 on the list page and in the picker) transitions in place per §8.4 with return intent preserved through re-sign-in.
- **WL-11** — add: rename a list, then assert the document title still contains no list name (Q-3's trap, tested at the moment it would fire); `/go/` demand logging from a list page records a generic page type only — no list id or name.
- **WL-12** — add: the summary line is silent (Ada B3) — the only announcement per removal is the status region's twin; picker-close re-announces nothing (cross-reference ADA-5's log).
- **WL-15 (new) — Caps at the seams:** both caps refuse with HTTP 409 and their distinct codes; the cap lines (never the try-again family) render on every control that can hit them, picker toggle included (Q-9); an idempotent add of an existing member at a full 500 succeeds as a no-op (Priya Q-D1 rule 4); concurrent adds past the cap do not overshoot (atomic enforcement, rule 3).
- **Elena 1 / Elena 4** — named explicitly as rendered re-runs at the build gate (§2 of this record).

---

## 8. Classified notes — what the build brief must carry

### Build-brief inputs (binding on the build; not findings — rulings and resolutions the build implements as written)

- **B-1 — Ada's nine conditions (ADA-RULINGS §4) verbatim**, in particular: B1–B4 announcement mechanics *replace* the live-region designations in SPEC §7.1 item 2 and UI-DESIGN §1.3 (visible summary lines are plain text; persistent hidden polite regions speak the C-12 twins; the list page's status region is its one announcer); A2's true focus trap (the shipped Sheet has none) with A6 scroll-padding; the View link filling its 52×44 slot; wrap-only names with `overflow-wrap: anywhere` (G3/G4); the forced-colors Highlight outline (i); rail `alt=""` on the list page at every tier (h); error text never on a tint ground (§2.5); skeletons with `aria-busy` + hidden loading text (h).
- **B-2 — Priya's corrected schema and rulings verbatim:** C-1…C-8 (index drop, Unicode-lowercase normalization in the service layer, explicit service-layer deletion with no `ON DELETE CASCADE`, `updated_at` bumps only on real change, C-5 deduped display identity, snapshot semantics, migration flags, companion changes in `schema.ts` / `PRIVATE_ACCOUNT_TABLES` / `ACCOUNT_TABLE_EXPORTS` / `deleteUserCascade`); Q-D1's atomic cap enforcement; Q-D2's batched `ready_count` shape (shared resolver + `visibleListing` predicate, chunked at ≤50 ids, no per-list queries, no new `listings` index).
- **B-3 — Elena's limits verbatim:** rail size bands as fixed by Mina (112×56 / 128×64 / 144×72), tier order, whole/`object-contain`, rail outside the `<h2>` link, terminal groups rail-less, Ada G1's hard 320px drop where it is firmer than Mina's squeeze wording.
- **B-4 — Iris's ruling verbatim:** no danger red on any public wishlist surface; delete dress exactly as UI-DESIGN §5.6.
- **B-5 — Nadia's appended rulings in UI-DESIGN:** picker rows as composed (§2.3 stands); the View slot stands and SPEC §6.1 is read as amended there.
- **B-6 — Wren's feature-name ruling:** "Your wishlists" on the two naming surfaces and their doors only; the generic noun "list/lists" everywhere else; no structure changes follow from the name.
- **B-7 — UI-DESIGN §12 ("values the build must not improvise") in full**, including untouched `VarietyCard` (WL-4), untouched `ListingRow`, and the static, animation-free skeletons.
- **B-8 — The amended WL series (§7 of this record)** replaces the draft series in the build brief, with ADA-1…ADA-15 standing in for WL-13.
- **B-9 — Migration number confirmed at build time** (Priya C-7): 0019 is CSN-reserved if the reservation stands — take 0020; production `d1_migrations` tops at 0015, so no `wrangler d1 migrations apply` against production without reconciliation (apply as 0016–0018 were applied, or reconcile first); drizzle journal ends at 0010 — follow the hand-authored pattern.

### Backlog (recorded, not blocking; no re-gate depends on these)

- **N-1 — Shipped-copy collision (owner: Wren/copy seat, whenever shipped account copy is next touched):** `AccountPanel.tsx`'s alert-preferences note "Your lists are kept." means *waiting* lists and will sit one panel from a "Your wishlists" heading. Wren's one-word fix — "Your waiting lists are kept." — is the right size.
- **N-2 — `.badge-unknown` 4.44:1 (owner: app backlog; Iris to confirm the hue step):** pre-existing shipped defect on the homepage badge and the Alerts "Held" badge — not a wishlist surface (§3 of this record). Ada's computed fix: accent-ink #83651F on the same tint = 4.68:1.
- **N-3 — C-5 sentence split (owner: Wren, her option):** the one-sentence intro is accepted as written; if comprehension feedback ever suggests splitting it, that is a copy-only edit that needs no design return.
- **N-4 — Accepted trade-off, recorded so it isn't re-litigated:** both lists routes share the generic document title "Your wishlists" (§9 privacy ruling), so two lists open in two tabs are indistinguishable by title; the `<h1>` in the body carries the name. Privacy wins by a decided call (SPEC §9, Ada (d)); not a defect.
- **N-5 — Shop-card save revisit (owner: Nadia/Mina jointly, on use data only):** SPEC §5.4 records itself as the ruling most likely to be revisited if growers are observed saving heavily while shopping a single seller. No action without that evidence.

---

## 9. Coverage ledger (house W2)

- **Population:** 7 design documents; SPEC flows F-1…F-6 plus create/rename/delete; states §8.1–§8.7; seams §10.2 (9 seams + return intent); copy slots C-1…C-21 plus Wren's companion lines; Ada floors (a)–(i) and her 9 conditions; Elena Rulings 1–2 and notes 1–8; Priya Q-D1/Q-D2 and C-1…C-8; acceptance series WL-1…WL-14.
- **Strata and structured sample:** every flow driven on paper as Julie at 390px (§4); every C-slot read against its SPEC section and its UI-DESIGN placement; every number, name, route, and code swept across all 7 documents (§6); both (D) checks run as written (§1); Elena's five checks run at design fidelity (§2); Ada's scoping question verified against the code (§3).
- **Random / adversarial additions:** merged-variety removal, terminal-variety removal, join `already_listed` race, case-only rename, unchanged rename, cap-state toggle, forged return variants, 60-character and unbroken names, two-tabs title check. Three of the twelve findings (Q-2, Q-5, Q-7) came from this addition, none from the happy paths — defects cluster at identity boundaries, as usual.
- **Ground-truth spot checks (`origin/main` via `git show`):** `WaitlistBlock` render gate + `already_listed` outcome; `VarietyView` listings branch; `ListingRow` (`<h3>` seller heading, aria-hidden dot + word + date, sr-only pill text); `AvailabilityBadge` labels and `.badge-unknown` render sites (homepage, `AccountPanel` Held); `AccountPanel` deletion sentence and "Your lists are kept." line; migrations list (0018 highest); `PRIVATE_ACCOUNT_TABLES` and `account-privacy.test.ts` structure; `visibleListing` / `visibleListingCounts` precedents.
- **Exclusions, with reasons:** no rendered/browser pass — this is a design gate and no build exists; all rendered checks are assigned to the build gate by name (§7, B-8). No live production data was touched. The CSN 0019 *reservation* (as opposed to its non-application) could not be verified in the CSN set on `origin/main`; Priya's conditional phrasing covers it (B-9).
- **Evaluator structure:** single evaluator (Quinn). No cold second rater was commissioned for this design gate; per the field's evaluator-effect findings, a single pass finds roughly a third to two-fifths of the problems present and single-evaluator severity ratings are the least reliable part of this record — the Major/Minor borderline calls (Q-4 especially) should be read with that flag attached.
- **Residual risk:** this coverage can still miss defects that only appear in rendered interaction (focus behavior in the real sheet implementation, live-region behavior in specific screen-reader/browser pairs, skeleton-to-content geometry in the real build) — those classes are exactly what ADA-1…ADA-15 and the amended WL series exist to catch at the build gate, and a design PASS at re-gate will not certify them.

---

## 10. Disposition

**Returns to makers (automatic, no sign-off):** Q-1 → Nadia + Mina (Ada: C-a rationale; Wren: twin wording if changed). Q-2 → Priya + Nadia. Q-3 → Nadia. Q-4 → Mina + Wren (Ada if headings). Q-5 → Priya + Nadia. Q-6 → Nadia + Mina + Priya. Q-7 → Nadia + Wren. Q-8 → Nadia. Q-9 → Priya + Wren. Q-10 → Priya. Q-11 → Nadia. Q-12 → Mina.
**Proceeds regardless:** nothing builds until the re-gate passes — the Majors are design-text fixes, expected to be a short round.
**Re-gate scope:** the corrected sections only, plus regression over §§6–7 of this record (a fix to the picker, the seams, or the list-page heading block re-opens its neighbors for checking).

*— Quinn, Quality Assurance. Playbook: `specialist_quality_assurance/SKILL.md` read in full. This file is the deliverable and is intentionally uncommitted — the coordinator handles records.*
