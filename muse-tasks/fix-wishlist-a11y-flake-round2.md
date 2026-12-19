# FIX ROUND 2 — wishlist focus flake: close the class in wishlist-save-picker (lines 213 + 247)

**Priority: high.** Round 1 (PR #164) fixed the briefed assertions correctly
and was gate-HELD because the same defect class is still live in the sibling
file on PR #164's own head. This round closes the class in that file. The
gate's return criteria (§6 of the gate record) are this brief's acceptance
checks — meet them exactly.

**Standing approval:** running this repo's own code — installs, builds,
tests, verify suites — is standing-approved (Dustin, 2026-12-04). No
per-run go-ahead is needed or expected.

## Starting point — read this first

**Base your working branch on PR #164's branch, NOT on `origin/main`:**

- Base: `origin/muse/50489957693` at head `0a9123c` (PR #164,
  https://github.com/dustinboling/seeds-hues/pull/164, still OPEN).
- The round-1 fixes are already in that tree and must carry into yours
  unchanged: in `app/tests/dom/wishlist-a11y.test.tsx` the only two
  `document.activeElement` reads (lines 74, 85) already sit inside
  `waitFor`, and the E6 twin in `wishlist-save-picker.test.tsx` (line 265)
  is already waited. Before editing, confirm your tree contains them
  (e.g. `git merge-base --is-ancestor 0a9123c HEAD`, or inspect those
  lines). If they are absent, you are on the wrong base — stop and fix
  the base before doing anything else.
- The PR you open targets `main` and will therefore carry the combined
  round-1 + round-2 diff. That is intended: **your PR supersedes PR #164.**
  State that in the PR body (see acceptance e). **Do not close PR #164** —
  it stays open until your PR merges; closing it is not part of this task.

Governing records (read both before editing):

- Round-1 brief: `muse-tasks/fix-wishlist-a11y-flake.md` on main — the
  E1–E6 diagnosis there is confirmed and is NOT re-opened by this round.
- Gate record for PR #164 (2026-12-19): verdict FAIL / HOLD. Its §4 is
  the finding, §5 the neighbourhood audit, §6 the return criteria this
  brief operationalises.

## What the gate found (the assignment)

Round 1 did exactly what it was briefed to do — gate-run app verify on the
PR head: 134 files / 2210 tests green, no assertion weakened, scope
test-only. But while that verify ran, the gate looped the two wishlist
files under full-suite load on both trees and caught the SAME class live:

- **Base (`origin/main`): 9/10 paired runs green.** Run 1 failed at
  `wishlist-save-picker.test.tsx` — test "create-from-picker saves the
  variety in the same act; the row is born at 1; focus lands on it (C-d)":
  `AssertionError: expected <h2 id="_r_5_" tabindex="-1" …> to be
  <button type="button" …>` — focus was still on the dialog heading when
  the test read it synchronously.
- **PR head (`0a9123c`): 14/15 paired runs green.** Run 12 failed with the
  identical test and identical signature: expected the new-row
  `<button aria-pressed="true" …>`, received the `<h2>` heading.

### The defect at line 213

```tsx
await waitFor(() => {
  expect(rowByName(dialog, "Summer").getAttribute("aria-pressed")).toBe("true");
});
const newRow = rowByName(dialog, "Summer");
expect(within(newRow).getByText("1 variety")).toBeDefined();
expect(document.activeElement).toBe(newRow);   // ← line 213, synchronous read
```

The focus target is set by a **passive `useEffect`** in production code —
`ListPicker`'s C-d effect (`app/src/components/wishlist/ListPicker.tsx:97–102`:
"a created row takes focus once it is rendered", a `useEffect` with no
dependency array calling `…?.focus()`). The preceding `waitFor` waits for
`aria-pressed` — a committed DOM attribute; it does not order the test
after the passive-effect flush. This is round 1's E4 structure exactly,
in the file round 1 only partially covered. Solo runs cannot expose it
(the gate's 10 solo paired runs at head were 10/10 green); it surfaces
only under load.

### Line 247 — in class by mechanism

```tsx
fireEvent.keyDown(document, { key: "Escape" });
await waitFor(() => {
  expect(screen.queryByRole("dialog")).toBeNull();
});
expect(document.activeElement!…).toContain("Save to a list");   // ← line 247 (WL-12)
```

WL-12's focus return is performed by `Sheet`'s passive-effect cleanup
(`app/src/components/ui/Sheet.tsx:66`, cleanup at `:77` — `opener.focus()`
after inert/overflow teardown) — the identical structure to round 1's E5,
which round 1 waited in the a11y file. The dialog-gone `waitFor` does not
order the test after that cleanup. The gate did not observe 247 failing
in its 25 paired runs, but the mechanism is the same and the gate's ruling
is explicit: **wait it the same way, or name it in the PR body as a
reviewed exception with ordering evidence proving it cannot race.
Silence accepts neither.**

### Census of the remaining reads (gate §5 — your sweep's starting map)

`wishlist-save-picker.test.tsx` at PR head — every `document.activeElement`
read and its disposition:

| Line | Assertion | Disposition |
|---|---|---|
| 213 | C-d: focus lands on the created row | **In class — observed failing. Fix (step 2).** |
| 247 | WL-12: focus returns to Save after Escape-close | **In class by mechanism. Fix (step 3) or name with ordering evidence.** |
| 265 | ADA trap: heading focused on open | Already waited by round 1 (E6 twin). Leave as is. |
| 276, 280 | ADA trap: Tab / Shift+Tab cycling | NOT in class — `Sheet`'s keydown listener calls `first.focus()`/`last.focus()` synchronously inside the event handler (`Sheet.tsx:90–118`) and `fireEvent.keyDown` dispatches synchronously. Leave alone; disposition them in your sweep report. |

`wishlist-a11y.test.tsx` at PR head: lines 74 and 85, both already inside
`waitFor`. No unwaited read remains in that file — your sweep confirms
this rather than assuming it.

## What to do

Test-side fix only. **Do not change any production code** (`app/src/`):
not `Sheet`, not `ListPicker`, not `SaveControl`, not `copy.ts`.

1. **Reproduce / record the before-state.** On your starting tree
   (PR #164 head content, before your edits), loop the two wishlist
   files **under load** — e.g. run the paired files repeatedly while a
   full `npm run verify` runs concurrently, the gate's method — and
   record the counts (runs, failures, which assertion). The gate's
   counts (base 9/10, head 14/15, both failing at line 213) may be
   quoted, but run your own and report yours. A non-reproduction does
   not block the fix — the mechanism is established by the gate's
   observed failures on two trees — but report the counts either way.
2. **Fix line 213** with the same waited pattern round 1 used: the
   assertion waits until focus is the created row —
   `await waitFor(() => expect(document.activeElement).toBe(newRow))` —
   with the same explanatory-comment discipline round 1 used (name the
   passive-effect mechanism: `ListPicker`'s C-d `useEffect`). Keep the
   existing `aria-pressed` `waitFor` and every other assertion in the
   test unchanged. The expected value does not change: focus lands on
   the created row.
3. **Fix line 247 the same way (preferred):** wait until
   `document.activeElement` is the Save trigger before asserting on it.
   Capture the trigger element as round 1 did in the a11y file
   (identity via `toBe(saveTrigger)` inside `waitFor` is the strongest
   form and is equivalent-or-stronger, not a weakening — the expected
   outcome is unchanged: focus rests on the Save trigger whose label
   reads "Save to a list"). **Alternative the gate accepts:** leave 247
   unwaited ONLY if the PR body names the assertion explicitly as a
   reviewed exception AND presents ordering evidence proving it cannot
   race. Absent that evidence, wait it.
4. **Sweep BOTH wishlist test files for the class, not just the named
   lines.** Audit every `document.activeElement` read (and any other
   focus-position assertion) in `app/tests/dom/wishlist-a11y.test.tsx`
   and `app/tests/dom/wishlist-save-picker.test.tsx` against the
   mechanism that moves its focus: passive-effect-driven (Sheet initial
   focus, Sheet cleanup focus-return, ListPicker C-d effect) = must be
   waited; synchronous-cause (event-handler focus under a synchronous
   `fireEvent`) = sound as is. Fix any additional in-class read you find
   with the same waited pattern. Report the sweep line-by-line in the
   PR body either way — every read, its mechanism, its disposition —
   including the reads you correctly left alone (265, 276, 280) and the
   a11y file's two waited reads. (DOM-state assertions — attributes,
   text, classes — are committed synchronously and are not in this
   class; leave them alone.)
5. **Stop rule.** If — contrary to the gate's confirmed diagnosis — your
   investigation produces evidence the defect is in production code
   rather than the tests' observation of it, **STOP. Do not change
   production behavior.** Report the evidence in the PR body instead.

## Acceptance checks (all required; report each in the PR body)

a. **Complete root-cause and reproduction accounting in the PR body:**
   the round-1 root cause restated briefly (tests asserting
   passive-effect-driven focus synchronously; no ordering between DOM
   commit / attribute waits and the Scheduler's passive-effect flush;
   load-dependent), the gate's round-2 sightings with their tallies
   (base 9/10 — run 1 failed at line 213; PR #164 head 14/15 — run 12
   failed at line 213, identical signature; line 247 unobserved failing
   in 25 paired runs, in class by the Sheet-cleanup mechanism), and
   your own before/after reproduction counts from step 1 and check c.
   PR #164's body lacked this accounting and the gate counted that
   against it — this PR's body must carry it in full, not leave it for
   the gate to reconstruct.
b. **The class is closed in both files:** no synchronous read of
   passive-effect-driven focus remains in either wishlist test file —
   every focus-position assertion either waits for the focus state it
   checks or is dispositioned in the PR body as a synchronous-cause
   read with its mechanism named. Line 213 is waited. Line 247 is
   waited, or named as a reviewed exception with ordering evidence
   (acceptance per step 3).
c. **Under-load evidence bar (solo greens are NOT evidence for this
   class):**
   - Both wishlist test files green in **at least 10 consecutive
     full-file runs under parallel suite load** (loop the paired files
     while a full verify or equivalent CPU load runs concurrently —
     the gate's method — or an equivalent stress you describe). State
     the exact count you ran and its result.
   - **Three consecutive full-suite `npm run verify` runs in `app/`**
     (lint + typecheck + full vitest suite) green, with both wishlist
     files green inside each. Report all three runs' file/test
     tallies in the PR body. (A full suite run takes ~5–10 minutes;
     three in a row is expected and budgeted. This also satisfies the
     one-full-verify-green bar with margin.)
d. **No assertion weakened:** the C-d test still asserts the created
   row is born at 1 (`aria-pressed` true, "1 variety") AND that focus
   lands on that row; WL-12 still asserts focus returns to the Save
   trigger on Escape-close; every round-1 expectation survives verbatim
   in substance (`aria-modal` true; `aria-labelledby` resolving to the
   "Save Lonely Bloom" heading; that heading focused on open; focus
   returned to the Save trigger on close). Waiting for an outcome is
   not weakening it; dropping, loosening, rewording an expectation,
   raising a timeout, or adding a retry is. **Timeouts/retries are not
   an acceptable mechanism anywhere in this fix.**
e. **Supersession stated:** the PR body states plainly that this PR
   supersedes PR #164, carries its changes, and that PR #164 stays
   open until this PR merges. Do not close #164.
f. **Scope stayed test-only:** the diff touches only files under
   `app/tests/` (the two wishlist test files; a shared waited-focus
   helper under `app/tests/` only if one genuinely belongs there).
   Zero changes under `app/src/`, zero config/workflow changes.

## Out of scope (name-only if spotted; do not touch)

- Other test files with synchronous `activeElement` reads
  (`sheet-focus-return`, `waitlist-popup`, `wishlist-list-page`,
  `wishlist-manage`) — the gate named these as a population note for a
  future sweep, explicitly not findings for this task.
- Lighthouse CI on this repo fails pre-existing assertions
  (largest-contentful-paint, script-size `resource-summary`) recorded
  since before PR #161. A test-only diff cannot affect them. Do not
  chase them; if the red check appears on your PR, note in the body
  that it is the known pre-existing failure.
- All production code — see step 5's stop rule.
