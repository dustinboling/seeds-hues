# Repair — admin-reads-fail-loud (PR #98): merge main, resolve the one conflict

PR #98 (branch `muse/46920328108`, task `admin-reads-fail-loud.md`)
passed Quinn's gate (PASS WITH NOTES — record:
`QUINN-GATE-admin-reads-fail-loud.md` on main; full app verify
reproduced at the gate: 80 files / 1,544 tests; starting red 23
behavioral failures). It is unmergeable for exactly one mechanical
reason:

- PR #100 has since merged. The ONLY conflict between this branch
  and current main is `app/tests/build/slice2-surface.test.ts`,
  where both PRs independently made the same post-cutover
  adaptation (follow the segmented sitemap index in a live-data
  build test).

## The repair (this branch only)

1. Merge current `main` into this branch.
2. Resolve `app/tests/build/slice2-surface.test.ts` by keeping
   MAIN's version of the sitemap-index adaptation (PR #100's,
   already gated — the same resolution PR #99 used). No other file
   should conflict; if one does, stop and say so in the PR body
   rather than improvising.
3. Change NOTHING else: no source edits, no test edits beyond the
   conflict resolution above.
4. `npm run verify` in app/ must be green on the merged tree
   (expect 80 files / 1,544 tests, or a delta explained in the PR
   body by the merged main content alone). Append the result to
   PR #98's body under the existing Gate record section as the
   repair confirmation.
