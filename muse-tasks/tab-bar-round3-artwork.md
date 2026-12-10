# Tab bar ROUND 3 — richer painted artwork, v3 art base (Item TAB)

**STATUS: dispatched 2026-12-09 at Dustin's direction.** The painted redo (PR #140)
shipped and passed its gate, and Dustin rejected it live anyway: "You guys can do
better on that tab bar." Round 3 is an **artwork-only** round: Elena has painted a
genuinely richer set (jewel Crops disc, scene medallions, a plate with depth) to the
**same locked geometry and construction**. Nothing about the bar's mechanics,
geometry, tokens, or behaviour changes. The design authority is unchanged and in
the repo:

- `tab-bar-redesign-painted/MINA-SPEC-painted-tabbar.md` — the mechanics spec. **It governs.**
- `tab-bar-redesign-painted/tabbar.lock.json` — the geometry/token lock. Every value LOCKED.
- `tab-bar-redesign-painted/ELENA-ART-REQUIREMENTS.md` — how the artwork is produced and its measured coordinates.
- `tab-bar-redesign-painted/artwork-round3/` — the Round 3 exports + PROMPTS.md + CREATION.md (Elena's measured creation note).
- `tab-bar-redesign-painted/CONSULT-round3-mina-iris-ada.md` — the Round 3 consult: Mina's confirmation that this round is artwork-only, Iris's palette guardrails, and Ada's label-band sampling check. Elena's measured note records one lock-inherent clarification: the four locked Ø132 seats necessarily cross label-band rows 276–279, so 464 seat pixels there are darker than paper-deep; excluding those locked seat discs, the band has zero sub-floor pixels, and no label glyph can touch the seat sliver. Do not compensate for that locked construction in CSS.

## The artwork

The same ten WebP files, painted fresh by Elena (no Round 2 file is filtered,
recolored, or reworked), published byte-identical at the **versioned base**

`https://media.hues.flowers/seeds/tabbar/v3/<file>`

`tab-plate.webp` (1170×336) · `crops-disc.webp` (222×222) ·
`tab-home.webp` / `tab-home-lit.webp` · `tab-varieties.webp` / `tab-varieties-lit.webp` ·
`tab-sellers.webp` / `tab-sellers-lit.webp` · `tab-search.webp` / `tab-search-lit.webp` (96×96 each)

The v3 base exists so no client can be served a stale cached Round 2 painting under
a reused URL. The component references those URLs, exactly as the main site's shell
references its media-hosted art. Do **not** copy the art into `app/public`, do not
substitute any existing brand file, and do not redraw any part of the bar in CSS.

## What changes

Build surface is the live SPA in `app/` only. `v2/` is the rollback copy — **do not touch v2**.

1. **`app/src/components/TabBar.tsx`** — one string: `ART_BASE` becomes
   `https://media.hues.flowers/seeds/tabbar/v3`. Nothing else in the component.
2. **`app/tests/dom/tabbar-gate-helpers.tsx`** — the duplicate of the art base
   string gets the same bump, and any other test, fixture, or source file that
   names the old base (`grep -rn "seeds/tabbar"` across `app/` and update every
   hit that refers to the live bar's art; historical records outside `app/` are
   not yours to rewrite).
3. **`app/tests/dom/tabbar-plate.test.tsx`** — point `ARTWORK_DIR` at
   `tab-bar-redesign-painted/artwork-round3`, so P1 measures the Round 3
   archive exports rather than silently re-checking Round 2. This is a
   test-evidence correction only; do not weaken or remove any assertion.
4. **Nothing else.** No CSS, no tokens, no lock change, no behaviour change, no
   CSP change (the media origin is already in the public policy; the admin policy
   stays without it — PR #140's F-4 disposition stands).

## Tests first

Record the starting `app/` verify first. Then change only the test side —
the helper's `ART_BASE` to v3 and `ARTWORK_DIR` to `artwork-round3` — and run
the relevant tab-bar tests before touching the component. That run must be
recorded red where the still-unbuilt component serves the old art base, while
P1 measures the Round 3 archive. Only then bump the component's `ART_BASE`
and confirm:

- The P1–P14 artwork assertions pass against the v3 references and Round 3
  archive (natural sizes 1170×336 / 222×222 / 96×96, rendered-rect squeeze
  test, lit swap per route, glow discipline, seat alignment, press + flourish,
  forced-colors, label lock). If any other assertion hard-codes the old base
  URL, update it to the v3 base; **strengthen, never weaken**: no assertion may
  be deleted or loosened to reach green.
- `npm run verify` green in `app/` (lint + typecheck + vitest). The workflow's
  v2 gate stays green because v2 is untouched.

## Hard rules

- **The lock governs.** Any geometry, colour, or type value not in
  `tabbar.lock.json` is a defect, not a choice. This run changes no such value.
- If the v3 art's measured coordinates (CREATION.md in `artwork-round3/`) and the
  lock disagree, stop and say so in the PR body rather than compensating in CSS.
- Grep your own diff for every name you reference before finishing.
- **Builder accounting in the PR body — complete, not blank** (PR #140 was HELD
  for a blank accounting; do not repeat it): starting verify output, the
  tests-first record, tests added/changed per file, final verify output, and
  the full-diff tally.

## Out of scope

No other navigation surface; no set changes; no v2 changes; no hide-behaviour
changes; no instrumentation; no artwork production (the set is finished and
published — if a published v3 file is missing or wrong-sized, stop and say so
in the PR body instead of working around it).
