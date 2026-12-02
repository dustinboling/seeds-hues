# Quinn Gate — PR #103: admin sign-in cookie relay fix

- **PR:** github.com/dustinboling/seeds-hues #103 — "Fix — the app server collapses the sign-in verify response's two Set-Cookie headers into one (admin sign-in broken)"
- **Branch / head:** `muse/46943232050` @ `5bceadb91256ac0859d1806635ab550fc47495fe` (single commit on `1bdba21`, the brief commit)
- **Brief:** `muse-tasks/admin-signin-cookie-relay-fix.md` (read in full at `1bdba21`)
- **Gate date:** 2026-12-02 · **Evaluator structure:** single evaluator (Quinn). This is a server-side header-relay fix with no visual/UX surface; no second rater commissioned.
- **Verdict: PASS WITH NOTES** — the fix is proven at the exact seam where the defect lived (see item 2/3). The notes are coverage boundaries and one evidence-precision point, not defects in the PR. No defects found.

Note on base: the task named origin/main @ `1bdba21`; main has since advanced three record/brief commits to `a88d834`. The PR's own parent is exactly `1bdba21`, so all diffs and the starting-red run below use `1bdba21` as the base tree — the tree the PR actually changes.

## 1. Local reproduction of `npm run verify` (app/) on the exact PR tree — PASS

Fresh detached worktree at `5bceadb` (`~/workspace/seeds-hues-gate-pr103-pr-wt`), `npm ci`, then `npm run verify`:

- **Exit 0. Test Files 81 passed (81); Tests 1,549 passed (1,549)** — lint + typecheck + full suite.
- This independently matches the workflow's in-run tally cited in the PR body (81 / 1,549). Evidence: directly observed (my own run).

(One earlier attempt at this run was killed by an external SIGTERM at ~198 s and its /tmp log was reaped; the run was repeated cleanly to completion with the log in the workspace. No test failure was involved.)

## 2. Starting-red proof (established by Quinn, not taken from the PR body) — PASS

On a fresh worktree at base `1bdba21`, I applied **only** the PR's test-side changes (`git checkout 5bceadb -- app/tests/unit/admin-cookie-jar.test.ts app/tests/stub/admin-server.ts app/tests/stub/api-server.ts`; no production code) and ran the jar test:

```
npx vitest run tests/unit/admin-cookie-jar.test.ts
→ Test Files 1 failed (1); Tests 2 failed (2)
```

- **Verify case — RED.** `AssertionError: expected [ Array(1) ] to have a length of 2 but got 1` at the `getSetCookie()` assertion: on base code the app response carries ONE collapsed Set-Cookie header — the production defect itself, observed directly.
- **Sign-out case — RED.** `AssertionError: expected +0 to be 1` at `jar.count("sf_admin_session")` after verify: the jar ends empty on base, so the case fails at its sign-in precondition.
  - Evidence-precision note (not a defect): because the sign-out case signs in through the same collapsed verify path, its base-tree failure surfaces one step earlier than the "Path=/ session survives sign-out" symptom the brief described. The root cause observed is identical (the collapse), and on the PR tree the case proceeds to assert both distinct clears and an empty jar at both paths. The test therefore still discriminates the defect class in both directions, but a future regression that broke *only* sign-out collapsing while verify worked would be caught at the clears assertions (`toHaveLength(2)`, both exact clears, jar count 0), not by this base run.
- **On the PR tree the same test passes: 2 passed (2)** (run separately before the full verify).

Conclusion: the new test would have caught the production break. This is the check PR #100's gate lacked.

## 3. Jar fidelity check — line-by-line read of `app/tests/unit/admin-cookie-jar.test.ts` — PASS

- **Real browser path:** both cases drive `handleWorkerRequest` (imported from `../../server/worker-handler`) — POST `/admin/sign-in/request`, POST `/admin/sign-in/verify`, GET `/admin`, POST `/admin/sign-in/sign-out`. No v2 handler and no stub function is invoked directly as the system under test; the stub (`startStubApi`) serves only as the backend behind the app server, as in production's shape.
- **Jar semantics (Rfc6265Jar, lines 47–92):** storage is keyed by (name, path) — `store()` filters on `c.name === name && c.path === path`; attributes are parsed in a loop with **last-wins** assignment for `path` and `max-age`; a `Max-Age` ≤ 0 entry is not stored and its (name, path) predecessor is removed first (deletion); `headerFor()` implements RFC 6265 §5.1.4 path-match. The `split(";")` use is full attribute parsing, **not** the `split(";")[0]` name=value shortcut the brief forbids — Path and Max-Age are exactly what the jar honors.
- **Distinct-header assertions:** verify response — `getSetCookie()` `toHaveLength(2)`, `toContain` the exact legacy clear string, and exactly one entry matching the exact session shape regex (`Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax`). Sign-out response — length 2 and both exact clear strings (Path=/ and Path=/admin). Post-conditions are behavioral: jar holds the session, presents it to `/admin` and to `/api/internal/admin/home`, GET `/admin` → 200; after sign-out the jar is empty at both paths and GET `/admin` → 303 to sign-in.

## 4. Diff review against the brief — PASS

