# Wishlist — data rulings (Priya, catalog/data)

**Date:** 2026-12-02. **Input:** `wishlist-design/SPEC.md` §10 (schema §10.1, seams §10.2, guardrails §10.3, questions §10.4) and §7.2. **Ground truth:** `origin/main` via `git show` — `v2/lib/db/schema.ts`, `v2/migrations/0008_accounts_waitlists.sql`, `0016_waitlist_pending_joins.sql`, `0018_seller_shop_contact_locations.sql`, `v2/lib/api/account-routes.ts`, `v2/lib/repositories/catalog-read.ts` (`visibleListing` / `visibleSeller` / `activeVariety`), `v2/lib/repositories/waitlist.ts` (`visibleListingCounts`), `v2/lib/repositories/accounts.ts` (`deleteUserCascade`), `v2/tests/unit/account-privacy.test.ts`. These rulings are final for the design; the build brief quotes them verbatim.

---

## Q-D1 — Guardrail caps: CONFIRMED at 50 lists / 500 items, with enforcement rules

**Ruling: 50 lists per account, 500 items per list — Nadia's numbers stand.** Enforcement is normative as follows.

Reasoning, from the data side:

- **Headroom over the real job.** The spec's own model is tens of varieties per season list (§7.2) and a handful of lists per planner (Julie's fall + spring). 500 items is ≥10× a typical list; 50 lists is 25× Julie's case. No legitimate pattern in the spec approaches either number, so no real planner meets the cap — it is purely an abuse/storage bound, which is what a guardrail cap should be.
- **Storage bound.** The caps multiply to a hard worst case of 25,050 rows per account (50 lists + 50×500 items), each item a narrow row (three integers, a name snapshot, a timestamp) plus its share of the indexes in §3 below. That is a bounded, known quantity per account instead of an open-ended one.
- **Write cost is the real throttle.** There is no bulk-add seam in §10.2: every item arrives as an individual authenticated, same-origin API call. Filling the caps costs ~25,000 individual writes from a verified email+phone account. The caps exist so that even that grind terminates at a known bound; they are a backstop, not the front-line anti-abuse control.
- **Query cost.** The caps are what make Q-D2's bounded read possible: the lists read touches at most one account's 25,000 item rows in the absolute worst case (indexed, §2), and a single list's detail read at most 500 items. Typical accounts sit two orders of magnitude below that.

Enforcement rules (build-normative):

