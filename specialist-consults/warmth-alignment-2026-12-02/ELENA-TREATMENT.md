# Seed Directory — Header Identity Treatment (Warmth Alignment)

**Seat:** Elena, art direction / illustration
**Date:** 2026-12-02
**Scope:** Header identity treatment only — lockup composition, element sizes, color *roles* (sys slots), and relationships. All color *values* are Iris's ruling (color theory, in parallel). Typography families and weights do not change (ruled). Ada's AA floor holds on every text role named here.
**Job of this piece, in one sentence:** A visitor who lands on seeds.hues.flowers should recognise the header as the same house as hues.flowers within one glance — same warm paper, same deep green ink, same gold voice — before they read a single word.

The cold read on the seeds header today is not one fault, it is three stacked ones:

1. **The logo is too small to read as artwork.** At 24px on phone, the deep-ink master mark compresses into a near-black blob — its internal detail, which is what makes it *the Hues mark* rather than a dark smudge, is below thumbnail legibility. Value contrast that works at 44px fails at 24px.
2. **The wordmark is wearing body-text ink.** "Seed Directory" set in seeds' brown-black `sys.color.text` reads as a page heading that wandered into the header, not as a brand name. Identity text and body text are different jobs and must not share a role.
3. **The header has no warm surface of its own.** Transparent over the page ground, it inherits whatever temperature the page happens to have, so the lockup floats on cold ground with only a hairline to hold it.

Each ruling below fixes one layer of that stack. None of them forks the palette: every assignment is an existing @hues sys role, remapped by Iris where she rules a value change.

---

## Decision summary

| Element | Ruling in one line |
|---|---|
| Logo | Grow to park sizes (32 / 40 / 44px); artwork stays in its master ink role, pinned, never inherited, never gold |
| Wordmark | Moves from `sys.color.text` to `sys.color.accent-ink` (gold-ink) — argued in §2, for Iris to settle the value |
| Lockup composition | Seeds composition stays (logo \| divider \| wordmark + byline); it moves closer to park in *temperature and proportion*, not in structure |
| Byline | Stays lg+ only; leaves neutral grey for a warm muted role in the ink family |
| Divider | Stays; role stays `sys.color.border-strong`, warm-mapped, local 70% alpha removed |
| Header hairline | Stays 1px `sys.color.border`, warm-mapped; never gold |
| Header ground | **Changes:** adopts the park translucent paper bar (85% rest / 94% scrolled, blur) |
| Nav | Treatment change is one item only: the park's 2px gold active underline (plus accent-ink hover/active text); no pills |

---

## 1. Logo

**Ruling: the fix is size first, role second — both are needed, in that order.**

### Size

| Breakpoint | Today | Ruled |
|---|---|---|
| Phone (< md) | 24px | **32px** |
| md | 44px | **40px** |
| lg+ | 44px | **44px** |

This is the park's own ladder (32 phone / 40 desktop / 44 at the large step), so the mark carries identical visual weight on both properties. The phone step is the substantive one: +8px is the difference between a silhouette with readable internal structure and a black blob. At 32px the mark's lightest internal lines survive at arm's length on a phone; at 24px they do not, and no ink value can rescue detail that is not there — this is a legibility-at-size problem before it is a color problem. The md step actually *drops* 4px (44 → 40) so the seeds header stops out-weighing the park header at tablet widths; lg restores 44px where the byline joins and the lockup needs the anchor.

- Height is the controlling dimension; width follows the master artwork's aspect ratio. Do not set width independently, do not stretch, do not crop.
- The logo remains a link to the Hues home (existing behaviour); the full lockup group (logo + wordmark) remains one home-link target as today.

### Ink role

