# Final Copy — "Basics of Floral Design" Page, Homepage Chapter, and /crop Filter Strings

**Site:** Seed Directory (seeds.hues.flowers)
**Page:** /floral-design-basics
**Status:** FINAL copy for build. The bench coder uses these words verbatim.
**Sources:** Nadia's UX + Mina's mechanics + Elena's visual pass (FLORAL-DESIGN-PAGE-DESIGN.md); Willa's role research (FLORAL-ROLE-RESEARCH.md); Nadia's filter draft (CROPS-FILTER-UX-DRAFT.md).

## How to read this document

- Every numbered item (C-1, C-2, …) is one finished string or one finished block. Build from the item, not from the notes around it.
- `{count}` and `{total}` are live-data slots. The build renders them from the catalog at runtime (primary-role counts only, per Mina §2.2; singular/plural handled by the existing `plural()` helper). Never hard-code a number in their place.
- Where an item carries a link, the link text is part of the copy and the destination is noted in [brackets] after it. Destinations follow Mina §0: the crops index is `/crop` (singular).
- Items marked FLAG-GATED render only under the condition named in the item's note (Mina §9).

---

## 1. Page head

**C-1 — H1**
> The basics of floral design

**C-2 — Standfirst (two lines, in this order)**
> New to arranging? This page teaches how a bouquet is put together, one job at a time — no experience and no special equipment assumed.
> By the end, you can pick the flowers for a bouquet and put them in the vase in the right order.

**C-3 — Contents list eyebrow**
> On this page

**C-4 — Contents label → #six-jobs**
> The six jobs

**C-5 — Contents label → #how-much**
> How much of each

**C-6 — Contents label → #build-order**
> Put them in the vase in this order

**C-7 — Contents label → #first-bouquet**
> A first bouquet, stem by stem

**C-8 — Contents label → #pick-one-of-each**
> Start your own: pick one of each

**C-9 — Contents label → #browse-by-role**
> Browse by role

**C-10 — Contents label → #find-a-workshop** [FLAG-GATED: include only when the workshops hook (Section 9 below) renders]
> Find a workshop

---

## 2. Section 1 — The idea

**C-11 — H2**
> Pretty flowers alone don't make a bouquet

**C-12 — Paragraph 1**
> Pick a bucket of the prettiest flowers you grow, drop them in a vase, and you usually get a crowded mound — every bloom at the same height, all of them competing to be looked at first.