Scope: 10 files, +297/−41, all inside `app/`. Production files are exactly the four briefed ones (`app/src/server/admin-handlers.ts`, `app/server/worker-handler.ts`, `app/server/serve.ts`, `app/src/server/admin-page.ts`); the rest are the briefed stub alignment (`app/tests/stub/admin-server.ts`, `app/tests/stub/api-server.ts` — `send` widened to `string | string[]`, Node `writeHead` emits array Set-Cookie as distinct headers) and tests.

- **Zero `v2/` changes** and **`app/src/server/api-relay.ts` untouched** (verified by path-filtered diff stat: empty).
- **Contract threading is complete:** `ServiceFetch` → `{ status, json, setCookies: string[] }`; `HandlerResult.setCookies?: string[]`; verify and sign-out forward the array verbatim. All three `ServiceFetch` implementations read `headers.getSetCookie()`. Emission: worker `respond()`/`edged()` appends each array item as its own header (read the code — array branch appends per item); serve.ts passes the array to Node `writeHead`, which emits distinct Set-Cookie headers per element. No other singular-`setCookie` consumer remains in `app/src`/`app/server` (the one remaining singular use is the stub's unrelated customer `/go` `seeOther` helper — single cookie by design, out of scope).
- **Grep proof:** `grep -rn 'headers.get("set-cookie")' app/src/server app/server` on the PR tree → **no matches**. (Remaining `get("set-cookie")` occurrences are in tests for the unrelated customer `sf_session` cookie and null-checks, outside the brief's grep scope.)
- **Adapted test files — each judged equal-or-stronger:**
  - `app/tests/build/slice7-admin.test.ts` — **Stronger.** Three sign-in assertions upgraded from joined-string `toContain` checks to per-entry `getSetCookie()` length-2 + exact legacy-clear + exact session-shape checks; its drive `Jar` upgraded from name-only `split(";")[0]` storage to path-keyed storage with last-wins attributes and per-(name,path) Max-Age=0 deletion; the RFC 6265 jar in the cookie-path describe got the same per-path deletion fix (previously any clear deleted the cookie at every path — a fidelity bug in the test itself).
  - `app/tests/unit/admin-stub.test.ts` — **Stronger.** Verify: length-2 + exact legacy clear + full session-shape regex (was three substring checks on the joined string). Sign-out: length-2 + both exact clear strings (was a single `toContain("Max-Age=0")`).
  - `app/tests/unit/worker.test.ts` — **Stronger.** Was `expect(setCookie).toContain("=")` — nearly vacuous. Now length-2 + exact legacy clear + session-shape regex, and the session token is extracted from the identified session entry rather than the joined string.

## 5. CI / Lighthouse judgment

`gh pr checks 103` → **no checks reported** on the branch: the platform created no pull_request Verify or Lighthouse runs for this PR (same as PR #97). **Judgment: a manual Lighthouse dispatch is unnecessary.** Rationale: the diff touches only the app server's admin sign-in/sign-out cookie relay and test/stub code — no public route, markup, asset, rendering, or payload changes — so Lighthouse's public-page measurements cannot be affected by this change. The missing Verify run is compensated by item 1 (full local reproduction, exit 0, tally matched). Recorded here rather than silently skipped, per the gate instruction.

## Usability / human-interaction pass (per Quinn playbook)

- **Flow taken:** "Sign in to the admin and reach /admin" (and the reverse, sign out), driven as a user of the app server through `handleWorkerRequest` with a browser-faithful RFC 6265 jar — the exact code path a browser's form post takes on the app origin, including the unhappy evidence (on base, the same drive reproduces the user's reported outcome: jar empty, /admin bounces to sign-in).
- **Boundary, stated not skipped:** no live-browser session was run — this gate agent has no browser control, the fix is not deployed, and production sign-in requires the owner's real code/D1. **Remainder owed after merge + deploy: one live sign-in → /admin → sign-out drive on the real site** (owner: coordinator, with Dustin's sign-in if needed). This is why the verdict is PASS WITH NOTES rather than a clean PASS: the server seam is proven red→green, the live end-to-end confirmation remains a post-deploy step, as it was for the diagnosis itself.
- No usability findings (severity 1–4 scale): no interface changed; the flow's observable behavior is the pre-#100 behavior restored.

## Coverage ledger

- **Population:** the brief's five gate items; the full app suite; every `ServiceFetch` implementation and both response conversions; all `set-cookie` reads in the server trees.
- **Checked:** verify tally reproduced locally (81/1,549, exit 0); starting red established by my own hand on base + test-side changes only (2 failed), green on PR tree (2 passed); jar test read line by line; full diff read file by file; grep proofs run; PR check status queried.
- **Exclusions:** production/live site (not deployed; no production data touched, per instruction); v2 internals (proven correct upstream, untouched, out of scope); serve.ts Node path exercised by the build suite within verify rather than by a separate manual drive.
- **Residual risk:** a defect class this coverage could still miss is a runtime-only divergence between the test environment's `Headers.getSetCookie()` behavior and the deployed Worker runtime's — mitigated by the fact that the same API is what production v2 and the api-relay already rely on, and closed fully only by the post-deploy live drive named above.

## Findings

- Defects: **none.**
- Notes: (1) post-deploy live sign-in/sign-out confirmation still owed (above); (2) sign-out starting-red surfaces at the sign-in precondition on base — evidence precision, item 2; (3) Lighthouse dispatch judged unnecessary — item 5.
