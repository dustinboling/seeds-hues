# Admin polish — Build 1: the shared visual system + pre-shell screens

**Outcome (one):** the admin's shared visual system is unified and its pre-shell + shell + statistics surfaces wear the polished dress — spacing rhythm, radius scale, state colours, count anatomy, sign-in/code, sheets' elevation, table dress — implemented in `app/src/components/admin/admin.css` plus small class-level edits in the components named below. Design of record: `admin-polish-2026-12-02/ELENA-DESIGN-TREATMENT.md` (§2.3, §2.4 shell/sign-in/sheets/statistics parts, §5, §6 quick items 1–5, 7, 8, 9-classes-only) and `admin-polish-2026-12-02/AUDIT.md`. Read both before writing code.

## In scope

1. **Spacing rhythm (§2.3):** admin stack/grid/panel classes move to the 4pt scale — steps 4/8/12/16/24/32 only. Card padding 16 (flow cards 20); card internal gap 12; page stack 24; heading→content 12 everywhere (one class, one value — kill the queue-grid vs section-body split); master–detail gap 16 (CSS value only).
2. **Radius + elevation (§2.3):** `.admin-root .card { border-radius: 12px; }` (public site keeps 18px — do NOT touch templates.css or forms.css). Sheet: real dialog shadow `0 24px 48px rgb(46 42 35 / .18), 0 4px 12px rgb(46 42 35 / .12)`; radius 12 (phone bottom-sheet top corners 16px 16px 0 0). Radio-card borders demote to `--sys-color-border`; the checked radio card takes accent border + tint.
3. **Colour cures (§5):** every error dress (`.admin-error-card`, alert/`role="alert"` surfaces) converts from the gold/ink family to the **danger family** — danger title, body-text body; gold never means error again. StatusBanner success dress gains the 3px accent-strong left bar. Add the §5 `:focus-visible` spec (2px solid `--sys-color-focus`, offset 2px) for admin interactive elements. `.admin-muted-line` goes 15px → 14px. `font-variant-numeric: tabular-nums` becomes unconditional on every count/badge/rank/stat/table-numeral class.
   - **Conditional tokens:** check `admin-polish-2026-12-02/ELENA-DESIGN-TREATMENT.md` for a final section titled "Iris review (colour)". ONLY if it records ADOPT for both proposals, add the tokens through the token pipeline (edit the source JSON in `app/src/design-system/tokens/`, regenerate CSS + contrast table with the repo's gen scripts): `--sys-color-danger-tint #fbeae7` and `--sys-color-accent-ink-strong #775c17` (or Iris's amended hex values if she amended them), wire the error dress ground to danger-tint and alert/warning title text to ink-strong on ink-tint. If the Iris review is absent or rejects either token, skip that token and use danger-on-surface for error titles; say exactly which branch you took in the PR body.
4. **Count dress (§2.3/§2.4):** one badge anatomy (radius 999, 13px/600 tabular) in the three colour meanings (waiting = accent fill/white; neutral = deep-ground fill/body text; zero = no badge). Phone tab bar: the review count becomes a mini-pill riding the label's top-right (equal tab heights), and the active tab gains the petal dot (`--comp-tabbar-dot`) under its label. `AdminShell.tsx` edits are allowed for this item and item 6 only.
5. **Sign-in + code (§2.4):** flow container centres the card in the viewport (grid place-items, min-height 100dvh, padding 24/16); `.admin-eyebrow` left-aligns (remove the centring); primary buttons on both steps go full width; the code field leaves `ui-monospace` for Source Sans 3, 600, 20px, letter-spacing .35em, centred, tabular, max-width 16rem centred. CSS-first; the sign-in components may take class swaps only.
6. **Shell finish (§2.4):** rail sign-out demotes from a full `btn-secondary` box to a rail-row (rail-link anatomy, top hairline, 44px) in `AdminShell.tsx`. More-view rows gain hairline dividers (CSS).
7. **Tables (§2.4 Statistics):** `.admin-table` header dress (13px/600 text-soft, strong bottom hairline), cell padding 8×12 both sides, numeric columns right-aligned + tabular (CSS classes only).
8. **State classes, unwired (Elena §6 item 9 / §3.1):** add to admin.css ONLY (no component wiring): `.admin-skeleton-*` block classes (bg-deep blocks at the §3.1 geometry, slow opacity pulse, disabled under `prefers-reduced-motion`), the pane prompt-state class, the all-clear class, and list-skeleton row classes — so the mechanism lane and Build 3 can wire flags into dresses that already exist.

## Out of scope — do not touch

- `app/src/components/admin/ReviewView.tsx`, `HubView.tsx`, `DecideForms.tsx` and every file under `app/pages/` (a parallel fix lane owns the review pane mechanism, the home read, and those components' render branches; title-size changes — page 24 / pane 20 — are also deferred to that lane's pane work: do NOT change `.admin-title`/`.admin-title-lg` sizes in this build).
- `v2/` entirely. Data flow, handlers, fetch logic anywhere.
- `templates.css`, `forms.css`, and any public-site primitive. All overrides are admin-scoped inside `admin.css`.
- No price may appear anywhere. No new dependencies.

## Tests — discriminating, first, recorded

