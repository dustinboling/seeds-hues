# Quinn Gate — PR #113: API-key (Bearer) relay auth fix

**VERDICT: PASS WITH NOTES**

- Repo: dustinboling/seeds-hues · PR #113 · head `ee71407` · merge-base `7848d07` (the brief commit on origin/main)
- Brief: `muse-tasks/api-key-relay-auth-fix.md` (read on main)
- Gate worktree: `~/workspace/seeds-hues-apikey-gate-wt` (detached at PR head; nothing merged, no PR code edited — the starting-red source swap was restored and the tree verified clean afterwards)
- Evaluator structure: single evaluator (Quinn). Evidence axes kept separate below: severity / evidence / coverage / verdict.
- **Approval basis:** this gate's first attempt was stopped by an execution-risk notice and required Dustin's explicit approval to run git/npm in the repo. That approval is now on the record: Dustin answered **"Approve the gate run"** (tapped on the options card and stated in the Seed Directory chat, 2026-12-02 18:23 PT). This gate ran under that approval; the stop is answered here so no later reader mistakes the pause for a verdict.

## 1. Diff review against the brief — conforms exactly, no out-of-scope changes

Branch diff vs merge-base is exactly 2 files, +43/−3, matching the PR body's C1 accounting and the brief's expected shape. No v2 files, no workflow files, no admin page/UI files, no `postBackendJson` change.

