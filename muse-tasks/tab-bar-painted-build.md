# Tab bar REDO — painted artwork construction (Item TAB, supersedes PR #139's material)

**STATUS: DISPATCHED 2026-12-08 at Dustin's direction.** PR #139 shipped the D1 tab bar
re-expressed in CSS primitives (flat panel, outline SVG icons, the favicon in a CSS
circle). Dustin rejected it on sight ("Compare that mess with the main website's tab
bar. Incomparable quality."). This run rebuilds the same bar — same tabs, same settled
behaviours — in the main website's construction: **painted artwork assembled over
token-locked geometry**. The design authority for this run is in the repo:

- `tab-bar-redesign-painted/MINA-SPEC-painted-tabbar.md` — the mechanics spec. **It governs.**
- `tab-bar-redesign-painted/tabbar.lock.json` — the geometry/token lock. Every value LOCKED.
- `tab-bar-redesign-painted/ELENA-ART-REQUIREMENTS.md` — how the artwork was produced and its measured coordinates.
- `tab-bar-redesign-painted/artwork/` — the ten painted exports + PROMPTS.md + CREATION.md (Elena's measured creation note) + proofs.

## The artwork

Ten WebP files, painted by Elena, already published byte-identical at
`https://media.hues.flowers/seeds/tabbar/<file>` (the main site's hosting pattern —
media-hosted, self-hosted, never repo-local, never the favicon):

`tab-plate.webp` (1170×336) · `crops-disc.webp` (222×222) ·
`tab-home.webp` / `tab-home-lit.webp` · `tab-varieties.webp` / `tab-varieties-lit.webp` ·
`tab-sellers.webp` / `tab-sellers-lit.webp` · `tab-search.webp` / `tab-search-lit.webp` (96×96 each)

The component references those URLs, exactly as the main site's shell references its
media-hosted art. Do **not** copy the art into `app/public`, do not substitute any
existing brand file, and do not redraw any part of the bar in CSS.

## What changes

Build surface is the live SPA in `app/` only. `v2/` is the rollback copy — **do not touch v2**.

1. **`app/src/components/TabBar.tsx`** — rebuilt to the spec §4 structure (mirror of the
   main site's `TabBar`): a plate layer (`<img>` of tab-plate) + a tabs layer; each flank
   tab is an `<img>` medallion that swaps to its `-lit` painting when active; Crops is an
   `<img>` disc with `data-glow` when active and the press flourish (§6.3). Art imgs are
   `alt=""` / `aria-hidden="true"`; labels are real text. Active matching is PR #139's,
   unchanged (Home `/`; Varieties `/variety…`; Crops `/crop…` or `/series…`; Sellers
   `/seller…` or `/state…`; Search `/search…`), from Vike page context so prerendered
   HTML carries the right lit art, glow, and `aria-current` per route. Deleted with the
   old construction: `.tabbar-content`, `.tabbar-slot`, `.tabbar-stem`, the disc's span
   wrapper, the SVG icon imports' use in this component.
2. **`app/src/shell.css`** — the tab bar section is rewritten to spec §5: every dimension
   reads a `--comp-tabbar-*` token; the nav has **no background and no border** (the
   painting is the panel); plate layer top-anchored/full-height with the always-rendered
   continuation panel (§8.4); labels in-flow via the link's `padding-top` (§5.2); press
   `scale` on the standalone property; `seeds-flourish` keyframes on standalone
   `rotate`/`scale`, never `transform`; forced-colors rules per §8.5; `display: none`
   at ≥768px stays.
3. **`app/src/components/useHideTabBar.ts`** — behaviours untouched. Only the two
   geometry constants re-derive (spec §8.2): the Bar A height seed **64 → 112**, and the
   plate-rise constant **20 → 0** (find them by value/comment; the disc and hump now live
   inside the 112px plate box, so nothing rises above the nav's box). Hide travel token
   `calc(100% + 40px)` unchanged; clearance stays the measured formula
   (`--tabbar-h + 28px + S`, spec §8.3).
4. **Tokens** — the lock's values enter the app token system at its source (the token
   mirror that `app/scripts/gen-tokens-css.mjs` generates `tokens.css` from — find it,
   don't hand-edit the generated file), exposing the `--comp-tabbar-*` properties of
   spec §9. Retire the PR #139 bar tokens the spec §9 lists (`-background`, `-border`,
   `-text`, `-active-text`, `-dot`) from the bar's use. Keep a copy of the lock at
   `app/src/design-system/tabbar.lock.json` (byte-identical to
   `tab-bar-redesign-painted/tabbar.lock.json`) as the component's governing record.
5. **Desktop header is out of scope** — untouched, including its stem-rule treatment.

## Tests first

Write the discriminating tests **before** implementing and record them failing against
the current (PR #139) bar: the spec §10 list — carried-over AH1–AH9 / H1–H6, H8–H11,
H13–H19 / D-H1 / D-H2 with the re-derived numbers of §8.2–8.3, plus the new artwork
assertions **P1–P14** (art natural sizes; rendered-rect squeeze test at 390 and 320
with `max-width: none`; no-CSS-drawn-bar computed-style + source checks; lit swap per
route incl. `/series` + `/state`; glow discipline; seat alignment ±0.5px; press scale
+ flourish sampling + reduced-motion suppression; rigid-unit hide; wide continuation;
forced-colors both states; label lock; targets; spacing overrides; no-JS/prerender).
Adapt PR #139's existing tab bar tests to the new assertions — strengthen, never weaken.
`npm run verify` must be green in `app/` (lint + typecheck + vitest). The workflow's
v2 gate stays green because v2 is untouched.

## Hard rules

- **The lock governs.** Any geometry, colour, or type value not in `tabbar.lock.json`
  is a defect, not a choice. If the spec and the code disagree, the spec wins; if the
  artwork's measured coordinates (CREATION.md) and the lock disagree, stop and say so
  in the PR body rather than compensating in CSS.
- No CSS-drawn substitutes: no border/ring/background/border-radius construction of the
  panel, socket, disc, or medallions anywhere in the bar (assertion P3 greps for this).
- Grep your own diff for every name you reference before finishing; no referenced
  handler, token, or asset left unwritten.
- Builder accounting in the PR body: starting verify output, tests added/changed,
  final verify output — as with every bench run on this repo.

## Out of scope

No other navigation surface; no set changes (Account stays out); no v2 changes; no
hide-behaviour changes beyond §8.2's two constants; no instrumentation.
