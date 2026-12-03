# Ada — Contrast verification for the Seed Directory warmth alignment

**Seat:** Ada, accessibility. **Date:** 2026-12-02. **Standard:** WCAG 2.2 AA — normal text ≥ 4.5:1 (1.4.3), large text ≥ 3:1 (1.4.3), UI boundaries / meaningful graphics / component states ≥ 3:1 (1.4.11). All ratios computed by script from sRGB relative luminance (linearize, weight 0.2126 / 0.7152 / 0.0722, (L₁+0.05)/(L₂+0.05)); pass/fail judged on the **unrounded** value, displayed to two decimals. A displayed 4.47 is a fail, and is recorded as one.

**Method cross-check:** my script reproduces the live table's published values exactly on the current ground — ink `#2e2a23` on seeds-ground `#f8f6ec` = 13.17, border-strong `#91825C` = 3.49, accent-ink `#86691f` = 4.78 (`app/src/design-system/CONTRAST.md`). The math below is the same math the freshness test uses.

**Scope honesty:** this verifies the named flat-color pairs only. It does not cover the paper-grain worst case or the translucent tab-bar wash recomputed on the new grounds, text over imagery, forced-colors, or dark mode — those remain unmeasured on the warmed palette (see §7). Nothing here is certification; this is engineering evidence toward "built to WCAG 2.2 AA."

---

## Verdict in one paragraph

The green text family warms safely: park ink, deep, pine-2 and sage-ink **pass AA on every candidate ground, including the darkest recessed band**. The gold family does not: **gold-ink `#86691f` fails as text on both recessed grounds and on its own tint; gold-3 `#927128` fails as text on every ground; gold-2 `#b08d37` fails even the 3:1 graphic floor on the main ground; candidate line-2 `#a08c5a` fails the 3:1 boundary floor on paper-1 where the current border-strong passes; and paper-0 text on a gold-3 fill fails at 4.47.** Every failure below names the nearest same-family value that passes. None of these is softened.

---

## 1. (a) Text candidates on the three grounds that matter

Floor: 4.5:1 (normal text, 1.4.3). bg-deep shown as `#f0e5cb`; the `#f1e8cf` (paper-2) variant is uniformly ~0.1–0.2 kinder and changes no verdict except where noted.

| Foreground | paper-1 `#f7f1de` | paper-0 `#fffdf4` | bg-deep `#f0e5cb` | Verdict |
| --- | --- | --- | --- | --- |
| park ink `#2e4438` (candidate text) | 9.30 ✅ | 10.30 ✅ | 8.39 ✅ | **PASS all** — also passes AAA 7:1 on all three |
| deep `#23362b` (text-strong) | 11.38 ✅ | 12.61 ✅ | 10.27 ✅ | **PASS all** — AAA on all three |
| pine-2 `#43534a` (candidate soft/muted) | 7.22 ✅ | 8.00 ✅ | 6.52 ✅ | **PASS all** — AAA on paper-1 and paper-0 |
| sage-ink `#4e5d47` (candidate muted/faint) | 6.24 ✅ | 6.91 ✅ | 5.63 ✅ | **PASS all** — AA only; no AAA headroom, acceptable for muted role |
| gold-ink `#86691f` | 4.59 ✅ | 5.08 ✅ | **4.14 ❌** | **FAIL on bg-deep** (and 4.24 on `#f1e8cf`) — see §2 |
| gold-3 `#927128` (accent-strong candidate) | **4.03 ❌** | **4.47 ❌** | **3.64 ❌** | **FAIL as text on every ground** — see §2 |
| cur ink `#2e2a23` (comparison) | 12.63 ✅ | 14.00 ✅ | 11.40 ✅ | PASS all |
| cur ink-soft `#4a4438` (comparison) | 8.55 ✅ | 9.47 ✅ | 7.71 ✅ | PASS all |
| cur muted `#595959` (comparison) | 6.20 ✅ | 6.87 ✅ | 5.60 ✅ | PASS all |
| cur link `#1B5E37` (comparison) | 6.88 ✅ | 7.62 ✅ | 6.21 ✅ | PASS all |
| cur accent-strong `#1B4332` (comparison) | 9.81 ✅ | 10.87 ✅ | 8.85 ✅ | PASS all |

Notes:

