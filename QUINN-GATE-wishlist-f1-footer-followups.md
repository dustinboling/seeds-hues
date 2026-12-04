# Quinn Gate — PR #132: Wishlist F-1 follow-up + footer wordmark color

**Verdict: PASS WITH NOTES** (see §7 — one Minor process finding, two notes; nothing blocks merge)

- **Gate target:** PR #132, `dustinboling/seeds-hues`, branch `muse/47232788671`, head `b9be04ec1a7bcd43aa0338d85392289d65b0311a`. Effective diff vs main (`fd953df`): 4 files, +87/−3.
- **Brief:** `muse-tasks/wishlist-f1-footer-followups.md` on main (`fd953df`), read in full. Two items: (1) close F-1 from the PR #130 gate (`QUINN-GATE-wishlist-app-build.md` §6 F-1) — deleting the last list must land on the full no-lists state with the deletion still announced; (2) footer "Seed Directory" wordmark to accent-ink `#7d621c`, matching the header.
- **Method:** all work in scratch worktrees (`~/workspace/.quinn-scratch/pr132` at PR head, `~/workspace/.quinn-scratch/main132` at `fd953df`); the main tree was never touched. The workflow's green claim was treated as a claim and re-run independently (§2). Starting-red was established by my own runs on current main (§4). Rendered proof was taken in a real browser (headless Chromium) driving the locally built PR tree (§6).
- **Axes, kept separate:** Severity — §7 findings rated on the house scale. Evidence — directly observed/measured throughout (own test runs, own browser drive, CI logs read firsthand); maker-claimed evidence is labelled as such wherever used. Coverage — ledger in §8. Verdict — this page.

## §1 Diff audit against the brief's scope fence

Read line by line. The diff is exactly the fenced change, nothing more:

| File | Change | Fence check |
|---|---|---|
| `app/src/components/wishlist/ListsIndexPage.tsx` | One line: no-lists state condition `lists.length === 0 && !deletedName` → `lists.length === 0` | ✓ condition only. The C-12 line already renders independently in the `role="status"` region above the state block (unchanged code, confirmed in the file and in §6). Create form stays inside the state block (unchanged markup). |
| `app/src/shell.css` | One declaration inside `.site-footer-wordmark`: `color: var(--sys-color-text)` → `color: var(--sys-color-accent-ink)` | ✓ one declaration only; selector context verified by reading the rule. Tokens untouched (`--sys-color-accent-ink: #7d621c`, `--sys-color-text: #2e4438` in `tokens.css`). |
| `app/tests/dom/footer-wordmark-rendered.test.tsx` | New, 50 lines | ✓ rendered-computed-style test, loads tokens/fonts/shell/templates in production order, asserts on the real `SiteFooter` (see §4). |
| `app/tests/dom/wishlist-states.test.tsx` | +36/−1: two imports, one new `describe` with two cases | ✓ additive only — no existing test edited, weakened, skipped or removed. The guard case (delete landing with lists remaining) asserts grid + C-12 line and the *absence* of the no-lists state, so the fix cannot over-fire. |

`copy.ts` untouched; no `v2/`; no other components, stylesheets, tokens, dependencies or workflow files; no `.skip`/`.todo` additions; no price string. Design: the change is the smallest expression of the brief — keying a state on the state itself (`lists.length === 0`) rather than on the state's history (`!deletedName`). No complexity, security, or data-flow surface is touched (no queries, no auth, no network paths change).

## §2 Repo gate, run by Quinn on the PR head

`npm run verify` in `app/` (lint + typecheck + full vitest) and `npm run build` in `app/`, on `b9be04e`, in the scratch worktree:

