# Header script logo — draw the "hues" script in gold-ink, the main site's way (SPA)

## Provenance

- **Live finding, 2026-12-02**, from Hue's side-by-side drive after the warmth
  alignment shipped (PR #120, deploy `42e97f50`): on seeds.hues.flowers the
  background, headings, body text and the "Seed Directory" wordmark now all
  match hues.flowers' warm family — the ONE element still cold is the "hues"
  script logo itself in the seeds header. On hues.flowers it renders warm
  gold / olive-bronze; on seeds it renders dark forest-green / near-black,
  and the now-gold "Seed Directory" wordmark beside it makes the mismatch
  more obvious.
- PR #120 deliberately scoped OUT logo artwork (token/ink alignment only):
  its brief stated the artwork "`app/public/brand/hues-logo.svg`, fill
  #2E4438" is NOT modified. This task is the follow-up that touches it — by
  mechanism, not by redraw.
- Standing rule: **no sign-off at any checkpoint** — Quinn's verdict alone
  gates; Dustin's post-ship issues return as tweaks.
- Watchdog coverage: seeds-bench-watchdog.

## How the main site produces its gold script (established 2026-12-02 — confirm in the code before you change anything; the PR body states your confirmation)

1. **hues.flowers (repo `wwwhues`):** the header logo is an INLINE `<svg>`
   (viewBox `-2.10 -2.00 121.00 39.10`, one `<path>`, `fill="currentColor"`)
   inside `<a class="hues-link hues-site-header__brand">`.
   `.hues-link { color: var(--color-link) }` and
   `--color-link: var(--ref-color-gold-ink)` = **#86691f**. The script draws
   in gold-ink through `currentColor`. The footer logo on the main site is
   the same inline-`currentColor` construction.
2. **seeds (this repo):** `app/src/components/HuesLogo.tsx` renders
   `<img src="/brand/hues-logo.svg">`, and the asset hard-codes
   `fill="#2E4438"` (the dark ink). An `<img>`'s internal fill cannot be
   reached by CSS — that is why PR #120's token work could not touch it, and
   why no CSS-only fix exists.
3. **The artwork is already identical.** The seeds asset's path data is
   byte-identical to the main site's inline path (same viewBox, same `d`,
   2,665 chars — verified 2026-12-02). Same master artwork; only the color
   mechanism differs. Nothing is redrawn in this task.

## Surface census (verify and reproduce this table in the PR body)

| Surface | Carries the dark script today? | This task |
|---|---|---|
| Header — `app/src/components/SiteHeader.tsx`, `<HuesLogo className="site-logo" />` in the home link, on the 92% paper-1 header bar | Yes | **Changes** (via the shared component) |
| Footer — `app/src/components/SiteFooter.tsx`, `<HuesLogo className="site-footer-logo" />` in the hues.flowers link, on `bg-deep` paper-2 | Yes | **Changes** (same component) |
| Image preload — served HTML carries `<link rel="preload" as="image" href="/brand/hues-logo.svg"/>` | n/a | **Remove** once the `<img>` is gone; state in the PR body where it was emitted |
| PWA manifest icons (`app/public/icons/hues-icon-*`) | No — dahlia-mark artwork, not the script | Untouched |
| OG / social cards (`app/src/og/`) | No — generated text cards, no script embedded | Untouched |
| The asset file `app/public/brand/hues-logo.svg` | The dark master itself | **Bytes untouched** — see Invariants |

## Scope — fix exactly this (all under `app/`)

1. **`HuesLogo.tsx` renders the master path inline**, the main site's exact
   mechanism: an `<svg>` with the master's viewBox
   (`-2.10 -2.00 121.00 39.10`), `width={121}` / `height={39}` attributes as
   the `<img>` carried (no layout shift; the shell.css size ladder keys off
   the class), and one `<path fill="currentColor">` whose `d` is
   **byte-identical** to the path in `app/public/brand/hues-logo.svg`.
   Keep the component's decorative contract: the surrounding links carry the
   accessible names (header link `aria-label="Seed Directory — home"`,
   footer link `aria-label="Hues Floral Park (opens in a new tab)"`), so the
   svg is `aria-hidden="true"` / `focusable="false"`. Keep the component's
   props (`className`) and its doc comment's provenance claim — updated to
   describe the inline construction and why (the main site's mechanism; the
   public asset remains the master of record).
2. **Color comes from the token, in `app/src/shell.css`:** `.site-logo` gains
   `color: var(--sys-color-accent-ink);` and `.site-footer-logo` gains the
   same declaration. That token (gold-ink-seeds, #7d621c) is the exact one
   `.site-wordmark` already consumes after PR #120, so script and wordmark
   are one gold by construction. Token references only — no hex literals in
   shell.css (standing rule from the warmth brief).
   - Why #7d621c and not the park's raw #86691f: PR #120's ruling (Iris Q4;
     Ada §2) — park gold-ink #86691f computes 4.24:1 on paper-2 and fails AA
     on seeds' recessed grounds; gold-ink-seeds #7d621c is the same hue, one
     value step, and passes everywhere. It is seeds' ruled rendering of the
     main site's gold-ink treatment, and it is the color the wordmark
     already wears in the same lockup. Do not re-litigate it.
