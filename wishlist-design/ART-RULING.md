# Art ruling — wishlist design §11.4 + §8.2 (Elena, art direction & illustration)

**Seat:** Elena, art direction / illustration. **Status:** Final ruling for the design — no sign-off checkpoint, nothing escalated (Dustin's 2026-12-02 process rule). Quinn's design gate reviews the set afterward.
**Question routed:** Nadia's wishlist SPEC §11.4 — the list-page variety-group header's plate rail — plus the §8.2 no-lists empty state's art, left open in the spec for Elena/Mina.
**Ground read for this ruling:** wishlist SPEC §7.1 (group header anatomy), §7.2 (section order), §7.5 (catalog changes), §8.2 (empty states); shop-design/SPEC-GRID-CARD.md §2.1 (the thumbnail diagnosis) and §4.3 (the unified card's tier order); THEME-ART-DIRECTION.md §4 and the shipped `ThemeArt` family (placements and size classes as rendered).

---

## Ruling 1 — the group-header plate rail: **ADMITTED**

The list-page variety-group header carries a small plate rail, resolving by the unified card's tier order, shown whole. Nadia's recommendation is upheld. §7.1's name-only fallback survives only as the narrow-width fallback defined in execution note 6 — it is no longer the default dress.

### The job, stated first

The list page's job is a **top-to-bottom work queue that is re-read many times** (§7.1, F-6): a grower returns to a season list across weeks, finds where she left off, and works down it. Every decision below is judged against that job — not against the shop grid's job, which is different, and the difference is what decides this ruling.

### Reasoning

1. **The §2.1 diagnosis is real, and it does not transfer.** The grid-card diagnosis measured a 72×144px rail inside the seller-context Quiet Ledger card and found it fails *as the product's picture*: a first-time shopper cannot recognize an unfamiliar flower from a colored sliver, so the art does not register as the product image at all, and crop-plate repetition at that size reads as ornament. That diagnosis is correct — for **identification of an unknown product by a first-time viewer**. The wishlist header is the opposite case on both axes: the viewer **saved this variety herself**, often from its full plate on the variety page, and returns to **recognize** it, not identify it. Recognition of a known image works on its dominant color mass and silhouette at sizes where identification of a new one fails — that is the playbook's thumbnail discipline (simplify to shape and value at small sizes) applied to a viewer who already holds the full picture in memory. The rail is a memory cue and a scanning landmark, never the product's picture; on this page the product's pictures, where the page needs them, are the variety page one tap away and the listings themselves. Judging a wayfinding cue by a product image's standard would repeat §2.1's error in mirror image.
2. **A re-read queue needs landmarks more than a first-read page does.** The groups are ordered in three sections with **no visible section headings** (§7.2), within sections A–Z, in one column (§7.4). A page of ten to thirty text-only groups — name, crop line, Latin line, then near-identical listing cards — offers the returning eye almost nothing to re-enter by except position. A per-group plate gives each group a distinct visual weight and color temperature: the eye re-finds "the pink dahlia group, third down" before it reads a word (Gestalt similarity + continuity down the column; the strongest contrast in each header sits on the group's own subject, where the re-reader's eye wants to land first). This is the one surface in the directory where the same reader reads the same page repeatedly by design — recognition value compounds with every return visit, which is precisely Nadia's argument, and it is right.
3. **Without the rail, the page carries no plate at all.** The list page reuses `ListingRow` in variety context (§7.3), which carries no artwork. A name-only header would make the directory's most personal page — the grower's own season, in an illustrated catalogue whose whole identity is gouache plates on paper — the one surface with no painting on it. The rail keeps the page inside the house's visual language at the exact point (the group header) where a catalogue would print its plate.
4. **The work-queue cost is small, fixed, and bounded.** At the size class ruled below, the rail adds no height beyond the header's text block it sits beside (name + crop line + Latin line + Remove row is already a multi-line block), adds no column, no interaction, and no per-group variance in geometry — every header is the same height whether its tier resolves to a plate or a device, so the queue's rhythm stays metronomic. It does not compete with the listing cards: it is quieter than them in area, saturation of role, and placement, and the `/go/` pill remains the loudest element in each group, untouched.
5. **Phone width at 390px survives it.** The header row's occupants are the rail (≤64px wide at phone, execution note 2), the name block, and the 44px Remove action. That fits a 390px content column with the name keeping a readable measure; the honest squeeze case is 320px / 200% text, and there the rail — not the name, not the Remove target — is what yields (note 6).

### The limits, recorded honestly

- **Within-crop discrimination is the name's job, not the rail's.** Varieties without their own plate resolve to the crop plate (tier 2), so several same-crop groups can carry identical rails. That is truthful grouping, not a defect — the planner saved those varieties by name and tells them apart by name; the rail discriminates crop and color at a glance, the name discriminates variety. No device may be invented to make same-crop rails look different.
- **Tiers 3–4 carry no recognition value.** The designed pod placeholder and the in-frame stem are frame-holders, not pictures; at rail size they read as what they are — a designed device saying "no plate." They stay in the order (a missing tier would leave a hole in the header rhythm), rendered decoratively exactly as the unified card renders them, and nobody should expect them to wayfind.
- **Terminal groups (§7.5) get no rail.** A variety that no longer resolves has no plate to show, and inventing one — or showing its last crop's plate as if it still stood behind the name — would be a false picture. Name-only is the honest dress there, and the absence usefully reads as part of the terminal signal.

---

## Execution notes for Mina (binding on the dress; values inside the stated bands are hers)

1. **Tier order — confirmed, verbatim, no reordering:** variety plate → crop plate → designed pod placeholder → in-frame stem (SPEC-GRID-CARD §4.3). Alt discipline follows the unified card's per-tier rule (real plates carry their plate alt; tiers 3–4 decorative, `alt=""` / `aria-hidden`); Ada confirms the final treatment against the adjacent `<h2>` in her §11.3 pass.
2. **Size class — small portrait rail:** at 390px, height in the **96–128px** band, width derived from the plate's 1:2 frame (48–64px). At wider breakpoints it may grow to at most **144px tall / 72px wide** and no further — past that it stops being a header cue and starts impersonating a product image, which is §2.1's failure returning by the back door. One fixed size per breakpoint for every group, regardless of tier.
3. **Wholeness — absolute:** the plate is shown **whole, `object-contain`, on a paper-family ground** (paper / paper-deep / surface, per her composition), padded onto paper per the house normalization — **never cropped, never `object-cover`, never stretched, never hotlinked** (own image CDN, as everywhere). No dahlia painting on a dark green ground, as everywhere.
4. **The rail is not a link and carries no interaction.** The `<h2>` variety name is the group's one link; a second, linked picture of the same destination would duplicate the target and invite mis-taps at the header's most-scanned point. The rail sits **outside** the link element.
5. **Fixed reserved geometry:** the rail's box is reserved before the image lands (the `ThemeArt` fixed-dimension discipline), and the §8.3 list-page skeleton's group blocks include the rail box at final size — no layout shift when data or art arrives, on any group, at any tier.
6. **Priority under squeeze — the rail yields first.** Reading order of protection: Remove target (≥44px, Ada's floor) → variety name legibility → crop/Latin lines → rail. At 320px or 200% text, if the header cannot hold all four, the rail drops and the header renders name-only (§7.1's fallback) rather than shrinking the target or truncating the name. This is a reflow behavior of the admitted design, not a second design.
7. **Spacing — proximity binds the rail to its own group.** The rail-to-name gap must be visibly smaller than the gap between groups, so the plate is read as belonging to the header it heads and never to the listings above it. The rail aligns to the header block's top (with the `<h2>` line), not centered against the whole group — a centered rail drifts toward the listing cards and mis-groups.
8. **Resolution follows §7.5:** a merged variety's group shows the **survivor's** art by the same tier order (the group *is* the survivor); a terminal group shows no rail and no placeholder (Ruling 1, limits). No other special cases exist.

---

## Ruling 2 — the no-lists empty state's art (§8.2): **art admitted, full-size home only**

**The piece: `empty-no-sellers`** — the existing ThemeArt portrait spot (a single stem in an empty seed tray, an unopened seed packet leaning on a blank plant label), at the family's standard empty-state presentation: centered in its `art-frame`, portrait spot at the shipped **h-[220px] w-auto** class the piece already renders at on the variety page, decorative (`alt=""`) as every ThemeArt placement is.

**Where it appears:** the **lists index** no-lists state — the full-size home, where the state is the page's whole content and has room to carry it.

**Where it does not:** the **account panel's compact form** and the **picker's zero-lists state** carry **no art** — text, the teaching line, and the create action only.

### Reasoning

1. **The piece fits the state's exact meaning.** §8.2's state must teach "named lists, seasons as the example" and land the visitor on creating her first one — an emptiness that is *before*, not *after*: nothing named yet, nothing planted yet, hopeful rather than bereft (the theme direction's own words for this piece: "hopeful, not sad"). Its depicted content is that sentence in paint — an empty tray, an unopened packet, and a **blank label waiting for a name**, on a surface whose first act is naming a list. Of the existing family it is the only piece whose subject is an awaiting beginning.
2. **Why not the other named precedent:** `empty-search` is a *failed search* picture — a magnifying glass over pressed flowers and a blank label reads as "we looked and didn't find." Nothing here was searched for and nothing failed; borrowing its semantics would teach the wrong feeling about a state that is an invitation. It stays exclusive to search.
3. **Why not `account-organizer`:** it is already the account surface's own ThemeArt piece. The compact form of this state lives *inside* that surface's panel — repeating the page's own art inside one of its sections is duplication, not family resemblance.
4. **Why not a new commission:** the family discipline is one designed state, reused pieces, no per-surface invention (the `offline-path` piece already serves both /offline and the 404). An existing piece fits the meaning exactly; commissioning a "no lists" painting would spend art budget to say the same thing worse-locked. If use ever shows the borrowed piece confusing visitors ("why is a no-sellers picture here?"), the revisit is a dedicated spot in the same portrait-spot tier, commissioned then with evidence — not now on speculation.
5. **Why the compact and picker forms get none:** both are working surfaces mid-task. In the picker (a bottom sheet), the create field is the main area and the initial focus (§8.2, §11.3g); a 220px portrait spot would push the field down the sheet and fight the 200%-text internal-scroll floor to decorate a state the visitor is meant to leave within seconds. In the account panel, the section is one of several on a dense account page that already carries its own art (point 3). The full-size index state is the one moment the visitor *arrives* at lists as a destination — that is where the family's art does its teaching-and-welcoming work, and it is enough. One state, three sizes, art at the destination size only: the sizes stay recognizably one state through copy and composition, which Mina holds.

**One-line extension, same logic:** the *empty-list* state (§8.2, a list with no varieties) carries **no art** — it renders on the list page itself, a work surface whose heading block and doors are its content; a spot painting there would dress a tool as a destination.

---

## What this ruling does not change

- §7.3's reuse ruling stands untouched: no artwork is added to, or removed from, the listing cards themselves.
- The name-only header remains the correct rendering for terminal groups (note 8) and the narrow-width fallback (note 6) — Mina builds one header that sheds its rail under those two conditions, not two headers.
- No new art is commissioned by this ruling, and no existing piece is redrawn, cropped, or re-grounded for it.

## For Quinn's gate — the art checks I ask to see run

1. At 390px on a fixture list spanning all three §7.2 sections: adjacent group headers are distinguishable from each other by color mass/silhouette in a squint pass, and the header still reads name-first (the rail must not out-shout the `<h2>` it serves).
2. DOM/rendered check: every rail image is `object-contain` with no crop transform; rail box dimensions identical across tiers 1–4 and unchanged between skeleton and loaded states (no shift).
3. A terminal-state group renders no image element in its header; a merged variety's group renders the survivor's plate.
4. At 320px / 200% text the rail is absent and Remove still measures ≥44px; at 390px all four header elements coexist without truncation of the variety name.
5. The lists-index no-lists state renders `empty-no-sellers` at the family's h-[220px] presentation; the account-panel compact form and the picker zero-lists state render no ThemeArt.

*— Elena, art direction & illustration. Playbook: `specialist_art_direction_illustration/SKILL.md` read in full (thumbnail/small-size legibility, Gestalt grouping, house illustration standards — plates whole, Print Edition gouache/watercolor discipline, no dahlia on dark green).*
