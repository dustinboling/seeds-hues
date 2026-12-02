# Quinn Gate — admin-session-cookie-path-fix (PR #100)

**Verdict: PASS WITH NOTES** — 2026-12-02. Gate run by Quinn (independent
reproduction, not the maker's claims).

## The defect under repair (diagnosed 2026-12-02, post-flip)

The SPA admin rendered an empty review queue ("Nothing waiting", "You
have 0 pending reviews") while production D1 held 1,155 pending review
items. Root cause: `adminSessionCookie()` composed
`sf_admin_session` with `Path=/admin`; the SPA's client-side admin
reads live at `/api/internal/admin/*`, where an RFC 6265 §5.1.4
path-match withholds a `Path=/admin` cookie. Every read arrived at
v2's gate unauthenticated → 401 signed_out (verified live on both
origins at diagnosis) → the app pages kept their initial empty state.
Severity: Critical (a core admin function silently wrong for every
signed-in admin; no workaround inside the product). Chronic, not
sporadic: built into the port's path layout, invisible to every prior
gate because test clients pass Cookie headers by hand and no gate ran
a standards-faithful cookie jar across the app's real path layout.

## What was checked

- **Diff vs brief** — exact: `Path=/admin` → `Path=/` in
  `adminSessionCookie()` + the clear cookie; new
  `clearLegacyAdminSessionCookie()`; legacy clear appended on BOTH
  verify routes and BOTH sign-out paths; the internal sign-out row
  returns both clears. Supporting plumbing in
  `v2/lib/api/write-route.ts` (array-valued headers appended per
  entry) is required for two Set-Cookie headers through the router
  and changes nothing else — inspected line by line.
- **Full verify reproduced locally** (gate worktree, PR head):
  exit 0 — v2 suite **109 files / 1,626 tests**, chained app suite
  **78 files / 1,513 tests**. (The PR body's accounting cited only
  the app tally; both are reproduced here.)
- **Targeted suites**: the new cookie file + the two touched suites —
  53/53 pass.
- **Starting red, reproduced by the gate**: the PR's test files alone
  on the pre-fix tree → **all 8 new cookie tests FAIL**, including
  the jar test ("presents sf_admin_session for BOTH
  /api/internal/admin/home and /admin") and the shadowing scenario.
- **Fidelity of the key evidence**: the jar test drives the REAL
  route handlers with REAL services on a throwaway D1 through a
  hand-rolled RFC 6265 jar (§5.1.4 path-match, §5.4 ordering) — the
  exact seam that failed in production, at integration fidelity.
  It is not a browser; the browser leg is the return condition below.

## Notes

1. **Out-of-brief change, accepted**: `app/tests/build/
   slice2-surface.test.ts` teaches a live-data build test to follow
   the post-cutover segmented sitemap index. Assertions unchanged;
   the workflow gate could not go green without it. The same
   adaptation appears in PR #98 and is their merge-conflict source.
2. **Coverage boundary (return condition)**: the human-interaction
   pass on the live domain — Hue's signed-in drive post-deploy:
   admin home `totalWaiting` must equal D1's pending total,
   `/admin/review?queue=duplicates` must list items 1242 + 1243,
   the listings queue total must equal D1's pending
   listing_match + new_variety count. Until that drive reports, the
   interactive verdict rests on the jar-fidelity evidence above and
   is PASS WITH NOTES, not a clean PASS.
3. Evaluator structure: single evaluator (Quinn). The defect class
   is mechanical (cookie scope), not a severity-judgment call.

## Merge + deploy

Merged on this verdict. Deploy = v2 redeploy (og / API origin); the
app needs no redeploy for this PR. Post-deploy HTTP proofs: signed-out
reads still 401 on both origins; the live signed-in numbers ride the
return condition in note 2.