Write tests FIRST and record their failing output on the starting tree in the PR body, then implement. Follow the existing CSS/design-system test patterns in `app/tests/`. Required coverage:
1. Error dress: the admin error-card/alert classes resolve to danger-family tokens, not accent-ink (this fails today — gold is the error dress).
2. If the conditional tokens land: the contrast table contains danger-on-danger-tint ≥ 4.5 and ink-strong-on-ink-tint ≥ 4.5 (fails today — pairs don't exist; and ink-on-tint measures 4.44).
3. System presence: `.admin-root .card` radius override = 12px; skeleton + pane-state classes exist in admin.css; `.admin-code-field` (or its successor class) is not ui-monospace.
4. Adapted existing tests must be stronger or equal, never weakened; call out every adapted test in the PR body.

## Gate + accounting

- `npm run verify` in `app/` green on the final tree (lint + typecheck + full vitest), plus `npm run build` green. The workflow's own gate tally goes in the PR body (C1 builder accounting, as usual).
- Quinn's gate (after this run) will re-run verify locally, review the diff against this brief and the treatment, and take rendered proof from the stub harness (`app/tests/stub/admin-server.ts`) at 1180×834 and 390×844: sign-in, code step, shell + home (stub data), statistics, one sheet — checking the §2.3 system values in the rendered DOM, not by eye.
- Baseline invariants the gate re-verifies: no public primitive changed (`templates.css`/`forms.css` byte-identical), no price string anywhere in the diff, queue/count data flow untouched.

## Repair addendum — Quinn HOLD on PR #111 (coordinator, 2026-12-03)

PR #111 (branch `muse/46970894126`, head `16a6fb7`) was gated by Quinn: **FAIL (HOLD)** — gate record `QUINN-GATE-admin-polish-build-1.md`. Her own verify was green (app/ verify exit 0, 85 files / 1,599 tests; build green; starting-red 35 failed on base established by the gate) and her browser pass ran in real Chromium against the built PR tree + stub harness. Everything in the build is verified good EXCEPT the two Major rendered defects below. **This repair run starts from PR #111's branch and owes exactly these fixes plus one test-approach cure — nothing else. Do not redesign, do not widen scope, do not disturb any other value in the build: the rest of Quinn's report is the re-gate's regression baseline.**

### F1 — Major — Statistics numeric columns do NOT right-align in the rendered product

- `app/src/components/admin/admin.css`: the new `.admin-table-num { text-align: right }` (specificity 0,1,0) loses to the pre-existing `.admin-table th, .admin-table td { text-align: left; }` (0,1,1). Measured in Chromium at 1180×834: `th.admin-table-num` and `td.admin-table-num` both compute `text-align: left`. `font-variant-numeric: tabular-nums` computes correctly and must be retained.
- Fix by any correct mechanism that keeps every override inside `admin.css` (e.g. raise the numeric rule's specificity so it beats the table rule for both `th` and `td`). `templates.css`/`forms.css` stay byte-identical; no markup/data changes.

### F2 — Major — Code field renders at 16px, not the specified 20px

- The code-step input is `<input className="field admin-code-field">`. `.admin-code-field { font-size: 1.25rem; letter-spacing: .35em; … }` in admin.css and `.field { font-size: 1rem; }` in forms.css tie at specificity (0,1,0); the code page imports admin.css first and forms.css second, so `.field` wins the tie. Measured in Chromium at 390×844: computed `font-size: 16px`, `letter-spacing: 5.6px` (0.35em of 16px — the spec's 20px implies 7px). Every other code-field value computes correctly (Source Sans 3, 600, centred, tabular-nums, max-width 16rem) and must not change.
- Fix by any correct mechanism that keeps the override admin-scoped inside `admin.css` (e.g. a higher-specificity admin-scoped selector). Do NOT edit forms.css, do NOT reorder page imports, do NOT touch `app/pages/`.

### The test-approach cure (re-gate criterion 4 — required, not optional)

Root cause of both findings: the build's tests pin stylesheet *text*, never rendered *outcomes*, so the suite was green while both deliverables were absent. Add a **rendered-DOM check** covering F1 and F2: assertions on **computed styles** (`getComputedStyle`) in a real DOM context with the real stylesheets loaded in their real cascade order — stylesheet-text matching does not count. The check must:

- assert `th` and `td` elements carrying the numeric class inside an `.admin-table` compute `text-align: right` (and `font-variant-numeric: tabular-nums`);
- assert the code-field element (classes `field admin-code-field`, with admin.css and forms.css loaded in the code page's import order) computes `font-size: 20px` and `letter-spacing: 7px`;
- be recorded **failing on the pre-fix tree** (PR #111's current head) and passing on your fixed tree — starting-red evidence in the PR body, per this repo's tests-first discipline.

### Re-gate criteria (Quinn, verbatim in substance — all required)

1. Numeric `th`+`td` compute `text-align: right` in the rendered DOM, tabular-nums retained.
2. Code field computes 20px font / 7px letter-spacing at phone AND iPad widths.
3. `npm run verify` in `app/` green on the corrected tree, plus `npm run build` green.
4. The rendered-DOM check above added by the maker, so this defect class cannot pass silently again.

### PR body hygiene for this repair (curing gate Note N1)

- Report the **app/** verify tally (files + tests), correctly labelled as `app/` — never as `v2/` (standing trap on this repo; PR #111's body mislabelled it).
- State the conditional-token branch in the body: both tokens **skipped** (no Iris ADOPT recorded in the treatment) — the same correct branch Build 1 took.
- Record the starting-red output of the new rendered-DOM check against the pre-fix tree.
- Enumerate every adapted test with its reason; no test weakened anywhere to reach green.

### Scope fence (unchanged from the original brief)

Exactly the Build 1 file set — `app/src/components/admin/admin.css`, `AdminShell.tsx`, `StatisticsView.tsx`, the two admin-polish test files — plus the new rendered-DOM test file(s) this addendum requires. No `v2/`, no `app/pages/`, no ReviewView/HubView/DecideForms, no data-flow/handler/fetch edits, no price string, no new dependencies, no workflow files.
