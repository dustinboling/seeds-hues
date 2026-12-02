# Quinn gate — homepage packet crop cards show the Latin name (PR #99)

**Verdict: PASS** (2026-12-02, Hue's verification seat). Bench run
46920563318; brief `muse-tasks/home-packet-card-latin.md`; merged as
908c312; deployed from merged main as seeds-hues-app version
a9bc57a4-6e46-4a92-90c7-124648e1ee1f.

## Diff review (line by line)

- `app/src/components/home/HomeBrowse.tsx` (+5): renders
  `<span className="packet-card-latin"><i>{c.latinName}</i></span>` inside
  the packet card's name zone when `latinName` is non-null — exactly the
  brief, mirroring the /crop index's `crop-card-latin` pattern.
- `app/src/templates.css`: `.packet-card-name-zone` becomes a fixed-height
  (7rem) centred column with a 0.25rem gap; `.packet-card-latin` is 0.875rem,
  muted, `overflow-wrap: break-word`, no truncation. Budget comment in the
  CSS accounts for 2 name lines + 3 Latin lines.
- `app/tests/dom/home-browse.test.tsx` (+47): the three briefed tests.
- The run's repair round also touched `app/tests/build/slice2-surface.test.ts`
  (live-sitemap fetch vs the post-flip segmented index). During the gate,
  PR #97 landed its own Quinn-gated version of that same fix; the merge
  resolution kept main's, so the merged PR diff is exactly the three
  briefed files (+73/−1). The discarded variant was equivalent-or-stronger;
  no assertion anywhere was weakened.

## Test proof

- New tests green on the PR tree (file 9/9). Mutation: with the component
  and CSS reverted to base and the tests kept, the two Latin-presence
  tests FAIL; the null-structure test passes on base by design (regression
  guard). Pre-existing tests pass on both trees.
- `cd app && npm run verify` reproduced locally on the merged tree:
  exit 0 — 78 files / 1,516 tests. `npm run build` green (PWA proof
  passed). Workflow gate: v2 verify passed before the PR was created.

## Real-render proof at 390px

Playwright Chromium (headless shell) against the locally built + served
PR tree, which prerenders from live production data:

- All 12 resting packet cards render their Latin name fully inside the
  card; none clipped (`scrollHeight ≤ clientHeight`, bounds inside card).
- Two-line Latin wraps inside the card (Delphinium "Delphinium elatum /
  D. x belladonna", Echinacea "Echinacea purpurea / E. angustifolia").
- No horizontal overflow: every card scrollWidth == clientWidth;
  document 390 == 390.
- Equal heights: every row 452px; name zone uniform 112px.
- Synthetic worst case injected into a live card (name "Kiss Me Over the
  Garden Gate", 2 lines; Latin "Agastache foeniculum / A. rugosa
  hybrids", the catalog's longest at 40 chars): fits the zone with
  headroom, no overflow.
- Screenshot: goal workspace `hidden_files/crop-latin-packet-grid-390.png`.

The same measurement against the live domain is environment-blocked from
this VM (Chromium egress tunnel failure — the standing limitation) and is
owed via Hue's cloud-browser route; it does not block the merge, per the
precedent of the Slice 9 gates.

## Post-deploy live verification (served HTML, real domain)

- Homepage 200: 12/12 resting packet cards carry a visible
  `packet-card-latin` line, including newly applied Tagetes spp. and
  Cucurbita spp.
- /crop 200: **118 `crop-card-latin` lines** — every crop with a Latin
  name shows it (the deploy's rebuild refreshed the prerenders with the
  new data).
- /crop/snapdragon 200; unknown variety → 404 "Page not found"; home
  title intact.

## Notes

- Design note (not a finding): the fixed zone grows 3.5rem → 7rem so the
  worst case fits without truncation; typical cards carry more air around
  the name. Dustin's phone pass is the aesthetic judge.
- First-pass accounting: 1 repair round, defect class = pre-existing
  test broken by the flip's segmented sitemap (not by this change).
- Wonder review step: not wired in this repo's workflow yet, and the
  repo lacks the MODEL_API_KEY secret (Dustin's to add, per the
  2026-12-02 audit) — recorded here so the gap is visible, per the new
  standard-bench-flow ruling.
