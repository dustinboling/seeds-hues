# Sheet focus return — closing the public sheet must give focus back to its trigger (SPA)

## Provenance

- **Confirmed accessibility regression, proven live twice on 2026-12-02** against production (deploy `f702c86c`), on https://seeds.hues.flowers/variety/larkspur-imperial-choice-mix: open the "Join the waiting list" pop-up, press Escape — the dialog closes but keyboard focus does **not** return to the "Join the waiting list" button. Focus is lost to the page body, the page scrolls to the top, and the next Tab lands on "Skip to main content." A keyboard user loses their place entirely, on every dismissal.
- **Independently flagged by PR #119's Quinn gate** (real-browser drive on the merged tree): `QUINN-GATE-variety-page-overhaul.md` note 1 — "after Esc the focus lands on `<body>`, not back on the invoking button… #116's gate record claims focus return on abandon, but that claim rested on jsdom tests, whose focus semantics differ from a real browser's when the focused node unmounts."
- Origin: PR #116 built the public sheet (`app/src/components/ui/Sheet.tsx` + `WaitlistBlock`'s close landings); PR #119 preserved that code byte-identically. The defect is in the shipped code, not in either PR's diff discipline — it is in the focus mechanism itself (see Root cause).
- Standing rule: **no sign-off at any checkpoint** — Quinn's verdict alone gates; Dustin's post-ship issues return as tweaks.
- Watchdog coverage: seeds-bench-watchdog.

## Governing documents

`waitlist-popup-design/RULINGS.md` §2/§3 (the dialog semantics and close landings this component claims — binding) · `wishlist-design/ADA-RULINGS.md` A2 (the trap standard) · `QUINN-GATE-waitlist-join-popup.md` (the gate whose focus-return claim this fix makes true) · `QUINN-GATE-variety-page-overhaul.md` note 1 (the independent real-browser observation).

## Root cause (confirm it in the code before you change anything; the PR body states your confirmation)

1. **The consumer's focus call fires while its target is inert.** `WaitlistBlock.requestClose()` calls `joinButtonRef.current?.focus()` synchronously inside the close handler. At that moment the Sheet is still mounted, and the Sheet has set `inert` on every `document.body` sibling — including the subtree that contains the Join button. In a real browser, calling `focus()` on an element inside an inert subtree is a **no-op**. React then unmounts the Sheet; the node holding focus (the sheet heading) leaves the document, and the browser drops focus to `<body>`. The scroll jump to the top follows from that.
2. **The primitive never restores focus.** `Sheet.tsx` states by design that it "never moves focus on unmount" and leaves post-close focus to the consumer — but the consumer's one mechanism for the pure-abandon landing is the inert-blocked call above, so on the pure-abandon paths **nobody** restores focus in a real browser.
3. **Why the tests passed anyway:** jsdom does not implement inert's focus blocking, so the synchronous `focus()` succeeds there and WP-3 (`waitlist-popup.test.tsx`) is green while the real behaviour fails. Any fix whose only evidence is those same jsdom assertions is not evidence.

## Scope — fix exactly this (all under `app/`)

