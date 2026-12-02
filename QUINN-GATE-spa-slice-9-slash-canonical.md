# Quinn gate — Slice 9 Phase C fix: prerendered pages at canonical slash-less URLs (PR #94, run 46826536551)

Gate run by the successor Slice 9 cutover coordinator acting as Quinn, 2026-12-01/02.
Brief: `muse-tasks/spa-slice-9-slash-canonical.md` (main `62905d4`).
PR head: `76f8dfd` on `muse/46826536551`. 2 files, +194/−0.

## VERDICT: PASS — merge. No findings.

The defect (Phase C rehearsal measurement): the Worker entry passed the
ASSETS binding's directory redirect straight through, so every prerendered
page 307'd from its canonical slash-less URL to the slash form (and the
slash form served 200 as a duplicate), against production v2's shape
(slash-less 200, slash form redirected to it) and Bea's §8.2 parity
contract.

### What was checked (four axes kept separate)

- **Diff scope (evidence: directly observed).** Exactly the briefed
  surface: `app/server/worker-handler.ts` (+55: `isDirectoryRedirect` +
  the asset-step interception) and `app/tests/unit/worker.test.ts` (+139:
  8 tests). No `serve.ts` change — gate-verified as correct (below). No
  other file, no behavior change to the PR #90 bypass (its tests stay
  green and its precedence in the step is untouched).
- **Suite reproduction (evidence: directly observed).** Gate re-ran
  `npm run verify` in `app/` on the PR tree from a clean `npm ci`:
  78 files / 1,513 tests, all passed — identical to the builder's tally.
  This PR's CI: Verify run 46830824717 SUCCESS; Lighthouse CI run
  46830824505 SUCCESS (both approved at PR opening per standing order).
- **Starting red (evidence: directly observed).** The PR's test file
  alone on the unmodified main tree: 6 of the 8 new tests FAIL (every
  behavior the fix adds); the 2 pins for fall-through/unchanged behavior
  pass on both trees, as designed; all 42 pre-existing file tests pass.
  On the PR tree all 48 pass.
- **Real-binding drive (evidence: directly observed, highest fidelity
  available pre-deploy).** The gate built the Worker
  (`npm run build:worker`) and served it under `wrangler dev` with the
  preview config — real workerd, real ASSETS binding over the real
  `dist-worker/client`, live API base. Results:
  - `/crop`, `/about`, `/about/data`, `/about/bot`, `/privacy`,
    `/terms`, `/api-docs`, `/offline` → **200, no Location** (pre-fix
    baseline on the deployed preview: `/crop` → 307 → `/crop/`).
  - Each slash form (`/crop/`, `/about/`, `/about/data/`, `/privacy/`)
    → **301, one hop, to the slash-less canonical**; query preserved
    (`/crop/?utm_source=x` → 301 `/crop?utm_source=x`).
  - `/` → 200; `/sw.js` → 200 (real file untouched); `/variety` (SSR)
    → 200 (regression check).
  - The internally refetched `/crop` answer carries the full real page
    (124,292 bytes, title "Flower seed crops | seeds.hues.flowers",
    canonical `https://seeds.hues.flowers/crop`) and the preview shield
    header `X-Robots-Tag: noindex, nofollow` — i.e. it passed through
    `respond()` as the brief required.
- **serve.ts verdict (evidence: code read + rehearsal measurement).**
  Not needed, with the reason: the Node harness reads `dist/client`
  files directly; a directory path fails its file read and falls
  through to the renderer, so it never emitted the binding's 307. The
  entries are behaviorally identical on this class with the fix
  Worker-entry-only — matching the previous coordinator's Phase C
  finding ("the serve harness already behaves correctly").

### Coverage ledger

- Population: all paths the asset step can answer — prerendered pages
  (8 routes), root, real files, SSR routes, unknown paths, slash and
  slash-less forms, GET/HEAD, query-carrying forms.
- Checked: every stratum above, at stub fidelity (unit tests) and at
  real-binding fidelity (workerd drive). The filtered-homepage bypass
  (PR #90) is covered by its existing tests staying green in the full
  suite; it is not re-driven here because this diff does not touch its
  code path (precedence in the step verified by diff read).
- Exclusions: no browser leg — this change is edge redirect behavior
  with no interactive flow; the human-interaction pass does not apply.
  The deployed-edge re-proof (preview Worker after redeploy from merged
  main) is a named post-merge step in the cutover sequence, not part of
  this gate's evidence.
- Evaluator structure: single evaluator (the coordinator as Quinn), per
  this lane's standing practice for bench gates.
- Residual risk: a prerendered route added between this gate and the
  switch would ride the same generic mechanism (no route list exists to
  go stale); the day-0 crawl after the switch re-checks every canonical
  URL on the live site regardless.

### Axes summary

- Severity: no defects found. The gated defect class (307/duplicate
  slash forms) is closed at both fidelities.
- Evidence: directly observed throughout (suite reproduction,
  starting-red run, workerd drive) — nothing rests on the maker's word.
- Coverage: complete for the briefed change; exclusions named above.
- Verdict: **PASS** — merge. Post-merge: redeploy the preview from
  merged main and re-prove the slash behavior on the deployed edge
  (cutover step 3) before the switch.
