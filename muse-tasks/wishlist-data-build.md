# Wishlist — data and API build (visitor lists, server side)

## REPAIR ROUND 2 — Quinn HOLD return (2026-12-03) — READ FIRST

This dispatch is a **repair round** continuing from PR #108 (branch `muse/46958304237`, head `7dbd2ef`). The workflow starts from that branch: **everything Quinn verified in PR #108 is the regression baseline — change only what this section names.** Quinn's gate verdict on PR #108 was **FAIL (HOLD)** on one Major defect (full record: `QUINN-GATE-wishlist-data-build.md` in the goal workspace; findings summarized here verbatim in substance).

**F-1 (Major, blocking) — the `(user_id, name_normalized)` unique index is missing, and rename is a non-atomic check-then-update.** DATA-RULINGS C-2 rules: "The unique index is the final arbiter under concurrency; the service translates a uniqueness violation into the §6.2 duplicate-name problem response, never a 500" — as amended by gate fix Q-5, rename's duplicate check excludes the list being renamed **at both the service-validation level and the unique-index arbiter level**. Quinn reproduced the defect at the gate: two concurrent renames of one account's lists to the same normalized name **both succeeded**, leaving two stored rows with `name_normalized = "same name"`. The same hole exists for a create racing a rename.

**Brief correction (the original build followed a wrong instruction in this file — now fixed in place below):** scope item 1 previously claimed C-1 dropped the name unique index. It did not: C-1 dropped `wishlist_items_list_idx (list_id, created_at)`, a different index. The name index was never dropped. Scope item 1 and the Governing-documents conflict line have been corrected in place; the migration file's header comment repeats the wrong claim and must be corrected too.

**The repair — exactly this:**

1. **Migration `v2/migrations/0020_wishlist.sql`:** add `CREATE UNIQUE INDEX wishlist_lists_user_name_uq ON wishlist_lists (user_id, name_normalized)`. Correct the header comment that repeats the brief's error. Migration number stays **0020** (0019 remains CSN-reserved; never renumber). Still author-only — never apply anything to production D1.
2. **Schema parity:** add the matching `uniqueIndex` (`wishlist_lists_user_name_uq` on `(user_id, name_normalized)`) in `v2/lib/db/schema.ts`.
3. **Violation translation:** rename — and create's classification path — must translate a uniqueness violation from the index into the §6.2 duplicate-name problem response (HTTP 409, code `duplicate_list_name`), **never a 500**. The existing sequential checks stay; the index is the arbiter when they race.
4. **Regression test at gate-probe strength, tests first:** record the new test(s) failing against the current PR #108 head before implementing (starting-red evidence in the run log / PR body). Required case: two concurrent renames of one account's lists to the same normalized name (case variants included) → exactly one success, one `duplicate_list_name` problem response, exactly one stored row with that normalized name. A create-racing-a-rename case at the same strength is also in scope if the construction allows it.
5. **F-2 (Minor, PR body hygiene):** the returned PR body must carry the starting-red evidence, branch-vs-merge-base verify counts, and a note naming the one changed pre-existing test (`v2/tests/unit/account-privacy.test.ts`, extended per C-8) and why.
6. `npm run verify` in `v2/` green in full on the returned tree. No test weakened, skipped, or deleted; nothing outside the wishlist name-uniqueness neighbourhood touched.

**Re-gate:** Quinn re-gates on return — confirmation-test of the F-1 fix (including re-running her concurrent-rename probe), regression check of the name/caps neighbourhood, then the normal merge path resumes.

## Provenance

- Commissioned by Dustin, 2026-12-02 (voice): resume the wishlist design, then build it. Standing rule the same day: **no sign-off at any checkpoint** — the team owns design/product/craft decisions; Quinn's verdict alone gates; Dustin's post-ship issues return as tweaks.
- Product model (settled by Dustin 2026-11-23, not re-litigable): visitors save varieties to **multiple named lists** (a fall list, a spring list); each list shows, per variety, its sellers and stock state at ordering time ("save now, find stock later"). Builds on the existing visitor accounts (sign-in at /account, email+phone, no password). SPA only — no code in the old Next.js tree beyond the shared v2 data/API layer the SPA already consumes.
- Design: `wishlist-design/` (Nadia SPEC, Priya DATA-RULINGS, Mina UI-DESIGN, Wren COPY C-1…C-22, Ada ADA-RULINGS, Elena ART-RULING, Iris COLOR-RULING). Design gate: **HOLD** (QA-GATE-design.md, 12 findings) → maker return round → delta re-gate **PASS WITH NOTES** (QA-GATE-design-regate.md). The re-gate's §6 carry list (B-1…B-9 as amended, incl. BB-1…BB-3) is binding on this build; this brief discharges its server-side half.
- Sequencing: this is run 1 of 2. Run 2 (`muse-tasks/wishlist-app-build.md`, the SPA surfaces) dispatches only after this run merges — the app's wishlist client consumes these seams. Watchdog coverage: seeds-bench-watchdog (confirmed before dispatch).

## Governing documents

