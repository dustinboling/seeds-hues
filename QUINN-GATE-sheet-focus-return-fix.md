# QUINN GATE — Sheet focus return fix (PR #126)

- **PR:** #126 "Sheet focus return — closing the public sheet must give focus back to its trigger (SPA)", branch `muse/47060143301`, head `3db44eb`
- **Brief:** `muse-tasks/sheet-focus-return-fix.md` on `origin/main` (brief + Repair addendum 1 + Repair addendum 2 — all read; governing version)
- **Gate:** Quinn (independent QA), 2026-12-03. Gate only — no PR code changed by this gate.
- **Worktree:** `~/workspace/seeds-hues-gate-sheetfix-wt` at PR head; restored to head and verified clean (`git status` empty) after every starting-red excursion. Build outputs (`app/dist`, `app/dist-server`) are gitignored.

## Verdict: PASS WITH NOTES

No defect found in the PR diff. Both focus contracts hold on the final tree, each proven at the fidelity its path allows (ledger below). The notes are documentation and coverage-boundary items, not code defects; none blocks merge.

**Axes (kept separate, per gate discipline):**
- **Severity:** no open defect at any severity in the PR diff.
- **Evidence:** directly observed — gate-run test tallies, gate-run full verify, and a gate-run real-browser drive with per-step `activeElement` evidence (below). Nothing in this verdict rests on the maker's claims; the workflow's cited tally was reproduced independently and matched.
- **Coverage:** complete for the briefed scope, with two named boundaries (reopen path and view-change landings are jsdom+code-proven, not browser-proven — by design, see §5). Ledger in §7.
- **Verdict conditions:** none on the code. The coordinator completes PR #126's body with this accounting before merge (Note 1).

---

## 1. Starting red — independently run by the gate

Method: PR-head test files kept; only the two source files swapped to the comparison tree; vitest run on `tests/dom/sheet-focus-return.test.tsx` + `tests/dom/waitlist-popup.test.tsx` (28 tests total).

### 1a. Against merge-base sources (`origin/main` Sheet.tsx + WaitlistBlock.tsx; identical at merge-base `e7c74e1`)