1. **Server-side only.** A client-side check is optional UX; the server check is the ruling. Caps are checked on exactly two seams: `POST /account/lists` (lists cap) and `POST /account/lists/items/add` (items cap). Rename, delete, and remove are never cap-checked.
2. **Response shape.** A cap refusal is `application/problem+json`, HTTP **409**, with a code that distinguishes the two caps so the UI maps both to the §10.4 limit line and nothing else: `list_limit_reached` for the lists cap, `list_item_limit_reached` for the items cap. (409 matches the house dialect for state conflicts — `email_taken` precedent.)
3. **No overshoot under concurrency.** The count check and the insert must be one atomic step — a single conditional-insert statement (`INSERT … SELECT … WHERE (SELECT COUNT(*) …) < cap`), or an equivalent construction with the same guarantee. A count read in a separate earlier query followed by an insert is **not** enforcement: concurrent toggles can race past it. The unique indexes in §3 are the backstop for duplicates, not for caps.
4. **Idempotent no-ops are exempt.** Adding a variety that is already a member of the list is a success no-op (§10.2) and must not trip the items cap even when the list holds 500 items — no new row is written, so no cap is consumed. The conditional insert must therefore distinguish "already a member" (success) from "cap reached" (409).
5. **What counts.** The lists cap counts the account's rows in `wishlist_lists`; the items cap counts **stored rows** in `wishlist_items` for that list. (The deduped/resolved identity used for display counts in Q-D2 is a read-model concept; write-time enforcement counts what is actually stored.)
6. **Code-to-line mapping — stated once, for all surfaces.** *Gate fix Q-9, 2026-12-02:* a cap-coded failure — HTTP 409 with code `list_limit_reached` or `list_item_limit_reached` — renders the COPY C-19 cap lines on every surface and every control that can produce it, picker toggles included, and **never** the generic try-again family (§8.4's "That change didn't save — … Try again." or its variants). The mapping is by error code, not by seam or surface; no control may fall back to the generic failure line for a cap-coded response.

---

## Q-D2 — `ready_count`: COMPUTE IT in the lists read. It stays on index cards and in the account section.

**Ruling: compute `ready_count` in `GET /account/lists`, in one batched read — never as a per-list query.** Nadia's drop-it fallback is **not** triggered. The cost objection assumed a listings join per list (an N+1); against the real schema the correct shape is a small constant number of indexed statements, bounded by Q-D1.

**The definition `ready_count` must implement** (this pins §7.2 + §10.2; anything looser overcounts):

- A variety is **ready** when it has ≥1 **visible** listing with `availability = 'in_stock'`. "Visible" is the codebase's existing predicate, not a plain status filter: `listings.status IN ('active','published')` (`VISIBLE_LISTING_STATUS`) AND `listings.deleted_at IS NULL` AND a **visible seller** (`sellers.status='active'`, `eligibility='approved'`, `listing_policy <> 'removed'`, `deleted_at IS NULL`) — i.e. `visibleListing` in `repositories/catalog-read.ts`, the same predicate `visibleListingCounts` in `repositories/waitlist.ts` already runs. A hand-rolled `status + availability` filter would count listings from removed, inactive, or unapproved sellers that no public surface shows. That is a defect.
- `preorder` never counts (§7.2: ready = §7.2 section 1 only).
- Counts are over the **resolved, deduped variety identity** defined in correction C-5 below — the same identity the detail read renders — so the index card's `ready_count` always equals the number of section-1 groups on that list's page at the same moment, and `item_count` equals the number of groups the detail read renders. Two divergent implementations of resolution or visibility are a defect; the lists read and the detail read share one resolver and one visibility predicate. *Gate fix Q-10, 2026-12-02:* the membership seam (§10.2) is a **third read** inside this same shared-resolver mandate — it is not a separate implementation. Its payload is ordered `updated_at DESC, id DESC` (the same order as the lists read, step 1 below) and its per-list `item_count` is the C-5 deduped count, so the picker, the index card, and the account row can never disagree about order or counts for the same account at the same moment.

**Mandated query shape** (the build may vary the code, not the shape):

1. One statement for the account's lists (via `wishlist_lists_user_idx`), ordered `updated_at DESC, id DESC` (the `id` tiebreak is required: ISO timestamps can tie, and card order must be deterministic).
2. One statement for all items of those lists (via the `wishlist_items` unique index's `list_id` prefix). No per-list item queries.
3. Resolve the distinct stored `variety_id`s to survivors in memory, following `merged_into_id` chains the way `resolveVarietyTarget` does (hop-bounded), fetching variety rows in chunks of **≤50 ids per statement** — the codebase's established D1 bound-parameter discipline (`publicListingRows`, `packetRows`). An id that resolves to no active, non-deleted variety is terminal (never ready).
4. One aggregate over the distinct resolved ids, chunked the same way: visible listings with `availability='in_stock'`, grouped by variety — the `visibleListingCounts` pattern with the availability condition added. `listings_variety_idx` already supports this; **no new index on `listings` is justified** (availability is filtered within a variety's handful of listings; do not touch the catalog tables' indexes for a private read).
5. Assemble per list in memory: `item_count` = distinct resolved identities (C-5); `ready_count` = those identities present in step 4's set; a list with no ready varieties reports **0, never null**.

Statement count: 2 + ⌈distinct varieties / 50⌉ chunk statements for steps 3–4 combined — for a typical account (a few lists, tens of varieties) that is ~4 statements total; at the Q-D1 ceiling it stays chunked and indexed rather than degrading into 50 per-list joins. This is a private, `no-store`, per-account read, not a public hot path. The cost is acceptable and the fallback is unnecessary.

---

## Schema review — §10.1 sketch: CONFIRMED WITH CORRECTIONS. The corrected sketch below is the build's normative input.

What the sketch got right, confirmed without change: two tables; `INTEGER PRIMARY KEY` ids (house style — no `AUTOINCREMENT`); ISO-8601 UTC `TEXT` timestamps; FK on `user_id` and on `list_id` but **no FK on `variety_id`** (the migration-0008 precedent is real and correctly cited — the catalog importer deletes and re-creates catalog rows with the same ids, and `waitlist_entries.variety_id` is a plain integer for exactly this reason; `wishlist_lists` is account data and is never re-created, so the `list_id` FK is safe — the asymmetry is deliberate); per-visitor name uniqueness via `(user_id, name_normalized)`; per-list item uniqueness via `(list_id, variety_id)` (the same variety in *different* lists stays legal, §3.5); the `variety_name` snapshot column; hard deletes, no soft-delete; no `updated_seq`/sync columns; both tables private.

Corrections (each is a change from the sketch as written):

- **C-1 — Drop `wishlist_items_list_idx (list_id, created_at)`.** Redundant: the unique index on `(list_id, variety_id)` already serves every per-list item scan and membership lookup through its `list_id` prefix, and no read in the spec orders items by `created_at` (the detail read orders by §7.2 section, then variety name). The `created_at` **column** stays; the index goes. Symmetrically, no `(variety_id)` index on items: no query asks "which lists hold variety X" globally — membership is always scoped through the account's own lists first.
- **C-2 — `name_normalized` is pinned:** the stored value is the trimmed name, **Unicode-lowercased in application code** (service layer), full stop. Not SQL `lower()` (ASCII-only in SQLite — `CAFÉ`/`café` must collide), and **not** `lib/names.ts` `normalizeName()`/`foldText()` (those strip accents and punctuation for catalog matching; under them "Fall!" and "Fall" would collide, which exceeds §6.2 — uniqueness is case-insensitive only, and internal whitespace is not collapsed: §6.2 trims the ends only). The unique index is the final arbiter under concurrency; the service translates a uniqueness violation into the §6.2 duplicate-name problem response, never a 500. *Gate fix Q-5, 2026-12-02:* on **rename**, the duplicate check — at both the service-validation level and the unique-index arbiter level — **excludes the list being renamed** (the check is for a colliding row with a *different* `id` for the same `user_id` + `name_normalized`). An unchanged-name save and a case-only rename (e.g. "fall" → "Fall") therefore succeed and update the stored `name` as typed; the index must not false-positive on the row itself. A collision with a *different* list still errors per C-8 (the §6.2 duplicate-name problem response). No `CHECK` on name length: the 1–60 rule (§6.2) is enforced in service validation — SQLite `length()` and JS string length count differently on non-BMP characters, and a DB check would create a second, divergent definition.
- **C-3 — Deletion is explicit service-layer work; no `ON DELETE CASCADE` anywhere.** The sketch's plain `REFERENCES` (default `NO ACTION`) matches every 0008 table and stays. Consequences the build must implement: (a) list deletion deletes that list's `wishlist_items` first, then the `wishlist_lists` row, in one atomic operation; (b) account deletion adds both tables to `deleteUserCascade` (`repositories/accounts.ts`) — items for the account's lists, then the lists — inside the same atomic batch, ordered before the `users` delete, alongside the existing waitlist deletes (§10.3's requirement, made concrete).
- **C-4 — `updated_at` bumps only on a real change.** Rename and an add/remove that actually inserts/deletes a row bump the parent list's `updated_at`. An idempotent no-op add (already a member) or no-op remove (not a member) must **not** bump it — otherwise retried toggles (§8.4) churn the picker's and index's most-recently-used ordering without anything having changed. At creation, `created_at = updated_at` (same value).
- **C-5 — Display-count identity (applies to §10.2 payloads).** An item's identity for counting is its **resolved variety id** when the stored id resolves (through any merge chain) to an active, non-deleted variety, and its **stored id** when it does not (terminal items, §7.5 — each is its own group). `item_count` counts distinct identities per list; `ready_count` counts distinct identities that are ready per Q-D2. This is what makes a list holding both a merged variety and its survivor count and render as one. No data cleanup or backfill follows from this: the stored duplicate rows stay, dedupe is read-side only, exactly as §7.5 rules. *Gate fix Q-2, 2026-12-02 — resolver scope extended to writes:* the C-5/C-6 resolver defined above for reads and counts governs **writes as well**. For the **add, remove, and membership** seams (§10.2), any incoming slug or id resolves through `merged_into_id` chains to its survivor **before** any stored row is matched — no seam matches on the raw incoming slug/id alone. **Add** resolves first, then applies the (list, resolved variety) membership test and the C-6 snapshot rule, so adding a merged variety is an idempotent no-op when its survivor is already a member. **Remove** deletes the stored row(s) in that list whose stored `variety_id` resolves to the target variety — including the case where both a merged variety and its survivor are stored as separate rows resolving to one group, where removing the group deletes all rows resolving to it — and bumps `updated_at` per C-4 only when a row was actually deleted. **Membership** resolves the same way before reporting membership, so a stored merged row reads as membership of its survivor. For **terminal** varieties (no slug, no active survivor), the list-detail payload carries whatever identifier that group's Remove needs — the stored `variety_id` or the `wishlist_items` item `id` — and the remove seam accepts that identifier and deletes by it; a terminal group is never rendered without a buildable removal path.
- **C-6 — Snapshot semantics.** `variety_name` is captured once, at add time, from the variety the add resolves to (a merged slug adds its survivor, and the snapshot is the survivor's current `variety_name`). It is a historical fact: never refreshed on variety rename or merge. It surfaces only in §7.5's terminal state; every resolvable group displays the live catalog name. *Gate fix Q-2, 2026-12-02:* this add-time resolution is the write-side application of the C-5 resolver (see C-5's Q-2 extension) — the snapshot is always taken from the resolved survivor, never from the merged-away variety the slug named.
- **C-7 — Migration sequencing flags.** (a) **Do not take 0019 by default:** the highest migration file on `origin/main` is `0018_seller_shop_contact_locations.sql`, but 0019 is spoken for by the frozen Check Stock Now design (SPEC §1.4) — if that reservation still stands at build time, wishlist takes **0020**. The build confirms the number at build time, as tasked; this flag is the ordering hazard it must check. (b) **Production `d1_migrations` reconciliation (normative warning):** production's `d1_migrations` table tops at **0015** — migrations 0016, 0017, and 0018 were applied to production D1 by direct `wrangler d1 execute --file`, **not** by `wrangler d1 migrations apply` (recorded in `SEASON-FILTER-REPORT.md` and `backlog-2026-11-21/PROGRAM.md` on `origin/main`). The build must **not** run `wrangler d1 migrations apply` against production without reconciling that table first; apply this migration the way 0016–0018 were applied (direct execute + verification), or reconcile first. (c) The drizzle journal (`v2/migrations/meta/_journal.json`) ends at 0010 on `origin/main` — 0011 onward are hand-authored files with `schema.ts` parity. Follow that pattern; do not rely on journal state.
- **C-8 — Companion changes are part of "schema" in this codebase** (the migration file alone is not build-ready): Drizzle definitions for both tables in `v2/lib/db/schema.ts`; both table names added to `PRIVATE_ACCOUNT_TABLES` there; both exports added to `ACCOUNT_TABLE_EXPORTS` in `v2/tests/unit/account-privacy.test.ts` (that test asserts the two lists are exactly equal — adding the tables without it fails the guardrail, correctly); the `deleteUserCascade` additions from C-3. No entry in the snapshot allowlist (it is explicit; absence is the default, and the privacy test asserts it).

### Corrected sketch (normative)

```sql
CREATE TABLE wishlist_lists (
  id              INTEGER PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id),
  name            TEXT NOT NULL,             -- as typed, trimmed (§6.2)
  name_normalized TEXT NOT NULL,             -- C-2: trimmed + Unicode-lowercased in application code
  created_at      TEXT NOT NULL,             -- = updated_at at creation (C-4)
  updated_at      TEXT NOT NULL              -- bumped on rename and on any item add/remove that changes a row (C-4)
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
  variety_name     TEXT NOT NULL,            -- C-6: snapshot at add time, never refreshed;
                                             -- for §7.5's terminal state
  created_at       TEXT NOT NULL
);
CREATE UNIQUE INDEX wishlist_items_list_variety_uq
  ON wishlist_items (list_id, variety_id);
-- C-1: no (list_id, created_at) index — redundant with the unique index's list_id prefix,
-- and no read orders items by created_at.
-- Deletion (C-3): no ON DELETE CASCADE; the service layer deletes items before their list,
-- and both tables inside deleteUserCascade before the users row.
```

Everything else in §10 stands as specced: §10.2's seams (with Q-D2's shape and C-5's count definitions governing `GET /account/lists` and the membership read per Q-10, and C-5/C-6's resolver governing the add/remove writes per Q-2), and §10.3's guardrails (with C-8 naming the exact test/list updates that make them enforceable).

*— Priya, catalog/data. Playbook: `specialist_catalog_data/SKILL.md` read in full. Dimensions weighted for these rulings: consistency (index/list-page counts must never contradict), uniqueness (per-visitor name, per-list membership), validity (normalization and caps enforced at entry, server-side). No code was written or changed; this file is the deliverable and is intentionally uncommitted — the coordinator handles records.*
