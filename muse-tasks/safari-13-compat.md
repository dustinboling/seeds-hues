# Safari 13.1.2 rendering compatibility — Seed Directory (Dustin, 2026-12-16)

Dustin reports the Hues sites render badly in Safari 13.1.2 and has
ruled browser compatibility a standing requirement across ALL Hues
projects. This repo (seeds.hues.flowers) carries the same hazards as
the main site; a scan of origin/main today found:

- Flex `gap` utilities — ~437 uses. Flexbox gap is unsupported until
  Safari 14.5 (grid gap is fine): flex rows/columns lose spacing.
- `color-mix(` — ~35 uses. Unsupported until Safari 16.2: colors
  computed this way vanish in Safari 13.
- `aspect-` utilities — ~25 uses. aspect-ratio unsupported until
  Safari 15: media/plates lose proportions.
- `inset-` utilities — ~34 uses. The `inset` shorthand is unsupported
  until Safari 14.1: positioned elements lose placement.

## Goal

seeds.hues.flowers renders WELL in Safari 13.1.2 — layout intact,
spacing right, real colors, proportions held, catalog fully usable —
with ZERO change to modern-browser rendering (visual baselines must
NOT move; fallbacks engage only where the modern feature is missing,
via cascade order or `@supports`).

## Required approach

1. **Flex gap**: flex layouts whose spacing comes from `gap` get a
   Safari-13 fallback producing the same spacing (an
   `@supports`-gated margin technique, or restructuring that layout
   onto grid, whose gap Safari 13 supports). Cover the directory's
   core surfaces: header/tab bar, browse grids and filter UI, crop
   and variety pages, seller pages, admin where it shares the CSS.
2. **color-mix**: every `color-mix()` declaration in shipped CSS is
   preceded, for the same property, by a static fallback color
   (precomputed where both colors are static tokens; nearest solid
   token where a mix involves transparency).
3. **inset**: shipped CSS must not rely on the bare `inset:` shorthand
   — expand to longhands in emitted CSS via the build pipeline or
   source changes, whichever fits this repo's setup.
4. **aspect-ratio**: each use gets fallback sizing under
   `@supports not (aspect-ratio: 1/1)`.
5. **JavaScript**: pin the bundle syntax target to Safari 13.1 and
   audit the shipped bundle for runtime APIs Safari 13.1 lacks
   (logical assignment, `String.prototype.replaceAll`,
   `Array.prototype.at`, `Object.hasOwn`, `structuredClone`,
   `Promise.any`, RegExp lookbehind); rewrite or polyfill the hits.
6. **Regression guard**: an automated check in the repo's existing
   test family scans the BUILT css/js for the banned patterns (bare
   inset shorthand, color-mix without a preceding fallback, the
   listed JS APIs) so this cannot silently regress.

## Execution rules

- Approval: Dustin's standing auto-approval covers running this repo's
  own code for gates, builds, and tests — proceed without waiting.
- Implement first; checkpoint-push as soon as typecheck passes; never
  end a turn waiting on a backgrounded command; run the gate in the
  foreground stage by stage.
- Never touch `.github/workflows/*`.
- If the repo lifts @hues packages in-repo (`file:packages/...`),
  never route them to a registry or pin registry versions.
- Commit hygiene: stage files by explicit path only; no
  sandbox-residue dotfiles (.claude, .envrc, .gemini, .mcp.json,
  .tbh-sandbox-mountpoint markers) in the diff.
- Visual baselines must not move; a moved baseline is a defect to
  explain in the PR body, not a regeneration to sneak in.