3. **Remove the dead preload** of `/brand/hues-logo.svg` wherever it is
   emitted (find the emitter; the served home HTML carries it). Nothing else
   about the document head changes.
4. **Contrast:** no new pairing is introduced. The script takes the
   wordmark's existing color on the same two grounds (header bar =
   92% paper-1 mix; footer = bg-deep paper-2), both already in Ada's PR #120
   contrast table for accent-ink. State this in the PR body; do not touch
   the contrast table or any token.

## Acceptance — tests first, discriminating

Write the acceptance tests FIRST and record them failing against the base
(run log / PR body) before implementing. The repo gate must pass in full,
and the PR body must report the **app/** verify tally (`npm run verify` in
`app/`: files + tests) plus the app build result — not the v2/ tally
(standing trap on this repo). Extend `app/tests/unit/header-identity.test.ts`
or add a sibling brand test:

- **LG-1 (inline + provenance lock):** `HuesLogo` renders an inline `<svg>`,
  not an `<img>`; its path's `fill` is `currentColor`; and its `d` equals
  the path data read from `app/public/brand/hues-logo.svg` at test time, so
  the inline copy can never silently drift from the master artwork. Red on
  base (base renders an `<img>`).
- **LG-2 (token color):** the `.site-logo` and `.site-footer-logo` blocks in
  shell.css each declare `color: var(--sys-color-accent-ink)`. Red on base
  (neither block declares a color).
- **LG-3 (no image consumer left):** no file under `app/src` renders or
  preloads `/brand/hues-logo.svg` as an image. The only remaining references
  to the path anywhere are `app/scripts/sync-theme-assets.mjs` (the sync
  itself) and the LG-1 test's read of the master file. Red on base.
- The existing header-identity assertions (logo ladder 32/40/44, bar dress,
  wordmark role, divider, nav language) keep passing **in substance
  unmodified** — the class names and ladder do not change.
- No test weakened anywhere to reach green. Do **not** claim rendered or
  visual proof in the PR: Hue re-drives the side-by-side after deploy;
  rendered proof is the gate's (below), exactly as the #120 brief divided it.

## Out of scope — do not touch

`v2/` anything — including `v2/public/brand/hues-logo.svg`, the sync source:
og.seeds.hues.flowers keeps its own rendering; recoloring the shared master
would silently re-dress og on its next deploy, which is not this task's
call. The bytes of `app/public/brand/hues-logo.svg`. All tokens and the
contrast table. PWA icons and manifest. OG cards. Admin surfaces
(`app/src/components/admin/**`, `admin.css`). `HeaderMenu` internals.
Wordmark, divider, nav and icon-button rules (PR #120 settled them). Copy —
no string changes anywhere. Workflow files — never in a bench tree. No new
dependencies.

## Invariants and traps already paid for on this repo

- **The sync invariant:** `app/scripts/sync-theme-assets.mjs` copies
  `v2/public/brand/hues-logo.svg` → `app/public/brand/hues-logo.svg`
  byte-identical, outputs committed. This fix changes NEITHER copy, so the
  invariant stands and a future sync cannot revert the fix (the fix lives in
  the component + CSS, not in the asset). The asset file remains the master
  of record — LG-1's provenance read is what keeps it load-bearing.
- **Like-for-like, not new design:** same path bytes, the main site's own
  `currentColor` mechanism, an already-ruled token. No design ruling is
  needed or claimed; Elena's PR #120 treatment ruled this gold for the
  lockup, and the gate verifies the asset match mechanically (LG-1) rather
  than by eyeball.
- Finish every handler you reference; grep your own diff for every name it
  references before finishing. No placeholder stubs, no TODO-ware.
- `tokens.css` is GENERATED — not touched here at all (no token changes).

## Gate

Quinn's FULL gate follows this run: starting-red verification (LG-1/2/3 red
on the merge-base), app verify reproduced at the PR head, diff census
against this brief, the provenance check (inline `d` byte-identical to the
master file), and a rendered check of the built tree — header and footer
logo computed color resolving to the accent-ink value on their real grounds,
beside the wordmark, with no layout shift in the lockup. Merge is the
coordinator's after the gate; deploy (seeds-hues-app) + live checks follow.

## PR body hygiene

Provenance (this brief), the workflow's generated Build accounting, verify
counts (app/ tally, branch + merge-base), the starting-red evidence for
LG-1/2/3, the surface-census table (carried-dark → changed / unchanged, with
the preload emitter named), the mechanism confirmation (§"How the main
site…", confirmed in the code), every adapted test enumerated with its
reason, the diff census (files touched vs §Scope), and the Gate record
section pre-templated for Quinn.
