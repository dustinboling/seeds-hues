# Seed Directory — Warmth Alignment: Consolidated Treatment

**Date:** 2026-12-02 · **Direction:** Dustin, voice call 2026-12-02 ~19:57 PT — seeds.hues.flowers feels cold next to hues.flowers; logo and "Seed Directory" wordmark read near-black; "We just need to maintain a consistent branding."
**Sources:** IRIS-RULING.md (color), ELENA-TREATMENT.md (art direction), ADA-CONTRAST.md (accessibility floor) — all in this folder. Coordinator synthesis by Hue; conflicts and deviations resolved below, on the record.

## Token mapping (app/src/design-system mirror; values via tokens, never local hex)

| sys slot | From | To | Authority |
|---|---|---|---|
| color.bg | seeds-ground #f8f6ec | **paper-1 #f7f1de** | Iris Q1 (supersedes Q3 2026-11-23 per Dustin's later explicit direction) |
| color.surface | seeds.surface #fffdf6 | **paper-0 #fffdf4** | Iris Q6 (ΔE 1.0, unify) |
| color.bg-deep | seeds.paper-deep #f0e5cb | **paper-2 #f1e8cf** | Iris Q6 (ΔE 1.3, unify) |
| color.text | seeds.ink #2e2a23 | **ink #2e4438** | Iris Q2 (9.30:1 on paper-1; = logo master fill) |
| color.text-soft | seeds.ink-soft #4a4438 | **pine-2 #43534a** | Iris Q3 (7.22:1) |
| color.text-muted | seeds-muted #595959 (neutral) | **sage-ink #4e5d47** | Iris Q3 (6.24:1; neutral grey deleted) |
| color.link | seeds-link #1B5E37 | **#7d621c** (gold-ink, AA-adjusted) | Iris Q4; hover → deep #23362b |
| color.accent-ink | gold-ink #86691f | **#7d621c** (same adjusted value) | Iris Q4 + wordmark settlement below |
| color.accent | fern #2D6A4F | unchanged | Iris Q5 |
| color.accent-strong | seeds-deep #1B4332 | unchanged | Iris Q5 |
| color.border | line #e0d5b8 | unchanged (already park line-1) | — |
| color.border-strong | line-strong #91825C | **unchanged** | Iris Q6 + Ada §4: park line-2 #a08c5a FAILS 3:1 on paper-1 (2.91); #91825C passes (3.35) |
| color.border-field | ink-soft #71806c | unchanged (already park) | — |
| PWA theme-color | #f8f6ec | **#f7f1de** (follows bg) | Iris Q1 |

Why the link gold is #7d621c and not park's #86691f verbatim: park gold-ink fails AA on recessed grounds (4.24:1 on paper-2 — Ada §2, independently computed; Iris 4.24 concurring). #7d621c is the same hue (43°), one value step darker: 5.11 ground / 5.67 surface / 4.73 recessed / 5.32 surface-warm. One adjusted gold serves both the link slot and the accent-ink slot (single-slot mechanism; the difference from park gold-ink is ΔE 3.6, imperceptible in context, and it passes everywhere park's value does not). Gold links in body text must carry an underline (Ada §2, 1.4.1/G183 — link-vs-ink separation is 2.03:1).

## Conflict resolution 1 — the wordmark's color role

Elena ruled the wordmark moves to `sys.color.accent-ink`; Iris's Q7 ruled it stays `sys.color.text`. **Resolved for Elena's role assignment, on evidence neither seat had in front of it:** the live hues.flowers header source (wwwhues `src/components/Header.tsx`) sets its wordmark "Floral Park" in **gold #927128**, over a deep-green lockup link, on the paper-1 bar — the park lockup is *not* single-color ink, which was the factual premise of Iris's Q7. Elena's premise (park identity text speaks gold) is what the main site actually renders. Iris's value discipline still governs: the wordmark takes the AA-adjusted gold **#7d621c**, not park's gold-3 #927128, which Ada shows fails AA as text on every ground (4.03 on paper-1) — Elena's own condition 4 ("the value darkens until it passes; the role assignment does not revert"). Wordmark judged normal text (Ada §3: Fraunces 600 at 18/20px is not WCAG-large); #7d621c clears 4.5:1 on every ground. Iris's remaining Q7 points are answered by park practice: gold carries both link and identity meanings on the park itself, and the park lockup is a three-color lockup (deep mark, gold name, pine tagline).