**C-13 — Paragraph 2** [link: "the six jobs" → #six-jobs]
> A bouquet works differently. Each flower in it has a job: one gives it height, one gives it greenery, one fills the gaps. There are six jobs in all, and once you can name them, you can build a bouquet out of almost anything in season. Start with the six jobs.

**C-14 — Contrast figure caption**
> Same dahlias, two ways: crowded alone on the left, and arranged on the right with the other jobs around them.

**C-15 — Contrast figure alt text**
> The same flowers arranged two ways — a crowded bunch of dahlias alone beside a balanced bouquet of mixed stems.

---

## 3. Section 2 — The six jobs

**C-16 — H2**
> The six jobs

### Focal

**C-17 — Heading (H3)**
> Focal — the stars

**C-18 — One-line definition**
> The stars — the big, showy blooms the bouquet is built around.

**C-19 — Recognition copy**
> Look for the biggest head in the bucket — a dahlia opened flat and full, wider than your palm. Use the fewest of these. A bouquet of nothing but stars is the crowded mound from the start of this page.

**C-20 — Example crop line** [link: "Dahlia" → /crop/dahlia]
> Example: Dahlia

**C-21 — Browse exit link** [→ /crop?role=focal]
> Browse the {count} focal crops →

**C-22 — Role-spot figure caption**
> The form to look for: one large, fully open bloom, layered and deep — not a flat disc.

**C-23 — Role-spot alt text**
> A large, fully open dahlia head, seen face-on, three-quarter and in profile — the big bloom a bouquet is built around.

### Spike

**C-24 — Heading (H3)**
> Spike — the spires

**C-25 — One-line definition**
> The tall spires that give a bouquet its height and outline.

**C-26 — Recognition copy**
> Look for blooms stacked up one tall stem, open at the bottom and still in bud at the tip. Spikes draw the bouquet's outline before anything else goes in; without one, even a pretty mix sits down in a mound.

**C-27 — Example crop line** [link: "Snapdragon" → /crop/snapdragon]
> Example: Snapdragon

**C-28 — Browse exit link** [→ /crop?role=spike]
> Browse the {count} spike crops →

**C-29 — Role-spot figure caption**
> The form to look for: a tall spire of blooms stacked up a single stem.

**C-30 — Role-spot alt text**
> Three tall spires of snapdragon blooms stacked up their stems — the spike's outline shape.

### Supporting

**C-31 — Heading (H3)**
> Supporting — the round faces

**C-32 — One-line definition**
> The round, friendly faces that fill out the middle.

**C-33 — Recognition copy**
> Look for round, domed faces — smaller than a star, bigger than a filler cluster — the zinnias and cosmos that carry most of a bouquet's color. This is the job beginners most often have no name for, and it is roughly a third of every bouquet you make.

**C-34 — Example crop line** [link: "Zinnia" → /crop/zinnia]
> Example: Zinnia

**C-35 — Browse exit link** [→ /crop?role=supporting]
> Browse the {count} supporting crops →

**C-36 — Role-spot figure caption**
> The form to look for: a round, domed face that takes up real space in the middle of a bouquet.

**C-37 — Role-spot alt text**
> Three round, domed zinnia faces at staggered heights — the supporting flowers that fill out the middle.

### Filler

**C-38 — Heading (H3)**
> Filler — the little clusters

**C-39 — One-line definition**
> The small clustered blooms that tuck into every gap.

**C-40 — Recognition copy**
> Look for one stem that branches into a spray of small blooms. Filler tucks into the gaps between the bigger flowers and covers the stems underneath, so the bouquet reads as flowers all the way through.

**C-41 — Example crop line** [link: "Feverfew" → /crop/feverfew]
> Example: Feverfew

**C-42 — Browse exit link** [→ /crop?role=filler]
> Browse the {count} filler crops →

**C-43 — Role-spot figure caption**
> The form to look for: a branching spray of small blooms, never a single head.

**C-44 — Role-spot alt text**
> Five feverfew stems branching into sprays of small white blooms — the filler that tucks into every gap.

### Foliage

**C-45 — Heading (H3)**
> Foliage — the greenery

**C-46 — One-line definition**
> The greenery — the base every bouquet is built on.

**C-47 — Recognition copy**
> Look for a stem you would cut for its leaves, not its flowers. Greenery goes in first and holds every later stem in place. It is not an afterthought and not a garnish: together with filler, it is most of the bouquet.

**C-48 — Example crop line** [link: "Bupleurum" → /crop/bupleurum]
> Example: Bupleurum

**C-49 — Browse exit link** [→ /crop?role=foliage]
> Browse the {count} foliage crops →

**C-50 — Role-spot figure caption**
> The form to look for: a leafy, branching stem — the green structure itself, with no big bloom on it.

**C-51 — Role-spot alt text**
> Three bupleurum stems, their rounded leaves clasping the stems — the greenery a bouquet is built on.

### Airy & trailing

**C-52 — Heading (H3)**
> Airy & trailing — the wispy finish

**C-53 — One-line definition**
> The wispy finish — and the spillers that drape over the vase's edge.

**C-54 — Recognition copy**
> Look for thin, wiry stems that float above the rest of the bouquet — and for spillers, the stems that drape and cascade over the vase's edge. Nigella is the airy half of this job; trailing amaranth, its long tassels pouring over the rim, is a true spiller. Keep this layer light, about a tenth of the bouquet, or the finish stops being a finish and starts fighting the stars.

**C-55 — Example crop line** [link: "Nigella" → /crop/nigella]
> Example: Nigella

**C-56 — Browse exit link** [→ /crop?role=airy-trailing]
> Browse the {count} airy & trailing crops →

**C-57 — Role-spot figure caption**
> The form to look for: a wispy bloom on a thin stem, floating clear of the flowers below it.

**C-58 — Role-spot alt text**
> Three nigella stems — a spidery bloom in its ferny collar, a striped seed pod, and one stem arcing away — the wispy finish of a bouquet.

### Closing block — dual-role crops

**C-59 — Heading (H3)**
> Some flowers do two jobs

**C-60 — Block copy**
> A few crops genuinely do two jobs. Celosia grows spiky plumes, so its main job is Spike — but its crested heads are stars, so it also serves as Focal. Every two-job crop keeps one main job: that is the label it wears and the count it is counted under. It still shows up under both jobs when you browse.

**C-61 — Block links** [three separate links, in this order]
> Celosia [→ /crop/celosia] · Browse the {count} spike crops → [→ /crop?role=spike] · Browse the {count} focal crops → [→ /crop?role=focal]

---

## 4. Section 3 — Proportions

**C-62 — H2**
> How much of each: half, a third, and the rest

**C-63 — Band 1** [links at the end of the band: "Foliage →" → /crop?role=foliage · "Filler →" → /crop?role=filler]
> About half — foliage and filler. About half of every bouquet is greenery and filler. It looks like the background, but it is most of what you cut, so plan and plant for it first.

**C-64 — Band 2** [link at the end of the band: "Supporting →" → /crop?role=supporting]
> About a third — supporting. About a third is supporting faces, the round flowers that carry the bouquet's color through its middle.

**C-65 — Band 3** [links at the end of the band: "Focal →" → /crop?role=focal · "Spike →" → /crop?role=spike · "Airy & trailing →" → /crop?role=airy-trailing]
> The rest — stars, spires, and the wispy finish. The remaining fifth is shared by the focal stars, the spikes, and the airy finish. The airy layer alone stays under about a tenth: a finish that takes over becomes a second star, fighting the first.

**C-66 — Hand-translation line**
> In your hand, it works out like this: for every focal stem, roughly two supporting stems, two to three stems of greenery and filler, a spike or two, and a pinch of airy.

**C-67 — Proportions figure alt text**
> One bouquet's worth of stems in three piles — the greenery and filler pile largest, then zinnias, then a small pile of dahlias, snapdragons and nigella.

---

## 5. Section 4 — Build order

**C-68 — H2**
> Put them in the vase in this order

**C-69 — Step 1** [lead, then why; link: "Foliage" → /crop?role=foliage]
> Foliage first. Build the greenery base at the bouquet's final height and width — it is the frame that holds every stem you add after it.

**C-70 — Step 2** [link: "Spike" → /crop?role=spike]
> Spikes next. Set the spires into the greenery to draw the skeleton — they set the height and the outline that everything else must fit inside.

**C-71 — Step 3** [link: "Focal" → /crop?role=focal]
> Focals, at varied heights. Place the stars biggest and lowest, near the center, in odd numbers — three, five, seven. Never line them up at one level: a flat top reads machine-made.

**C-72 — Step 4** [links: "Supporting" → /crop?role=supporting · "Filler" → /crop?role=filler]
> Supporting, then filler. Tuck the round faces in between the stars, then spray the filler into the gaps — both in small clusters, not dotted in one by one. Scattered singles read as confetti.

**C-73 — Step 5** [link: "Airy & trailing" → /crop?role=airy-trailing]
> Airy & trailing last. Thread the wispy stems through the top so they float above the rest, and let one spiller drape over the rim, where the eye needs movement.

**C-74 — Build-stage figure alt texts (one per stage, in order)**
> Stage 1: The recipe bouquet at stage 1 of five — five bupleurum stems alone in a cream vase, an open greenery framework with gaps showing through.
> Stage 2: The recipe bouquet at stage 2 of five — five snapdragon spires set into the bupleurum framework, drawing the bouquet's outline.
> Stage 3: The recipe bouquet at stage 3 of five — three dahlias placed at three different heights, the largest low and central.
> Stage 4: The recipe bouquet at stage 4 of five — zinnias tucked in clusters and feverfew sprayed into the gaps, filling the middle.
> Stage 5: The recipe bouquet at stage 5 of five — nigella stems floating above the bouquet, one draping over the rim.

---

## 6. Section 5 — The recipe

**C-75 — H2**
> A first bouquet, stem by stem

**C-76 — Intro line**
> Here is the whole lesson in one vase — one crop for each job, put in in build order. No floral foam: a pillow of chicken wire scrunched into the vase, or a grid of tape across its mouth, holds the stems where you put them.

**C-77 — Ingredient row 1** [links: "Bupleurum" → /crop/bupleurum · "basil" → /crop/basil · "Foliage" → /crop?role=foliage]
> 5 stems — Bupleurum (or basil) · Foliage

**C-78 — Ingredient row 2** [links: "Snapdragon" → /crop/snapdragon · "Spike" → /crop?role=spike]
> 5 stems — Snapdragon · Spike

**C-79 — Ingredient row 3, with its tip as a second line inside the row** [links: "Dahlia" → /crop/dahlia · "Focal" → /crop?role=focal]
> 3 stems — Dahlia · Focal
> Tip: cut dahlias fully open — they don't open further in the vase.

**C-80 — Ingredient row 4** [links: "Zinnia" → /crop/zinnia · "Supporting" → /crop?role=supporting]
> 5 stems — Zinnia · Supporting

**C-81 — Ingredient row 5** [links: "Feverfew" → /crop/feverfew · "statice" → /crop/statice · "Filler" → /crop?role=filler]
> 3–5 stems — Feverfew (or statice) · Filler

**C-82 — Ingredient row 6** [links: "Nigella" → /crop/nigella · "corn cockle" → /crop/corn-cockle · "Airy & trailing" → /crop?role=airy-trailing]
> 3 stems — Nigella (or corn cockle) · Airy & trailing

**C-83 — Total line** [static copy — recipe constants, not live data]
> Total: about 24–26 stems — the proportions from "How much of each," counted out.

**C-84 — Vase-life line**
> Some of these stars are brief, and that is fine — brief is a placement choice, not a flaw, so put short-lived blooms where you will see them most.

**C-85 — Recipe figure alt text**
> The finished first bouquet from the recipe — dahlias, snapdragons, zinnias, feverfew, bupleurum and nigella in a cream vase, seen from a three-quarter view.

---

## 7. Section 6 — Starter sets

**C-86 — H2**
> Start your own: pick one of each

**C-87 — Intro**
> The beginner rule: grow one crop from every role, in season together, and you can always make a bouquet. Six focals cannot — a garden of stars alone has no height, no greenery, and nothing to fill the gaps. These two sets each give you one crop for every job:

**C-88 — Spring set heading (H3)**
> Spring set

**C-89 — Spring set line**
> One crop for each job, from the spring garden.

**C-90 — Spring set rows** [each row: crop name linked to its crop page · role label linked to its role filter]
> Ranunculus [→ /crop/ranunculus] · Focal [→ /crop?role=focal]
> Larkspur [→ /crop/larkspur] · Spike [→ /crop?role=spike]
> Sweet William [→ /crop/sweet-william] · Supporting [→ /crop?role=supporting]
> Bupleurum [→ /crop/bupleurum] · Foliage [→ /crop?role=foliage]
> Feverfew [→ /crop/feverfew] · Filler [→ /crop?role=filler]
> Nigella [→ /crop/nigella] · Airy & trailing [→ /crop?role=airy-trailing]

**C-91 — Summer set heading (H3)**
> Summer set

**C-92 — Summer set line**
> One crop for each job, from the summer garden — with a true spiller to finish it.

**C-93 — Summer set rows** [each row: crop name linked to its crop page · role label linked to its role filter]
> Dahlia [→ /crop/dahlia] · Focal [→ /crop?role=focal]
> Snapdragon [→ /crop/snapdragon] · Spike [→ /crop?role=spike]
> Zinnia [→ /crop/zinnia] · Supporting [→ /crop?role=supporting]
> Basil [→ /crop/basil] · Foliage [→ /crop?role=foliage]
> Statice [→ /crop/statice] · Filler [→ /crop?role=filler]
> Trailing amaranth [→ /crop/amaranth] · Airy & trailing [→ /crop?role=airy-trailing] — the spiller of this set

**C-94 — Spring set portrait alt text**
> The spring starter set as six jars of cut stems — ranunculus, larkspur, sweet william, bupleurum, feverfew and nigella.

**C-95 — Summer set portrait alt text**
> The summer starter set as six jars of cut stems — dahlia, snapdragon, zinnia, basil, statice and trailing amaranth, its tassels cascading over the rim.

---

## 8. Section 7 — Browse by role

**C-96 — H2**
> Now go find yours

**C-97 — Recap line**
> One of each job, in season, in the vase in order — that's a bouquet. Now pick yours:

**C-98 — Exit row** [seven links, in this order; the six role links use the C-21/C-28/C-35/C-42/C-49/C-56 templates]
> Browse the {count} focal crops → [→ /crop?role=focal] · Browse the {count} spike crops → [→ /crop?role=spike] · Browse the {count} supporting crops → [→ /crop?role=supporting] · Browse the {count} filler crops → [→ /crop?role=filler] · Browse the {count} foliage crops → [→ /crop?role=foliage] · Browse the {count} airy & trailing crops → [→ /crop?role=airy-trailing] · See all {total} crops [→ /crop]

**C-99 — Secondary line** [link: "Browse all varieties →" → /variety]
> Already have a flower in mind? Browse all varieties →

---

## 9. Section 8 — Workshops hook

[FLAG-GATED per Mina §9: this whole section renders only when `WORKSHOPS_PAGE_LIVE` is true and `WORKSHOPS_PATH` is set. Until then the page ends at Section 7 and none of C-100–C-102 — or C-10 — appears anywhere.]

**C-100 — H2**
> Learn it in person — find a workshop

**C-101 — Promise sentence (one sentence)**
> Floral design is taught hands-on by growers and florists, online and in person — and the directory keeps a list of workshops to browse, where you can practice with real stems and a teacher in the room.

**C-102 — Link text** [→ the workshops listing page, route set by that page's own build — `WORKSHOPS_PATH`]
> Browse the workshops →

---

## 10. Homepage Start Here — condensed roles chapter

**C-103 — Short paragraph**
> Pretty flowers alone don't make a bouquet. A bouquet works because each flower has a job — and there are six jobs.

**C-104 — Mini-card: Focal** [role link → /crop?role=focal · example link: "Dahlia" → /crop/dahlia]
> Focal — The stars — the big, showy blooms the bouquet is built around. Example: Dahlia

**C-105 — Mini-card: Spike** [role link → /crop?role=spike · example link: "Snapdragon" → /crop/snapdragon]
> Spike — The tall spires that give a bouquet its height and outline. Example: Snapdragon

**C-106 — Mini-card: Supporting** [role link → /crop?role=supporting · example link: "Zinnia" → /crop/zinnia]
> Supporting — The round, friendly faces that fill out the middle. Example: Zinnia

**C-107 — Mini-card: Filler** [role link → /crop?role=filler · example link: "Feverfew" → /crop/feverfew]
> Filler — The small clustered blooms that tuck into every gap. Example: Feverfew

**C-108 — Mini-card: Foliage** [role link → /crop?role=foliage · example link: "Bupleurum" → /crop/bupleurum]
> Foliage — The greenery — the base every bouquet is built on. Example: Bupleurum

**C-109 — Mini-card: Airy & trailing** [role link → /crop?role=airy-trailing · example link: "Nigella" → /crop/nigella]
> Airy & trailing — The wispy finish — and the spillers that drape over the vase's edge. Example: Nigella

**C-110 — Closing line** [link, whole line → /floral-design-basics]
> Learn how to put them together — the basics of floral design →

---

## 11. /crop filter UI strings

**C-111 — Filter group label**
> Role in the arrangement

**C-112 — Filter group label**
> Season

**C-113 — Filter group label**
> Sowing method

**C-114 — Season group note (one line, under the Season group)**
> Perennial crops aren't classed by season — they live under Life cycle.

**C-115 — Teaching link, beside the role filter** [→ /floral-design-basics]
> New to this? Learn the six jobs →

**C-116 — Role definition shown in the filtered view: Focal** [same words as C-18]
> The stars — the big, showy blooms the bouquet is built around.

**C-117 — Role definition shown in the filtered view: Spike** [same words as C-25]
> The tall spires that give a bouquet its height and outline.

**C-118 — Role definition shown in the filtered view: Supporting** [same words as C-32]
> The round, friendly faces that fill out the middle.

**C-119 — Role definition shown in the filtered view: Filler** [same words as C-39]
> The small clustered blooms that tuck into every gap.

**C-120 — Role definition shown in the filtered view: Foliage** [same words as C-46]
> The greenery — the base every bouquet is built on.

**C-121 — Role definition shown in the filtered view: Airy & trailing** [same words as C-53]
> The wispy finish — and the spillers that drape over the vase's edge.

**C-122 — Empty state**
> No crops match all of those together.

**C-123 — Applied-filters label**
> Applied filters

**C-124 — Clear-all link**
> Clear all filters

**C-125 — Result-count line templates** [live data; singular/plural via the existing `plural()` helper]
> No filters applied: {count} crops
> Filters applied: {count} of {total} crops

---

## 12. Page head metadata

**C-126 — Page \<title\>**
> Floral Design Basics: How to Arrange a Bouquet | Seed Directory

**C-127 — Meta description**
> Learn the basics of floral design: the six jobs every bouquet needs — focal, spike, supporting, filler, foliage, and airy & trailing — how much of each to cut, the order to put them in the vase, and a first bouquet to copy stem by stem.

---

## Notes for the build (not copy)

1. **Live counts.** Every `{count}` is a primary-role count rendered from catalog data (Mina §2.2); every `{total}` is the live catalog total. The filtered view will list more crops than a browse link's `{count}` because secondary roles also match — that is expected and is taught at C-59–C-61. Do not "fix" it by counting secondaries.
2. **Trailing amaranth has no slug of its own.** Its row (C-93) displays "Trailing amaranth" and links to /crop/amaranth, per Mina §6. Do not create /crop/trailing-amaranth.
3. **Workshops route.** C-102's destination is `WORKSHOPS_PATH` from the workshops page's own build; no route is invented here, and C-10/C-100–C-102 render only under Mina §9's flag rule.
4. **No season or bloom-time filtering is promised anywhere in this copy.** The starter sets (C-87–C-93) are teaching groupings of crops that grow in season together; nothing in these strings describes a site capability.
5. **No prices appear anywhere in this copy**, and no string promises booking, dates, or a workshop near the reader (C-101 is the full extent of the workshops promise).

*— Wren, copywriting & storytelling. Final copy; self-edited against the playbook checklist (read aloud, headings front-loaded, one reader addressed, superlatives cut, US spelling pass, house vocabulary pass). Lines drafted in a generic register during drafting — "unlock the secret," "take your arrangements to the next level," and similar stock phrasing — were flagged and rewritten into the concrete, form-first lines above before delivery; no flagged line survives in C-1–C-127.*
