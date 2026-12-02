# Quinn Gate — Verify Build Harness Hardening — PR #104 (shared 480s build helper, app/tests only)

- **Verdict: PASS WITH NOTES** — no defects found; two trivial observations (N-1, N-2), neither blocking, no return conditions.
- **Object:** PR #104, head `28d2896` (`28d289627d9144d7f677e114263d4247da382eca`), branch `bench/build-harness-480s`, gated in a scratch worktree of the PR tree (main tree untouched; worktree removed after the gate). Brief: `muse-tasks/verify-build-harness-hardening.md` on main.
- **Defect under repair:** Verify run 46940779593 — `slice2-surface.test.ts`'s inline `execFileSync` build call killed at its 280s timeout during a production API redeploy window; the thrown error (`npm run build failed:\n<output>`) dropped the child's exit signal/status, making the failure undiagnosable from the log. The identical tree passed minutes later. Sporadic failure, harness diagnosability/budget class — not an app defect.

## 1. Diff audit — exactly the brief's scope, nothing else

- Files changed (`git diff origin/main...HEAD --name-only`): exactly four, all under `app/tests/**`:
  - `app/tests/build/run-build.ts` — new, 93 insertions
  - `app/tests/unit/run-build.test.ts` — new, 55 insertions
  - `app/tests/build/slice2-surface.test.ts` — 4 insertions / 16 deletions
  - `app/tests/build/pwa-build.test.ts` — 4 insertions / 20 deletions
  - Total: 156 insertions / 36 deletions. No `app/src/**`, `v2/**`, `.github/**`, API-client, or prerender file touched.
- `app/vitest.config.ts` is not in the diff; `fileParallelism: false` stands at line 11, identical on main and PR head.
- Both build tests converted: neither `slice2-surface.test.ts` nor `pwa-build.test.ts` retains any `execFileSync` (grep: none). The only `execFileSync` in `app/tests/**` is inside the new helper; remaining hits elsewhere are pre-existing comments about stub servers, untouched.
- Both callers invoke `runProductionBuild({ appRoot: APP_ROOT })` with no timeout override, so both run on the helper's default 480s budget. The helper preserves the old inline env semantics exactly: `{ ...process.env, NODE_ENV: "production", FORCE_COLOR: "0" }`, `stdio: "pipe"`, cwd = app root.

## 2. No existing assertion weakened, removed, or re-scoped

- Full diff read line by line. In `slice2-surface.test.ts` the only edits are: the `execFileSync` import replaced by the helper import, the inline build block replaced by the one-line helper call, and the `beforeAll` wrapper 290_000 → 500_000 (with an explanatory comment). In `pwa-build.test.ts`: same import/invocation swap and the test timeout 300_000 → 500_000. Nothing else.
- Assertion counts identical, base vs PR head: slice2 — 124 `expect(` occurrences and the same `it(` count on both trees; pwa — 3 `expect(` / 1 `it(` on both trees.
- No `.skip(`, `.todo(`, `xit(`, or `xdescribe(` added anywhere in the diff.

## 3. The helper does what the brief demands

- `BUILD_TIMEOUT_MS = 480_000` exported from `app/tests/build/run-build.ts`.
- `runCommandOrThrow` throws, on ANY failure, an error whose first line names how the child ended BEFORE the captured stdout/stderr: timeout kill (`timeout kill after <budget>ms budget (signal <signal>, elapsed <n>ms)`, keyed on `code === "ETIMEDOUT"`), or `killed by signal <signal> (elapsed <n>ms)`, or `exit status <n> (elapsed <n>ms)`, or a failed-to-start line carrying the underlying message. Captured output follows, stdout/stderr labelled.
- Both vitest wrappers (500s) clear the 480s budget, so the budget — not a wrapper — is what fires first, and its diagnosable error is what the log shows.

## 4. New unit tests — run by the gate, and proven to discriminate

`app/tests/unit/run-build.test.ts` (4 tests), run by me on the PR tree: **4 passed (4)**.

- Budget pin: `BUILD_TIMEOUT_MS` is 480_000. Zero-exit child: no throw. Timeout: a child sleeping 30s under a 100ms timeout throws a message matching /timeout/i, containing `SIGTERM`, and matching /elapsed \d+ms/. Exit-3: message contains `exit status 3`, both output markers, elapsed, and `exit status 3` appears at a lower index than the captured output (cause before output).
- **Discrimination proof A — against the old inline format.** The pre-PR pattern, read from `git show origin/main:app/tests/build/slice2-surface.test.ts`, was replicated verbatim and run against the same two child shapes. Timeout kill produced `npm run build failed:\npartial output...\n`; exit-3 produced `npm run build failed:\nmarker-out\n`. Scored against the new tests' assertions: /timeout/i false, SIGTERM false, /elapsed \d+ms/ false, `exit status 3` false. The new tests fail against the old code's error format on every cause assertion — they test the repair, not the harness around it.
- **Discrimination proof B — mutation.** With the cause stripped from the helper's throw in the scratch tree (`${label} failed:\n${output}`), the same test file went **2 failed / 2 passed** — exactly the timeout and exit-status tests failed; the budget pin and zero-exit tests still passed. Helper restored from the PR commit, tree verified clean, tests re-run 4/4 green.