- **Stable result (runs 2 and 3): 6 failed / 22 passed.** All six failures are SF-1 restore tests: Escape, backdrop click, close control, swipe-down-from-head, programmatic consumer close, and restore-only-after-inert-teardown. **SF-1 is red on base, as required.**
- The two SF-1 guard tests (disconnected trigger; `<body>` capture) pass on base — by construction: they assert *no* restore happens, which is also base behaviour. They guard the fix's guard, they are not discrimination tests.
- WP-3 passes on base in jsdom, and the new reopen tests also pass on base in jsdom — the known jsdom blind spot, named honestly: base `requestClose()`'s synchronous `focus()` succeeds in jsdom because jsdom does not model inert focus-blocking. Base-green for those tests is expected and is not evidence about real browsers (that is what §4 is for).
- Run 1 showed a 7th failure (WP-4's dialog-null assertion at `waitlist-popup.test.tsx:318`) that did **not** reproduce in runs 2–3 on identical inputs. Recorded as a one-off under parallel load on this 1.5-CPU box, not as base behaviour; the stable base tally is 6 failed / 22 passed.

### 1b. Reopen→Escape→Join against the first run's checkpoint tree (`d5d0f1b`, `muse/wip-47049260935`)

- **3 failed / 25 passed.** Exactly the three new reopen-then-abandon tests fail (Escape / backdrop click / close control from the reopened sheet), and nothing else — SF-1 is fully green there (the checkpoint's Sheet.tsx is byte-identical to the PR head's; only WaitlistBlock.tsx differed).
- At the PR head the same two files are **28 passed / 28**. The reopen discrimination is exact: red on the checkpoint, green at head, no collateral failures either way.

### 1c. PR head, the two focus files

**2 files passed, 28 tests passed** (gate-run, after restoring the worktree to `3db44eb`).

## 2. App verify reproduced at the PR head

Gate-run `npm run verify` in `app/` (single run, ~12 min wall on this box; not split):

- lint (eslint) — clean
- typecheck (`tsc --noEmit` ×2 configs) — clean
- vitest — **Test Files 97 passed (97); Tests 1728 passed (1728)**

This matches the workflow's cited tally (97 files / 1728 tests) exactly, reproduced independently. It also confirms SF-3/SF-4/SF-5 in the full-suite context: WP-4 (stranded heading wins), both WP-5 success landings, WP-2 trap/open semantics, WP-8 busy guard, WP-1/WP-6/WP-7 floor behaviour — all green at head, in substance unmodified (see §3 for the only test adaptations).

## 3. Diff census against the brief's scope

`git diff origin/main...HEAD`: **exactly the 4 briefed files, nothing else** — no `v2/`, no `app/src/components/admin/`, no CSS, no `lib/waitlist-floor.ts`, no API, no workflow files, no new dependencies.

| File | Change | In scope? |
|---|---|---|
| `app/src/components/ui/Sheet.tsx` (+46/−… net) | Opener capture + post-teardown restore merged into the existing inert/scroll-lock effect (capture runs before the initial-focus effect, so it reads the trigger; restore runs after inert removal + overflow restore in the same cleanup; guarded: connected, non-`<body>`). Header comment updated to state the new contract. No geometry, no semantics change. | Yes — brief §Scope 1, verbatim shape |
| `app/src/components/variety/WaitlistBlock.tsx` | (i) inert-blocked synchronous `focus()` removed from `requestClose()`; (ii) `pendingFocus` landing converted passive `useEffect` → isomorphic layout effect (addendum 2, contract 1); (iii) `reopenedRef` consumer landing for reopen-then-abandon (addendum 1 item 2), set in `differentEmailFromInline`, cleared on recognized-close / success / verified paths, effect runs after the primitive's restore and yields to stranded/success landings; (iv) comments. | Yes — brief §Scope 2 + both addenda |
| `app/tests/dom/sheet-focus-return.test.tsx` (new, 148 lines) | SF-1: 8 tests (5 dismissal paths, teardown-ordering spy, 2 guards). | Yes |
| `app/tests/dom/waitlist-popup.test.tsx` | New reopen-then-abandon describe (3 tests) + 5 adaptations (below). | Yes |

**Copy check:** no user-visible string changed anywhere in the source diff (line-level scan; the only removed source lines are the import, the moved `joinButtonRef` declaration, the passive-effect opener, comments, and the briefed `joinButtonRef.current?.focus();` removal).

**Consumer audit (gate-run grep):** `app/src/components/ui/Sheet.tsx` has exactly one production consumer — `WaitlistBlock.tsx` (`from "../ui/Sheet"`). The only other importer is the new SF-1 test file. The admin `Sheet.tsx` is a different component and is untouched. The fix living in the primitive means every future consumer inherits the restore — as briefed.

### Adapted existing tests — enumerated, line by line

Every adaptation is an **added** `join.focus()` (with an explanatory comment) immediately before the existing `fireEvent.click(join)`, mirroring a real click, which focuses the trigger first (`fireEvent.click` does not). The primitive restores to the *opener*, so without the focus the test would no longer model the browser. **No assertion was changed, weakened, skipped, or deleted anywhere in the file.** The only removed lines in the entire test diff are the two WP-5 bare `fireEvent.click(await findJoinButton());` lines, each replaced by the focus+click equivalent.

1. WP-3 "Escape closes…" — added `join.focus()`.
2. WP-3 "backdrop click closes…" — added `join.focus()`.
3. WP-4 "code state renders in the sheet…" — added `join.focus()` (comment also records the ordering claim it now exercises: primitive restores to the opener, then the stranded effect must win — the assertion set is unchanged and still checks the heading).
4. WP-5 "direct join…" — bare click replaced by focus+click.
5. WP-5 "in-sheet code verification…" — bare click replaced by focus+click.

These adaptations make the tests *stronger*, not weaker: WP-4/WP-5 now additionally prove the deliberate heading landing beats a live primitive restore to a real opener, where before there was no restore to beat.

## 4. Real-browser drive (the sufficiency check)

Method: PR tree built in the gate worktree (`npm run build` + `npm run build:server`, both exit 0), served locally with `node dist-server/serve.mjs` on port 4399, fed by the live API (the server's default `SEEDS_API_BASE`) — the #119 gate's method. Driven in headless Chromium (cached Playwright chromium-1255 binary via `playwright-core` from `/tmp` scratch; nothing installed into the PR tree) against `/variety/larkspur-imperial-choice-mix`, viewport 1280×900. **Open method: the Join button was focused first (locator `.focus()`, as a keyboard user's Tab would leave it), then Enter pressed** — stated per the brief. No form was ever submitted; no signup was made against the live API.

Per-step evidence (`activeElement` as tag#id.class "text"):

| # | Step | Result | Evidence |
|---|---|---|---|
| 1 | Enhanced resting state reached | PASS | `waitlist-block` present; no inline email input in the block; "Join the waiting list" button present |
| 2 | Open #1 — focus lands on sheet heading | PASS | `h2#_r_0_.sheet-title "Join the waiting list"` |
| 3 | Escape — focus returns to Join | PASS | `button.btn.btn-primary.waitlist-join-btn "Join the waiting list"` |
| 4 | Tab once after Escape | PASS | lands on `a. "Browse all sellers"` — the element after the Join button in tab order; **not** "Skip to main content" |
| 5 | Open #2 — heading focus | PASS | `h2#_r_1_.sheet-title "Join the waiting list"` |
| 6 | Backdrop click (15,15) — focus returns to Join | PASS | `button.btn.btn-primary.waitlist-join-btn "Join the waiting list"` |
| 7 | Open #3 — heading focus | PASS | `h2#_r_2_.sheet-title "Join the waiting list"` |
| 8 | × close control — focus returns to Join | PASS | `button.btn.btn-primary.waitlist-join-btn "Join the waiting list"` |
| 9 | Open #4 — heading focus | PASS | `h2#_r_3_.sheet-title "Join the waiting list"` |
| 10 | Type email, **not** submitted | PASS | email input value `"quinn.gate@example.com"` |
| 11 | Escape after typing — focus returns to Join | PASS | `button.btn.btn-primary.waitlist-join-btn "Join the waiting list"` |
| 12 | Reopen — typed email preserved | PASS | email input value on reopen `"quinn.gate@example.com"` |

**Scroll check (supplementary run, viewport 1280×500, button scrolled into view first):** `scrollY` before open = **393**; on open, focus = `H2 "Join the waiting list"`; after Escape, `scrollY` = **393** (unchanged — no jump to top) and `activeElement` = the Join button. (The first drive's scroll reading was 0→0 at the tall viewport — the button sat in the initial viewport — so that reading was vacuous; this supplementary run is the probative one and it passes. The production defect's scroll-to-top symptom does not occur.)

The production defect is therefore closed in a real browser on every dismissal path the brief's drive names: Escape, backdrop click, × control — plus the typed-value abandon path.

## 5. The two focus contracts — how each is proven on the final tree

1. **View-change landings** (join success → `waitlist-success-title`; recognized → stranded `waitlist-code-title`): mechanism is the isomorphic layout effect (synchronous with the commit — addendum 2's requirement, present in the diff); proof is WP-4 + both WP-5 tests green at head in the gate's full verify (§2), with the strengthened focus-first adaptations (§3) meaning the heading landing demonstrably beats the primitive's restore. **Not browser-proven**: reaching those states in a browser requires a real recognized/successful submission against the live API, which this gate does not perform.
2. **Close landings** (any dismissal → the opener): SF-1 (primitive, all paths incl. swipe + programmatic) and SF-2/WP-3 (consumer) green at head; red-on-base discrimination in §1a; **browser-proven** for Escape / backdrop / × on the plain-open path (§4). The **reopen-then-abandon** path is proven by the discriminating jsdom tests (§1b: red on checkpoint `d5d0f1b`, green at head) plus the code path (`reopenedRef` set at reopen, landing effect ordered after the primitive's guarded no-op restore, flag cleared on every non-abandon exit) — **not browser-proven**, for the same live-submission reason: reaching the reopened sheet requires a recognized submission. This division is stated plainly, per the brief.

## 6. Notes (not defects; none blocks merge)

1. **PR body accounting is stale.** The generated body cites "Files changed: 2 (+88/−5)" — the checkpoint-era diff. The actual PR diff is 4 files (+294/−27 vs merge-base). The body already reserves its Gate record section for completion; the coordinator completes the body with this record's accounting before merge, per the brief's PR-body hygiene.
2. **One transient failure observed during starting-red** (WP-4 dialog-null, run 1 only, not reproduced in two re-runs on identical inputs) — recorded in §1a as a load artefact of this 1.5-CPU box, the same class as the known v2 focus-timing flake named in addendum 1. No app-code implication.
3. **Swipe-down dismissal is jsdom-proven only** (SF-1). It funnels through the same unmount restore the browser drive proved for the other paths, and the brief's browser list does not include it; residual risk is minimal and named here rather than silently rounded into the browser coverage.
4. **Single-evaluator gate.** This seat's browser and test evidence is objective `activeElement` measurement rather than subjective severity rating, so evaluator-effect risk is low; no second-rater pass was commissioned in the brief for this gate.

## 7. Coverage ledger

- **Population:** every dismissal path of the public Sheet (Escape, backdrop, ×, swipe, programmatic), every WaitlistBlock close landing (pure abandon, reopen-then-abandon, stranded, success ×2), the busy guard, the trap/open semantics, and the no-JS floor states.
- **Structured sample checked:** SF-1 (8), WP-1–WP-8 incl. the 3 new reopen tests (28 focus-file tests gate-run in three tree states), full app suite at head (97 files / 1728 tests), line-level diff census of all 4 files, consumer grep.
- **Adversarial / real-browser addition:** headless-Chromium drive of the built PR tree against the live-API-fed zero-seller Larkspur page — 12 steps + supplementary scrolled run, per-step `activeElement` evidence (§4).
- **Exclusions, with reasons:** recognized/reopen and success paths in a real browser (require a real submission against the live API — a gate does not create signups); swipe in a real browser (see Note 3); the v2 suite (out of the PR's scope; the brief assigns the app/ tally as the gate's verify).
- **Evaluator structure:** single evaluator (Quinn), independent of the maker; see Note 4.
- **Residual risk:** the class of defect this coverage could still miss is a focus-timing race that appears only in a real browser on the recognized/success paths (jsdom-proven, browser-unproven by design) — the same paths whose landings addendum 2 hardened to a layout effect after WP-5 caught exactly that race under load. If a post-deploy live check is run after merge, it should include one recognized-path abandon and one success landing on the deployed build to close this last link.
