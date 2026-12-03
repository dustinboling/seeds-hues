# Task: Seed Directory warmth alignment — tokens + header identity (app/ only)

Dustin, comparing the live sites (2026-12-02): hues.flowers is "a nice warm
looking experience"; seeds.hues.flowers "feels much colder" — the logo reads
near-black and the "Seed Directory" wordmark text is near-black. Direction:
match the main site's warm branding, inside the @hues token system (no forked
palette), keeping the WCAG 2.2 AA floor. The treatment was ruled by Iris
(color), Elena (art direction) and verified by Ada (accessibility); the full
record is committed at `specialist-consults/warmth-alignment-2026-12-02/` in this repo. This brief is
self-contained: every value you need is below.

**Work in `app/` only. `v2/` is not the live app** (the workflow file's header
comment claiming otherwise is stale — the SPA in `app/` flipped to production
on 2026-12-02). Do not touch `v2/`, `.github/workflows/`, admin surfaces
(`app/src/components/admin/**`, `admin.css` — a separate lane's PR #111 owns
them), `HeaderMenu` popover internals, or any non-header component's markup.

## 1. Token changes (the design-system mirror)

Files: `app/src/design-system/tokens/tokens.ref.json`,
`app/src/design-system/tokens/tokens.sys.json`,
`app/src/design-system/tokens/theme.seeds.json`, and
`app/src/design-system/token-mapping.json` if the mapping records refs.
`app/src/design-system/tokens.css` is GENERATED — never hand-edit it; run
`npm run gen:tokens-css` in `app/` after changing the JSON.

Add these park refs to the `design` namespace of `tokens.ref.json` with these
exact @hues package values (they are not in the mirror yet):
`paper-1 #f7f1de`, `paper-0 #fffdf4`, `paper-2 #f1e8cf`, `ink #2e4438`,
`deep #23362b`, `pine-2 #43534a`, `sage-ink #4e5d47`.
Add one adjusted ref: `gold-ink-seeds #7d621c` — note in the token file:
"gold-ink, AA-adjusted one value step for seeds grounds (Iris Q4; Ada §2):
park gold-ink #86691f computes 4.24:1 on paper-2 and fails AA as link/accent
text on recessed grounds; #7d621c is the same hue and passes everywhere."

Repoint these `theme.seeds.json` slots (update `value` and `from`, and write
the note so the record shows the ruling):

| slot | from (today) | to |
|---|---|---|
| sys.color.bg | design.seeds-ground #f8f6ec | design.paper-1 #f7f1de |
| sys.color.surface | seeds.surface #fffdf6 | design.paper-0 #fffdf4 |
| sys.color.bg-deep | seeds.paper-deep #f0e5cb | design.paper-2 #f1e8cf |
| sys.color.text | seeds.ink #2e2a23 | design.ink #2e4438 |
| sys.color.text-soft | seeds.ink-soft #4a4438 | design.pine-2 #43534a |
| sys.color.text-muted | design.seeds-muted #595959 | design.sage-ink #4e5d47 |
| sys.color.link | design.seeds-link #1B5E37 | design.gold-ink-seeds #7d621c |
| sys.color.accent-ink | design.gold-ink #86691f | design.gold-ink-seeds #7d621c |

Update `tokens.sys.json` ref names for those slots to match.
**Unchanged, do not touch:** accent #2D6A4F, accent-strong #1B4332, border
#e0d5b8, border-strong #91825C (park line-2 #a08c5a was REJECTED — it computes
2.91:1 on paper-1, below the 3:1 boundary floor; #91825C passes at 3.35:1 —
record that in the border-strong note), border-field #71806c, petal, danger,
sage, focus, listing, visit, stem-rule, and all tints.
PWA theme-color follows the ground: it must resolve to #f7f1de wherever the
app derives it (follow the existing mechanism — `scripts/sync-theme-assets.mjs`
/ manifest / meta — do not invent a second source).

