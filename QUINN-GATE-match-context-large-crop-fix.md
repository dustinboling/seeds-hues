# Quinn Gate — PR #115: match-context 500s on crops with more than 100 varieties

**VERDICT: PASS WITH NOTES**

- Repo: dustinboling/seeds-hues · PR #115 · head `7480155` · branch `muse/47023346306`
- Brief: `muse-tasks/match-context-large-crop-fix.md` (carried on the PR branch; read in full by the gate)
- Gate worktree: `~/workspace/gate115` (detached at PR head; the starting-red source swap and the gate harness were fully removed afterwards and the tree verified clean at the PR head before the local lint/typecheck runs)
- Evaluator structure: single evaluator (Quinn). Evidence axes kept separate below: severity / evidence / coverage / verdict.

## 1. Diff review against the brief — conforms exactly, no out-of-scope changes

Branch diff vs origin/main is exactly 2 files, +87/−1, all in `v2/`, matching the brief's expected shape and the PR body's accounting. No service-layer, route, schema, or migration changes; the other `inArray` sites in `ingest.ts` (job leases, variety lookups — bounded by their callers) are untouched, as the brief requires.

- **`v2/lib/repositories/ingest.ts` (+4/−1), `matchContextRows` only:** the aliases fetch no longer binds one SQL parameter per variety id. It now `innerJoin`s `variety_aliases` to `varieties` and filters on the crop's plant id + `status = 'active'` + `deleted_at IS NULL` — a constant 2 bound parameters regardless of crop size, so no query issued by `matchContextRows` can approach D1's 100-parameter cap. The filter is identical to the one that produces the varieties list itself, so the alias rows returned are exactly the aliases of the same variety set — no widening, no narrowing.
- **Response shape unchanged by construction:** the varieties query (ordering by variety name ascending included), the returned object shape, and the in-code grouping of alias rows per variety are byte-identical to the pre-fix code; only the alias rows' provenance changed (join instead of id list). The service layer that shapes `aliases` (`{name, normalized, kind}`, non-primary only) is untouched. Unknown crop → 404 and invalid slug → 400 live in the untouched service/route layers; auth behavior is untouched.
- **This is the mechanism fix, not a symptom patch:** the defect was the parameter count growing with crop size; the join removes the growth term entirely (the brief's preferred option over chunking the `inArray`).

## 2. Test strength — the briefed regression test, assertions at full strength

- **New file `v2/tests/integration/match-context-large-crop.test.ts` (+83):** builds its own 105-variety crop (primary + synonym alias per variety), asserts `matchContext` returns all 105 varieties ordered by name with the full identity payload, that every variety carries exactly its one synonym alias (exact `{name, normalized, kind}` equality), and spot-checks variety 42 end to end. Fixture inserts are chunked ≤5 variety rows / ≤20 alias rows per insert, so the fixture itself never trips the cap — the only statement that can throw the D1 error is the code under test.
- **No existing test modified.** The pre-existing zinnia match-context coverage in `tests/integration/ingest-admin.test.ts` is untouched and passes in the PR-branch CI Verify run (§4).

## 3. Starting red — independently run by the gate (with a disclosed environment accommodation)

The gate first attempted the PR's own test file against the pre-fix source on this VM. The box is heavily contended (three other gate suites running concurrently) and `/tmp` is a 512 MB tmpfs; the seeded fixture's catalog import is a single atomic D1 batch of thousands of statements, and the local workerd died inside it on every attempt (`UND_ERR_SOCKET` in `createTestD1 → importCatalog → D1 batch`, test skipped, 3 attempts). The PR file's own 120 s fixture hook also cannot cover this box's miniflare boot time. This is an environment limit, not a property of the change — the same file passes in CI (§4).

To obtain genuine local discrimination evidence anyway, the gate ran a **seedless harness**: a copy of the PR test with identical fixture shape and identical assertions, differing only in (a) `createTestD1({ seed: false })` — skips the catalog-import batch that kills local workerd; the seed is irrelevant to the parameter-cap mechanism — with the fixture inserting its own category/source rows instead of reading the seeded ones, and (b) the fixture hook timeout raised to 900 s for box speed. Harness file was gate-only scratch, deleted after the runs; the PR tree was never modified.

- **Red (pre-fix `ingest.ts` from origin/main + harness): FAIL** — `D1_ERROR: too many SQL variables at offset 420: SQLITE_ERROR`, thrown at `Module.matchContextRows lib/repositories/ingest.ts:206` via `Object.matchContext lib/services/ingest.ts:374`. This reproduces the brief's red proof exactly (same error text, same frames).
- **Green (PR head source + harness): PASS** — 1/1, all 105 varieties returned, each with exactly its one synonym alias.
- After the runs the harness was deleted, the PR source restored, and `git status` verified clean at the PR head.

## 4. Verify — local lint/typecheck green; full suite green in PR-branch CI

- **Local, run by the gate at the PR head:** `npm run lint` — exit 0; `npm run typecheck` (`tsc --noEmit`) — exit 0.
- **Full `npm run verify` in `v2/`** (lint + typecheck + vitest + the chained `verify:spa`): **PR-branch CI Verify run 47029350831 — SUCCESS** at head `7480155`, which is the tally the PR body cites (85 files / 1,577 tests). The bench workflow's own pre-PR gate also ran verify green before the PR was created (no PR is created when verification fails).
- **Local full-suite vitest was not completable on this VM** for the reason in §3: every seeded integration fixture imports the catalog through the one giant atomic batch, and local workerd dies inside it under the current contention. The gate does not claim a local full-suite run; the local evidence is the lint/typecheck pair plus the §3 discrimination runs, and the full-suite evidence is the CI run at the exact PR head.

## 5. Notes (none blocking)

1. **PR-body accounting gap — process note, not a defect in the change.** The PR body's Gate record section was blank at landing (no starting-red evidence recorded by the builder). The gate supplies the full accounting in this record, and the same accounting is appended to the PR body's Gate record section before merge.
2. **Live confirmation is this carry-through's closing leg, executed post-deploy — not a passed item in this record.** The defect appeared in production, so its confirmation runs in production in the same run as this gate: after merge + the og-only v2 deploy, the coordinator checks with the real ingest key (value never printed) — `GET /api/v1/ingest/match-context?crop=snapdragon` on og and on the apex (was 500 on both; expect 200), `crop=sweet-pea` (the other >100-variety crop; expect 200), zinnia plus a spread of other crops (expect 200), a bogus key (expect 401), and the public home (expect 200). Results are recorded in `backlog-2026-11-21/PROGRAM.md` and `SEASON-FILTER-REPORT.md` with the deploy version. Any failure there reopens this gate.
3. **Human-interaction pass:** not applicable as a browser flow — this route serves the scout/hunt tooling, not a person at a screen; no page, form, or control changed. The live key checks in Note 2 are the equivalent end-to-end exercise of the real path.

## Coverage ledger

- **Population:** the 2-file PR diff; the brief's outcome contract (complete context for a crop of any size, byte-shape unchanged, 404/400/auth unchanged, no parameter count growing with variety count); the new regression test; the full v2 suite via CI.
- **Checked:** full diff line-by-line; `matchContextRows` read in full at base and head; the join's filter compared against the varieties query's filter (identical); grep confirmation that the diff touches no other `inArray` site, no service/route/schema file; independent starting-red and head-green runs (§3); local lint + typecheck at the PR head (exit 0 both); PR-branch CI Verify run observed SUCCESS.
- **Exclusions:** a local full-suite vitest run (environment, §3/§4 — covered by the CI run at the exact head); the live production checks are post-deploy by construction (Note 2) and are reported in the program records, not claimed here.
- **Residual risk:** a runtime-only divergence between miniflare's D1 and production D1 on the join (e.g. parameter accounting) — precisely the class the post-deploy live checks exist to catch, and the reason they are a condition of closing this fix rather than a formality.
