# Tab bar art swap — art-set v6: the main site's stitch (plate build v7)

## Why

Dustin, 2026-12-19, with a screenshot of the live bar (art-set v5, the
v6-built leather plate): **"It looks like the center button has an
eyebrow. Look at the main site's stitching and apply it to this tab
bar."**

In the live plate, the tan leather collar wrapped around the Crops disc
arches over it as a bare beige dome — the eyebrow — and the seat-well
tiles peek above the bar's top edge as small tan bumps behind the side
medallions. The plate has been repainted (build v7) with both defects
removed and the stitch replaced by the main site's own stitch. This
task is the art swap only: **one line changes.**

## The new art (already built, uploaded, and verified — do NOT repaint)

Art-set folder **v6** at `https://media.hues.flowers/seeds/tabbar/v6/`
(R2 bucket `hues-media`, key prefix `seeds/tabbar/v6/`). Naming, keep it
straight: the art SET is v6; the plate BUILD inside it is v7.

| File | Bytes | What it is |
|---|---|---|
| tab-plate.webp | 23,944 | **NEW v7 plate** — main-site stitch, no collar, no bumps |
| crops-disc.webp | 84,624 | v5 disc, byte-identical to the live set |
| tab-home.webp / tab-home-lit.webp | 33,686 / 31,764 | v5 medallions, byte-identical |
| tab-varieties.webp / tab-varieties-lit.webp | 29,906 / 28,838 | byte-identical |
| tab-sellers.webp / tab-sellers-lit.webp | 26,118 / 24,928 | byte-identical |
| tab-search.webp / tab-search-lit.webp | 30,046 / 29,384 | byte-identical |

Every file was verified live after upload: HTTP 200, `image/webp`,
served byte size equal to the source file; the nine medallion/disc
files' R2 etags equal their local MD5s, proving byte-identity with the
currently live v5 set.

### What the v7 plate is (for the gate's visual verdict)

- **The stitch is hues.flowers' own**, taken from the main site's live
  tokens CSS: `--card-stitch: 1.5px dashed rgba(146, 113, 40, 0.45)`,
  `--card-stitch-offset: -7px`, gold-3 `#927128`. One fine, quiet,
  single dashed line in muted gold — NOT shaded thread, NOT a raised
  collar, NOT leather tooling. Dash rhythm (9 on / 3 off @3x) was
  measured from Chromium's rendering of that exact token.
- **Path** (Dustin's seamless-path spec of 2026-12-17, kept): one
  unbroken line, left edge to right edge — straight run inset 21 px @3x
  (7 CSS px) below the bar's top edge, arcing around the disc's contour
  at the same uniform 21 px from the disc's rim, over the button.
- **Collar/dome: removed entirely.** No arch, ring, halo, or raised
  material above or around the disc; the disc's own gold rim is the
  only circle. (Build-verified: 0 visible pixels above the panel edge
  line outside the disc and the stitch band; the old plate has 7,290.)
- **Seat bumps: removed.** The well tiles are clipped at the bar's top
  edge; nothing protrudes above the top edge except the centre disc
  itself. (Build-verified: 0 visible pixels above the edge at every
  seat; the old plate has 611 per seat.)
- Everything else is the current plate: cream panel, seat wells below
  the stitch line, label zone. Geometry is LOCKED and unchanged:
  canvas 1170×336 @3x, disc centre (585,141) r=111 @3x, seats Ø54 CSS
  at y=70 CSS.

## The change

`app/src/components/TabBar.tsx`, line 9:

```ts
const ART_BASE = "https://media.hues.flowers/seeds/tabbar/v5";
```

→ `.../seeds/tabbar/v6`. That is the whole code change. Update the
tab bar tests that pin the art base / file inventory to the new base,
assertions updated to the new expected values, never weakened.
`app/src/design-system/tabbar.lock.json` records geometry and tokens
only (confirmed in the v5-swap round): do not change any geometry
value; touch the lock file only if it carries an art-version entry,
and say in the PR body whether it did.

## Standing approval

Dustin's standing auto-approval (2026-12-04) covers running this repo's
own code — installs, builds, tests, verify suites — for this task. No
per-step approval is needed or expected.

## Acceptance checks (ALL required; report each in the PR body)

(a) **Verify green:** `npm run verify` in `app/` exits 0, AND the
    workflow's v2/ chain verify exits 0. Report BOTH tallies (files /
    tests) — the app/ tally is the one this app/ change is judged on;
    a body citing only the v2/ tally will be returned.
(b) **Visual SOP, verdict stated separately from functional:** rendered
    screenshots of the built app at 390×844, 768×1024, and desktop,
    with the tab bar visible. The PHONE screenshot must show, and the
    PR body must explicitly confirm, all three:
    1. NO collar, dome, or "eyebrow" over the Crops disc — the disc's
       gold rim is the only circle on it;
    2. NO tan bumps above the bar's top edge behind the side
       medallions — nothing protrudes above the top edge except the
       centre disc;
    3. the stitch reads as the main site's fine dashed gold line —
       quiet, single, dashed — running continuously across the top of
       the bar and around the disc's contour, NOT as shaded/raised
       thread and NOT as floating arcs detached from the bar.
(c) **Geometry:** rendered-rect measurements of the disc and one flank
    medallion against the lock geometry (disc 222 @3x centred
    (585,141); medallions 132 @3x on the seats) — measured from the
    rendered elements, not eyeballed from the screenshot.
(d) **Safari 13:** the built CSS/JS banned-pattern scan stays clean
    (no color-mix, inset shorthand, flex gap, aspect-ratio, @container,
    @property, or post-Safari-13 JS syntax/APIs introduced).
(e) **Scope:** the diff is the ART_BASE line and its tests only. No
    layout, component, geometry, token, or other-file changes. If the
    swap seems to need anything more, stop and say so in the PR body
    instead of expanding scope.
(f) **PR-body accounting (required in full):** the change made; the
    per-check results for (a)–(e) with the actual tallies and
    measurements; the three visual confirmations from (b) stated one
    by one. A bare-template PR body is a known chronic defect in this
    pipeline (flagged at the gates of PRs #161, #163, #165) — do not
    repeat it.

## Out of scope

- No repainting or re-uploading art; the v6 set above is final.
- No changes to the wishlist tests, the image pipeline, the service
  worker, or any page/component beyond TabBar's art base and its tests.
- Do not merge; the gate + watchdog + auto-deploy flow owns merging.
