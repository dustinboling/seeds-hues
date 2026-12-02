# Quinn gate — Slice 9 Phase C fix: variety-status mount in v2 (PR #96, runs 46829587855 + 46843657677)

Gate run by the successor Slice 9 cutover coordinator acting as Quinn, 2026-12-02.
Briefs: `muse-tasks/spa-slice-9-variety-status-v2.md` (spec) +
`muse-tasks/spa-slice-9-variety-status-v2-repair.md` (completion, with the
2026-12-02 addendum). PR head: `a151c4d` on `muse/46843657677`.
4 files, +205/−0.

## VERDICT: PASS — merge. No findings.

The defect (Phase C STOP): the app resolves API-404 variety slugs via
`GET /api/internal/variety-status/<slug>` at the API origin; v2 never had
that mount, the lookup 404'd, the fail-closed client threw, and unknown /
soft-deleted / merged variety pages 500'd on the real deployment path
(measured live on the preview: three slugs at 500 against v2's 404).

### What was checked (four axes kept separate)

- **Diff scope (evidence: directly observed).** Exactly the briefed
  surface, measured against current main: new route
  `v2/app/api/internal/variety-status/[slug]/route.ts` (+20),
  `varietyStatusRow` added to `v2/lib/repositories/catalog-read.ts`
  (+10; the pre-existing `mergedVarietyTarget` is reused unchanged),
  `catalog.varietyStatus` added to `v2/lib/services/catalog.ts` (+21),
  new test file (+154). +205/−0 — no existing line changed, no schema,
  no migrations. The sanction for the step-2 production redeploy
  (additive mount only) is met by this census.
- **Contract fidelity (evidence: code read, line by line).** The route
  mirrors the shipped seller-status sibling (thin shell, slug-shape
  guard, always 200, `Cache-Control: no-store`, `X-Robots-Tag:
  noindex`, JSON). The service classification is identical to
  `app/src/server/variety-status.ts`: absent → unknown; `deleted_at`
  set → unknown (whatever the status); active → active; merged →
  survivor slug only when the target is live (the repository's
  `activeVariety` predicate), otherwise unknown; draft/discontinued →
  unknown. Wire body `{status, merged_into}` with status ∈
  active|merged|unknown — the exact set `parseVarietyStatus` accepts;
  it throws on anything else, so the original brief bullet's "deleted"
  wording was correctly NOT followed (the app-side mount it ordered
  mirrored is the governing logic). No `{merged, null}` can be emitted.
- **Tests (evidence: directly observed).** The gate ran the new
  integration file on the PR tree: 8/8 pass against the real test D1 —
  active, absent, soft-deleted (incl. a deleted row carrying merged
  status), merged→live survivor, merged→soft-deleted target,
  merged→draft target, draft, discontinued, six invalid slug shapes;
  always-200 and the three headers pinned on every answer; plus the
  service-level classification block.
- **Starting red (evidence: directly observed).** The test file alone
  on unmodified main fails at collection (`Cannot find package
  '@/app/api/internal/variety-status/[slug]/route'` — the mount does
  not exist there). The builder's own re-proof (route removed → red)
  agrees.
- **Suite reproduction (evidence: directly observed).** The gate's full
  `npm run verify` in `v2/` on the PR tree exited 0 — lint, typecheck,
  the v2 suite, and the chained app suite (observed tail: 78 files /
  1,513 tests, the cured error-report test among them; v2 tally
  108 / 1,618 per builder + workflow). This PR's CI Verify run
  46849362968: SUCCESS. No Lighthouse run exists for this v2-only
  branch (the workflow's path behavior, also observed on PR #93);
  nothing stood unapproved.
- **Run bookkeeping (evidence: run log read).** Bench run 46843657677
  concludes "failure" solely in its trailing PR step, which collided
  with the PR the agent had already opened itself per the repair
  brief's accounting requirement; its substantive gate passed (verify
  exit 0 before the PR). The original run's WIP was a squashed snapshot
  with no merge base; the builder reconstructed the branch as current
  main + the 4 files byte-identical after verifying main's v2 base
  files match the WIP base — the gate's census against current main
  confirms the result.

### Coverage ledger

- Population: the mount's full contract surface — every variety row
  class (active / absent / soft-deleted / merged-resolvable /
  merged-unresolvable ×2 / draft / discontinued), slug-shape validity,
  headers, HTTP status, and the no-existing-behavior-change boundary.
- Checked: every class at integration fidelity against a real D1 with
  fixture rows mutated into each state; the scope boundary by diff
  census; the app's validator by code read.
- Exclusions: the merged class has no live production instance (0
  merged rows in production D1 — the checklist's standing note), so
  the merged branch is proven by contract + fixtures here and its
  first live exercise comes with the first decided duplicate hold;
  recorded plainly, not manufactured. The live re-proof of 404 truth
  (preview against the redeployed production mount) is the named
  post-merge step, not part of this gate's evidence.
- Evaluator structure: single evaluator (the coordinator as Quinn).
- Residual risk: production D1 fixture drift (a variety row class the
  fixtures don't model) — mitigated by the post-merge live re-proof on
  the real slugs that fired the STOP.

### Axes summary

- Severity: no defects found. The gated defect class (variety 500s on
  the deployment path) is closed at contract + integration fidelity,
  with the live re-proof named and next.
- Evidence: directly observed throughout.
- Coverage: complete for the brief; exclusions named above.
- Verdict: **PASS** — merge, redeploy v2 production (additive mount
  only), and re-prove 404 truth on the preview before the switch.