- The artwork keeps its **master ink role** — the deep green ink of the park identity (the @hues ref ink lineage, #2E4438 family; exact sys slot and value are Iris's to name in her mapping).
- **Pin the fill to that role in the component.** The SVG must not take its fill from `currentColor` or any inherited text color. If the current build inherits, that inheritance is a defect this treatment removes: inherited seeds text ink (#2e2a23, brown-black) is precisely the near-black read Dustin flagged.
- **Do not recolor the logo gold.** Gold is the *voice* (wordmark, active nav), green ink is the *anchor*. A gold mark at 32px on paper loses the value contrast that makes the silhouette read, and it would put the two lockup elements in the same role, flattening the hierarchy (see §2). Do not recolor it to seeds text ink, black, or any local hex either.

## 2. Wordmark

### Color role — the one role change this treatment argues for

**Ruling: "Seed Directory" moves from `sys.color.text` to `sys.color.accent-ink`. This is a treatment decision, argued here for Iris to settle the value.**

Argument:

1. **Role follows job.** `sys.color.text` is the role for reading matter. The wordmark is not reading matter; it is the name of the house's directory, spoken in the house voice. On the park site, identity and link text speak in gold-ink while body text speaks in green ink — that separation *is* the park header's warmth signal. Seeds cannot read as the same brand while its name is set in the body role.
2. **The design system already points here.** The @hues package flags this exact element as the unsettled "text-gold role" (accent-ink), with the park value held pending Iris's ruling. This treatment takes that flag as the intended destination, not as an open question to re-litigate.
3. **Hierarchy.** In the corrected lockup the read order is: green mark (anchor, highest value contrast) → gold-ink name (warm voice) → warm muted byline (attribution, quietest). With the wordmark in body ink, steps 1 and 2 collapse into one dark mass and the eye gets a blob plus a heading. With it in accent-ink, mark and name separate by hue while staying in one warm, dark value family — unity with variety, which is what a lockup is for.
4. **Conditions on Iris's value (non-negotiable):** accent-ink here is a *text* gold — the darkened gold-ink of the park's link treatment — never the brighter decorative accent gold. At phone the wordmark is 18px semibold, which is **not** large text under WCAG, so the value Iris supplies must clear **4.5:1 (AA normal) measured against the header ground as composited** (translucent bar over page ground, worst-case scroll position — see §5). If a candidate value fails that measurement, the value darkens until it passes; the role assignment does not revert to body ink. Decorative gold appears in this header in exactly one place, the nav active underline (§6), where contrast rules for text do not apply.

### Size, weight, relationship

| Breakpoint | Today | Ruled |
|---|---|---|
| Phone | 15px | **18px (1.125rem)** |
| md | 1.25rem | **1.25rem (20px)** — unchanged |
| lg+ | 1.25rem | **1.25rem (20px)** — unchanged |

- Family and weight are ruled and do not change: **Fraunces, 600**. Line-height **1.1**. No letter-spacing change.
- The phone step is the fix: at 15px the wordmark sat at *nav-link scale*, so the brand name and the navigation competed as equals. At 18px against a 32px mark, the proportion is mark ≈ 1.8× wordmark cap height — the mark leads, the name answers, the nav (14px) sits a clear step below both.
- At md/lg, 20px against a 40/44px mark keeps the same relationship (mark ≈ 2×). No further growth: the wordmark must never reach display size; it is a signature, not a headline.

### Lockup composition

**Ruling: the seeds composition stays — logo | divider | wordmark, byline trailing at lg+. It does not adopt the park lockup's structure.**

The park lockup and the directory lockup do different jobs: the park's is the house name alone; seeds' is house mark + *product* name + attribution, and the divider is what makes "Seed Directory" read as a named room of the house rather than as the house itself. Removing the divider or restacking the lockup to mimic park would blur exactly the distinction the composition exists to make. What changes is temperature and proportion (above), not structure:

- Lockup internal gaps: **12px** between logo and divider, **12px** between divider and wordmark, at md+ (where the divider exists). Phone (no divider): **10px** between logo and wordmark.
- The whole lockup aligns on the logo's vertical centre; wordmark and byline share one baseline group (see §3).
- **The park wordmark's caps treatment with 0.34em tracking is NOT imported.** That tracking is Thea's lockup-only exception for the park wordmark setting. The seeds wordmark stays title case as set today. If anyone believes the caps treatment should cross over, that is a **Thea consult item** (flagged in §8), not part of this treatment.

## 3. Byline — "by Hues Floral Park"

**Ruling: once the neutral grey is gone, the byline takes a warm muted role from inside the ink family — it does not take accent-ink, and it does not stay in a neutral UI grey.**

- **Role:** `sys.color.text-muted` **as warm-mapped by Iris** — i.e. the muted step of the warm ink family (taupe/olive-leaning, hue-related to the text ink), *not* the current #595959 neutral grey. If Iris's mapping keeps a neutral `text-muted` for general UI use elsewhere on seeds, then the byline takes a dedicated **`sys.color.byline`** role with that same warm-muted definition; what is ruled here is the *character* of the color (warm, ink-family, quietest element in the lockup), and Iris names the slot. Neutral grey next to a gold-ink wordmark is the single coldest adjacency in the current header — grey is the absence of the house temperature, and at byline size it reads as a disclaimer, not an attribution.
- **Not accent-ink:** attribution must sit *below* the name in the hierarchy. Gold on both wordmark and byline would make them one gold block and demote the logo. One voice, spoken once.
- **Visibility:** lg+ only — unchanged. Hidden on phone and md, exactly as today.
- **Setting:** family, weight, and size unchanged from the current build (Source Sans 3, regular, its current small size); baseline-aligned with the wordmark, **8px** after it. Only the color role changes.
- **Contrast:** as small text it must still clear AA (4.5:1) against the composited header ground. Muted means *quieter hue/chroma*, not *lower contrast below the floor* — Ada's floor holds; if the warm-muted value and the floor conflict, the floor wins and the value darkens within the warm family.

## 4. Divider and header hairline

Both are structure, not voice. Their warmth comes entirely from Iris's warm remapping of the border roles — **neither takes an accent role, and neither is deleted.**

| Element | Role | Spec |
|---|---|---|
| Lockup divider | `sys.color.border-strong` (warm-mapped) | 1px wide; height **24px at md, 28px at lg** (≈ 60% of logo height, so it reads as a separator inside the lockup, never as a frame edge); md+ only, as today; vertically centred on the logo |
| Header bottom hairline | `sys.color.border` (warm-mapped) | 1px, full width, unchanged position |

- **Remove the divider's local 70% opacity modifier.** A percentage of a token is a forked value hiding in the component; once Iris calibrates `border-strong` warm, the component consumes it at full strength. If the divider then reads too strong at Quinn's gate, that is feedback to Iris on the token value — not a licence to re-add a local alpha.
- **No gold lines.** A gold divider or gold hairline would spend the accent in two more places and leave the nav active state (§6) with nothing distinctive to say. Accent economy is what keeps the header warm rather than decorated.

## 5. Header ground

**Ruling: the header gets the park's translucent paper bar. The ground change alone does not carry the warmth — the header needs its own surface.**

Reasoning: warmth on the park site is not an ink color, it is a *field* — paper-1 held under the lockup at every scroll position, so the green and gold always sit on the same warm ground. A transparent seeds header composites its lockup over whatever the page ground and scrolled content give it, which means the brand's first impression changes with scroll depth and page type. That is not a brand surface; it is an absence of one. It also makes AA measurement for the new accent-ink wordmark a moving target (§2, condition 4) — the bar is what makes that contrast guaranteeable.

Spec (values are the park's, from `comp.header.json`; consume them through tokens, do not re-enter the numbers as local literals where a token exists):

- **Role:** the park paper-1 surface role (Iris names the sys slot in her mapping; paper-1, #f7f1de lineage).
- **At rest:** surface at **85%** opacity, backdrop blur per the park header spec token.
- **Scrolled:** surface at **94%** opacity, same blur. If the seeds header does not currently distinguish a scrolled state, the bench adds one using the park's trigger behaviour; the two opacity states are part of the treatment, not an optional extra.
- **Unchanged:** header height behaviour, single-row layout, sticky/static positioning as currently built, the bottom hairline (§4) sitting on the bar's lower edge.
- The page ground *below* the header is Iris's token-mapping scope, not this treatment's. This ruling is only that the header stops borrowing it.

## 6. Nav

**Ruling: one treatment change — adopt the park's gold active state. Everything else in the nav is color-value remapping (Iris), not treatment.**

- **Active item:** link text in `sys.color.accent-ink`, with a **2px underline in the decorative accent-gold role** (`sys.color.accent` — the bright gold, correctly used here because an underline is decoration, not text), underline offset **6px** below the text baseline. This is the park's active treatment and it is the nav's only accent moment.
- **Hover:** link text moves to `sys.color.accent-ink`. No underline on hover, no background change.
- **Default links:** `sys.color.text` as warm-mapped by Iris. Family, size, and weight unchanged (Source Sans 3, current sizes/weights) — the park's pill *container* treatment is **not** adopted: no pill backgrounds, no pill borders, no radius added. Seeds nav stays text links; only the active *state language* crosses over, because the state language is what a returning visitor uses to recognise the house.
- **No layout shift:** the active underline must be drawn in reserved space (positioned pseudo-element or equivalent) so toggling active state moves nothing.
- **Account icon & hamburger:** unchanged glyphs, unchanged sizes, unchanged behaviour (hamburger below lg, as today). Their color follows the nav default role (`sys.color.text`, warm-mapped), hover follows the nav hover role (accent-ink). They do not take the underline or any accent fill.

---

## 7. Consolidated spec for the bench

### Per-element table

| Element | Role (sys slot) | Phone | md | lg+ |
|---|---|---|---|---|
| Logo (master SVG) | Master ink role, fill pinned in component | 32px h | 40px h | 44px h |
| Wordmark "Seed Directory" | `sys.color.accent-ink` | Fraunces 600, 18px, lh 1.1 | Fraunces 600, 20px, lh 1.1 | Fraunces 600, 20px, lh 1.1 |
| Byline "by Hues Floral Park" | `sys.color.text-muted` warm-mapped (or `sys.color.byline` per §3) | hidden | hidden | shown, current family/weight/size, baseline-aligned, 8px after wordmark |
| Divider | `sys.color.border-strong`, full strength, no local alpha | hidden | 1px × 24px | 1px × 28px |
| Header ground | Park paper-1 surface role | 85% rest / 94% scrolled + park blur | same | same |
| Header hairline | `sys.color.border` | 1px full width | same | same |
| Nav link, default | `sys.color.text` (warm-mapped) | — (hamburger) | current size/weight | current size/weight |
| Nav link, hover | `sys.color.accent-ink` | — | text color only | text color only |
| Nav link, active | `sys.color.accent-ink` + `sys.color.accent` underline | — | 2px underline, 6px offset, no layout shift | same |
| Account icon / hamburger | `sys.color.text` (warm-mapped); hover `sys.color.accent-ink` | unchanged glyph/size | unchanged | unchanged |

Lockup gaps: phone 10px logo→wordmark; md+ 12px logo→divider, 12px divider→wordmark.

### Acceptance checks (for Quinn's gate)

1. Phone screenshot beside the park site's phone header: same mark weight, same paper temperature, wordmark visibly gold-ink and clearly subordinate to the mark.
2. Squint test at phone size: the logo's internal structure is still separable — no black blob.
3. Wordmark contrast measured against the composited header ground at rest *and* scrolled, worst-case page beneath: ≥ 4.5:1. Byline likewise.
4. Active nav state on each nav item in turn: 2px gold underline present, zero layout shift, no pill anywhere.
5. No hex values in the changed components that are not token references; no local opacity modifier on the divider.

## 8. What must NOT change

- Typography families and weights: Fraunces 600 wordmark, Source Sans 3 everywhere else in the header. No exceptions in this treatment.
- The master logo artwork itself — no redraw, no recolor (including not to gold, not to seeds text ink, not to black), no aspect change.
- Wording: "Seed Directory", "by Hues Floral Park", all nav labels and their order.
- Structure: single-row header; divider and byline visibility breakpoints (md+ / lg+); hamburger below lg; account icon; existing link targets and header positioning behaviour.
- No forked palette: no new hex, no one-off local color, no local alpha on a token. Every color in the header resolves to an @hues sys role whose value Iris rules.
- No park pill nav, no caps/0.34em-tracking wordmark import (see Thea flag below), no gold divider, no gold hairline, no gold logo.
- Page ground and all non-header surfaces: out of scope here (Iris's mapping and their own treatments).

## 9. Flag for Thea (typography consult — not ruled here)

One item only: whether the park wordmark's caps setting with 0.34em tracking (Thea's lockup-only exception) should ever extend to the seeds wordmark. **My recommendation is no** — the directory wordmark's title-case Fraunces setting is its own established signature, and the brand consistency Dustin asked for is carried by surface, ink roles, and proportion, not by identical letterforms. But tracking/casing on a lockup is Thea's seat, so if the lead wants it explored, it goes to her as a consult; nothing in the bench build waits on it, and the bench must not implement it speculatively.