Link hover: links take `deep #23362b` on hover (the park's link-hover). Apply
it through the existing link styling path (comp link tokens / templates.css,
wherever link hover currently lives); if no hover rule exists, add one at the
comp layer. Links embedded in body prose must carry an underline (Ada:
link-vs-body-text separation for the gold is 2.03:1, below the 3:1 G183
technique threshold — hue alone must not identify a prose link). Nav, chip,
button and card links are identified by position/shape and are exempt.

## 2. Header identity (app/src/shell.css; markup only if CSS cannot do it)

Current state is in `shell.css` (`.site-header`, `.site-logo`,
`.site-lockup`, `.site-lockup-divider`, `.site-wordmark`,
`.site-wordmark-name`, `.site-wordmark-byline`, `.header-nav-link`,
`.header-nav-current`, `.header-icon-button`). Changes:

- **Bar:** `.site-header` gains `background: color-mix(in srgb,
  var(--sys-color-bg) 92%, transparent)` and `backdrop-filter: blur(12px)`
  (plus the `-webkit-` prefix if the codebase uses one elsewhere). These are
  the park comp.header bar values. The 1px bottom hairline
  (`var(--sys-color-border)`) stays. Positioning behaviour unchanged.
- **Logo:** `.site-logo` height 32px base (today 24px), 40px at ≥768px
  (today 44px), 44px at ≥1024px (new step). Width stays auto. The artwork
  (`app/public/brand/hues-logo.svg`, fill #2E4438) is NOT modified.
- **Lockup gaps:** `.site-lockup` gap 10px base (today 6px), 12px at ≥768px
  (unchanged).
- **Wordmark:** `.site-wordmark` and `.site-wordmark:hover` color →
  `var(--sys-color-accent-ink)`. `.site-wordmark-name` font-size 18px base
  (today 15px), 1.25rem at ≥768px (unchanged), line-height 1.1 (today 1.25).
  Family (Fraunces) and weight (600) unchanged.
- **Byline:** no rule change needed beyond the token (it already consumes
  `var(--sys-color-text-muted)`); confirm it stays lg-only and 8px after the
  wordmark (the wordmark flex gap already provides it — verify, don't assume).
- **Divider:** `.site-lockup-divider` background → `var(--sys-color-border-strong)`
  at full strength — REMOVE the `color-mix(... 70%, transparent)`. Height
  24px at ≥768px, 28px at ≥1024px (today 2.5rem flat).
- **Nav state language:** `.header-nav-link:hover` → color
  `var(--sys-color-accent-ink)`, and REMOVE its current
  `background: var(--sys-color-accent-tint)` (hover changes text color only).
  `.header-nav-current` → color `var(--sys-color-accent-ink)` (today
  accent-strong; keep its font-weight 600) PLUS a 2px underline in
  `var(--sys-color-accent-ink)`, offset 6px, drawn without layout shift
  (e.g. `text-decoration` with `text-underline-offset`, or an inset
  box-shadow — your choice, but toggling the class must move nothing).
- **Icon buttons:** `.header-icon-button:hover` → color
  `var(--sys-color-accent-ink)`, background tint removed likewise. Base color
  resolves to `var(--sys-color-text)`. Glyphs/sizes/behaviour unchanged.

No other header rules change. No hex literals in shell.css — token references
only (the 92% mix and 12px blur are the park comp values and are the sole
literals permitted, matching how the park header consumes them).

## 3. Contrast table (Ada's proof obligations — blocking)

`app/src/design-system/contrast-table.ts` generates `CONTRAST.md`; the
freshness test fails if they differ. Generalize the generator and regenerate
with `npm run gen:contrast`:

- Grounds become first-class: previous ground seeds-ground #f8f6ec → new
  ground paper-1 #f7f1de, with paper-0 #fffdf4 and bg-deep paper-2 #f1e8cf
  carried as additional grounds where the pairs below require them. Update
  the module's framing comment honestly: this delta supersedes the Q3
  ground framing — say so in the comment; do not silently rewrite history.
- Rows: each text slot (text, text-soft, text-muted, link, accent-strong,
  petal, accent-ink, focus) on the new ground (existing pattern); PLUS the
  new text values (ink, pine-2, sage-ink) each on paper-0 and paper-2;
  PLUS link on paper-0, paper-2 and accent-ink-tint #f7edd3; PLUS the
  accent-ink row on paper-2 and the tint; PLUS line-strong (border-strong)
  on the new ground; PLUS reverse pairs paper-0 on accent-strong and
  paper-0 on accent (floor 4.5); PLUS the existing composites (tab-bar
  wash, paper-grain worst case) recomputed over paper-1.
- **Every row must meet its floor (4.5 text / 3.0 UI boundary). A NO row is
  a failed build, not a note.** The ruled values above were pre-verified to
  pass (ink 9.30, pine-2 7.22, sage-ink 6.24, link gold 5.11/5.67/4.73/5.32,
  border-strong 3.35 on paper-1) — if your regenerated table disagrees,
  the table is right and you stop and report, never adjust a value yourself.

## 4. Tests — discriminating, written first

Write/extend tests so each fails on the starting tree for the reason named:

- Token values: assert the eight repointed sys values resolve to the new
  hexes, the three guarded values (accent, accent-strong, border-strong)
  are unchanged, and the PWA theme-color resolves to #f7f1de.
- Contrast: the extended table's rows all pass their floors (the existing
  contrast test pattern — extend its coverage to the new rows).
- Header CSS: assert `.site-wordmark` consumes `var(--sys-color-accent-ink)`;
  `.site-logo` heights 32/40/44 at the three widths; the divider rule has
  no color-mix alpha and heights 24/28; `.site-header` carries the 92%
  color-mix background and 12px blur; `.header-nav-current` carries the
  2px accent-ink underline; hover rules carry no accent-tint background.
  Follow the existing test style for CSS assertions in `app/tests/`.
- Existing suites that assert the OLD token values or CONTRAST.md content
  are updated to the new ruled values — updated, never weakened or deleted.
  Grep your diff for every test you touched and be able to say why.

## 5. Verify (all must be green, both tallies in the PR body)

- `cd app && npm ci && npm run verify` (lint + typecheck + test) — green.
- `cd app && npm run build` — green (prerender must survive the token swap).
- `cd v2 && npm run verify` — green (untouched tree; the workflow gate runs
  this — keep it green).
- Regeneration freshness: `npm run gen:tokens-css` and `npm run gen:contrast`
  produce no diff against your committed files.

## Out of scope / invariants

- No typography family or weight changes anywhere. No logo artwork change.
  No wording changes. No gold-2 #b08d37 or gold-3 #927128 anywhere (both
  fail Ada's floors in the roles they'd tempt you into).
- No new hex anywhere outside the token JSON files (and the contrast
  table's computed output). Components and CSS consume variables only.
- The filter UI from PR #114 and the admin polish lane (PR #111) are not
  yours: their token references are symbolic and must keep working
  unchanged.