- **Lint:** pass. **Typecheck:** pass (both ran green — the chain reached the test step in both full runs).
- **Build:** pass — `vike build` + service-worker build + `assert-pwa` ("PWA proof passed").
- **Vitest run 1 (Quinn):** 119 files, **1 failed / 1,983 passed (1,984)** — the one failure is the save-picker focus flake dispositioned in §5(a); it is in a file this PR does not touch, asserting behaviour this PR does not change.
- **Vitest run 2 (Quinn):** **119 files / 1,984 tests, all passed, exit 0** — a fully green `npm run verify` on the head under gate, independently confirming the workflow's tally.
- **Bench workflow's own gate (maker-claimed, corroborated):** 119 files / 1,984 tests passed on the identical tree before the PR was created (PR body accounting; the tree at `3971f19`, the commit the PR checks ran on, is byte-identical to head `b9be04e` — `git diff` between them is empty).

## §3 Starting-red, established by Quinn on current main (`fd953df`)

The PR's two test files were overlaid onto the untouched main tree (tests only) and run:

- **Footer test — RED for the stated reason:** `AssertionError: expected 'rgb(46, 68, 56)' to be 'rgb(125, 98, 28)'` — the wordmark computes `#2e4438` on main, exactly the brief's predicted starting value.
- **F-1 post-delete case — RED for the stated reason:** fails at `getByText(C18_FULL)`; the rendered main-tree DOM shows the C-12 line "“Fall planting” deleted." and the bare create form, with the C-18 sentence and the `empty-no-sellers` art absent — the F-1 defect itself, reproduced.
- **F-1 guard case — green on main**, as designed (it guards against over-firing; it is not a starting-red case).
- Combined main run of both files: 2 failed / 11 passed (13). On the PR head both files pass in full (§2, §5 runs).

Both tests are behaviour tests, not change detectors: the footer test asserts a computed style on the real component under the real cascade (a token change, a cascade reorder, or a wrong variable all fail it); the F-1 cases assert rendered state composition (sentence, art, form placement, status line) through the component's public surface.

## §4 (reserved — see §3 for test judgment)

## §5 The two red PR checks, dispositioned

Both red runs (Verify `47234350454`, Lighthouse CI `47234349816`) ran on commit `3971f19`, whose tree is byte-identical to the PR head `b9be04e` (verified: empty `git diff`), so both dispositions apply to the head under gate.

**(a) Verify failure — PRE-EXISTING FLAKE, not a defect of this PR.**
The run failed exactly one test: `wishlist-a11y.test.tsx` "A1/A3/A4: dialog labelled by its visible heading…" — `expected 'Save to a list' to be 'Save Lonely Bloom'` at the `document.activeElement` assertion (focus had not yet moved off the trigger when asserted). Evidence:

- My own full-suite run on the PR head reproduced the *same assertion failure in the sibling file* `wishlist-save-picker.test.tsx` ("ADA trap… heading focused on open", line 261, identical expected/received strings) — the failure moves between the two files that carry this focus-on-open assertion, which is the signature of a timing race under parallel load, not of a code path.
- In isolation the files are stable: on the PR head, `wishlist-a11y` 3/3 runs green (8/8 tests) and `wishlist-save-picker` 3/3 green (12/12); on **main**, `wishlist-a11y` 3/3 green and `wishlist-save-picker` 2/2 green; the four-file wishlist family together on the PR head: 2/2 green (33 tests).
- The PR diff touches neither file, nor the save picker, nor any focus code; the benched workflow's full run passed all 1,984 tests on the identical tree.
- Classification (playbook): a flaky test — sporadic, load-dependent, present independent of this change. It is a defect of the *test family* (focus asserted without a condition wait), chronic at low rate, and it belongs to the suite's owners as a triage item with this record as its evidence — it is not a HOLD ground for a PR that cannot have caused it. Recorded as Note N-1 in §7 so the pattern is tracked rather than absorbed.

**(b) Lighthouse CI failure — KNOWN RECURRING BUDGET CLASS, not introduced by this diff.**
Run `47234349816` failed on a single assertion: `resource-summary script.size` maxNumericValue on `/variety` — expected ≤ 153,600, found 156,985 (identical across all 3 runs). Evidence:

