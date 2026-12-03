# IRIS RULING — Seed Directory Warmth Alignment

**Seat:** Iris, color theory (specialist_color_theory playbook)
**Date:** 2026-12-02
**Direction ruled under:** Dustin, voice call 2026-12-02 ~19:57 PT — hues.flowers is "a nice warm looking experience," seeds.hues.flowers "feels much colder," logo and "Seed Directory" wordmark read near-black; "We just need to maintain a consistent branding."
**System constraint:** Alignment happens inside the @hues token system. No forked palette. Every value below is either a park token adopted whole or a recorded AA adjustment of a park token within the same hue family.
**Floor:** WCAG 2.2 AA (Ada's floor) — normal text ≥ 4.5:1, large text ≥ 3:1, meaningful non-text ≥ 3:1 (1.4.11). No ratio is rounded up into a pass.
**Method:** All ratios computed from relative luminance per WCAG 2.2, on the actual grounds each color will sit on. Lab values are CIELAB, D65.

---

## Feeling read — why the park feels warm and why seeds feels cold

hues.flowers reads warm through three named mechanisms, in this order. **First, ground chroma on the yellow axis:** paper-1 #f7f1de sits at L* 95.1 with b* +9.9 (C* 9.9) — a light, clearly yellow-biased field covering roughly 60% of every screen, and under simultaneous contrast a warm ground warms everything placed on it. **Second, a green-black ink instead of a black:** park ink #2e4438 is L* 26.7 with a* −11.6 — its darkness is carried on the green axis, the foliage family, so even body text is a color, never a neutral. **Third, gold as the working accent/link hue:** gold-ink #86691f carries b* +43.6, the strongest yellow signal in the system, placed exactly where the eye goes to act. Seeds produces the cold read by reversing all three carriers. Its ground #f8f6ec is *lighter* than the park's (L* 96.8) but has half the chroma (b* +5.0, C* 5.1; ΔE 5.1 from paper-1) — lightness without chroma reads washed and grey, not warm, because warmth lives in the b* signal, not in L*. Its ink #2e2a23 is L* 17.3 — nine Lab lightness steps darker than park ink — with a* +0.4, i.e. no green-axis content at all: at text sizes a near-neutral color that dark is functionally black, which is exactly Dustin's "near-black" report, and the logo inherits it because the mark and wordmark are set in that ink. And its muted text #595959 is C* 0.0, a true neutral grey; against any warm-tinted ground a zero-chroma grey is tinged by simultaneous contrast toward the ground's complement and reads steel-blue — it is the single coldest element on the property. The saturated blue-leaning greens (link #1B5E37, a* −30.8) add a fourth, smaller push: that a* depth is a cooler, more forest green than anything in the park's pine/sage range (a* −8 to −12). Fix the ground chroma, the ink hue, and the neutral grey, and the cold read is gone; the greens were never the main problem.

*Evidence grade: the warmth read is an association claim, stated as a read the palette is built to produce (strong cross-cultural association evidence for light + saturated + yellow-biased = warm; Hammond et al. 2024 — warmth ratings rise with intensity and luminance). No felt-temperature or behavior claim is made.*

---

## Q1 — Ground: ADOPT park paper-1

**`seeds-ground #f8f6ec` → `#f7f1de` (park paper-1).**

- Lab: L* 96.8 → 95.1, b* +5.0 → +9.9, C* 5.1 → 9.9. The ground gets slightly deeper and doubles its yellow chroma. ΔE 5.1 — visible side by side, which is the point: the ground is the dominant area (≈60%) and the primary warmth carrier.
- **On the prior ruling, honestly:** this reverses Dustin's Q3 choice of 2026-11-23 (seeds-ground over the old paper). That choice is superseded by his own later, explicit direction of 2026-12-02 to match the main site's branding. I am not reversing Q3 on my own preference; the newer instruction from the same authority governs, and this ruling records the supersession.
- PWA `theme-color` follows bg: `#f8f6ec` → `#f7f1de`.
- Every text ratio below is computed on this ruled ground.

## Q2 — Text ink: ADOPT park ink

**`seeds.ink #2e2a23` → `#2e4438` (park ink).**

- Lab: L* 17.3 → 26.7, a* +0.4 → −11.6, HSV hue 38° (brown-grey) → 147° (green). ΔE 15.3 — this is the largest single change in the ruling and the direct fix for "near-black": the new ink is measurably lighter and carries its darkness on the green axis.
- Contrast of the new ink: **9.30:1** on ground #f7f1de · **10.30:1** on surface #fffdf4 · **8.59:1** on recessed #f1e8cf · **9.67:1** on surface-warm #fdf6d8. AAA (≥7:1) on every ground. (Old ink was 13.17:1 on the old ground — contrast was never the problem; hue and value were.)
- Bonus identity fact: #2e4438 is exactly the Hues logo master SVG fill. After this change, seeds body text, wordmark, and logo mark are one color, as on the park.
- Where seeds uses a strong/emphasis text slot, it takes park deep `#23362b` (11.38:1 on ground, 12.61:1 on surface) — park slot, park value, no new token.

## Q3 — Soft and muted text: ADOPT park pine-2 and sage-ink, slot-for-slot; the neutral grey is deleted

**`seeds.ink-soft #4a4438` → `#43534a` (park pine-2, the park text-muted value) — this becomes seeds `text-soft`.**
**`seeds-muted #595959` → `#4e5d47` (park sage-ink, the park text-faint value) — this becomes seeds `text-muted`.**

- Mapping logic: seeds has two sub-ink tiers; the park has exactly two sub-ink tiers. Darker tier to darker tier, lighter tier to lighter tier. No invented intermediate.
- What kills the neutral grey: chroma at equal lightness. #595959 is L* 37.8, C* 0.0. Sage-ink #4e5d47 is L* 37.7, C* 15.0 (a* −10.5, b* +10.8). Same value step, same job — but the replacement carries a yellow-green bias in the foliage family instead of no hue at all. The contrast cost is zero: grey on the ruled ground was 6.20:1; sage-ink on the ruled ground is **6.24:1**.
- Pine-2 #43534a: **7.22:1** on ground · **8.00:1** on surface · **6.67:1** on recessed · 7.52:1 on surface-warm. Passes AA everywhere, AAA on ground and surface.
- Sage-ink #4e5d47: **6.24:1** on ground · **6.91:1** on surface · **5.77:1** on recessed · 6.49:1 on surface-warm. Passes AA everywhere it will be used, including the byline and caption sizes — sage-ink is the faintest text value permitted on seeds; nothing lighter than sage-ink may carry text.
- Old text-soft #4a4438 (a* +0.2, brown-grey) is retired for the same reason as the old ink: no green-axis content.

## Q4 — Links: ADOPT the park gold link, AA-adjusted one value step darker

**`seeds-link #1B5E37` → `#7d621c` (park gold-ink #86691f, adjusted — see below). Link-hover stays park deep `#23362b`.**

- The decision, plainly: Dustin's direction is one brand feel, and link color is a *semantic* on the park — gold means "this acts / this goes somewhere," with hover to deep. On seeds today, green means link, while on the park green is the text color itself. A visitor crossing between the two properties is taught two contradictory meanings for the same two hues. Property differentiation is a real value, but it belongs in the accent slot (Q5), not in a shared semantic. The green link retires.
- The cost, stated plainly: the green was the stronger contrast performer. #1B5E37 computes **6.88:1** on the ruled ground and 7.62:1 on surface (the audit's 7.43:1 was measured on the old, lighter grounds). Park gold-ink #86691f computes **4.59:1** on the ruled ground and **5.08:1** on surface — a pass, but a thin one — and **4.24:1 on recessed #f1e8cf, which FAILS AA** for normal text. Seeds links do appear on recessed grounds (filter trays, wells, recessed cards), so the park value cannot be adopted verbatim.
- The adjustment, per the standing rule: seeds link token is gold-ink deepened one value step within the same hue family — `#7d621c`: HSV hue 43° (identical to #86691f), Lab L* 46.0 → 43.0, b* +43.6 → +41.7, ΔE 3.6 from park gold-ink — a trained eye can separate them side by side; in context, on different properties, it reads as the same gold ink. Ratios: **5.11:1** on ground #f7f1de · **5.67:1** on surface #fffdf4 · **4.73:1** on recessed #f1e8cf · 5.32:1 on surface-warm #fdf6d8. AA pass on every ground, with margin.
- This adjusted value `#7d621c` is also the value for **any** accent-ink text role on seeds (quiet button text, card CTA text) whenever it sits on ground or recessed; park #86691f remains correct for accent-ink text on surface-only contexts and for all non-text gold. One gold text value per context class, recorded here so the §2.4 "accent-ink text roles" item is no longer unverified for seeds: **verified, as adjusted.**
- Links must keep a non-color channel (underline or equivalent) per WCAG 1.4.1 — gold vs ink is also a lightness step (L* 43.0 vs 26.7), which survives deuteranopia/protanopia simulation, but hue is never the only signal.
- Hover deep #23362b: 11.38:1 on ground, 10.52:1 on recessed — pass everywhere.

## Q5 — Accent / accent-strong: STAY — fern and seeds-deep are retained as the seeds property greens

**`accent fern #2D6A4F` — unchanged. `accent-strong seeds-deep #1B4332` — unchanged. No move toward gold-2/gold-3.**

- This is where seeds differentiation now lives, by design: ground, surface, text, link, and borders unify with the park (Q1–Q4, Q6); the accent is the one slot the @hues architecture reserves per property. Fern/deep are yellow-leaning foliage greens (b* +9.3 / +6.1), hue-family congruent with the park's pine/sage — they were never a cold carrier.
- The gold alternative fails on the numbers. Gold-2 #b08d37 as text: **2.77:1** on ground, 3.07:1 on surface — fails AA, and fails even the 3:1 non-text floor on the ground. Gold-3 #927128 as text: **4.03:1** on ground, **4.47:1** on surface — 4.47 fails 4.5; it does not round up. White text on gold-2 is 3.07:1 and on gold-3 is 4.47:1 — a gold selected chip could not carry AA text at all.
- Fern/deep carry their current roles with margin: fern as text 5.66:1 on ground / 6.27:1 on surface; paper-0 text on fern 6.27:1; paper-0 text on seeds-deep **10.87:1**. The filter selected-state rebuilt in PR #114 around these token roles stands untouched — this ruling deliberately does not reopen a just-landed build.
- Semantic hygiene: after Q4, gold means link/brand-action on both properties. Making gold also the seeds accent would give one hue two meanings on the same screens. Green = seeds selection/action state, gold = link — one hue, one meaning, per property and across them.

## Q6 — Borders, recessed ground, surface

**Border-strong: `#91825C` STAYS — it is already the AA-adjusted park line-2, and the park value verbatim would fail.**
**Bg-deep: `seeds.paper-deep #f0e5cb` → `#f1e8cf` (park paper-2). ADOPT.**
**Surface: `seeds.surface #fffdf6` → `#fffdf4` (park paper-0). ADOPT.**

- Border-strong, honestly: park line-2 #a08c5a computes **2.91:1 against the ruled ground** and 2.69:1 against recessed — below the 3:1 non-text floor wherever a strong border is the boundary that identifies a component. The existing seeds #91825C is the same hue (HSV 43°, identical to line-2), one value step darker (L* 54.8 vs 58.9) and slightly lower chroma (C* 22.7 vs 29.4), and computes **3.35:1** on ground · 3.71:1 on surface · 3.10:1 on recessed — a pass on all three. Adopting #a08c5a verbatim would be a contrast regression dressed as alignment. Ruling: seeds `border-strong` token keeps #91825C and is documented in the token file as "line-2, AA-adjusted for seeds grounds (same hue, −1 value step)." Purely decorative hairlines continue to use the shared line #e0d5b8 (already identical on both properties, no change), and field borders stay park ink-soft #71806c (3.71:1 on ground, 4.12:1 on surface — pass, already shared, no change).
- Bg-deep → paper-2: ΔE 1.3 — below production-match visibility; the two values are the same color for practical purposes, so unification is free. All ruled text rechecked on #f1e8cf: ink 8.59:1, pine-2 6.67:1, sage-ink 5.77:1, link #7d621c 4.73:1 — all pass.
- Surface → paper-0: ΔE 1.0 — imperceptible in production. Unify the token; no visual event, no contrast regression (paper-0 is the ground for the highest ratios in this ruling).

## Q7 — Wordmark color role: SETTLED — `sys.color.text` (the new ink), NOT accent-ink gold

**"Seed Directory" wordmark: Fraunces 600, color = `#2e4438` (sys.color.text after Q2). This settles the §2.4 UNVERIFIED item: the wordmark is removed from the accent-ink role list.**

- Brand-lockup reasoning: the logo mark's master artwork fill is #2e4438. On the park, mark and name form a single-color ink lockup. Setting the seeds wordmark in gold would create a two-color lockup that exists nowhere else in the brand, and would put the property's name in the hue that — after Q4 — means "link" on the same screen, directly under a header where gold underlines already mark the active nav item. The name is identity, not an action; it takes the identity color.
- Contrast reasoning: as ink, the wordmark is 9.30:1 on the header's paper-1 ground. As gold-ink #86691f it would be 4.59:1 — a pass for large text, but the weakest brand element on the page, and the wordmark is set at 24px on phone, where thin Fraunces strokes at gold's L* 46 lose chroma by area (small areas read darker and greyer — the same mechanism behind Dustin's near-black complaint about the small logo). The fix for "reads near-black" is the ink's hue-and-value change in Q2 (L* 17.3 → 26.7, a* +0.4 → −11.6), not a move to gold.
- Remaining accent-ink roles from §2.4, for the record: nav-active gold underline — non-text graphic, park practice, unchanged by this ruling; quiet-button and card-CTA text in accent-ink — verified in Q4 as adjusted #7d621c on ground/recessed, park #86691f on surface only.

---

## Consolidated token changes (seeds theme)

| Token | From | To | Basis |
|---|---|---|---|
| bg / theme-color | #f8f6ec | **#f7f1de** | park paper-1 (Q1) |
| surface | #fffdf6 | **#fffdf4** | park paper-0 (Q6) |
| bg-deep / recessed | #f0e5cb | **#f1e8cf** | park paper-2 (Q6) |
| text | #2e2a23 | **#2e4438** | park ink (Q2) |
| text-strong | — | **#23362b** | park deep, where the slot is used (Q2) |
| text-soft | #4a4438 | **#43534a** | park pine-2 (Q3) |
| text-muted | #595959 | **#4e5d47** | park sage-ink; neutral grey deleted (Q3) |
| link | #1B5E37 | **#7d621c** | park gold-ink #86691f, AA-adjusted −1 value step (Q4) |
| link-hover | — | **#23362b** | park deep (Q4) |
| accent-ink (text, on ground/recessed) | #86691f | **#7d621c** | same adjustment as link (Q4) |
| accent | #2D6A4F | **#2D6A4F — unchanged** | fern retained (Q5) |
| accent-strong | #1B4332 | **#1B4332 — unchanged** | seeds-deep retained (Q5) |
| border | #e0d5b8 | **#e0d5b8 — unchanged** | already shared park line |
| border-strong | #91825C | **#91825C — unchanged** | documented as AA-adjusted line-2 (Q6) |
| border-field | #71806c | **#71806c — unchanged** | already shared park ink-soft |
| wordmark color role | sys.color.text (#2e2a23) | **sys.color.text (#2e4438)** | role unchanged, value follows Q2; accent-ink claim removed (Q7) |

## Verification checklist (per playbook)

- Exact hex values stated for every change and every deliberate non-change. ✔
- Palette judged on its real grounds (ground / surface / recessed / surface-warm), not as isolated chips; every text pair computed and recorded above, no rounding up (gold-3's 4.47:1 and line-2's 2.91:1 are recorded as failures, not passes). ✔
- Value structure survives grayscale: ground L* 95 → recessed L* 92 → sage L* 38 → pine L* 34 → ink L* 27 → deep L* ~22 — hierarchy is carried by value steps, hue is reinforcement. ✔
- No meaning rides on hue alone: links keep underline + lightness step; accent states in PR #114 keep their non-color channels. Gold/green distinctions also differ in lightness (link L* 43.0 vs fern L* 40.3 is close — link identity rests on underline and position, not on the gold/green hue split). ✔
- House rule vs best practice: none in conflict. The one place this ruling departs from verbatim park values (link/accent-ink text #7d621c; border-strong #91825C retained over line-2) is the playbook's own prescribed move — Ada's AA floor wins, and the nearest passing value of the same hue family is proposed and recorded.
- Flag for the lead (not a color ruling): seeds logo renders 24px on phone vs the park's 32px. Small dark marks lose chroma and read blacker than the same fill at larger sizes; if the near-black read persists after Q2 lands, size parity is the next lever and belongs to the UX/UI seat.

— Iris, color theory seat. This ruling is final for the seeds color mapping.