1. **The Sheet primitive owns focus restoration.** When a sheet opens, capture the element that holds focus at open time (the invoking trigger). On unmount, return focus to that element — and do it **after** the inert/scroll-lock teardown in the same cleanup pass: restoring into a still-inert subtree is the original no-op, so ordering inside the cleanup is the fix, not a detail. Guard the restore: if the captured element is no longer connected, or is `<body>`, skip quietly (the consumer's own landing, below, covers those transitions). This must hold for **every** dismissal path, because they all funnel through unmount: Escape, backdrop click, the × close control, swipe-down-from-head, and any programmatic close the consumer triggers.
2. **WaitlistBlock keeps its deliberate non-trigger landings — and they must still win.** Per RULINGS §2/§3, focus follows the landed state: pure abandon → the Join button (now delivered by the primitive's restore); mid-code-entry close → the stranded inline code state's heading; successful join → the success heading. The block's post-close effects already implement the second and third landings and run after the primitive's unmount restore — verify that ordering holds in the final behaviour (the heading, not the button, is the final `activeElement` on those two paths) and remove the now-redundant inert-blocked synchronous `focus()` call in `requestClose()` so there is exactly one mechanism per landing. The busy guard stands: a close request during an in-flight submit still does not close, and no focus moves.
3. **Consumer audit (state the result in the PR body, with the grep to prove it).** `app/src/components/ui/Sheet.tsx` has exactly one consumer today (`WaitlistBlock.tsx`) — the fix is nevertheless made in the primitive, so every future consumer inherits correct focus return. `app/src/components/admin/Sheet.tsx` is a **different component** and is not touched (see Out of scope).

## Acceptance — tests first, discriminating

Write the acceptance tests FIRST and record them failing against the base (run log / PR body) before implementing. The repo gate must pass in full, and the PR body must report the **app/** verify tally (`npm run verify` in `app/`: files + tests) — not the v2/ tally (standing trap on this repo).

- **SF-1 (primitive restore, every dismissal path):** new DOM tests that render the public `Sheet` from a focused trigger button, then dismiss it by each path — Escape, backdrop click, × control, swipe-down-from-head — and assert `document.activeElement` is the trigger after close. On the base tree these fail (the base primitive restores nothing; focus drops to `body` when the focused heading unmounts). At the Sheet level these tests are discriminating in jsdom even though WP-3 was not, because they exercise the primitive's unmount behaviour directly rather than the consumer's inert-blocked call.
- **SF-2 (WaitlistBlock pure abandon, all paths):** the existing WP-3 tests keep passing **in substance unmodified** (Esc / backdrop / × close, focus on the Join button, typed values preserved for reopen) — adapted only if the mechanism change forces it, with every adaptation enumerated in the PR body and why; never weakened, skipped, or deleted.
- **SF-3 (deliberate landings still win):** WP-4's mid-code-entry close still lands focus on the stranded inline code heading, and WP-5's successful joins (direct and via in-sheet code verification) still land focus on the success heading — final `activeElement` is the heading, not the Join button, on both. Existing assertions keep passing in substance.
- **SF-4 (busy guard + trap unregressed):** WP-2 (open semantics, trap) and WP-8 (close ignored mid-submit) keep passing in substance; the trap, initial heading focus, inert background, and scroll lock behave exactly as base while the sheet is open.
- **SF-5 (floor untouched):** WP-1, WP-6, WP-7 keep passing in substance — the no-JS floor, floor landings, signed-in and on-list states are byte-behaviour identical to base.
- No test weakened anywhere to reach green. Do **not** claim real-browser proof in the PR: rendered/browser proof is Quinn's gate (below), exactly as the #116 brief divided it. What the PR owes is the jsdom discrimination above plus a clean diff.

## Out of scope — do not touch

`v2/` anything. `app/src/components/admin/` (including its separate `Sheet.tsx`). `lib/waitlist-floor.ts`. All API endpoints and payloads. The Turnstile component. `VarietyView.tsx`. Copy — no string changes anywhere. Sheet geometry/dress (`forms.css` sheet classes) — this is a focus-mechanism fix, not a visual one. Workflow files — never in a bench tree. No new dependencies.

## Invariants and traps already paid for on this repo

- Focus discipline: focus moves only after a user action in the session, never on page load — the restore happens on close (a user action), so nothing about page load changes.
- The sheet's semantics are settled (RULINGS §2): `role="dialog"`, `aria-modal`, labelled by its heading, initial focus to the heading, true trap, inert background, scroll lock. The fix adds the missing return leg; it does not renegotiate any of them.
- Finish every handler you reference; grep your own diff for every name it references before finishing. No placeholder stubs, no TODO-ware.
- jsdom cannot prove real-browser focus behaviour — the trap that created this task. The unit tests above are necessary, not sufficient; the gate's real-browser drive is the sufficiency check, and the PR body must say so plainly rather than claim the jsdom suite proves the live behaviour.

## Gate

Quinn's FULL gate follows this run: starting-red verification, app verify reproduced at the PR head, diff census against this brief, and a **real-browser focus drive** — the PR tree built and served locally (`dist-server/serve.mjs`, fed by the live API) in headless Chromium: on the zero-seller Larkspur page, open the sheet from the Join button, dismiss by Escape, backdrop click, and × in turn, asserting after each that focus is on the Join button, the page has not scrolled to the top, and the next Tab continues from the button. A gate that rests on jsdom alone repeats the #116 miss and fails this brief. Merge is the coordinator's after the gate; deploy (seeds-hues-app) + live checks follow.

## PR body hygiene

Provenance (this brief), the workflow's generated Build accounting, verify counts (app/ tally, branch + merge-base), the starting-red evidence for the new tests (SF-1 red on base; WP-3's base-green status named honestly as the known jsdom blind spot), the consumer-audit grep result, every adapted test enumerated with its reason, the diff census (files touched vs §Scope), and the Gate record section pre-templated for Quinn.

## Repair addendum — run 47049260935 (coordinator, 2026-12-03)

The first run's checkpoint (`muse/wip-47049260935`, head `d5d0f1b`) implements this brief in the briefed shape: the Sheet primitive captures the opener and restores it in the unmount cleanup after the inert/scroll-lock teardown (guarded: connected, non-body); `WaitlistBlock` drops the inert-blocked synchronous `focus()` in `requestClose()`; SF-1's Sheet-level tests exist (`app/tests/dom/sheet-focus-return.test.tsx`) and the app/ suite passed the run's loop. **Do not redesign any of that.** This repair run starts from that checkpoint and owes exactly two things:

1. **The first run's red gate was not this diff's failure — do not chase it.** The workflow gate's final re-run failed on exactly one test: `v2/tests/dom/waitlist-flip.test.tsx:108` (the gate's v2/ leg; 1 failed / 1,627 passed). That test exercises v2's own component; this diff touches `app/` only and cannot affect it. The coordinator verified it passes standalone 3/3 on main (2026-12-03), and PR #121's Verify run passed the same v2 suite the same day — it is a load-dependent focus-timing flake (the assertion reads `activeElement` against a passive-effect focus move under full-suite parallel load). If this run's gate fails **only** on that exact assertion, that is the known flake: say so in the PR body and let the gate re-run; do not change app code for it, and do not touch `v2/` (out of scope stands).
2. **One residual path the checkpoint does not cover — close it.** Reopen-then-abandon: from the stranded inline code state, "Use a different email" (`differentEmailFromInline`) reopens the sheet — and the clicked button unmounts in the same commit in which the Sheet mounts, so the primitive's opener capture (a passive effect, post-commit) reads `<body>` and its guarded restore skips. A pure abandon from the reopened sheet therefore still loses focus to the page body — the same defect, one path over. Fix it so that closing a reopened sheet by any dismissal path lands focus on the Join button (the block is back at its resting invitation; that is the RULINGS landing for an abandon with no state change). Mechanism is yours — primitive API or a consumer landing — within §Scope and the one-mechanism-per-landing discipline. Add a discriminating WaitlistBlock-level test for the reopen → Escape → focus-on-Join sequence (red on the checkpoint tree, green after your fix), and keep SF-1–SF-5 green in substance.

The PR body additionally names: the first run and this addendum, the v2 flake and its evidence, and the reopen-path fix with its starting-red evidence.

## Repair addendum 2 — watchdog root-cause evidence (2026-12-03)

The lane watchdog's read of run 47049260935's gate log adds the first failure this file had not named, and it matters because it is the same disease in the opposite direction:

- **Gate attempt 1 (app leg) failed on WP-5:** `tests/dom/waitlist-popup.test.tsx` — after a successful join from the sheet, `document.activeElement` id was `''` (body) instead of `waitlist-success-title` (1 failed / 1,724 passed). The in-gate repair round then converted the `pendingFocus` landing to an isomorphic layout effect (that conversion is in checkpoint `d5d0f1b` — keep it), after which the app leg passed and only the v2 flake (addendum 1, item 1) remained.
- **The two focus contracts are distinct, and BOTH must hold on the final tree:**
  1. **View-change landings.** When the block's view changes in-session — join success, recognized → code state — focus lands on the **new view's heading** (`waitlist-success-title`, `waitlist-code-title`; the headings carry the id and `tabIndex={-1}`). A landing that ends on `''`/body is a failure of this contract **including under load**: the landing mechanism must be synchronous with the commit (layout effect or equivalent), never a passive effect that can lose the race against the view swap — that race is exactly what WP-5 caught.
  2. **Close landings.** Close on any path returns focus to the element that opened the sheet (the brief's original defect), including the reopen-then-abandon path (addendum 1, item 2).
- The PR body states, per contract, how it is proven on the final tree: WP-4/WP-5 + the SF tests for contract 1; SF-1/SF-2 plus the gate's real-browser drive for contract 2. A green suite in which either contract's assertions were adapted away is a failed run, not a passed one.