- PR #130's own Lighthouse run (`47222539420`) failed the identical assertion — expected ≤ 153,600, found 156,995. The over-budget state of the `/variety` script bundle predates this PR and barely moves between runs (±10 bytes).
- This diff cannot change script size on `/variety`: it changes one CSS declaration value and simplifies one condition in an account-page component; it adds no JavaScript.
- The budget breach itself is real and pre-existing (a chronic finding owned by the `/variety` bundle, already on the record from PR #130's cycle); this gate neither re-opens it nor lets this PR carry it. Recorded as Note N-2.

Also observed: fresh Verify/Lighthouse runs exist at head `b9be04e` (created 2026-12-04T00:48Z) in state `action_required` — the known held-run pattern for bench PRs; approving held runs is the watchdog's SOP step, flagged here for the coordinator.

## §6 Rendered proof — real browser drive of the built PR tree

**Setup:** production build of the PR head (`npm run build`, §2), served locally by the app's own `dist-server/serve.mjs`; headless Chromium (Playwright) at phone viewport 390×844 for the account flows and 1280×900 for the footer. The account API (`/api/v1/account/me`, `/api/v1/account/lists`) was stubbed at the browser network boundary with the fixtures the DOM tests use — fidelity label: the API link is a double; routing, rendering, focus behaviour and state composition are the real built bundle. The post-delete landing was entered the way the real flow leaves it: `sessionStorage` carrying the deleted-list name ("Fall planting") with the lists endpoint returning zero lists.

**(i) Post-delete-last-list landing, `/account/lists` — PASS.**
Measured from the rendered page (DOM, CSS px):

- C-18 sentence present, verbatim: "Keep each season's varieties in its own list — fall in one, spring in another — and see who sells them when you're ready to order."
- `empty-no-sellers` ThemeArt present **inside the same state block** as the sentence, in its `art-frame wishlist-empty-art` presentation: rendered rect 194×220, `alt=""`.
- Create form inside the state block: "Name your list" field + "Create list" button.
- C-12 line present in the `role="status"` region: "“Fall planting” deleted."
- Focus per C-b: `document.activeElement` is the page `<h1>` ("Your wishlists", `tabindex=-1`) — the delete-landing focus behaviour the brief ordered unchanged, confirmed intact (and visible as the focus outline in the screenshot).

**Fresh zero-lists visit — PASS, and the two states now match.** Same drive without the deleted-list marker: identical state signature (C-18 ✓, art in state ✓ at 194×220, create form in state ✓), status region empty, focus left on `BODY` (no focus steal on a fresh visit — the correct contrast with the delete landing). The F-1 inconsistency — two different landings for the same underlying state — is closed.

One boundary, stated plainly: in the sandbox session the art's image bytes (served from `images.seeds.hues.flowers`, the project's own image host) did not finish loading in the headless browser, so the screenshot shows the frame with the image unloaded. The element, its `src`, frame, classes and alt were verified in the rendered page, the asset itself was verified live separately (HTTP 200, 59,766 bytes), and the identical art renders in the fresh-visit state gated at PR #130. This is an environment limit of the drive, not a property of the diff.

**(ii) Footer wordmark — PASS.** On the rendered home page, computed styles read from the live DOM:

- `.site-footer-wordmark` ("Seed Directory"): **`rgb(125, 98, 28)`** = `#7d621c` ✓
- `.site-wordmark` (header): `rgb(125, 98, 28)` — footer now matches header ✓
- `.site-footer-logo` (the hues script beside it): `rgb(125, 98, 28)` — unchanged, still accent-ink ✓

Screenshot confirms visually: the footer "Seed Directory" renders in the same gold as the script beside it and the header wordmark.

## §7 Findings

**F-1 — Minor (process) — PR body omits the brief-required starting-red record, and its verify tally is mislabelled.**
The brief's Gate + accounting section required, in the PR body: the starting-tree RED output for both tests, and the verify tally labelled `app/` — "never `v2/`" (the F-2 lesson from PR #130). The body records neither starting-red output, and its gate line reads "`npm run verify` in `v2/`" (the workflow template's stale wording) beside an `app/` tally of 119 files / 1,984 tests. The effective diff *is* recorded correctly, no tests were adapted (so the adapted-test enumeration is vacuously satisfied), and the Gate record section was pre-templated as required. The missing evidence was fully re-established by this gate (§3), so nothing about the *code* is unverified — but the body as written would have left the next reader unable to confirm the tests were ever red, which is the exact failure the F-2 rule exists to prevent. Same defect type as PR #130's F-2, second occurrence: the pattern lives in the workflow's body template, so the durable fix is in the template, not in this PR. Disposition: note for the coordinator; does not block merge.