- **`app/src/server/api-relay.ts` (+6/−1):** one allowlist entry — `"authorization"` added to `forwardHeaders`' allow set — plus the comment rewritten to name the reason: the Slice 7 `x-admin-key` entry is the test stub's contract, while the real v2 key-authenticated API (ingest + admin) reads ONLY `Authorization: Bearer <token>` in `v2/lib/api/write-route.ts` (`writeRouter`). `x-admin-key` is retained, as the brief requires. `forwardHeaders` itself is otherwise untouched: allowlist match on lowercased names, values forwarded verbatim.
- **Single drop point — grep-confirmed, as the brief's Outcome section demands.** `forwardHeaders` is the only request-header allowlist for backend-owned paths in the app server tree. Both relay entry points route through it: `app/server/worker-handler.ts` (3 `relayHttp` call sites) and `app/server/serve.ts` (3 call sites) import `relayHttp` from `app/src/server/api-relay.ts`, and `relayHttp` is the sole caller of `forwardHeaders`. The only other `authorization` readers in the tree are the revalidate handler's purpose-built path (`app/src/server/revalidate-handler.ts`, fed explicitly by both entry points) — it passes the header by construction and is not a filter. `app/src/server/headers.ts` is the response-header/CSP suite, unrelated. No second place needed the same fix.
- **Blast radius is exactly `relayHttp`.** `postBackendJson` (the brief's out-of-scope floor-form path) builds its own header set (Content-Type + optional Cookie / X-Forwarded-For) and does not call `forwardHeaders`, so the allowlist change cannot affect it.
- **Nothing weakened.** v2 is untouched and remains the only judge of credentials — a wrong or revoked key still fails v2's verify exactly as on og. Cookie forwarding (the PR #98/#100/#103 session path) is unchanged in the source and covered by the pre-existing test at full strength (§2, §3). Forwarding a client-supplied header to the fixed, configured backend origin restores og parity; it crosses no new trust boundary.

## 2. Test strength — the two briefed levels, nothing weakened

- **Helper level (new):** `forwardHeaders` forwards `authorization` verbatim — asserts the exact value `"Bearer <redacted>"` lands on the output object, alongside a content-type input.
- **Whole-path level (new):** `relayHttp` driven with a stubbed global `fetch` on `/api/v1/admin/review?limit=1` — asserts the backend saw the joined URL (origin + path + query), the `Authorization` header intact, and the 200 status passed through. This is the brief's required relay-level proof, not the helper assertion alone.
- **No existing assertion modified.** Full-diff audit of `app/tests/unit/api-relay.test.ts`: the only edits are the import line (extended with `afterEach`, `vi`, `relayHttp`) and pure additions (one test in the existing `forwardHeaders` describe, one new `relayHttp` describe). The pre-existing forwardHeaders test — forwards the browser context, drops hop-by-hop + origin — is byte-unchanged and passes at full strength in both the head run and the starting-red run (§3).
- Fidelity label: the relay evidence is unit-level (stubbed fetch at the `relayHttp` boundary). The high-fidelity confirmation for this change is the live key check against the deployed Worker — see Note 2.

## 3. Starting red — independently run by the gate

Gate worktree with the PR's test file in place and `app/src/server/api-relay.ts` temporarily restored to the merge-base (`7848d07`) version, `npx vitest run tests/unit/api-relay.test.ts`:

- **Result: 2 failed / 6 passed** — the failures are exactly the two new tests ("forwards authorization verbatim" — `out.authorization` undefined; "carries the Authorization header to the backend on /api/v1/* paths" — header absent at the stubbed backend). All six pre-existing tests pass on the base source, including the cookie/session forwardHeaders test.
- The PR source file was then restored and `git status` verified clean at the PR head — the gate tree was never left mutated. This independently corroborates the brief's unit-red claim (coordinator, on main `69da959`: `forwardHeaders` returns no `authorization` property).

## 4. Local verify — run on the PR tree by the gate

`npm ci` in `app/`, then `npm run verify` (lint → typecheck → vitest) on the PR head:

- **Exit 0 — 83 test files passed (83), 1,563 tests passed (1,563)**, including `tests/unit/api-relay.test.ts` 8/8. This exactly reproduces the fix coordinator's reported tally (83 / 1,563) and the workflow gate tally in the PR body.
- **CI on the PR branch** (both runs sat at the standing approval hold; the gate released them per SOP): Verify run 46988230242 — **SUCCESS** (the v2-chained verify, which includes the app suite via `verify:spa`). Lighthouse CI run 46988230281 — **SUCCESS** (cited for completeness; the change is server-only).

## 5. Notes (none blocking)

1. **PR-body accounting gap — process note, not a defect in the change.** At landing, the PR body cited only the workflow's gate tally and lacked the accounting the brief's Gate section requires (starting-red evidence for both new tests, both suites' final tallies, the header-allowlist grep confirmation). The gate supplies all of it in this record, and the same accounting is appended to the PR body's Gate record section before merge. The change itself needed nothing.
2. **Live confirmation is this carry-through's closing leg, executed post-deploy — not a passed item in this record.** The defect appeared in production, so its confirmation test runs in production, in the same run as this gate: after merge + deploy, the coordinator checks with the real keys (values never printed) — admin key `GET /api/v1/admin/review?limit=1` on the apex (was 401; expect 200), ingest key on the read-only `GET /api/v1/ingest/match-context?crop=snapdragon` on the apex (expect 200), a bogus key on the apex (expect 401), the admin key on og (expect 200, unchanged), and the signed-out `/api/internal/admin/me` posture (`{signed_in:false}`, no sign-in code burned). Results are recorded in `backlog-2026-11-21/PROGRAM.md` and `SEASON-FILTER-REPORT.md` with this gate's deploy version. Any failure there reopens this gate.
3. **Human-interaction pass:** not applicable as a browser flow — this change serves API clients (the scout/hunt tooling), not a person at a screen; no page, form, or control changed. The live key checks in Note 2 are the equivalent end-to-end exercise of the real path (client → apex Worker → relay → v2 verify → answer), and are named as the coverage they are.

## Coverage ledger

- **Population:** the 2-file PR diff; the brief's outcome contract (both key scopes authenticate through the apex; wrong/revoked keys still 401; session-cookie admin unregressed; public routes stay public); every header-filtering site in the app server tree; the new and pre-existing relay tests; the full app suite; the PR-branch CI Verify + Lighthouse runs.
- **Checked:** full diff line-by-line; `forwardHeaders` and `relayHttp` read in full at the PR head; both relay entry points' call sites; grep across `app/src/server` + `app/server` for `authorization` / `x-admin-key` / allowlists; `postBackendJson`'s header construction; test-file diff audit (additions only); independent starting-red (2 new fail / 6 pre-existing pass on base source); full app verify reproduced at the PR head (exit 0, 83 / 1,563); CI Verify + Lighthouse released and observed to SUCCESS.
- **Exclusions:** the v2 suite was not re-run locally by the gate (the diff touches no v2 file; the CI Verify run covers the v2 tree and passed); the live key checks are post-deploy by construction (Note 2) and are reported in the program records, not claimed here.
- **Residual risk:** a runtime-only divergence between the stubbed-fetch relay test and workerd's real fetch header handling on the deployed Worker — precisely the class the post-deploy live key checks exist to catch, and the reason they are a condition of closing this fix rather than a formality.
