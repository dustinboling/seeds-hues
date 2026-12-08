# Tab bar build — D1 "The Center Plate" with hide-on-scroll (Item TAB)

**STATUS: UNFROZEN — DISPATCHED 2026-12-08 at Dustin's direction** ("a fancier tab bar like the main website has"). The queue-turn hold and the SI-first programme order are superseded by that direction.

## Reconciliation addendum (2026-12-08) — BINDING, read first

`tab-bar-redesign/RECONCILIATION-2026-12-08.md` reconciles this design with the main website's (hues.flowers) tab bar as it stands today. Where it conflicts with the frozen design documents, the addendum governs; its named deltas include:

- **Layered construction adopted:** solid panel + painted plate layer on top (Mina §A). The panel is **flat solid `paper-deep` #F0E5CB at opacity 1.00, no backdrop-filter, no translucent wash** — the old 92% figure is superseded everywhere (Ada A6-V1) and must not appear in code, tests, or expectations.
- **Ada's assertions A5-V1 and A6-V1 REPLACE A5 and A6** in the gate list (verbatim text in the addendum §C, and in `tab-bar-redesign/ADA-RULING-V1.md` if present). A1 and A4b are read with the solid figures (leaf on paper-deep 8.4686:1; ink-soft on paper-deep 7.7123:1; a sample that varies with content beneath is a defect).
- **Hide travel amended (addendum conflict C1):** the hide transform token is `calc(100% + 40px)` — the adopted centrepiece glow reaches ~18 px above the disc and must clear fully at hide. AH5 otherwise stands.
- **Arch shifts adopted, symmetrised for the centred crown:** Home +7.1, Varieties +3.6, Crops 0, Sellers +3.6, Search +7.1 px, applied to content wrappers only — hit boxes never move.
- **Assertions R1–R8 (addendum §A.3) are ADDED** to the §6 gate list; every other assertion stands unamended.
- **Plate art — build from the existing shipped art, do not wait for new art:** compose the plate from the bold favicon cut `v2/public/brand/sown-seeds-favicon.png` exactly as specified in addendum §B (centred 52×52 px tile inside the 56 px disc, tile paper #F8F1E1, subject ≈79% of disc diameter, inside the Ø48 safe disc, no extraction/recomposition; rendered-rect measurement check per R1). A purpose-painted plate is a separate parallel commission and is NOT a build input.
- **Build surface is the live SPA in `app/`** (app/src/components/TabBar.tsx, app/src/components/HeaderNav.tsx, app/src/shell.css and the app token/test files they need). `v2/` is the rollback copy at og.seeds.hues.flowers — **do not change v2's bar**. `npm run verify` must be green in `app/`; the workflow's v2 gate stays green because v2 is untouched. Write the discriminating tests for the amended §6 list FIRST and record them failing against the current bar before implementing.

## What ships

Dustin's complete pick set (2026-11-22, all ruled by him):
- Direction **D1 "The Center Plate"** as drawn (tab-bar-redesign/UX-STRUCTURE.md + UI-DESIGN.md, design gate QA-GATE-design.md — all directions FIT WITH NOTES; Bar B ruled for 200% text).
- Set: **Home · Varieties · Crops (plate) · Sellers · Search** — Crops crowned at centre (Q3); Account stays OUT (Q2; no badge anywhere in this bar).
- The plate carries **Elena's three-seeds icon art** (icon-redo-2026-11-22/b-sown-seeds/ — the same art as the shipped favicon/touch icon), composed for the 56 px plate under UI-DESIGN.md §6 discipline as adapted in HIDE-BEHAVIOR-UI.md §1.3. **The painted medallion is OUT (Dustin's ruling) — do not build it; its M4 keyline condition has LAPSED.**
- **Hide-on-scroll (Q6):** the mobile bar hides on scroll down, returns on scroll up, per HIDE-BEHAVIOR-UX.md (Nadia) + HIDE-BEHAVIOR-UI.md (Mina) + ADA-RULINGS-HIDE.md (Ada), delta-gated PASS WITH NOTES (QA-GATE-delta-hide.md).
- **Desktop header (Q4):** adopts the stem-rule active treatment ("After A"); **the header NEVER hides** — Q6 is mobile-bar only (assertion D-H1 tests this).
- Ship on design reasoning (Q5) — no tap instrumentation, no measurement gate.

## Binding conditions from the delta gate (QA-GATE-delta-hide.md) — all four are conditions of the gate's verdict

1. **Dwell = 220 ms** (Mina's longer show transit governs; Nadia's 150 ms figure is superseded — her amendment is owed to the record but the governing value is 220). Assertion **D-H2** (dwell boundary test distinguishing 150 vs 220) is part of the build gate.
2. **AH8 verbatim as a trigger requirement:** a hide may not begin during an active press on any tab or the plate.
3. **The build-gate assertion list is the original design gate's §6 list AS AMENDED in QA-GATE-delta-hide.md §4**, including **AH1–AH9** (Ada), **H1–H19** (Nadia), **D-H1** (desktop no-hide), **D-H2** (dwell boundary). Normative source: the delta gate record §4 — lift it whole; do not re-derive.
4. **Clearance is a formula, never constants:** permanent shown-state clearance (scroll-padding AND footer) = measured obstruction H + 28 px + safe-area, identical in shown and hidden states (AH1); at 200% text and under 1.4.12 spacing overrides the formula follows measured H with **no cap** (A-H2 condition 3). AH4's mechanism is two-branch: CSS transitions under the global reduced-motion rule AND any WAAPI/rAF-driven transit gated on `matchMedia` itself, gate-verified ≤0.01 ms under emulation.

## Standing build-gate obligations

- Quinn build gate with the **human-interaction browser drive, owed in full** (it has never run for this surface), real-render proof, the AH1 proof run **VISIBLE at 100% + 200%**, forced-colors renders of **both** visibility states (AH7), D-H1, D-H2, the plate link + `aria-current` assertions and the A3 tree assertions extended to both states (per the amended §6 list).
- Line-strong in this component is **#91825C** (A-H6: measured 3.0217:1 on paper-deep; #97865F fails there and survives only as the frozen shadow/stem literal — never as a boundary here).
- Focus-forced show **snaps with no transition at every motion setting** (A-H3); the hidden state is transform-only (tabs stay in tab order and the accessibility tree — no inert/aria-hidden/visibility/display).
- Full `npm run verify` green; rendered differences confined to the tab bar + the desktop header's active treatment.

## Out of scope

No other navigation surface changes; no set changes (Account does not enter); no medallion; no header hide; no instrumentation.