- The warmth move costs the green family almost nothing: park ink on paper-1 (9.30) sits comfortably above the house aim of 7:1 for body text, which matters for this older gardening audience. Body text in park ink or deep is **approved without reservation**.
- sage-ink as the faintest text step is the weakest green at 5.63 on bg-deep. It passes, but it must stay in genuinely secondary roles (metadata, captions) — never body copy, never on the grain worst case until that composite is re-measured (§7).
- gold-3's paper-0 figure deserves emphasis because it is the trap in this set: unrounded **4.4656**, displayed 4.47, requirement 4.5. **It fails.** This is the same pair this seat already has on file for hues.flowers (golddeep on paper2, 4.47, 277 instances on the Dahlias page) — importing gold-3 as a text value imports a known production failure.

## 2. (b) gold-ink `#86691f` as link text

Floor: 4.5:1 (normal text, 1.4.3).

| Ground | Ratio (unrounded where borderline) | Verdict |
| --- | --- | --- |
| paper-1 `#f7f1de` | 4.59 (4.5859) | ✅ PASS — thin margin, 0.09 over the floor; approved, flagged |
| paper-0 `#fffdf4` | 5.08 | ✅ PASS |
| bg-deep `#f0e5cb` | 4.14 | ❌ **FAIL** |
| paper-2 variant `#f1e8cf` | 4.24 | ❌ **FAIL** |
| accent-ink-tint `#f7edd3` | 4.44 (4.4422) | ❌ **FAIL** |
| seeds-ground `#f8f6ec` (current, for reference) | 4.78 | ✅ PASS — this is why the failure is new: warming the grounds is what breaks it |

**Nearest passing fixes (same gold hue family, lightness moved only):**

- On bg-deep `#f0e5cb`: **`#7e631d` at 4.55**
- On `#f1e8cf`: `#81651e` at 4.51
- On accent-ink-tint `#f7edd3`: `#84681f` at 4.52
- **Single unified replacement, if Iris wants one gold-ink for all grounds: `#7e631d`** — paper-1 5.04, paper-0 5.59, bg-deep 4.55, `#f1e8cf` 4.66, tint 4.88, current seeds-ground 5.25. Passes everywhere with real margin on the main grounds.

**Use-of-color condition (1.4.1), independent of the ratios:** gold-ink against park-ink body text measures only **2.03:1** (against deep, 2.48:1) — below the 3:1 link-vs-surrounding-text separation that WCAG technique G183 relies on when color alone identifies a link. Gold links inside body text therefore **must carry a non-color cue (underline)** on every ground, passing or not. (The current link `#1B5E37` vs current ink is 1.84:1, so this requirement is not new — but the warmth change must not ship gold links that rely on hue alone.)