**N-1 — Note — Save-picker focus-assertion flake (test-family defect, pre-existing).** See §5(a). Two sibling files assert `document.activeElement` immediately after opening the picker; under full-suite parallel load the assertion intermittently races the focus move (observed in CI in `wishlist-a11y`, in Quinn's local full run in `wishlist-save-picker`, on the identical tree that also passed the full suite in the bench run). Recommended triage for the suite owners: a condition wait on focus in the shared open-picker helper. Not this PR's to fix (scope fence), and not a merge blocker.

**N-2 — Note — `/variety` script-size budget breach (pre-existing, chronic).** See §5(b). Lighthouse `resource-summary script.size` ≤ 153,600 vs ~156,99x across PR #130's and this PR's runs. Owned outside this PR; recorded so the red check is never mistaken for this diff's doing.

No Blocker, Critical or Major findings. No usability findings: the one user-facing state this PR changes was driven as a user goal ("land on my lists after deleting my last one and be told what happened, with a way to start again") and reads clearly — the deletion is announced, the empty state explains itself, and the create form is in the state.

## §8 Coverage ledger

- **Population:** the 4-file diff; the two brief items and their named non-goals; the full `app/` suite (119 files / 1,984 tests); the two red PR checks; the rendered states named in the brief (post-delete-last-list landing, fresh zero-lists visit, site footer).
- **Structured sample (all checked):** every diff line in context (§1); lint + typecheck + full vitest ×2 and build ×1 on the head (§2); both new/extended tests run red on main and green on head (§3); both red checks traced to their logs and dispositioned against main/head isolation runs (§5); both rendered states + footer driven and measured in a real browser (§6).
- **Random / adversarial additions:** the guard case (delete with lists remaining) verified green on *both* trees so the fix cannot over-fire; the fresh-visit focus contrast (focus must *not* move) checked alongside the delete-landing focus move; the footer logo and header wordmark read as retention witnesses, not only the changed element.
- **Exclusions:** the full delete *flow* (list page → confirm → landing) was not re-driven end-to-end — it is PR #130's gated work, untouched by this diff; the landing state it produces was driven directly. Production deployment is post-merge and outside this gate. The held `action_required` runs at head were observed, not approved (watchdog's step).
- **Evaluator structure:** single evaluator (Quinn). This is a two-line production change with discriminating tests and a rendered proof; no second rater was commissioned.
- **Residual risk:** the class this coverage could still miss is a regression in a wishlist state *combination* no test or drive exercised (e.g. delete landing while offline, or with a failed lists fetch) — the changed condition is strictly more permissive only for the zero-lists state, and the signed-out/failed/loading branches sit outside it in the same component and are covered by the unchanged WL-10 series, which passed.

## §9 Verdict

**PASS WITH NOTES.** The F-1 fix and the footer fix are each the one-line change the brief specified, proven red-before/green-after by my own runs, and proven in a real browser: the post-delete landing now shows the full designed no-lists state with the deletion still announced and focus where C-b puts it, and the footer wordmark computes `#7d621c`, matching the header. Both red checks are dispositioned with evidence as pre-existing (a test-family flake; a chronic bundle budget) and neither is this PR's doing. F-1 (this record) is a Minor process finding against the PR body's accounting, for the coordinator's template fix — it does not block merge.

*— Quinn, Quality Assurance. Playbook: `specialist_quality_assurance/SKILL.md` read in full. Drive artifacts (script + screenshots) retained in the gate session's scratch (`~/workspace/.quinn-scratch/`, `~/workspace/qa-tools/quinn-pr132-drive.cjs`).*