## Conflict resolution 2 — nav active underline color

Elena named the underline `sys.color.accent` intending "the bright gold." In the seeds theme that slot is **fern** (Iris §2.4 property mapping: fern is seeds' primary "for graphics, rules, stitch" — an underline is a rule), and park's gold-2 #b08d37 fails Ada's 3:1 floor on paper-1 (2.77, §6). **Resolved: the underline takes `sys.color.accent-ink` (#7d621c)** — Elena's intended gold, in the role that holds it on seeds, passing at 5.11:1. Active/hover nav text is also accent-ink (Elena §6, uncontested).

## Deviation from Elena §5 — header bar states

Elena ruled the park's two-state translucent bar (85% rest / 94% scrolled + a scroll state the seeds header does not currently have). The **live** main site implements a single state: `bg-[#f7f1de]/92` + backdrop blur, sticky. **Resolved: seeds adopts the single 92% state + 12px blur** (park comp.header `bar-bg`/`bar-blur` values), no scroll-state JS added. Her core ruling — the header gets its own warm surface; the ground change alone does not carry it — is fully kept. Positioning behaviour unchanged from the current seeds build.

## Header spec (Elena, as resolved)

- Bar: background `color-mix(in srgb, var(--sys-color-bg) 92%, transparent)`, backdrop blur 12px, 1px bottom hairline `sys.color.border`. 
- Logo: height **32px phone / 40px md / 44px lg** (park ladder; today 24/44/44). Artwork untouched — its fill #2E4438 already equals the new text ink; no recolor, no filter.
- Lockup gaps: 10px phone (logo→wordmark); 12px md+ (logo→divider, divider→wordmark).
- Wordmark: Fraunces 600 (unchanged), **18px phone** (from 15px), 20px md+, line-height 1.1, color `sys.color.accent-ink` in rest and hover.
- Byline: lg+ only (unchanged), Source Sans 3 (unchanged), color follows the warmed `sys.color.text-muted` (sage-ink) automatically; 8px after the wordmark.
- Divider: `sys.color.border-strong` at **full strength** (the local 70% color-mix is removed — a percentage of a token is a forked value); 1px × **24px at md, 28px at lg** (today 40px).
- Nav: default text `sys.color.text`; hover = accent-ink **text color only** (the current accent-tint hover background is removed — Elena: "text color only"); current item = accent-ink text + 2px accent-ink underline, 6px offset, drawn in reserved space (no layout shift); existing 600 weight on current kept. No pill container (Elena §6; the park's pill is not adopted).
- Account icon / hamburger buttons: default `sys.color.text`, hover accent-ink text (tint background removed likewise). Glyphs, sizes, behaviour unchanged.
- NOT changed: type families/weights (except as above), wording, lockup structure, breakpoints for divider (md+) and byline (lg+), hamburger below lg, link targets, the park caps/0.34em wordmark treatment (Thea consult item — Elena recommends no; not in this build).

## Contrast proof obligations (Ada §7, binding on the build)

The contrast table (`app/src/design-system/contrast-table.ts` → `CONTRAST.md`, freshness-tested) must be generalized: new grounds as first-class pairs (paper-1, paper-0, bg-deep paper-2); the new text values × all three grounds; link rows on paper-1 / paper-0 / bg-deep / accent-ink-tint; the accent-ink (warn) row re-proved on all grounds; the line-strong row on the new ground; reverse pairs (paper-0 on accent-strong, paper-0 on accent); the tab-bar wash and paper-grain composites recomputed over paper-1. **Every row must meet its floor — a NO row blocks the gate.** The table's framing comment is updated honestly: this delta supersedes the Q3 ground framing (previous ground #f8f6ec → paper-1), it does not silently rewrite it.

## Sequencing / collisions

- PR #114 (filter UI) is MERGED — its comp tokens reference sys slots symbolically; values flow. Its selected-state (accent family) is untouched by this change (Iris Q5).
- PR #111 (admin polish, in gate) touches AdminShell.tsx, StatisticsView.tsx, admin.css + admin tests only — **no shared files** with this build (shell.css ≠ admin.css; no token files in #111). No sequencing block; this build does not touch admin surfaces. Admin inherits warmed token values automatically when both have merged, whichever order they land.
- Out of scope: wishlist, homepage (PR #102), HeaderMenu popover internals (token flow only), v2/, all non-header components except token flow.