**gold-3 as text, for completeness:** fails everywhere (§1). Per-ground nearest passing same-family values: paper-1 → `#876825` at 4.61; paper-0 → `#907028` at 4.55; bg-deep → `#806323` at 4.50. A single value that passes as text on **all** grounds is **`#806323`** (paper-1 4.99, paper-0 5.53, bg-deep 4.50 — the bg-deep figure is exactly at the floor with zero headroom, so if gold-3's text role matters, prefer the `#7e631d` depth). Ruling: **gold-3 `#927128` is not approved in any text role.**

## 3. (c) gold-ink as the wordmark

**Size-class ruling, made conservatively:** WCAG large text is ≥ 18pt (24px), or ≥ 14pt (18.66px) **and bold** (≥ 700 weight). The wordmark is Fraunces **600** — semibold, not bold — at 15px and 20px. The 15px instance fails both prongs outright. The 20px instance clears the 14pt size prong but fails the bold prong at weight 600. **I therefore judge the wordmark as normal text at both sizes, floor 4.5:1.** I do not grant the large-text classification, and any future move to a true 700+ weight at ≥ 18.66px would need to be re-ruled, not assumed.

Consequences, applying §2: gold-ink `#86691f` as wordmark **passes on paper-1 (4.59) and paper-0 (5.08)** — which is where a header wordmark actually sits — and **fails on bg-deep and on the tint**, so the wordmark must not be placed on a recessed band or a tinted chip ground in this value. If the wordmark must ever sit on those grounds, `#7e631d` (4.55 / 4.88) is the passing value. (Had the large-text 3:1 floor applied, gold-ink would pass on every ground, minimum 4.14 — recorded so the record shows what the conservative classification costs, and that I am choosing it deliberately.)

## 4. (d) Divider / boundary lines on paper-1

Floor: 3:1 (non-text, 1.4.11) wherever the line is a component boundary a user must perceive (field edges, card boundaries, dividers that carry structure). A purely decorative hairline that carries no structure has no floor — but the roles named for these values are boundary roles, so the floor applies.

| Value | On paper-1 `#f7f1de` | On paper-0 | On bg-deep | Verdict |
| --- | --- | --- | --- | --- |
| **line-2 `#a08c5a` (candidate)** | **2.91 (2.9079) ❌** | 3.22 ✅ | **2.62 ❌** | **FAIL on paper-1 and bg-deep** |
| border-strong `#91825C` (current) | 3.35 ✅ | 3.71 ✅ | 3.02 ✅ | PASS on all three |
| border-field `#71806c` (already shared) | 3.71 ✅ | 4.12 ✅ | 3.35 ✅ | PASS on all three |

**Ruling: line-2 `#a08c5a` is not approved as a boundary on paper-1.** It is *weaker* than the value it would replace — the warmth candidate moves this pair backwards across the floor. Nearest passing same-family fixes: on paper-1, **`#9c8958` at 3.03**; a single value passing on all grounds is **`#948253`** (paper-1 3.33, paper-0 3.70, bg-deep 3.01). The simpler compliant option is to keep border-strong `#91825C`, which already passes everywhere and is already warm. Note the display trap again: 2.91 is not "about 3" — it fails.

## 5. (e) Light text on filled grounds (chips / buttons)

Foreground: paper-0 `#fffdf4`. Floor: 4.5:1 for normal-size chip/button labels (1.4.3); 3:1 only if the label is genuinely large text.

| Fill | Ratio | Verdict |
| --- | --- | --- |
| gold-3 `#927128` | **4.47 (4.4656) ❌** | **FAIL for normal text.** Passes only the 3:1 large/UI floor. Do not put a normal-size label on this fill. |
| fern `#2D6A4F` | 6.27 ✅ | PASS |
| seeds-deep `#1B4332` | 10.87 ✅ | PASS — strongest fill in the set |
| gold-ink `#86691f` (context) | 5.08 ✅ | PASS as a fill |
| gold-2 `#b08d37` (context) | 3.07 | Passes 3:1 only — **not approved for normal-size labels** |

**Fix for the gold-3 fill:** darken the fill, not the text (the text is already near-white; lightening it is not a real direction). Darkened same-family fill **`#907028` gives paper-0 text 4.55 ✅**. Better, if one gold must serve both as text-on-light and fill-under-light: **`#806323`** — 4.99 as text on paper-1 and **5.53** under paper-0 text. Caution: `#907028` as *text* on paper-1 is only 4.10 — the darkened fill value must not leak into text roles. Keep the roles separate in the token names.

## 6. gold-2 `#b08d37` — graphic/UI accent only, assessed as such

Per the brief, gold-2 is assessed **only** against the 3:1 non-text floor (1.4.11) for meaningful graphics and UI accents. It is not a text candidate and is **not approved for text at any size** (its best text figure anywhere is 3.07, on paper-0).

| Ground | Ratio | vs 3:1 |
| --- | --- | --- |
| paper-1 `#f7f1de` | **2.77 (2.7703)** | ❌ **FAIL** |
| paper-0 `#fffdf4` | 3.07 | ✅ PASS |
| seeds-ground `#f8f6ec` | 2.89 | ❌ FAIL |
| bg-deep `#f0e5cb` | **2.50** | ❌ **FAIL** |
| accent-ink-tint `#f7edd3` | 2.68 | ❌ FAIL |

**Ruling:** as a *meaningful* graphic or UI accent, gold-2 fails on the main ground paper-1 and on bg-deep. Nearest passing same-family values: paper-1 → **`#a88735` at 3.01**; all grounds → **`#9f7f32`** (paper-1 3.35, bg-deep 3.02). If gold-2 is used purely decoratively — carrying no information, no state, no boundary — 1.4.11 does not reach it, but the moment it marks a state, a series, or an edge, the floor applies and this value fails it. Given the Seed Directory's open use-of-color audit (one hue carrying several meanings), I advise against giving gold-2 any meaning-bearing job at this value.

## 7. What the build must add or change in the live contrast table

The mechanism: `app/src/design-system/contrast-table.ts` generates `CONTRAST.md`; the freshness test (`tests/unit/contrast.test.ts`) fails if they differ, so **every change below lands as generator code + regenerated `CONTRAST.md` (`npm run gen:contrast`), never a hand edit.** The table's coverage rule — *every text/background pair the delta touches, plus the composites laid over the ground* — is what obliges each row; the current table's scope note ("anything on surface/paper-deep is out of scope: neither side changed") **stops being true the moment the warmth alignment ships**, because this delta changes the surface and the recessed ground themselves.

Rows the build must **change**:

1. **Ground columns.** The generator currently models one ground (`#f8f1e1` → `#f8f6ec`). The warmth delta needs the grounds as first-class columns/rows: paper-1 `#f7f1de`, paper-0 `#fffdf4`, bg-deep `#f0e5cb` (and state which of `#f0e5cb` / `#f1e8cf` is the shipped token — my verdicts hold on both, but the table must prove the shipped one).
2. **`warn` row (sys.color.accent-ink = gold-ink).** Its current row proves 4.78 on seeds-ground only. It must be re-proved on paper-1 (4.59), paper-0 (5.08), bg-deep (4.14 — will render **NO** until the token moves to `#7e631d` or the role is restricted) and accent-ink-tint (4.44 — same). The table rendering a NO is the mechanism working; shipping with a NO in it is not an option.
3. **`line-strong` row.** If line-2 `#a08c5a` replaces border-strong in any boundary role, the row must be regenerated against it and will render NO on paper-1 (2.91) — blocking, correctly. If `#948253` or retained `#91825C` is used, the row proves 3.33 / 3.35.

Rows the build must **add** (each is a pair this delta touches, so the coverage rule requires it):

4. **New text tokens on each new ground:** park ink `#2e4438`, deep `#23362b`, pine-2 `#43534a`, sage-ink `#4e5d47` — each × paper-1, paper-0, bg-deep, floor 4.5. (12 rows, or the generator generalized to a ground list.)
5. **Link rows for gold-ink** on paper-1, paper-0, bg-deep and accent-ink-tint, floor 4.5 — distinct from the `warn` row if link and warn split into separate tokens.
6. **Filled-chip/button rows (reverse pairs):** paper-0 on fern `#2D6A4F` (6.27), paper-0 on seeds-deep `#1B4332` (10.87), paper-0 on the shipped gold fill (4.47 for `#927128` — NO — or 4.55 for `#907028` / 5.53 for `#806323`), floor 4.5. These pairs were previously out of scope as "untouched"; the warmth delta touches the fills, so they come in.
7. **gold-2 graphic row(s)** if gold-2 takes any meaning-bearing graphic/UI role: gold-2 on paper-1 and bg-deep, floor 3.0 — will render NO at `#b08d37`; proves `#9f7f32` if adopted. If gold-2 stays purely decorative, record it with floor `null` and the decorative note, as the existing hairline row does — the decision must be explicit in the table either way.
8. **Composites recomputed on the new grounds:** the tab-bar wash (paper-deep at 92% over the ground) and the paper-grain worst case (6.5% black over the ground, muted text over it) must be re-derived over paper-1 — the existing rows prove those composites over `#f8f6ec` only, and the coverage rule carries composites with the ground. sage-ink (5.63 flat on bg-deep, the weakest approved text value) is the foreground whose grain-worst-case row matters most.

## 8. Summary of floor rulings

| # | Ruling | Status |
| --- | --- | --- |
| 1 | park ink, deep, pine-2, sage-ink as text on paper-1 / paper-0 / bg-deep | ✅ PASS — approved |
| 2 | gold-ink `#86691f` as link/text on paper-1, paper-0 | ✅ PASS (paper-1 margin thin: 4.59) |
| 3 | gold-ink `#86691f` as link/text on bg-deep, `#f1e8cf`, accent-ink-tint | ❌ FAIL — fix `#7e631d` (unified) |
| 4 | gold-ink wordmark judged **normal text** (Fraunces 600; 15px & 20px) | Classification ruling — passes where it sits (paper-1/paper-0), fails on recessed/tint grounds |
| 5 | Gold links in body text need underline (2.03:1 vs park ink < 3:1, 1.4.1/G183) | Condition on all grounds |
| 6 | gold-3 `#927128` in any text role | ❌ FAIL everywhere — fix `#806323` (unified) |
| 7 | line-2 `#a08c5a` as boundary on paper-1 / bg-deep | ❌ FAIL — fix `#948253` (unified) or keep `#91825C` |
| 8 | paper-0 text on gold-3 fill | ❌ FAIL (4.47) — darken fill to `#907028` (4.55) or `#806323` (5.53) |
| 9 | paper-0 text on fern / seeds-deep fills | ✅ PASS (6.27 / 10.87) |
| 10 | gold-2 `#b08d37` as meaningful graphic/UI accent on paper-1 / bg-deep | ❌ FAIL vs 3:1 — fix `#9f7f32`; decorative-only use must be declared |

Unmeasured on the warmed palette, and therefore not claimed: grain worst-case and tab-bar wash composites on paper-1, text over imagery, forced-colors survival, dark-mode pairs, focus-indicator contrast in the warmed theme. The warmth alignment is **contrast-approved for the green text family as specified, and approved for the gold family only at the corrected values above.**

— Ada, accessibility seat, 2026-12-02