- `wishlist-design/DATA-RULINGS.md` — Priya's rulings as amended by the gate return round (C-1…C-8, Q-D1 incl. rule 6, Q-D2 as amended) govern the data layer.
- `wishlist-design/SPEC.md` §§10.1–10.4 (schema sketch, the 8 seams, privacy guardrails), §7.5 (identity resolution), §6.2–6.3 (name validation + rename rules as amended), §8.5 (not-owner behavior).
- `wishlist-design/QA-GATE-design-regate.md` §6 items **B-2 and B-9** verbatim, plus the B-8 test items named under Acceptance.
- Where texts conflict: DATA-RULINGS + the re-gate carry list govern over SPEC's pre-gate sketch. (Correction, 2026-12-03: C-1 dropped `wishlist_items_list_idx (list_id, created_at)` — a different index. The `(user_id, name_normalized)` unique index in the sketch stands, per C-2; see the REPAIR ROUND 2 section at the top of this file.)

## Scope — build exactly this

1. **Migration `v2/migrations/0020_wishlist.sql`** (number DECIDED, do not re-derive): 0019 is reserved by the frozen CSN build (`muse-tasks/stock-check-build.md` claims it for `listing_stock_checks`); production `d1_migrations` tops at 0015 with 0016–0018 applied by direct execute — **this build authors the migration file only and never applies anything to production D1.** Hand-authored pattern per the existing files in `v2/migrations/` (the drizzle journal ends at 0010; do not run `db:generate` for this). Tables `wishlist_lists` + `wishlist_items` per Priya's corrected sketch: no-FK `variety_id` (migration-0008 precedent), unique `(list_id, variety_id)` on items, **unique index `wishlist_lists_user_name_uq` on `(user_id, name_normalized)`** (C-2: the index is the final arbiter under concurrency — corrected 2026-12-03; the earlier claim that C-1 dropped this index was a mis-citation, C-1 dropped `wishlist_items_list_idx`), no `ON DELETE CASCADE` anywhere, no sync/`updated_seq` columns (private tables, §10.3).
2. **Schema companion changes** (C-8): the two tables in `v2/lib/db/schema.ts`; both added to `PRIVATE_ACCOUNT_TABLES`; both present in `ACCOUNT_TABLE_EXPORTS` exactly as the existing `account-privacy.test.ts` equality assertion expects; account deletion (`deleteUserCascade`) removes the visitor's rows from both tables in the same operation that removes waiting-list entries.
3. **Wishlist service** (v2 data layer, beside the waitlist service it mirrors):
   - **One shared resolver** (Q-D2/C-5 as amended) governing THREE reads — lists read, detail read, membership read — and ALL writes: any incoming slug/id resolves through `merged_into_id` chains to its survivor **before** any stored row is matched. Display identity is the resolved, deduped identity (a list storing both a merged variety and its survivor counts and renders it once).
   - **Writes (C-5/C-6 as amended, Q-2):** add resolves first, then applies the (list, resolved variety) membership test; adding a merged variety whose survivor is already a member is an idempotent success no-op; the add-time snapshot (C-6) is always taken from the resolved survivor. Remove deletes **every** stored row in the list resolving to the target variety; `updated_at` bumps only on an actual delete (C-4). Membership resolves the same way (a stored merged row reads as membership of its survivor).
   - **Caps (Q-D1, atomic):** 50 lists per account, 500 items per list, enforced server-side by atomic conditional insert (single statement or an equivalently race-free construction — concurrent adds past the cap must not overshoot). Refusals are HTTP 409 problem responses with codes `list_limit_reached` / `list_item_limit_reached`. An idempotent add of an existing member at a full 500 still succeeds as a no-op (Q-D1 rule 4).
   - **Name rules:** 60-character limit; `name_normalized` computed in application code (Unicode lowercase — never SQL `lower()`, C-2); create/rename duplicate = a DIFFERENT list of the same account with the same normalized name → the §6.2 duplicate problem response (C-8). **Rename's check excludes the list being renamed** (Q-5): unchanged-name save and case-only rename succeed and store the name as typed.
   - **`ready_count` (Q-D2 as amended):** computed in the lists read (and present in the membership payload's list summaries where SPEC §10.2 requires counts) with the visible-listing predicate — a variety is ready iff it has ≥1 **visible** listing with status `in_stock` (preorder does NOT count; a status-only filter that ignores the visible predicate is a ruled defect). Batched shape: shared resolver + the `visibleListing` predicate, variety ids chunked at ≤50, a small constant number of statements (~4) regardless of list count — **no per-list queries, no N+1, no new `listings` index.**
   - **Membership payload (Q-10):** ordered `updated_at DESC, id DESC`, per-list `item_count` the C-5 deduped count — picker, index card, and account row can never disagree.
4. **The 8 API seams** of SPEC §10.2, in the existing account write router (`v2/lib/api/account-routes.ts`, literal-segment precedent of `waitlist/join`): `GET /account/lists`, `POST /account/lists`, `POST /account/lists/rename`, `POST /account/lists/delete`, `GET /account/lists/detail?list={id}`, `POST /account/lists/items/add`, `POST /account/lists/items/remove`, `GET /account/lists/membership?variety={slug}`. The §10.2 contracts are normative (shapes, idempotency, problem responses); literal spelling folds to the router's conventions. Specifically:
   - The detail payload carries, per item, the resolved variety summary in the existing shape, its published listings as the one public listing shape (`ApiPublicListing`, in-stock first), waiting-list membership for zero-listing varieties, the terminal flag + snapshot name for unresolvable varieties, **and every item's stored `variety_id` and item `id`** (Q-2).
   - Remove's `variety` field accepts a slug, a stored `variety_id`, or an item `id`, with **BB-1's disambiguation rule**: a numeric value is matched as a stored `variety_id` scoped to the list first; the item `id` is accepted only when no row in that list carries it as a `variety_id`. No matching row → success no-op.
   - Not-the-visitor's list (detail/delete/rename/items) → the §8.5-equivalent problem response: same shape as not-found, no name/count/existence leak. Unknown variety on add → problem response. Signed-out membership → the existing `{ signed_in: false }` shape, not an error.
   - `/account` return-intent handling (§10.2 as amended by Q-8) is an APP concern — do NOT build it in this run; run 2 owns it.

## Acceptance — tests first, discriminating

Write the acceptance tests FIRST and record them failing against the unbuilt base (in the run log / PR body) before implementing; a suite written alongside the build that never went red proves nothing. The repo gate (`npm run verify` in `v2/`, which chains the app verify) must pass in full. Required coverage, at the strength named:

- **Resolver/writes:** merged add stores the survivor; merged add with survivor already a member = no-op success; remove of a merged group deletes the stored merged row; deduped case (both rows stored) — one remove deletes BOTH rows; membership reads a stored merged row as survivor membership; terminal remove by stored `variety_id` deletes exactly that row; terminal remove by item `id` deletes exactly that row; **BB-1 collision case** — a numeric value that is one row's `variety_id` and another row's item `id` in the same list resolves as the `variety_id` (WL-7's terminal assertion: the intended row, and only that row, is gone).
- **Caps (WL-15, data half):** the 51st list and the 501st item refuse 409 with the distinct codes; idempotent add of an existing member at exactly 500 succeeds; concurrent adds racing past the cap do not overshoot (atomic enforcement, tested with parallel calls against the test D1).
- **Rename (WL-8, data half):** unchanged-name save succeeds; case-only rename succeeds and stores as typed; rename onto a DIFFERENT list's name (incl. case-variant) refuses with the duplicate problem response.
- **`ready_count`:** fixture with visible in-stock / visible preorder-only / visible sold-out / non-visible in-stock listings — only the first counts; two lists sharing varieties agree with the detail read's own count; the batched shape holds (assert the statement count does not grow with list count, per Q-D2's mandated shape).
- **Privacy (WL-11, data half):** the `account-privacy` guardrail family extended — both tables in `PRIVATE_ACCOUNT_TABLES`, absent from the sync snapshot, sync changes, and every public API response; `ACCOUNT_TABLE_EXPORTS` equality still exact; account deletion removes the fixture account's lists + items and nothing else's.
- **Seam contracts:** signed-out membership returns `{ signed_in: false }`; another account's list id on detail/delete returns the no-leak problem response; add of an unknown variety returns a problem response; add/remove no-matching-row cases return success no-ops; lists read orders `updated_at DESC, id DESC` with deduped counts after a merge fixture.
- No test weakened, skipped, or deleted to reach green; changed tests only where behavior legitimately changed, and say so in the PR body.

## Out of scope — do not touch

- Anything under `app/` (run 2's tree). CSN / stock-check anything (its 0019 reservation is why this migration is 0020). `ListingRow`, `VarietyCard` (not in this tree's layer anyway). The waitlist seams' behavior (reuse their patterns; change nothing they do). Prices: no price field is stored, accepted, or returned anywhere in this build. Workflow files (`.github/workflows/`) — never in a bench tree. Applying migrations to any remote D1.

## Invariants and traps already paid for on this repo

- Finish every handler/function you reference; grep your own diff for every name it references before finishing. No placeholder stubs.
- The account router's patterns are literal segments; session handling mirrors the existing account seams (`sf_session`, same-origin write rules) exactly — do not invent a second auth path.
- `name_normalized` in app code with Unicode lowercase (C-2); SQL `lower()` is a ruled defect (it disagrees on non-ASCII names).
- The visible-listing predicate is the shipped `visibleListing` — reuse it; do not re-express it.

## Gate

Quinn build gate for this slice = test-proof review: the diff read against this brief, the starting-red record present, verify counts on branch vs merge-base, mutation spot-checks expected. Quinn's FULL usability gate (real-browser drive) runs after run 2 lands the surfaces. Merge is Hue's, after the gate; the migration is applied to production D1 at deploy time by the coordinator (direct-execute method, as 0016–0018 were), never by this run.

## PR body hygiene

Provenance (this brief), the workflow's generated Build accounting, verify counts (branch + merge-base), the starting-red evidence for the new tests, any test changed and why, and the Gate record section pre-templated for Quinn.
