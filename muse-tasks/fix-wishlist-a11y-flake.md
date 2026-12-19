# FIX — wishlist-a11y test flake: unwaited assertion on effect-driven focus (A1/A3/A4)

**Priority: high.** This flake pollutes the verify signal every gate in this
repo relies on. It has now been sighted three times; the next gate that
re-proves it green on a re-run is spending its budget on a known-bad test
instead of on the change under review.

## Symptom

Post-merge **Verify run 50482610264** on main (2026-12-19, push event, the
merged tree of PRs #162 + #163) failed **1 of 2,210 tests**:

```
FAIL tests/dom/wishlist-a11y.test.tsx > ADA harness items >
  A1/A3/A4: dialog labelled by its visible heading, heading focused on open,
  focus returned on close
AssertionError: expected 'Save to a list' to be 'Save Lonely Bloom'
  ❯ tests/dom/wishlist-a11y.test.tsx:70:49
Test Files  1 failed | 133 passed (134)
Tests       1 failed | 2209 passed (2210)
```

An earlier post-merge Verify on the **same merged tree** passed in full.
Neither merged PR touched wishlist code (PR #162 = tab bar art swap,
PR #163 = card image format pin).

### Prior sightings (same assertion family, same signature)

- **PR #161 gate (2026-12-18):** app/ verify on the PR tree ran 121 files
  passed / 13 failed; every failing file re-proved green serialized or
  alone. Recorded in the gate record as pre-existing test-infrastructure
  finding F2 — the build suites racing on a shared `dist/`, **plus** one
  wishlist focus flake.
- **PR #161 gate, v2/ chain re-run:** 133/134 files, 2208/2209 tests — the
  one failure was "a wishlist-a11y focus assertion (untouched area)", green
  alone (8/8).
- Every sighting is in a **full-suite run under load**; the file is green
  alone and green serialized, every time.

## Evidence

### E1 — The failing assertion is the FOCUS read, not the heading read

The failed line is `tests/dom/wishlist-a11y.test.tsx:70`:

```tsx
const labelledBy = dialog.getAttribute("aria-labelledby")!;
expect(document.getElementById(labelledBy)!.textContent).toBe("Save Lonely Bloom"); // line 69 — PASSED
expect(document.activeElement!.textContent).toBe("Save Lonely Bloom");               // line 70 — FAILED
```

Line 69, in the same run, **passed**: the element the dialog's
`aria-labelledby` points at held exactly the text "Save Lonely Bloom".
The heading in the DOM was correct. What failed is the next line's claim
about **where focus was** at the instant the test looked.

### E2 — The heading text is deterministic; no ambient state feeds it

The heading is a pure function of a prop the test itself supplies:

- The test renders `<SaveControl slug={SLUG} varietyName={NAME} />` with
  `NAME = "Lonely Bloom"` (test file lines 48–49, 57).
- `SaveControl` passes `varietyName` through to `ListPicker`
  (`app/src/components/wishlist/SaveControl.tsx`), which renders
  `<Sheet title={c7Title(varietyName)} …>`.
- `c7Title` is `Save ${varietyName}` (`app/src/components/wishlist/copy.ts:34`).

There is no store, context, localStorage read, or fixture state anywhere
on this path. **The earlier working hypothesis — that the heading derives
from ambient context state (a variety/list name left behind by earlier
tests) — is disproven by E1 + E2.** Do not chase state leakage; it is not
there. (Cross-test DOM leakage is also already handled: `tests/setup.ts`
registers Testing Library `cleanup()` in an `afterEach`.)

### E3 — The received value is the trigger button the test itself focused

"Save to a list" is `C1_SAVE` (`copy.ts:11`) — the Save trigger's label.
The test does, in order (test file lines 57–64):

```tsx
const save = await screen.findByRole("button", { name: "Save to a list" });
save.focus();
fireEvent.click(save);
const dialog = await screen.findByRole("dialog");
```

So at assertion time, `document.activeElement` was still the trigger the
test had focused — focus simply **had not moved yet**. The assertion read
pre-effect state and reported it as a heading mismatch.

### E4 — Focus moves in a passive effect; nothing orders the test after it

`Sheet` applies initial focus in a **passive** `useEffect`
(`app/src/components/ui/Sheet.tsx`, the "Initial focus" effect):

```tsx
useEffect(() => {
  (initialFocusRef?.current ?? headingRef.current)?.focus();
}, []);
```

React flushes passive effects asynchronously through the Scheduler — not
synchronously with the DOM commit. Testing Library's `findByRole` polls
on a 50 ms timer and resolves the moment the dialog is *queryable*, i.e.
as soon as the portal commits. **No ordering exists** between "dialog
present in DOM" and "passive effects from that commit have run". When
the machine is idle the effect flush wins the race and the test passes;
under full-suite CPU load the poll can resolve first, the test's next
line runs synchronously, and it reads the still-focused trigger.

The click path widens the window: `SaveControl.open()` awaits a second
`fetchMembership()` before `setPickerOpen(true)`, so the dialog commit
and its effect flush are separated from the test's awaits by promise and
timer interleavings that shift with load. The A1/A3/A4 case is also the
file's **first** test — cold module/JIT state in its worker makes its
timing the least settled in the file.

### E5 — The focus-RETURN assertion (line 76) has the same structure

```tsx
fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
await waitFor(() => {
  expect(screen.queryByRole("dialog")).toBeNull();
});
expect(document.activeElement).toBe(save); // line 76
```

Focus restoration also happens inside `Sheet` — in the **cleanup of a
passive effect** (the inert/scroll-lock effect's teardown calls
`opener.focus()`). The `waitFor` above only waits for the dialog to
leave the DOM; it does not wait for the cleanup's `focus()` to land. It
has not been the observed failure yet, but it is the same unwaited
read of effect-driven focus and belongs to the same fix.

### E6 — A twin assertion exists in a sibling wishlist test

`tests/dom/wishlist-save-picker.test.tsx` (≈line 261 at the time of
writing) asserts the same thing the same way after opening the picker:

```tsx
expect(document.activeElement!.textContent).toBe("Save Lonely Bloom");
```

Same component, same passive-effect focus, same unwaited read. It has
not flaked on record yet; it is the identical latent defect.

## Root cause (confirmed — state it in the PR body with this evidence)

**The test asserts effect-driven focus synchronously.** `Sheet` moves
focus in a passive `useEffect`; `findByRole("dialog")` resolves on DOM
commit; nothing guarantees the effect has flushed before the test's next
assertion runs. Under full-suite load the assertion intermittently reads
the pre-effect focus (the "Save to a list" trigger) and fails with a
message that misleadingly looks like a heading-text mismatch. Production
behavior — heading focused on open, focus returned to the trigger on
close — is the specified ADA behavior (A1/A3/A4) and is **correct**;
only the test's observation of it is racy.

## What to do

Test-side fix only. **Do not change any production code** (`src/`):
not `Sheet`, not `ListPicker`, not `SaveControl`, not `copy.ts`.

1. **Reproduce first if you can.** Run the single file in a loop
   (e.g. 20×) and/or under CPU load and record whether the flake
   appears before your change. A non-reproduction does not block the
   fix — the mechanism is established by the CI log (E1) and the code
   structure (E4) — but report the counts either way.
2. **In `tests/dom/wishlist-a11y.test.tsx`, A1/A3/A4:** replace the
   synchronous focus read at line 70 with a **waited** assertion of the
   same outcome — e.g. `await waitFor(() => expect(document.activeElement)
   .toBe(<the labelled-by heading element>))`. Asserting identity with
   the heading element (the one line 69 already resolves) is preferred:
   it is the same user-visible behavior, stated more strongly. The
   expected value does not change: focus lands on the heading whose
   text is "Save Lonely Bloom".
3. **Same treatment for the focus-return assertion at line 76:** wait
   until `document.activeElement` is the save trigger instead of
   reading it immediately after the dialog-gone `waitFor`.
4. **Audit the rest of `wishlist-a11y.test.tsx`** for any other
   synchronous read of effect-driven focus and fix the class, not just
   the observed line. (DOM-state assertions — attributes, text,
   classes — are committed synchronously and are not in this class;
   leave them alone.)
5. **Fix the twin** in `tests/dom/wishlist-save-picker.test.tsx` (E6)
   with the identical waited pattern, if it indeed has the identical
   unwaited structure. This file is in scope **only** for that
   assertion. Any other file where you spot the pattern: name it in
   the PR body, do not touch it.
6. If — contrary to E1–E4 — your investigation produces evidence the
   defect is in production code rather than the test's observation,
   **STOP. Do not change production behavior.** Leave the test as is
   and report the evidence in the PR body instead.

## Acceptance checks (all required; report each in the PR body)

a. **Root cause stated with evidence** in the PR body: which assertion
   failed, what focus state it read, why no ordering guarantees the
   passive-effect flush before it, and why it only fails under load.
   (The diagnosis above may be quoted; if your investigation corrects
   any part of it, say what changed and show the evidence.)
b. **The fixed test establishes what it asserts:** every assertion in
   the file about focus position explicitly waits for that focus state
   (no synchronous read of effect-driven focus remains in
   `wishlist-a11y.test.tsx`). The test no longer assumes ambient
   timing; the state it needs is awaited explicitly.
c. **Verify green, three consecutive full-suite runs:** `npm run
   verify` in `app/` (lint + typecheck + full vitest suite) green,
   with `tests/dom/wishlist-a11y.test.tsx` green inside **three
   consecutive full-suite runs** — not three single-file runs. Report
   all three runs' file/test tallies in the PR body. (A full suite run
   takes ~5–6 minutes; three in a row is expected and budgeted.)
d. **No assertion weakened:** A1/A3/A4 still assert the same
   user-visible behavior with the same expected values — `aria-modal`
   true; `aria-labelledby` resolving to a heading whose text is
   "Save Lonely Bloom"; that heading focused on open; focus returned
   to the Save trigger on close. Waiting for an outcome is not
   weakening it; dropping, loosening, or rewording an expectation is.
e. **Full PR-body accounting:** checks run and their results, the
   three tallies from (c), the reproduction attempt from step 1
   (counts, before and after), the twin's disposition (E6), and any
   other sightings of the pattern found during the audit in step 4/5.

## Scope

**In scope:**
- `app/tests/dom/wishlist-a11y.test.tsx`
- `app/tests/dom/wishlist-save-picker.test.tsx` — only the twin
  assertion from E6
- `app/tests/unit/wishlist-fixtures.ts` / `app/tests/unit/wishlist-queries.ts`
  — only if a shared waited-focus helper genuinely belongs there

**Out of scope:**
- All production code under `app/src/` — see step 6's stop rule
- Every other test file (report pattern sightings in the PR body)
- Vitest config, CI workflows, timeouts — raising a timeout or adding
  a retry is **not** an acceptable fix for this defect; the assertion
  must wait for the state it checks

## Standing approvals

Running this repo's own code — installs, builds, tests, verify suites —
is standing-approved (Dustin, 2026-12-04). No per-run go-ahead is
needed or expected.