## 5. Local runs on the PR tree (gate-executed)

- `npm run lint` in `app/` — exit 0, clean.
- `npm run typecheck` in `app/` (both `tsc --noEmit` and the service-worker tsconfig) — exit 0, clean.
- Full app unit suite (`npx vitest run tests/unit`) — **50 files / 637 tests passed**, including the new run-build file.
- Not run locally: the full app suite and the two build tests. They fetch the live production API, and this VM's Node fetch cannot egress to seeds.hues.flowers; a local slice2 `beforeAll` failure would be an environment limit, not a PR defect. The certifying full-suite evidence is the CI run in §7.

## 6. PR body accounting — both demanded items present and verified

- **Starting-red evidence: present.** The PR body records the new helper test failing on the starting tree (`Cannot find module '../build/run-build.js'`, 1 file failed, no tests) — the red the brief predicted, since no helper existed — plus the maker's replication of the inline pattern against a timeout-killed child: `names timeout? false | names SIGTERM? false | names elapsed? false`. My proof A (§4) independently reproduces that result.
- **Job-cap arithmetic: present, and re-derived by the gate.** Job cap 30 min = 1800s. Brief's observed worst (2026-12-02): v2 596s + app 508s + ~120s install = 1224s; both build tests burning the full extra 200s each adds 400s → 1624s < 1800s. The PR body updates the v2 worst to this run's 642.45s: 642 + 508 + 120 = 1270s, + 400s = **1670s < 1800s, ~130s margin**. The arithmetic holds on both sets of numbers.

## 7. CI evidence (checked directly, not taken from the PR body)

- Verify run **46956679170** — completed, conclusion **success**, headSha `28d289627d9144d7f677e114263d4247da382eca` (the gated head).
- Lighthouse run **46956679241** — completed, conclusion **success**, same headSha.
- The PR body's final tallies (v2: 109 files / 1626 tests; app: 81 files / 1551 tests, exit 0 end to end) are consistent with that green Verify run at this head; the tallies themselves are maker-reported, the run's success at this exact head is gate-verified.

## Notes (trivial, non-blocking, no fix required)

- **N-1 (Trivial):** slice2's 500s `beforeAll` wrapper leaves 20s for its live reads after a hypothetical near-full-budget successful build. A build that actually hits 480s throws the diagnosable error at 480s and never reaches the reads, so the residual case is a build succeeding at ~479s plus slow reads — and its failure mode is still a visible timeout, never a silent one.
- **N-2 (Trivial):** when a failed child produced only stderr, the helper's output block prints an empty `--- stdout ---` header before the stderr section. Cosmetic; the cause line is unaffected.

## Four axes (kept separate)

- **Severity:** No defect found. Two trivial observations (N-1, N-2), neither affecting diagnosability, the budget, or any assertion.
- **Evidence:** Directly observed — my own line-by-line diff read, assertion counts on both trees, greps, three runs of the new unit tests (clean / mutated / restored), the old-pattern replication, the full local app unit suite, lint, typecheck, the full PR body read, and `gh` confirmation of both CI runs at the gated head. Maker-claimed and not independently re-run by me: the full v2 + app verify tallies (corroborated by the green CI Verify run at this head, §7).
- **Coverage:** Population = the brief's acceptance list: scope, both conversions, no-inline-`execFileSync`, no assertion change, `fileParallelism` untouched, helper semantics, the new tests' pass and discrimination, PR-body red evidence and arithmetic, local lint/typecheck/unit suite, CI state at head. Checked = all of it. Excluded, with reason: the full app suite and build tests locally (live-API egress unavailable from this VM — CI Verify at the gated head is the certifying evidence); any browser/human-interaction pass (no product or interactive surface changed; none is owed). Evaluator structure: single evaluator (Quinn).
- **Verdict:** PASS WITH NOTES.

**Residual risk:** The 480s budget's adequacy rests on observed suite times (worst v2 642s, worst app 508s, ~120s install) leaving ~130s of job-cap margin in the worst modelled case; a future suite-time regression eats that margin before it eats correctness, and if a build timeout does recur, the failure is now diagnosable from the CI log in one look — which was the point of the repair.
