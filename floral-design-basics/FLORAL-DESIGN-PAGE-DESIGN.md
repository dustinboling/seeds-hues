# Design Package — "Basics of Floral Design" Page, Seed Directory (seeds.hues.flowers)

**Commissioned by:** Dustin (2026-12-03) — approved Willa's role research and asked for an actual page teaching the basics of floral design, "with some nice illustrations."
**Source research:** `FLORAL-ROLE-RESEARCH.md` (Willa) — six-role taxonomy, proportions, build order, worked recipe, "pick one of each," Section 6 Start Here outline.
**Pipeline:** Nadia (UX) → Mina (UI mechanics) → Elena (visual design + illustration plan), run in order, each on the previous seat's settled output. **Design only — no site build, no painting yet.**
**Date:** 2026-12-03

---

## Package summary — decisions, conflicts, blockers

**Proposed route:** `/floral-design-basics` (flat topic slug, Nadia). **Canonical crops index is `/crop` (singular)** — resolved by Mina from the production SPA code; every role exit in this package is `/crop?role=<slug>`. Willa's and Nadia's `/crops` spelling is superseded.

**Filter values (confirmed):** `focal`, `spike`, `supporting`, `filler`, `foliage`, `airy-trailing`. Counts are primary-role only (Focal 7 · Spike 19 · Supporting 38 · Filler 30 · Foliage 13 · Airy & trailing 17 = 124), rendered from live catalog data, never hard-coded.

**⚠ CONFLICT for the lead to rule before the filter build (Mina C1):** the floral-page spec and the commission brief treat the /crop role filter as **single-role**; Nadia's `CROPS-FILTER-UX-DRAFT.md` (which landed during this pipeline) specifies **multi-select everywhere**. Both cannot be built. Mina's mechanics follow the single-role instruction; if the lead rules multi-select, only the proportions-section link mechanics (§5 of Mina's pass) need re-deciding — every other link in the package stays valid.

**Blockers (all three seats agree):**
- **B1 — Role data does not exist in the data layer yet.** Willa's 124-crop mapping must land as data (D1 → API → `ApiCrop.rolePrimary` / `roleSecondary`) before counts, filter, homepage cards, or this page can ship.
- **B2 — The /crop role filter itself.** Willa's rule binds: **this page must not ship ahead of the filter it teaches.** Today `/crop?role=…` is an ignored param that silently renders the unfiltered index.
- **B3 — Workshops listing route + ship date** (separate commission; census underway). The basics page's closing "find a workshop" step is fully designed but renders only when the listing exists, gated by a `WORKSHOPS_PAGE_LIVE` + `WORKSHOPS_PATH` flag in `app/src/site.ts` (Mina §9). Placement decided by Dustin: workshops = own page; basics page links at the bottom as the closing step.
- **B4 — Reference-photo gaps (Elena B3):** ranunculus has **no reference set at all (0 files)** — the spring set portrait cannot be painted until one is gathered. Top-ups required: dahlia (12 files / 3 varieties), bupleurum (3 files), sweet william (3 files).
- **Also flagged:** the filter build must include the "New to this? Learn the six jobs →" teaching link beside the /crop role filter and a one-line role definition in the filtered view linking back to this page's role anchors (Nadia requires the teaching link at launch; Mina C3 — the filter draft does not currently specify either). Back-navigation scroll restoration must be verified in the installed PWA at Quinn's gate (Mina C4 — `RouteAnnouncer`'s focus move may defeat it; any fix belongs to the shell).
- **Homepage division of work (Nadia §4):** the homepage Start Here keeps a condensed roles chapter (six mini cards + closing link to this page); the full teaching lives only on the page. The homepage chapter is a separate gated build, sequenced to land with the filter and this page.

**Illustration count: 17 paintings** (Elena's correction — hero, contrast, 6 role spots, proportions, 5 build stages, recipe, 2 set portraits). Gouache, the site's style. Build sequence = the §5 recipe bouquet itself; proportions visual kept (three stem piles, no chart). Production order: role spots → build sequence → recipe → contrast → proportions → hero → set portraits.

---

# PART 1 — UX (Nadia)

# UX Pass — "Basics of Floral Design" Page, Seed Directory (seeds.hues.flowers)

**Seat:** Nadia, UX specialist
**Date:** 2026-12-03
**Status:** UX only. No visual design, no component styling, no build. This structure is settled for Mina (UI mechanics) to build on without re-deciding it; illustration slots are specified by job only, for Elena's later pass.
**Source:** Willa, *FLORAL-ROLE-RESEARCH.md* (2026-12-03), read in full. Settled decisions from that research and the brief are treated as closed: roles attach to the crop only (varieties inherit); dual-role crops carry one primary role plus a secondary "also serves" tag; the /crops role filter matches primary and secondary, counts use primary only; the role filter lives on the crops index; Willa's linking rule binds — **this page must not ship ahead of the filter it teaches.**

---

## 0. Audit first — what exists today, and what is broken or missing

1. **The homepage teaches two roles and calls them "the basics."** PR #102's "New to cut flowers? Start here" Step 1 defines only *focal* and *filler*, then exits to the unfiltered crops index. A beginner who learns those two words still cannot build a bouquet: they have no name for height (spike), for the round middle flowers that carry most of the colour (supporting), for the greenery base (foliage), or for the finishing layer (airy & trailing). The six-role system exists in research and nowhere on the site.
2. **There is no lesson anywhere.** The site has entity pages (crop, variety, seller, series), browse indexes, and meta pages (/about, /about/data). Nothing teaches a skill end-to-end. A search visitor asking "how do I arrange cut flowers" has no page to land on.
3. **The crops index has no role filter yet, and no teaching.** Today it carries the A–Z bar and the Common/Latin toggle only (per Willa §5). Until the role filter ships, every role link this page wants to make is a dead promise — hence the binding dependency in §8.
4. **Navigation is full.** The phone tab bar already carries five destinations (Home, Crops, Varieties, Sellers, Search) — the platform maximum for a labelled bar — and the desktop header mirrors it. There is no free slot for this page, and it should not take one (see §2).
5. **One route-spelling discrepancy found while auditing** (flagged in full in §8): Willa's research and this brief write the crops index as `/crops`; the older local v2 tree I audited (`~/workspace/seeds-hues/v2`) routes it as `/crop`. Every link in this spec is written in the brief's `/crops` form; the canonical production spelling must be confirmed before build and used uniformly.

---

## 1. The page's job

**A beginner who has never arranged a flower arrives — knowing a few flower names, or none — and leaves able to do three things: name the six jobs a bouquet needs, choose one crop for each job that grow in the same season, and put those stems in a vase in the right order and roughly the right proportions.**

Every section of the page exists to serve one of those three abilities, and every section ends one tap from the crops that do that job. The page is a lesson with exits, not an article: a reader who leaves halfway through, via a role-filtered crops view, has succeeded, not bounced.

Success, stated measurably for the lead: exits from this page into role-filtered `/crops` views and into the recipe/starter-set crop pages. Time-on-page is not the goal; correct exits are.

---

## 2. Route and how a visitor reaches it

### 2.1 Route: `/floral-design-basics`

- **Flat, single-segment, descriptive slug.** The site's non-entity pages are already flat topic slugs — `/about`, `/about/data`, `/add-your-farm`, `/api-docs`, `/report`. A teaching page follows that family, not the entity family.
- **Not under an entity namespace.** The singular-noun routes (`/crop/`, `/variety/`, `/seller/`, `/series/`) are entity indexes and detail namespaces — `/crop/<slug>` is a crop. Putting the lesson at `/crop/floral-design-basics` would claim a crop with that slug and collide with the detail namespace. Putting it under a new hierarchy (`/guides/…`, `/learn/…`) invents a section the site does not have, for one page.
- **The words are the reader's words.** "Floral design basics" is what Dustin named the page and what a beginner types into a search engine. Information scent is maximal: the URL alone tells a search visitor and a homepage visitor exactly what waits behind it. Rejected: `/arranging-basics` (plainer, but loses the search term and Dustin's name for the subject); `/bouquet-basics` (too narrow — the page also teaches garden/crop choice, not only vase work).
- **Breadcrumbs:** Home → Basics of floral design, following the site's existing breadcrumb pattern. The page is a leaf; nothing lives under it.
- **Deep-link anchors:** each major section and each role carries a stable anchor (§3) so the homepage, the crops index, and search results can land a reader at the exact role they came for. A mid-page arrival must never be stranded at the top of a long lesson.

### 2.2 Entry points, in priority order

1. **Homepage "New to cut flowers? Start here" — the primary door.** The page grows out of that section (§4 gives the exact division of work). The Start Here section's role chapter closes with the page as its destination, and Step 1's teaching points at it. This is where the page's intended reader already is.
2. **The crops index (`/crops`) — the moment-of-need door.** One teaching link placed with the role filter: *"New to this? Learn the six jobs →"* to `/floral-design-basics`. A visitor who lands on a role-filtered view from search or a shared link, and doesn't know what "focal" means, is one tap from the lesson. Additionally, when a role filter is active, the filtered view's one-line role definition (specified in the missing filter draft — see §8) should link to that role's anchor on this page. Required at launch: the teaching link beside the filter. The per-role definition link ships with the filter work.
3. **Footer — the quiet permanent door.** One link in the footer's existing About/learn cluster. Cheap, expected, and the route returning visitors will actually remember ("it was in the footer").
4. **Not in primary navigation — deliberately.** No tab-bar destination (the bar is full at five; a sixth breaks the platform pattern and demotes a browse destination for a read-once page) and no desktop header nav item (header mirrors the tabs; a lesson is not a peer of Crops/Varieties/Sellers). The page is reached by intent — from the homepage lesson doorway, from the filter it explains, from search — not by chrome. This also protects the page: nav placement would promise a utility it isn't.
5. **Not at launch, recommended later:** the role label on each crop page linking to that role's anchor here ("Dahlia — Focal. What does that mean?"). It is the best long-term door, but it depends on role data surfacing on crop pages, which is outside this page's build. Flagged for the lead in §8, not silently assumed.

---

## 3. Page structure, section by section, in teaching order

Reading order is the teaching order: **idea → six jobs → how much of each → in what order → one worked bouquet → your own starter set → browse → find a workshop.** Each section below gives its heading (beginner language — final wording is Wren's, the structure and job of each heading are mine), what the reader learns, its links, and its illustration slot (job only).

### Section 0 — Page head: "The basics of floral design"

- **Learns:** in two lines — this page teaches how a bouquet is put together, it is for first-timers, and no experience or special equipment is assumed. States the outcome up front ("by the end, you can pick the flowers for a bouquet and put them in the vase in the right order") so the reader knows why they're scrolling. Includes a compact contents list — six short anchor links naming the sections below — so a returning reader can jump straight to the recipe or the starter sets (recognition over recall; the page doubles as a reference).
- **Links:** contents anchors only (`#six-jobs`, `#how-much`, `#build-order`, `#first-bouquet`, `#pick-one-of-each`, `#browse-by-role`, `#find-a-workshop`). No outbound links in the head — the first exit comes after the first idea lands.
- **Illustration slot — HERO:** one finished beginner bouquet in a plain vase. Job: prove the outcome is achievable and attractive before a word of theory — aspiration, not decoration. It must be a *mixed* bouquet in which the layers are distinguishable, not a single-flower beauty shot; a hero of dahlias alone would teach the wrong lesson on a page whose first point is "not just the pretty flowers."

### Section 1 — "Pretty flowers alone don't make a bouquet"

- **Learns:** the one idea the whole page hangs on. A bunch of only star flowers reads as a crowded mound; a bouquet works because different flowers do different *jobs*. Introduces the word "role" in plain terms and previews that there are six jobs, named in the next section. Two short paragraphs maximum — this is a doorway, not an essay.
- **Links:** one in-text link down to `#six-jobs`. No browse exits yet; leaving before the taxonomy would strand the reader in a catalog they can't yet read.
- **Illustration slot — THE CONTRAST:** the same flowers arranged two ways — all-focal bunch beside balanced bouquet. Job: make the page's thesis visible in one glance, before any vocabulary. This is the page's peak teaching visual; everything after it is vocabulary for what this picture already showed.

### Section 2 — "The six jobs" (`#six-jobs`)

The teaching core. Six role subsections, in the **same order the /crops filter presents them** — Focal, Spike, Supporting, Filler, Foliage, Airy & trailing — so the words, the order, and the counts match everywhere the reader meets them (consistency: the filter is this section, operationalised). Each role subsection is self-contained (a mid-page arrival from search or a homepage card gets the full definition without scrolling up — no recall traps) and has the same five parts, in this order:

1. **Role name** as the subsection heading (e.g. "Focal — the stars").
2. **One-line plain definition** — Willa's lines, verbatim in substance (table below).
3. **What it does / how to recognise it** — two or three short lines: the form cue a beginner can actually see (a spire, a round face, a spray of tiny blooms, a leaf stem, a wisp) and the mistake it prevents.
4. **One example crop**, named, with its crop artwork thumbnail: name links to its crop page.
5. **The exit:** a browse link naming the role and the live primary-role count — "Browse the 7 focal crops →" — linking to `/crops?role=<slug>`. Counts are primary-role counts only (dual-role crops are not double-counted; the six counts sum to 124) and must render from live catalog data, never hard-coded text.

| # | Role (anchor · filter value) | One-line definition (Willa) | Example crop → crop page | Primary count |
|---|---|---|---|---|
| 1 | Focal (`#role-focal` · `role=focal`) | The stars — the big, showy blooms the bouquet is built around. | Dahlia → `/crop/dahlia` | 7 |
| 2 | Spike (`#role-spike` · `role=spike`) | The tall spires that give a bouquet its height and outline. | Snapdragon → `/crop/snapdragon` | 19 |
| 3 | Supporting (`#role-supporting` · `role=supporting`) | The round, friendly faces that fill out the middle. | Zinnia → `/crop/zinnia` | 38 |
| 4 | Filler (`#role-filler` · `role=filler`) | The small clustered blooms that tuck into every gap. | Feverfew → `/crop/feverfew` | 30 |
| 5 | Foliage (`#role-foliage` · `role=foliage`) | The greenery — the base every bouquet is built on. | Bupleurum → `/crop/bupleurum` | 13 |
| 6 | Airy & trailing (`#role-airy-trailing` · `role=airy-trailing`) | The wispy finish — and the spillers that drape over the vase's edge. | Nigella → `/crop/nigella` | 17 |

Role-specific teaching notes Mina/Wren must preserve:

- **Supporting** gets one extra line: it is the role beginners most often lack a name for, and it is roughly a third of every bouquet — naming it is the page's single most useful gift.
- **Foliage** gets one extra line: greenery is not an afterthought or a garnish; together with filler it is *most* of the bouquet (sets up §3).
- **Airy & trailing** is where Dustin's word **spiller** is taught properly: the definition names spillers, and one extra line gives a true trailing example (trailing amaranth) alongside the nigella example, so the reader learns "airy" and "spiller" as two habits inside one job — exactly Willa's reason for keeping them one role.
- **Filter-value slugs above are my proposal** (`focal`, `spike`, `supporting`, `filler`, `foliage`, `airy-trailing`); Mina confirms them against the filter draft (§8) — the page and the filter must use identical values.

**Closing block of Section 2 — "Some flowers do two jobs."** A short block, after the six subsections: a few crops genuinely serve two roles (celosia: spiky plumes, but its crested heads are focal; zinnia: supporting, but its largest forms star). Each such crop has one main job — the label and the count — and an "also serves" second job, and it appears under **both** role filters. Links: celosia's crop page, and both of celosia's filtered views (`/crops?role=spike`, `/crops?role=focal`). Job: prevent the one confusion the dual-role system will otherwise cause — "why is this in two lists, and why don't the numbers add up the way I expected?" — answered at the moment the reader first meets the system, not in a footnote on another page.

- **Illustration slots — SIX ROLE SPOTS (one per role):** job is *form recognition*, not portraiture. Each spot must show the shape that defines the job — spire, round face, clustered spray, leaf stem, wisp/trail — so a reader who has only seen the spots can sort real stems at a market table. The example crop's existing catalog artwork serves as the thumbnail in part 4; the spot is a separate, form-first slot. (House rule for Elena's later pass: spots are drawn from that crop's own multi-angle reference set, foliage included, no part reused from another plate.)

### Section 3 — "How much of each: half, a third, and the rest" (`#how-much`)

- **Learns:** the proportions, in beginner arithmetic. About **half** the bouquet is foliage and filler; about **a third** is supporting faces; the **remaining fifth** is shared by the stars, the spires, and the airy finish — and the airy layer alone stays under about a tenth, because an accent that takes over becomes a second star fighting the first. Then the translation a beginner can hold in their hand at a bucket: *for every focal stem, roughly two supporting stems, two to three stems of greenery and filler, a spike or two, and a pinch of airy.*
- **Links:** each proportion band links to its role filter(s). The half band carries **two** links — `/crops?role=foliage` and `/crops?role=filler` — because the filter is single-role by settled decision; this page must not invent a combined URL the filter doesn't support. Likewise the final band carries three small links (focal, spike, airy & trailing).
- **Illustration slot — THE PROPORTIONS:** one bouquet's worth of stems laid out in three sorted groups (greenery+filler pile, supporting pile, stars/spires/airy pile). Job: make the ratio *countable at a glance* — the reader should be able to see that the green pile is the biggest. An abstract chart alone does not do this job; the visual must show stems.

### Section 4 — "Put them in the vase in this order" (`#build-order`)

- **Learns:** the five-step build order, as a numbered sequence (it *is* a sequence — numbering is honest here): **1. Foliage first** — build the base at the bouquet's final height and width; it holds every later stem. **2. Spikes next** — set the skeleton and outline. **3. Focals** — at varied heights, biggest low and central; odd numbers (3, 5, 7) read as deliberate; never all at one level — a flat top reads machine-made. **4. Supporting, then filler** — tucked between in grouped clusters, not dotted one by one (scattered singles read as confetti). **5. Airy & trailing last** — threaded through, and over the rim where the eye needs movement. One line of *why* per step, no more.
- **Links:** each step's role name links to its filter (step 4 carries two links: supporting, filler). No crop links in this section — the sequence must stay clean and scannable; crops were §2's and §5's job.
- **Illustration slot — THE BUILD SEQUENCE:** the *same* vase at five stages, one image per step, in step order. Job: show the skeleton emerging — greenery framework, outline, stars placed, middle filled, finish floating over it. It must be one continuous arrangement across the five stages; five unrelated bouquets would break the lesson.

### Section 5 — "A first bouquet, stem by stem" (`#first-bouquet`)

- **Learns:** the worked recipe, whole — proof that §§2–4 add up to a real vase. One generous vase, foam-free (one line only: a chicken-wire pillow or a tape grid across the vase mouth holds the stems — mechanics beyond that line are out of scope, §5). The ingredient list, in build order:

| Stems | Ingredient | Role | Links |
|---|---|---|---|
| 5 | Bupleurum (or basil) | Foliage | crop page · `/crops?role=foliage` |
| 5 | Snapdragon | Spike | crop page · `/crops?role=spike` |
| 3 | Dahlia | Focal | crop page · `/crops?role=focal` |
| 5 | Zinnia | Supporting | crop page · `/crops?role=supporting` |
| 3–5 | Feverfew (or statice) | Filler | crop page · `/crops?role=filler` |
| 3 | Nigella (or corn cockle) | Airy & trailing | crop page · `/crops?role=airy-trailing` |

  Total ≈ 24–26 stems — the proportions of §3, made countable. Every ingredient carries **both** links (its crop page and its role filter), per Willa's linking rules: the recipe doubles as a growing/shopping list. One honest tip attached to the dahlia line, because the recipe fails without it: *cut dahlias fully open — they don't open further in the vase.* One line on vase life for the whole recipe, per Willa §6B: some stars are brief, and brief is a placement choice, not a flaw.
- **Links:** as tabled — twelve links, the densest exit cluster on the page, deliberately placed at the moment of highest intent (the reader has just seen a bouquet they could actually make).
- **Illustration slot — THE RECIPE BOUQUET:** the finished bouquet *of this exact recipe*. Job: verifiability — the reader can match ingredient to visible stem. This is a distinct slot from the hero; the hero sells the idea, this one proves the recipe. Do not reuse the hero image here.

### Section 6 — "Start your own: pick one of each" (`#pick-one-of-each`)

- **Learns:** the beginner rule that converts the lesson into a garden/seed plan: **one crop from every role, in season together, and you can always make a bouquet; six focals cannot.** Two starter sets, each one crop per role, every crop named and linked to its crop page, every role label linked to its filter:

  - **Spring set:** Ranunculus (focal) · Larkspur (spike) · Sweet William (supporting) · Bupleurum (foliage) · Feverfew (filler) · Nigella (airy & trailing).
  - **Summer set:** Dahlia (focal) · Snapdragon (spike) · Zinnia (supporting) · Basil (foliage) · Statice (filler) · Trailing amaranth (airy & trailing — named in copy as *the spiller* of the set).

  Copy caution for Wren (capability honesty, carried from the homepage spec): the sets are Willa's spring/summer groupings of crops that grow in season together; nothing on this page may imply the *site* can filter or browse by bloom time — the catalog carries planting class, not bloom season. The sets are teaching, not a filter promise.
- **Links:** 6 crop-page links + 6 role-filter links per set. No set-level link exists and none is invented — there is no "view this set" URL in the directory, and a dead-end promise would be worse than none.
- **Illustration slots — SPRING SET and SUMMER SET (two slots):** job: show one whole set together as a group portrait, so the reader sees how six different forms sit side by side and how the two seasons differ in feel. Crop identification is carried by the adjacent linked names/captions as real text — never by text baked into the artwork.

### Section 7 — "Now go find yours" (`#browse-by-role`)

- **Learns:** nothing new — this is the lesson's ending, and endings are judged (Peak-End): it should feel like a door opening, not a summary. (One closing step follows it — Section 8 — but this row is where the *lesson* lands.) One line recapping the rule ("one of each job, in season, in the vase in order — that's a bouquet"), then the exit row.
- **Links — the page's browsing exit row, in this order:** the six role filters side by side (`/crops?role=focal`, `…=spike`, `…=supporting`, `…=filler`, `…=foliage`, `…=airy-trailing`), then one unfiltered link, "See all 124 crops" → `/crops`. One secondary line for the non-beginner who landed here from search: "Already have a flower in mind? Browse all varieties →" `/variety`. No other browsing call to action competes with this row — the one element that follows it is not another browse exit but the page's closing step (Section 8 below).
- **Illustration slot:** none. The ending is links, not art; a decorative image here would delay the exit and dilute the ending.

### Section 8 — Closing step: "Keep learning in person — find a workshop" (`#find-a-workshop`)

**Placement — decided by Dustin (2026-12-03), not a proposal:** the workshops listing is **its own page** (a census of floral design workshops is underway; affiliate-program workshops will sit in an upper section, non-affiliate beneath — that ordering is the listing page's business, not this page's). The basics page links to it **once, at the very bottom of the page**, as a deliberate closing step. This section specifies only the hook on this page; the listing itself gets its own design pass when the census data lands and is **not designed here**.

- **Where it sits in the reading flow:** dead last — after the starter sets (§6 of the structure) and after the browse-by-role exit row (Section 7). The page's arc is: learn the jobs → learn the proportions → learn the order → make one bouquet → plan your own set → go find your seed → **go learn it in person.** The workshop step is the final action the page offers, and nothing follows it except the site footer. It is never a mid-page aside, never in the contents list as a peer of the lessons (it appears there only as the last anchor), and it is not repeated anywhere earlier on the page — a reader meets it exactly once, at the moment they have finished learning and are deciding what to do next.
- **What it promises:** one short block, three elements in order: (1) a heading in beginner language along the lines of "Learn it in person" / "Find a workshop" (final wording Wren's); (2) one sentence of promise — that floral design is taught hands-on by growers and florists, online and in person, and that the directory keeps a list of workshops where a beginner can practise with real stems and a teacher in the room; (3) a single link to the workshops page (route set by that page's own pass — placeholder reference: the workshops listing page). The promise must stay honest to what the listing will be: a *list to browse*, not a booking — this page does not promise enrolment, prices, dates, or a workshop near the reader, none of which this page can know.
- **How it reads as the natural final action:** the lessons give the reader knowledge; the browse exits give them seed; the workshop step gives them *company and coaching* — the one thing a web page cannot provide. Framed that way ("you know the jobs now — here's where people teach them hands-on"), it is a graduation step, not a cross-sell, and it earns the bottom slot the way the homepage's seller invitation earns its last slot: the ask arrives after the reader has been taught everything the page can teach. It is visually and verbally distinct from the exit row above it — a closing step with its own heading and sentence, not a seventh link in the browse row — so the two endings never blur: *browse* is how you act on the lesson yourself; *workshop* is how you go further with a teacher.
- **What the hook needs from this page (and what it must not do):** a stable anchor (`#find-a-workshop`) so the homepage or footer can deep-link to the closing step later if the lead wants; a heading level consistent with the other section H2s; and a hard ship rule — **the hook does not render until the workshops page exists.** A bottom-of-page promise linking nowhere (or to a placeholder) would dead-end the page's final action and break the same no-dead-promises rule as the role filter. Until the listing ships, the page simply ends at Section 7, complete and honest; when the listing ships, this closing step is appended without restructuring anything above it — that is what "leaving a natural home for it" means structurally.
- **Illustration slot:** none specified. Whether the closing step carries any imagery is a decision for the workshops page's design pass and Elena's later work on this page; the hook must read complete as heading + sentence + link alone.

---

## 4. Homepage Start Here vs. this page — the division of work

This **revises the placement in Willa §6**, and I flag it as a revision rather than letting it pass silently: Willa's outline put the full roles chapter (her §§A–D) inside the homepage section. My call: the homepage keeps a *condensed* §A only; §§B–D (recipe/proportions, build order, starter sets) live on this page, where they get the room they need. A homepage carrying six cards + a recipe + five build steps + two starter sets stops being a homepage with a walkthrough and becomes the lesson itself, at phone length few will finish — and it would duplicate this page almost entire, guaranteeing the two drift apart.

**Stays on the homepage (teaser / doorway):**

- The existing 3-step walkthrough, unchanged in structure and order. Step 1 keeps its clause-length definitions of focal and filler — orientation, not a lesson (existing settled treatment).
- A condensed roles chapter inside Start Here: Willa §A reduced to its doorway form — one short paragraph ("pretty flowers alone don't make a bouquet; each flower has a job — there are six jobs"), then **six mini role cards**: role name, the one-line definition, one example crop name. Each card links to `/crops?role=<slug>` — Willa's linking rule binds on the homepage too: no role card exists without its filter link live behind it. Example crop names link to their crop pages.
- The chapter's closing line is the door to depth: **"Learn how to put them together — the basics of floral design →"** linking to `/floral-design-basics`. This is the homepage's promise that the full lesson exists, placed exactly where the teaser ends.

**Lives only on this page:**

- The contrast idea (§1), the full role teaching with recognition cues, counts, and the dual-role explainer (§2), proportions (§3), build order (§4), the worked recipe (§5), the starter sets (§6), and the browse-by-role exit row (§7).
- Rule of thumb for anyone editing either surface later: **the homepage names the six jobs and links each one to its crops; the page teaches how the jobs combine.** If a sentence explains *how much*, *in what order*, or *which ones together*, it belongs on the page, not the homepage.

**Consequence to route, not bury:** Step 1 of the shipped walkthrough currently exits to the unfiltered crops index. With the filter and this page live, Step 1's neighbourhood changes (role cards + page link appear beside it), but I am **not** repointing Step 1's own link in this spec — that is a change to a shipped, gated homepage spec and belongs to the lead/Wren pass listed in §8. My recommendation, for the record: Step 1's link stays `/crops` (its job is "meet the actual crops"), and the roles chapter carries the filtered links and the page link.

---

## 5. What the page deliberately does NOT teach

| Excluded | Why (one line) |
|---|---|
| Arranging technique — spiral hand-ties, wiring, taping, foam mechanics, ikebana, colour/texture theory | The page teaches *choosing and ordering* stems; craft technique is a second lesson for a later page, and doubling this page's length would lose the beginner it is for. |
| Conditioning & harvest detail — water treatments, searing, per-crop harvest stages, vase-life management | That depth already belongs on crop pages' grower guides; here it would interrupt the lesson. The page permits itself exactly one-line tips only where a recipe step fails without one (the dahlia line in §5 of the structure). |
| Wedding, event, and market/selling work — scale, pricing, transport, market-bouquet production | A different reader with a different job; mixing audiences breaks the page's one job. |
| Vessel and container selection | One line (tape grid / chicken-wire) is all the mechanics a first vase needs; vessel choice is not seed choice, and this is a seed directory. |
| Dried flowers, forcing, and any bloom calendar / "what's in bloom when" | The catalog carries no bloom-time data; promising it would break the site's capability-honesty rule. |
| Variety-level role exceptions and per-variety growing instructions | Settled: roles are crop-level only; growing depth lives on crop pages. |
| Any interactive tool — bouquet builder, "save this recipe," checklist, planner | V1 is a lesson with exits, not a feature. If exit data later proves readers want to keep a set, that is a new commission, not a silent addition to this page. |
| A FAQ section | Every question a beginner brings to this page is answered inside the teaching order; a FAQ would duplicate content and invite drift between the two copies. |

---

## 6. Reading and scroll behaviour

- **Phone-first, one column, one direction.** The audience reads on phones, often one-handed, often mid-garden-planning. The page is a single linear scroll in teaching order; on desktop the same order and content present as a proper wide layout (role subsections and the build sequence may sit text-and-slot side by side — mechanics are Mina's), never a squeezed phone column centred on a wide screen.
- **Nothing hides.** No accordions, tabs, carousels, or "read more" gates anywhere on the page; the full lesson is in the initial HTML and readable with JavaScript off — the same discipline the homepage walkthrough already follows. A beginner who must tap to reveal the next idea is a beginner we lose.
- **Short sections, one idea each.** No section asks for more than about a screen-and-a-half of reading on a phone before it offers its illustration slot or its exit. Expected full read: roughly 5–7 minutes; expected *useful partial* read: under a minute (hero + §1 + one role).
- **Exits are the design, not leakage.** "Exit into browsing" moments, in scroll order: each of the six role subsections (filter link + example crop link) → the proportions bands → the build steps (role links) → the recipe's twelve links (peak intent) → the starter sets' twenty-four links → the closing browse-by-role row → the find-a-workshop closing step (Section 8 of the structure), the page's last element. A reader may leave at any of them with the page's job partly done and a filtered list in hand. There is no point on the page where the only way forward is "keep scrolling."
- **Return behaviour:** a reader who exits to a filtered `/crops` view and comes Back must land at the **same scroll position** on this page (standard browser/SPA scroll restoration — Mina to verify in the real flow, including the installed-PWA case). Losing a reader's place after a recipe-ingredient detour is a defect, not a quirk.
- **Non-linear arrivals are first-class.** Search and shared links will land readers mid-page via the role anchors. Every role subsection therefore repeats its full definition rather than referring back ("as said above" is banned on this page), and the contents list in the head lets a top-arrival jump without scrolling the whole lesson.
- **Accessibility expectations handed to Mina/Elena:** heading outline is H1 → section H2s → role H3s in filter order; role distinctions are never carried by colour alone (each role always has its name and definition in text); illustration alt text describes *form and job* ("a tall spire of snapdragon blooms — the spike's outline shape"), not "image of flowers"; every link target ≥44px; the page reflows at 320px wide and 200% text with no horizontal scroll; the numbered build sequence is a real ordered list so assistive tech announces the order the page teaches.

---

## 7. Verification expectations for the handoff chain

Per my playbook, this UX is proven, not just written, when the built page is checked: rendered screenshots at 390px phone width and desktop width; the full scroll walked against the ten usability heuristics with violations recorded; keyboard-only tab through every exit link with focus always visible and never under fixed chrome; screen-reader pass over the heading outline and illustration alternatives; every exit target measured in the DOM on both axes (≥44px); 320px / 200%-text reflow check; Back-from-filter scroll restoration tested in the installed PWA, not only the browser tab. Quinn's gate owns the verdict; this list is what "done" means for this page.

---

## 8. Open questions and dependencies for the lead

1. **BLOCKING — `CROPS-FILTER-UX-DRAFT.md` has not landed.** It was expected in the same hidden_files folder as the research and is not there. Willa's rule binds: **this page must not ship ahead of the filter it teaches** — every role card, band, step, and closing link on this page points at `/crops?role=…`. Until the filter ships, this page has no honest exits and must not launch. Specifically, I designed against Willa §5's placement notes and need the draft (or Mina's mechanics pass) to confirm: (a) the filter-value slugs — I propose `focal / spike / supporting / filler / foliage / airy-trailing`; (b) single-role selection with "All roles" clearing, as §5 specifies; (c) whether an active filtered view shows the one-line role definition (my §2.2 entry point 2 assumes it can, and links it to this page's role anchors); (d) how dual-role crops are labelled inside a filtered view (primary role shown — §5) and that counts shown anywhere are primary-only.
2. **Route-spelling conflict to resolve before build: `/crops` vs `/crop`.** Willa's research, the settled-decision summary, and this spec all write the crops index as `/crops` with links like `/crops?role=focal`. The local v2 tree I audited routes the index as `/crop` (TabBar, SiteHeader, sitemap, and `app/crop/page.tsx` all use the singular). One spelling is canonical in production; the other is not. The lead/Mina must confirm the production SPA's canonical path and apply it uniformly to the filter, this page's ~50 links, and the homepage cards. Do not ship both spellings, and do not let this page's links be written from the research document alone.
3. **Role data must land in the catalog before either surface ships.** Willa §4 assigns a primary role (and secondary tags) to all 124 crops. The page's counts, example links, and "also serves" teaching are only true once that data exists and the page renders counts from it live. If any assignment changes in review (Willa flags zinnia-primary and sweet-pea-primary as her judgment calls), the affected example/count lines here change with the data, not by editing this spec.
4. **Homepage change is a separate, gated piece of work.** §4 adds a condensed roles chapter to the shipped PR #102 homepage and a closing link to this page. That needs Wren (copy) and a homepage build, sequenced so homepage chapter, filter, and this page land together — a homepage role card linking to a filter that doesn't exist yet, or to a page that doesn't exist yet, breaks the same linking rule from the other side. My recommendation on Step 1's existing link is recorded at the end of §4 for the lead's call.
5. **Illustration pipeline timing.** Elena's slots (hero, contrast, six role spots, proportions, five-stage build sequence, recipe bouquet, two set portraits — 15 slots) are the long pole for this page. The build should not wait for all 15 to *structure* the page, but the page should not launch with placeholder art in the teaching slots (the contrast, proportions, and build-sequence slots *are* the teaching). Lead to sequence Elena's pass accordingly; all new art follows the house multi-angle reference rule.
6. **Crop-page role labels (post-launch door).** §2.2 item 5 — role label on crop pages linking to this page's anchors — is recommended but out of this build's scope. It needs the role data visible on crop pages and a small design decision of its own. Flagging so it is tracked, not assumed.
7. **Example-crop slugs to verify at build.** Crop-page links in §3 are written from common names (`/crop/dahlia`, `/crop/snapdragon`, `/crop/zinnia`, `/crop/feverfew`, `/crop/bupleurum`, `/crop/nigella`, `/crop/celosia`, plus the starter-set crops). Mina verifies each against the live catalog slugs; any mismatch is a data lookup, not a design change.
8. **Two adjacent commissions touch this page's edges.** (a) The workshops listing is its own page (placement decided by Dustin, 2026-12-03); this page's hook is specified at §3, Section 8 — a single closing step at the very bottom. Still owed by that commission: the listing page's route and ship date. The hook does not render until the listing exists (no dead final action), and when it ships it appends below Section 7 without restructuring the page. The listing's internal design (including its affiliate-first ordering) is undesigned here, by instruction, and awaits the census data and its own pass. (b) The same day's direction adds further crop-level filters to the crops page (life cycle, bloom season, days-to-bloom ranges, alongside the existing planting-class facet); the missing filter draft (item 1) must reconcile the role filter's placement with those, so the role row is not designed in isolation and later crowded out.
9. **No open design questions.** Route, structure, teaching order, homepage division, scope exclusions, and exit placement are decided above. If Mina's mechanics pass finds a conflict with the (missing) filter draft, the conflict — not this structure — is what comes back to the lead.

*— Nadia, UX. Next seat: Mina (UI mechanics), on this structure and on the filter draft when it lands.*

---

# PART 2 — UI MECHANICS (Mina)

# UI Mechanics Pass — "Basics of Floral Design" Page, Seed Directory (seeds.hues.flowers)

**Seat:** Mina, UI specialist — this project's stage: **UI mechanics** (layout structure, linking behaviour, responsive behaviour). Not visual styling/art direction — that is Elena's pass after this one. Nadia's structure (UX pass, 2026-12-03) is taken as settled and is not re-decided here.
**Date:** 2026-12-03
**Inputs read in full:** Nadia's UX pass (`/tmp/nadia-ux-floral-page.md`); Willa's `FLORAL-ROLE-RESEARCH.md`; Nadia's `CROPS-FILTER-UX-DRAFT.md` and Priya's `CROPS-FILTER-DATA-INVENTORY.md` (both in the goal's `hidden_files/` — see §11: the filter draft Nadia reported missing **has now landed**); the production SPA tree on `origin/main` in `~/workspace/seeds-hues` under `app/` (Vike + React, the tree that flipped live 2026-12-02). No repo files were modified.
**Conventions used below:** **EXISTING** = component/pattern present in `app/` on `origin/main` today, named as in code. **NEW** = does not exist yet, specified here for the build. Breakpoints are the codebase's own steps — `640px`, `768px`, `1024px` (`templates.css` / `shell.css`) — no new breakpoint is introduced. Shell facts every layout below inherits: `.shell-main` is `max-width: 72rem`, centred, `1rem` side padding (safe-area aware); the phone TabBar is fixed at the bottom and hidden at `≥768px`; `html` already carries `scroll-padding-top: 1rem` and `scroll-padding-bottom: calc(5rem + env(safe-area-inset-bottom))`.

---

## 0. The route-spelling resolution — read this first

**The canonical crops-index route in the production SPA is `/crop` — singular. There is no `/crops` page route, and no redirect from `/crops` to `/crop`. Every `/crops…` link in Nadia's spec and Willa's research must be rewritten to `/crop…` before build.**

Evidence, all from `app/` on `origin/main`:

| Fact | Source in code |
|---|---|
| Crops index route string is `"/crop"` | `app/pages/crop/index/+route.ts` (`export default "/crop"`) |
| Crop detail route is `"/crop/@slug"` | `app/pages/crop/@slug/+route.ts` — so Nadia's crop-page links (`/crop/dahlia` etc.) are already correct |
| Variety index route is `"/variety"` | `app/pages/variety/index/+route.ts` — Nadia's §7 "Browse all varieties → `/variety`" is correct as written |
| Tab bar, header nav, header menu, footer, homepage all link `/crop` | `TabBar.tsx` (`href: "/crop"`), `HeaderNav.tsx`, `HeaderMenu.tsx`, `SiteFooter.tsx` (`LINKS`), homepage `+Page.tsx` (Step 1 link) |
| Sitemap hub list contains `/crop`, not `/crops` | `app/src/data/sitemap.ts`, `HUB_PATHS` |
| Legacy redirects map `/plants` → `/crop` and `/categories` → `/crop`; **no row maps `/crops`** | `app/src/server/redirects.ts`, `redirectForUrl()` — a request to `/crops` today falls through to routing and 404s |
| The only `/crops` string in `app/` is the **backend API** path (`GET /api/v1/crops`), never a page URL | `app/src/data/api.ts` (`walkList("/crops", …)`) — this is the likely origin of the confusion in the research docs |

Consequences applied throughout this spec:

- Every role exit is **`/crop?role=<slug>`** (not `/crops?role=…`).
- The unfiltered exit is **`/crop`**; "See all 124 crops" renders its count live (§2) but points at `/crop`.
- Do **not** add a `/crops` → `/crop` redirect as a fix for this page's links: the links are corrected at source. (A defensive redirect row is a lead decision for the filter build, not part of this page; if it is ever added it belongs in `redirects.ts` beside the `/plants` row, 301, one hop.)
- The new page's own route is unaffected: **`/floral-design-basics`** (flat, single-segment — consistent with `/about`, `/api-docs`, `/add-your-farm`, `/report`), implemented as a new route folder `app/pages/floral-design-basics/` with `+route.ts` exporting `"/floral-design-basics"`, following the `/about` page's file pattern exactly (§1.0).

---

## 1. Section-by-section component spec (Nadia §§0–8)

### 1.0 Page scaffold (applies to all sections)

| Piece | Mechanic |
|---|---|
| Route files | **NEW** folder `app/pages/floral-design-basics/` mirroring `app/pages/about/index/`: `+route.ts`, `+Page.tsx`, `+config.ts`, `+data.ts`, `head.ts`, `+Head.tsx`. |
| Config | `prerender: true` + the Slice-8 `headersResponse` cache header (`public, s-maxage=3600, stale-while-revalidate=86400`) — copy `app/pages/about/index/+config.ts` / `app/pages/crop/index/+config.ts` verbatim in shape. The page prerenders, and its live counts (§2) regenerate on catalog-data invalidation exactly as the crop index's do; they are never frozen build snapshots and never hard-coded copy. |
| Head | `head.ts` uses **EXISTING** `pageHead()` (`app/src/seo/meta.ts`) with `path: "/floral-design-basics"`; `+Head.tsx` renders **EXISTING** `SeoHead`. Title/description wording is Wren's; mechanics only require the canonical to be the bare path (no query, no anchor). |
| Data | `+data.ts` calls **EXISTING** `loadCropIndexData(api, cache)` (`app/src/data/load.ts` — the same loader, cache entry, and invalidation tags as `/crop`) and derives everything this page needs from that one payload: total crop count, per-role primary counts, and the example/starter/recipe crop records resolved by slug. No second fetch, no page-specific API endpoint. **Blocked dependency:** `ApiCrop` (`app/src/data/types.ts`) carries **no role fields today** — see §11, item B1. The data contract this page requires is specified in §2.1. |
| Composition component | **NEW** `FloralBasicsPage` in `app/src/components/floral/FloralBasicsPage.tsx` (new folder `app/src/components/floral/`), composed of the NEW section components below. `+Page.tsx` is a thin `useData` wrapper, exactly like `app/pages/crop/index/+Page.tsx`. |
| Shell | **EXISTING** `+Layout.tsx` supplies skip link, `SiteHeader`, `<main id="main">`, `SiteFooter`, `TabBar`, `RouteAnnouncer` unchanged. This page adds **no** header-nav or tab-bar item (Nadia §2.2, point 4 — the bar is full at five; `TabBar.tsx` confirms five tabs). |
| Breadcrumbs | **EXISTING** `Breadcrumbs` with items `[{ name: "Home", href: "/" }, { name: "Basics of floral design", href: "/floral-design-basics" }]` — the last item renders as `aria-current="page"` text, per the component's existing behaviour. Plus **EXISTING** `JsonLd` + `breadcrumbJsonLd()` (the `CropIndex` pattern). |
| Reading measure | Text-led sections (0, 1, 3 bands' copy, 8) sit in the **EXISTING** `.prose-plain` measure (`max-width: 48rem`, as `/about`). Grid-led sections (2 role subsections at desktop, 4 build steps, 6 starter sets) use the full `.shell-main` width (`72rem`). One page, two measures, decided per section below — never a centred phone column stretched on desktop. |
| Section separation | **EXISTING** `PodDivider` / `HomeMotifDivider` are available if Elena wants a divider between major sections; mechanics do not require one and no divider may carry content or links. (Elena's call, her pass.) |
| No-JS / no-hiding rule | The full lesson is in the server-rendered HTML. No accordion, tab, carousel, or reveal interaction anywhere on the page (Nadia §6). Every component below renders complete in the prerendered document; client JS adds nothing except the shell's normal Vike link interception. |
| Sitemap | Add `"/floral-design-basics"` to **EXISTING** `HUB_PATHS` in `app/src/data/sitemap.ts` (hubs segment) in the same build. Filtered `/crop?role=…` URLs are **not** sitemap-listed — the sitemap module's standing rule excludes filtered URLs. |

### 1.1 Section 0 — Page head (`<header>` of the article)

| Element | Component | Layout | Data |
|---|---|---|---|
| H1 "The basics of floral design" | Native `<h1 className="page-title">` (the class `CropIndex` uses) | All widths: first element after breadcrumbs | Static copy (Wren) |
| Two-line standfirst / outcome line | Native `<p>` in `.prose-plain` measure | All widths: under H1 | Static copy |
| Hero illustration slot | **NEW** `GuideFigure` (§1.10) with slot id `hero` | Phone: full measure width under the standfirst. `≥768px`: two-column — standfirst + contents left, hero right (the `home-hero` pattern: art stacks above the headline on phone, sits beside it at `≥768px`) | Static asset (Elena); alt per §10 |
| Contents list | **NEW** `ContentsNav` (§7) | Static (non-sticky) at all widths — §7 | Static anchor list |

### 1.2 Section 1 — "Pretty flowers alone don't make a bouquet"

- **Component:** plain prose block — `<section aria-labelledby>` + `<h2>` + two `<p>` max, in `.prose-plain`. No NEW component needed.
- **Layout:** single column at every width. `GuideFigure` slot `contrast` below the paragraphs: phone full-width; `≥768px` the figure may sit beside the second paragraph (text/slot side-by-side), reading order in DOM stays heading → paragraphs → figure regardless of visual placement.
- **Links:** exactly one in-text anchor link to `#six-jobs`. No browse exits (Nadia).
- **Data:** static copy only.

### 1.3 Section 2 — "The six jobs" (`id="six-jobs"`)

- **Section component:** **NEW** `RoleSectionList` rendering six **NEW** `RoleSubsection` components in filter order (Focal, Spike, Supporting, Filler, Foliage, Airy & trailing — the order is a shared constant, §2.1, also used by the filter and the homepage cards; the three surfaces must import the same ordered list, never retype it).
- **Per-subsection layout:**
  - Phone: single column, in Nadia's five-part order: H3 → definition → recognition copy → example-crop row → browse exit link.
  - `≥768px`: two-column inside the subsection — text column (definition + recognition copy + exit link) and slot column (role spot figure + example-crop row). DOM order stays the five-part order; columns are visual only (`grid` with the figure placed in column 2), so screen-reader and keyboard order never change.
  - `≥1024px`: same two-column subsection, wider slot column. Subsections stack vertically at every width — never a 2- or 3-across card grid: each subsection is a self-contained lesson a deep-link arrival reads alone (Nadia §6), and a grid would break the filter-order reading sequence.
- **Components per subsection:** native `<section id="role-…">` (§2.3 for anchors), `<h3>`, **NEW** `RoleExampleCrop` (§2.4), **NEW** `RoleBrowseLink` (§2.2), **NEW** `GuideFigure` for the role spot.
- **Closing block:** **NEW** `DualRoleNote` after the sixth subsection, still inside `#six-jobs` (§2.5).
- **Data:** definitions and recognition copy are static (Wren, from Willa's lines); counts and example-crop records are live (§2).

### 1.4 Section 3 — Proportions (`id="how-much"`)

- **Component:** **NEW** `ProportionBands` — three band rows in a single `<ul>`-free stack (bands are not a list of like items; each is a labelled block: proportion phrase as the lead, one-line explanation, then its role links).
- **Layout:** phone: three bands stacked, each band's links on their own wrapping row under its text. `≥768px`: band text and its link row side-by-side (text left, links right, links still wrap). No chart component, no progress-bar semantics — the ratio is carried by copy + the `GuideFigure` slot `proportions` (stems in three sorted piles), placed after the three bands on phone, beside them at `≥768px`.
- **Links:** §5 of this spec (five separate single-role links total; no combined URL).
- **Data:** static copy; links live-targeted only.

### 1.5 Section 4 — Build order (`id="build-order"`)

Full mechanics in §4 of this spec. Component: **NEW** `BuildOrderSteps` rendering a real `<ol>` of five **NEW** `BuildStep` items, each with one `GuideFigure` slot (`build-1`…`build-5`).

### 1.6 Section 5 — Recipe (`id="first-bouquet"`)

Full mechanics in §3 of this spec. Component: **NEW** `RecipeList` rendering a `<ul>` of six **NEW** `RecipeIngredientRow` items + total line + vase-life line, with `GuideFigure` slot `recipe` (the finished bouquet of this exact recipe — a distinct asset from `hero`; the build must not reuse the hero file here).

### 1.7 Section 6 — Starter sets (`id="pick-one-of-each"`)

Full mechanics in §6 of this spec. Component: **NEW** `StarterSets` rendering two **NEW** `StarterSet` blocks (Spring, Summer), each with a `GuideFigure` slot (`set-spring`, `set-summer`) and six crop/role link rows.

### 1.8 Section 7 — Browse-by-role exit row (`id="browse-by-role"`)

- **Component:** **NEW** `BrowseByRoleRow`.
- **Content:** one recap line (static copy), then the exit row: six role links in filter order, then the unfiltered link "See all {total} crops" → `/crop` (`total` rendered live from `+data`, via **EXISTING** `plural()` in `app/src/lib/format.ts`). One secondary line below: "Browse all varieties →" → `/variety`.
- **Layout:** the row is a wrapping flex row (`flex-wrap: wrap`, the **EXISTING** `.home-notice-links` pattern) at every width — on phone it wraps to two/three lines, at desktop it may fit one line; it never scrolls horizontally and never uses `FilterStrip` (that component is for filter chips on browse pages, not for navigation exits). Each link is a standalone link with class `tap` (§10), not a chip and not a button.
- **Data:** only the total count is live; link targets are the §2.2 hrefs.

### 1.9 Section 8 — Workshops closing step (`id="find-a-workshop"`)

Full render rule in §9 of this spec. Component: **NEW** `WorkshopHook`, conditionally rendered; when rendered it is a plain `<section>` with an `<h2>`, one `<p>`, and one link — no figure slot (Nadia: the hook must read complete as heading + sentence + link alone). It is the last element before `SiteFooter`; nothing follows it on the page.

### 1.10 Illustration slots — the shared mechanic (Elena's art, Mina's frame)

All fifteen of Nadia's slots (hero, contrast, 6 role spots, proportions, 5 build stages, recipe, 2 set portraits) use one **NEW** component, `GuideFigure`:

- **Why NEW and not EXISTING `ThemeArt`:** `ThemeArt` (`app/src/components/ThemeArt.tsx`) renders decorative art with `alt=""` from a fixed `ART` registry. Teaching images on this page are content — Nadia §6 requires alt text describing form and job — so they cannot ride a component that hard-codes empty alt. `GuideFigure` mirrors `ThemeArt`'s mechanics (own-CDN URL via **EXISTING** `imageUrl()` from `app/src/lib/images.ts`, explicit `width`/`height` attributes reserving the box so there is no layout shift, `loading="lazy"` + `decoding="async"` except the hero, which is `priority` / eager + `fetchPriority="high"` as the page's LCP candidate) but **requires** an `alt` prop and renders a `<figure>` (with an optional `<figcaption>` only where a section spec below calls for one).
- **Handling rule inherited:** illustrations are never cropped or stretched — `object-fit: contain` on the paper ground inside a fixed-aspect frame, the **EXISTING** `.crop-card-image` / `.art-frame` discipline. The crop-illustration standard aspect is 1:2 (1120×2240); Elena's slots for this page (group portraits, five-stage sequence, piles) are not all 1:2 subjects, so `GuideFigure` takes the aspect from the asset's real `width`/`height` attributes per slot — the frame reserves whatever aspect the delivered asset declares, and the build ships no placeholder-aspect boxes. If a slot's art has not landed, the figure renders nothing (no grey box, no placeholder image) and the section must still read complete — the page structures without art but does not launch with placeholder art in the teaching slots (Nadia §8, item 5; launch gating is the lead's, the no-placeholder-box rule is the mechanic).
- **Never hotlinked:** every slot's file is self-hosted and served through `imageUrl()` like all existing art.

---

## 2. Role linking behaviour — the contract every surface follows

### 2.1 Slugs, order, and the shared constant

**Nadia's proposed filter values are CONFIRMED:** `focal`, `spike`, `supporting`, `filler`, `foliage`, `airy-trailing`.

- They match the filter draft's one concrete example (`?role=focal`, CROPS-FILTER-UX-DRAFT §2) and the codebase's param-value style: short, lowercase, hyphenated, never the display label (`season=cool` for "Cool Season Hardy Annuals", `method=direct` / `method=trays` in `app/src/lib/browse.ts`). The display label "Airy & trailing" never appears in a URL — the ampersand form would be `airy-%26-trailing` and is forbidden; the slug is `airy-trailing`.
- **NEW shared module** `app/src/lib/floral-roles.ts` is the single source of truth, imported by this page, the homepage cards, and the `/crop` filter build: an ordered array of `{ slug, label, anchor, definitionKey }` in filter order, plus `roleFilterHref(slug)` returning `` `/crop?role=${slug}` `` and `countPrimaryRoles(crops)` (see below). No surface retypes the order or the slugs.
- **Data contract required from the catalog/API pass (blocking, §11 B1):** each crop record reaching this page needs its primary role and optional secondary role as slugs from the set above. Proposed shape, extending **EXISTING** `ApiCrop` in `app/src/data/types.ts`: `rolePrimary: RoleSlug` and `roleSecondary: RoleSlug | null`, populated from Willa's 124-crop mapping (FLORAL-ROLE-RESEARCH §4). Until that field exists end-to-end (D1 → API → `ApiCrop` → `loadCropIndexData`), this page cannot render counts or be sure its example crops are what the filter will show, and must not ship (Willa's rule, Nadia §8.1).

### 2.2 The browse exit link (`RoleBrowseLink`)

- **Href construction (exact):** `/crop?role=focal`, `/crop?role=spike`, `/crop?role=supporting`, `/crop?role=filler`, `/crop?role=foliage`, `/crop?role=airy-trailing`. Bare path + one query param, nothing else — no `sort` param (the filtered view opens in Common mode, the index's default; a reader's Common/Latin preference is not this page's to carry), no trailing slash, no fragment.
- **Link text (exact shape):** "Browse the {count} {label} crops →" rendered from live data, e.g. "Browse the 7 focal crops →". Count and total mechanics:
  - Counts are **primary-role counts only**, computed in `+data` by `countPrimaryRoles()` over the full crop list from `loadCropIndexData` — at today's catalog: Focal 7 · Spike 19 · Supporting 38 · Filler 30 · Foliage 13 · Airy & trailing 17, summing to the live total (124 today). The numbers in this spec are the expected values for verification, **never** values to hard-code; the component renders whatever `+data` computed, and a unit test asserts the six counts sum to the payload total.
  - Grammar via **EXISTING** `plural()` (`plural(count, "crop")`) so "1 crop" can never render as "1 crops" (the PR #102 F1 lesson).
  - **Count ≠ result count, by design:** the filtered view also matches secondary-role crops (Willa §3, filter draft §1), so `/crop?role=focal` will list more crops than the "7" in the link text. That is expected, not a bug — the §2.5 block teaches it before the reader can be confused by it, and the filter build owns the filtered view's own count line. This page never "fixes" the mismatch by counting secondaries.
- **Element mechanics:** a plain `<a href>` with class `tap` (min 44×44px), rendered in the SSR HTML. No `data-vike="false"` — Vike's client router intercepts it as a normal cross-page navigation (new page, scroll to top of `/crop`, focus to `#main` via `RouteAnnouncer` — the correct behaviour for arriving on a browse page). No JS is required for the link to work; with JS off it is a full page load to the same URL, which the filter build must server-render correctly (filter draft §2, no-JS floor).

### 2.3 Role anchors and deep-link arrival

- Anchor ids (on each role `<section>`): `role-focal`, `role-spike`, `role-supporting`, `role-filler`, `role-foliage`, `role-airy-trailing` — exactly Nadia's table. Section ids: `six-jobs`, `how-much`, `build-order`, `first-bouquet`, `pick-one-of-each`, `browse-by-role`, `find-a-workshop`.
- Arrival mechanics: ids are in the prerendered HTML, so a fresh load of `/floral-design-basics#role-spike` lands on the subsection by native fragment scrolling — no JS scroll handler is written for this. The shell's existing `scroll-padding-top: 1rem` is the only offset needed (the site header is not fixed; the fixed element is the bottom TabBar, covered by the existing `scroll-padding-bottom`). Same-page anchor taps (contents list, §1's in-text link) behave the same way.
- Focus: fragment navigation does not move keyboard focus in every browser. The crop index solves the equivalent problem by putting `tabIndex={-1}` on its letter headings (`CropIndex.tsx`). Apply the same pattern: each role `<h3>` and each section `<h2>` that is a link target carries `tabIndex={-1}`, so the heading is a valid focus/scroll target without entering the tab order. No `autofocus`, no scripted `focus()` calls — v1 relies on native fragment behaviour plus this pattern, and Quinn's gate verifies keyboard/SR arrival (§10).

### 2.4 Example-crop thumbnail behaviour (`RoleExampleCrop`)

- **Content:** crop common name (via **EXISTING** `proseCommonName()`), linked to its crop page, plus its catalog thumbnail. Verified slug table (checked against the catalog's 124 plants — every slug below exists exactly as written):

  | Role | Example | Crop-page href |
  |---|---|---|
  | Focal | Dahlia | `/crop/dahlia` |
  | Spike | Snapdragon | `/crop/snapdragon` |
  | Supporting | Zinnia | `/crop/zinnia` |
  | Filler | Feverfew | `/crop/feverfew` |
  | Foliage | Bupleurum | `/crop/bupleurum` |
  | Airy & trailing | Nigella | `/crop/nigella` |

- **Thumbnail:** **EXISTING** `CropCardImage` (`media` + `commonName` props) reused unchanged — first media row, 480-wide CDN transformation, 1:2 frame, `object-fit: contain` on paper, lazy. Its two inherited behaviours are specified, not accidental: (a) it renders **nothing** when the crop has no media — the example row then shows the linked name alone and the layout must not depend on the thumbnail's presence (no fixed-height row that collapses); (b) its alt is `"{Common name} — illustration"` — acceptable for the thumbnail because the adjacent linked name carries the identification; the *teaching* alt obligation falls on the separate role-spot `GuideFigure`, not on this thumbnail.
- **The thumbnail is not a link.** Only the name links (Nadia part 4: "name links to its crop page"). Do **not** use the crop index's stretched-link pattern (`.crop-card-link::after` covering the card) here: the subsection contains a second, different destination (the browse exit), and a stretched link would swallow it. Name link and exit link are two separate, individually focusable `tap` targets.
- **Data:** the example crop record is resolved in `+data` by slug lookup in the loaded crop list (for `media` + display name). A build-time/unit assertion checks all six example slugs (and every starter/recipe slug in §§3/6) exist in the catalog fixture — a renamed crop fails the test, not the reader.

### 2.5 Dual-role "also serves" block (`DualRoleNote`)

- **Placement/mechanics:** a distinct block after the sixth `RoleSubsection`, inside `#six-jobs`: `<h3>` "Some flowers do two jobs", two/three lines of copy (static), then its link row. It is not a seventh role subsection and gets no anchor of its own.
- **Links (exact, worked example = celosia, per Nadia/Willa):** crop page `/crop/celosia`; primary-role filter `/crop?role=spike`; secondary-role filter `/crop?role=focal`. Each is a separate `tap` link in one wrapping row. (Slug verified: `celosia` exists.)
- **What it must mechanically demonstrate:** one crop, one primary label/count, appearance under both filters — the copy's job; the mechanic is simply that both filter hrefs are present and follow §2.2 construction. No combined href, no special param for "also serves".
- Per-role subsections do **not** carry individual "also serves" lines in v1 (Nadia specifies the single closing block; zinnia's dual nature is taught there and in Willa's mapping, not repeated inside the Supporting subsection).

---

## 3. Recipe presentation mechanics (Nadia §5 → this page's Section 5)

- **Structure:** `<ul>` of six `RecipeIngredientRow`s **in build order** (foliage → spike → focal → supporting → filler → airy), followed by the total line, the vase-life line, and the `GuideFigure` slot `recipe`. Ingredient order is build order, not role-filter order — the two orders differ only in that they are the same six roles sequenced by §4's build steps; the row order here follows the build steps so §4 and §5 agree on the page.
- **Row layout:** phone: one row per ingredient, wrapping to two lines — line shape: stem count + crop link, then role link. `≥768px`: single-line rows (count · crop · role) in a ruled list (the **EXISTING** `.recent-list` row pattern on the homepage is the mechanical model: full-width rows, hairline dividers, wrap allowed — no table; a `<table>` at 320px would force either horizontal scroll or crushed columns, and the data is a list, not a matrix).
- **Row content and dual links (exact):** stem count (static recipe copy) · crop name as a link to its crop page · role label as a link to its role filter. Both links are separate `tap` targets in every row:

  | Stems (static) | Crop link | Role link |
  |---|---|---|
  | 5 | Bupleurum → `/crop/bupleurum` | Foliage → `/crop?role=foliage` |
  | 5 | Snapdragon → `/crop/snapdragon` | Spike → `/crop?role=spike` |
  | 3 | Dahlia → `/crop/dahlia` | Focal → `/crop?role=focal` |
  | 5 | Zinnia → `/crop/zinnia` | Supporting → `/crop?role=supporting` |
  | 3–5 | Feverfew → `/crop/feverfew` | Filler → `/crop?role=filler` |
  | 3 | Nigella → `/crop/nigella` | Airy & trailing → `/crop?role=airy-trailing` |

  The "(or basil)" / "(or statice)" / "(or corn cockle)" alternates in Nadia's table are copy-level alternatives inside the crop-name text — mechanics: if Wren keeps an alternate, it links too (`/crop/basil`, `/crop/statice`, `/crop/corn-cockle` — all three slugs verified), as a second crop link in the same row; the role link stays singular. No alternate gets its own row.
- **Dahlia tip attachment:** the "cut dahlias fully open" tip is a note **inside the Dahlia row** (a second line within that `<li>`, after its links), not a footnote, not a page-level aside — it must survive if a reader reads only that row, and it must not become a seventh row. Same attachment rule for any one-line tip: it lives in its ingredient's row.
- **Stem counts and total:** counts are recipe constants (static copy, Wren's) — the only numbers on the page that are *not* live catalog data, and the spec marks them so the build does not wire them to the API. The total line "≈ 24–26 stems" is static copy consistent with the row counts (5+5+3+5+[3–5]+3); if a row count changes in copy review, the total is copy-edited with it — there is no computed sum.
- **Vase-life line:** one static line under the list (Willa §6B substance), no links.

---

## 4. Build-order presentation mechanics (Nadia §4 → this page's Section 4)

- **Semantics:** a real `<ol>` (`BuildOrderSteps`) — assistive tech announces "list, 5 items" and the position of each step; the numbering is the native list numbering, **not** typed numerals in copy and not CSS-only counters as the sole carrier. Visual numerals may be styled (the **EXISTING** `.home-step-num` pattern from the homepage walkthrough is the precedent for a displayed step numeral) but the `<ol>`/`<li>` structure is what carries the order if CSS fails.
- **Per-step content:** step lead (role name + action, e.g. "Foliage first") as a `<strong>` lead-in inside the `<li>` — **not** a heading (see heading outline, §10: steps do not enter the outline) — one line of *why* (static copy), the step's role link(s), and one `GuideFigure` slot.
- **Step links (exact):** step 1 → `/crop?role=foliage`; step 2 → `/crop?role=spike`; step 3 → `/crop?role=focal`; step 4 → **two** links, `/crop?role=supporting` and `/crop?role=filler`; step 5 → `/crop?role=airy-trailing`. Links sit at the end of the step's text block, each a separate `tap` target. No crop links in this section (Nadia).
- **Arrangement:** phone: steps stack vertically; within each step, figure above text (figure first in visual order, matching the "watch the skeleton emerge" reading; DOM order is lead → why → figure → link, and the visual figure-first placement is a grid-placement detail for Elena's pass — mechanics require only that all five steps keep one consistent internal arrangement). `≥768px`: steps still stack vertically (a horizontal 5-across strip would shrink the stage images below teaching size and fight the list semantics); within each step, figure and text sit side-by-side (figure column ≈ 2/5, text column ≈ 3/5). Alternating figure side per step is permitted visually but not required; DOM order never alternates.
- **Sequence integrity:** the five stage images are one continuous arrangement (Nadia) — mechanically, the five slots are five distinct assets (`build-1`…`build-5`) delivered as a set; `GuideFigure` treats them identically, and the build must not substitute the recipe or hero asset into any stage slot.

---

## 5. Proportions section mechanics (Nadia §3 → this page's Section 3)

- **The filter is specified here as single-role** (per Nadia's floral-page spec: "the filter is single-role by settled decision; this page must not invent a combined URL the filter doesn't support") — **but see the conflict flagged in §11, item C1: the filter draft specifies multi-select. This section is written to Nadia's floral-page instruction and to the task brief; if the lead rules for the filter draft's multi-select, this section's link mechanics — and only these — must be revisited.** Under the single-role rule as specified:
- **Three bands, five links, all separate:**
  - Band 1 ("about half — foliage and filler"): **two** links side by side in the band's link row — "Foliage →" `/crop?role=foliage` and "Filler →" `/crop?role=filler`.
  - Band 2 ("about a third — supporting"): one link — `/crop?role=supporting`.
  - Band 3 ("the rest — stars, spires, airy finish"): **three** links in the band's link row — `/crop?role=focal`, `/crop?role=spike`, `/crop?role=airy-trailing`.
- **No combined URL exists anywhere in this section:** no `?role=foliage,filler`, no `?role=foliage&role=filler`, no multi-value encoding is invented by this page. Each link is an independent `tap` target in a wrapping flex row (`.home-notice-links` pattern), so at 320px Band 3's three links wrap to two lines rather than compressing.
- Band labels and the hand-translation line ("for every focal stem, roughly two supporting…") are static copy. No counts render in this section (counts are §2's mechanic; repeating them here would create a second count surface to keep consistent).

---

## 6. Starter-set mechanics (Nadia §6 → this page's Section 6)

- **Structure:** `StarterSets` renders two `StarterSet` blocks. Each block: `<h3>` ("Spring set" / "Summer set" — H3 under the section H2, §10), one `GuideFigure` set-portrait slot, and a `<ul>` of six rows in filter order. Row shape (exact): crop name linked to its crop page · role label linked to its role filter — the same dual-link row mechanic as the recipe (§3), minus stem counts.
- **The twelve rows (all slugs verified against the catalog):**

  | Spring set | Crop href | Role href |
  |---|---|---|
  | Ranunculus (focal) | `/crop/ranunculus` | `/crop?role=focal` |
  | Larkspur (spike) | `/crop/larkspur` | `/crop?role=spike` |
  | Sweet William (supporting) | `/crop/sweet-william` | `/crop?role=supporting` |
  | Bupleurum (foliage) | `/crop/bupleurum` | `/crop?role=foliage` |
  | Feverfew (filler) | `/crop/feverfew` | `/crop?role=filler` |
  | Nigella (airy & trailing) | `/crop/nigella` | `/crop?role=airy-trailing` |

  | Summer set | Crop href | Role href |
  |---|---|---|
  | Dahlia (focal) | `/crop/dahlia` | `/crop?role=focal` |
  | Snapdragon (spike) | `/crop/snapdragon` | `/crop?role=spike` |
  | Zinnia (supporting) | `/crop/zinnia` | `/crop?role=supporting` |
  | Basil (foliage) | `/crop/basil` | `/crop?role=foliage` |
  | Statice (filler) | `/crop/statice` | `/crop?role=filler` |
  | Trailing amaranth (airy & trailing) | `/crop/amaranth` | `/crop?role=airy-trailing` |

  - **Trailing amaranth has no crop slug of its own** — the catalog's crop is `amaranth` (slug verified). The row's display name may read "Trailing amaranth" (copy, naming the form and the set's spiller, per Nadia), but its href is `/crop/amaranth`. Flagged here so the build does not invent `/crop/trailing-amaranth` (which would 404).
  - Per set: 6 crop links + 6 role links = 12 links; 24 across the section, as Nadia counts them. **No set-level link** is rendered — there is no "view this set" URL in the directory and none is invented (no `?set=` param, no anchor trick).
- **Layout:** phone: set blocks stack; within a block, portrait above the row list. `≥768px`: within a block, portrait and list side-by-side. `≥1024px`: the two set blocks sit side-by-side in a two-column grid (each block internally single-column again: portrait above its list) — the sets are parallel objects, so a two-across comparison at desktop is honest; below `1024px` they never sit side-by-side.
- **Captions:** crop identification is carried by the linked row text (real text), never by text baked into the portrait artwork (Nadia). `GuideFigure` for the portraits therefore needs no `<figcaption>` — the adjacent list is the caption.
- **Season honesty:** no filter, badge, or param on this page claims bloom-season browsing; the sets are static teaching copy (Nadia's caution to Wren is a copy rule; the mechanic is that nothing in the markup encodes a season filter).

---

## 7. Contents / anchor behaviour

- **Component:** **NEW** `ContentsNav` — a `<nav aria-label="On this page">` in Section 0 only, listing anchor links in reading order: `#six-jobs`, `#how-much`, `#build-order`, `#first-bouquet`, `#pick-one-of-each`, `#browse-by-role`, and `#find-a-workshop` **only when the workshops hook renders** (§9 — the contents list is generated from the same render condition, so it can never link to an absent anchor).
- **Sticky or not: NOT sticky, at any width.** Rationale (mechanics, not taste): (1) the page already has one fixed element — the phone TabBar — and a second persistent bar would consume the small screen the lesson is read on and create a focus-obscuring surface (WCAG 2.2 §2.4.11 is why the shell carries its scroll-padding); (2) the site's one sticky pattern, the crop index's `.az-sticky` bar, exists because that bar is the *navigation spine of a 124-item list* — this page's contents is a re-finding aid for a 5–7 minute read, a different job; (3) a returning reader who wants the recipe re-enters via the same contents list at the top or via a shared `#first-bouquet` link. If post-launch evidence demands a persistent contents rail at desktop, that is a new mechanics decision, not a variant of this one.
- **Link mechanics:** each contents item is a `tap` link (≥44px tall row); the list wraps (it is a vertical list on phone; at `≥768px` it may render as a two-column list inside the Section-0 grid — order in DOM stays reading order). Same-page fragment behaviour per §2.3.
- **Scroll restoration on Back (Nadia's requirement — specified and made verifiable):**
  - All exits from this page are plain `<a href>` navigations (§2.2). In the installed PWA and in a browser tab alike, leaving for `/crop?role=…` pushes a history entry whose URL is `/floral-design-basics` **with the reader's scroll position held by the browser's scroll-restoration for that entry**; pressing Back pops to it and the browser/Vike client router restores the recorded scroll position. This page writes **no** scroll code: no `scrollTo` on mount, no position saving in `sessionStorage`, no custom popstate handler. (Contrast, deliberately not copied: `CropIndex`'s own popstate handler exists to restore its *sort mode* and calls `window.scrollTo(0, 0)` — that handler is scoped to `/crop` and must not be generalised to this page.)
  - **One shell behaviour must be verified, because it could defeat restoration:** **EXISTING** `RouteAnnouncer` moves focus to `#main` on every client-side navigation (its `useEffect` on `urlOriginal`). Focusing the top-of-page `<main>` element can pull the viewport to the top in some browsers after a pop navigation. Verification step for the build/gate (Quinn, real flow, per Nadia §7): in the **installed PWA** (not only a desktop tab) — scroll to the recipe, tap the Dahlia crop link, press Back, and confirm the viewport returns to the recipe *and* focus handling does not visibly re-scroll to the top; repeat via a role-filter link to `/crop?role=focal`. If `RouteAnnouncer`'s focus move defeats restoration, the fix belongs to the shell component (e.g. not re-focusing on pop navigations), **not** to this page — flagged here (§11, item C4) so it is tested rather than discovered by readers. The service worker (`app/src/sw/sw.ts`) precaches the shell and claims clients immediately; it does not intercept history or scroll, so the PWA case differs from the tab case only through the announcer/focus path and through bfcache availability — both covered by testing the installed case directly.
  - Hard-load case: if the reader returns via a fresh navigation (not Back) — e.g. the footer's or header's links — landing at the top is correct and expected; restoration is owed only to the Back path.
- **Deep-link arrival at role anchors:** §2.3. Additionally, an arrival at `/floral-design-basics#find-a-workshop` while the hook is unrendered lands at the page top (no such id) — acceptable and another reason the hook's anchor is never linked or shared until §9's flag flips.

---

## 8. Homepage Start Here mechanics — condensed roles chapter (Nadia §4)

Placement: inside the **EXISTING** homepage Start Here section (`<section className="home-how">` in `app/pages/index/+Page.tsx`, PR #102), after the existing 3-step `<ol className="home-how-grid">` and before/without disturbing the two feature cards. Step 1's own link stays `/crop` (Nadia's recommendation, recorded; repointing it is not part of this build).

- **Chapter structure:** one short paragraph (static copy) + **NEW** `HomeRoleCards` rendering six mini role cards + one closing line with the lesson link. The chapter is a block inside Start Here, not a new homepage `<section>` — it inherits Start Here's H2; the chapter itself gets no heading level of its own beyond, at most, an `<h3>` lead-in if Wren's copy needs one (mechanics: do not introduce a second H2 inside `.home-how`).
- **Card component reuse:** each mini card is an `<li className="card">` in a `<ul>` grid — the **EXISTING** card family and the **EXISTING** `.home-feature-grid` grid mechanic (1 column phone → 2 columns at `≥768px`) extended by a **NEW** class `.home-role-grid` with steps `repeat(2, …)` at `≥640px` and `repeat(3, …)` at `≥768px` (mirroring `.crop-grid`'s 2→3 progression and `.packet-grid`'s steps — six small cards in a 2-across feature grid would run excessively long on desktop; the 3-across step at `≥768px` matches the walkthrough grid directly above it). No new card *component* is created in React: the homepage is a single `+Page.tsx` composition, and the mini cards are markup in that file using existing classes, exactly as the feature cards are.
- **Card content (exactly three elements, per Nadia):** role name (as the card's lead text — a `<strong>`/`<h3>`-equivalent lead; mechanics: plain lead text, not a heading, to keep the homepage outline unchanged) · one-line definition (static copy) · example crop name linked to its crop page (same six examples and hrefs as §2.4). Plus the card's role link:
- **Card links (two per card, both required):** (1) the role exit — link text naming the role, href per §2.2 (`/crop?role=focal` etc.); (2) the example crop name → `/crop/<slug>`. Both are separate `tap` targets (`.home-section-link tap` is the existing class pattern for card links here). **No stretched-link card, no whole-card click target** — two destinations per card forbids it (same rule as §2.4). **No counts on homepage cards** (Nadia's condensed form carries name + definition + example only; counts live on the lesson page and in the filter — this also keeps the homepage's `+data` payload unchanged: the chapter needs no new data).
- **Closing line (the door):** one line after the grid — "Learn how to put them together — the basics of floral design →" as a `.home-section-link tap` link to **`/floral-design-basics`** (no anchor; the lesson starts at its head). This link, the six role exits, and the filter must land together (Nadia §8.4 sequencing): the homepage chapter must not ship before the filter or the page exists.
- **Data:** static copy + verified slugs only (§2.4 table). The homepage `+data` (`resolveHomeBrowse`) is untouched.

---

## 9. Workshops closing step — render rule (Nadia §3, Section 8)

- **Mechanism: a config flag — chosen over the two alternatives, with reasons:**
  - **Chosen: a single boolean constant in EXISTING `app/src/site.ts`** (the site-constants module — `SITE_URL`, `PAGE_SIZE`, etc. already live there): **NEW** export `WORKSHOPS_PAGE_LIVE = false` and, alongside it, `WORKSHOPS_PATH: string | null = null` (set to the listing page's route when that pass sets it — this spec does not invent the route; Nadia records it as still owed by the workshops commission).
  - *Not a route-existence check:* the SPA has no runtime route registry a page component can query — routes are Vike file-system route folders resolved at build/request time; a component "checking" for the workshops route would mean importing a build manifest or probing a URL at runtime, both foreign to this codebase and both able to disagree with the deployed reality.
  - *Not build-time inclusion alone:* conditionally including the section at build time with no named switch scatters the decision into the build config where no reviewer will find it; the flag keeps the decision in one greppable line of source, reviewable in the same PR that lands the workshops page.
- **Render rule (exact):** `FloralBasicsPage` renders `<WorkshopHook />` **iff** `WORKSHOPS_PAGE_LIVE === true` **and** `WORKSHOPS_PATH` is a non-null string; `WorkshopHook` itself returns `null` otherwise (defence in depth — the component, not only its call site, enforces the rule). While unrendered: no section element, no `#find-a-workshop` id anywhere in the document, no contents-list entry (§7 generates the contents from the same condition), no placeholder link, no commented-out markup in the shipped HTML. The page ends at Section 7 and is complete.
- **Flip procedure (one PR, three checks):** the workshops-listing PR (or its immediate follow-up) sets `WORKSHOPS_PATH`, flips the flag, and the gate verifies: (1) the hook renders as the page's last element before the footer; (2) its single link's href equals the live listing route (a click-through lands on the listing, not a 404); (3) the contents list now includes `#find-a-workshop` as its last entry. Nothing above Section 7 changes in that PR — the append-only property Nadia requires is guaranteed by the hook being a sibling rendered after `BrowseByRoleRow`, with no shared state.
- **Anchor:** when rendered, the section carries `id="find-a-workshop"` and its `<h2>` carries `tabIndex={-1}` (§2.3 pattern), so homepage/footer deep links to the closing step work from the day the flag flips.

---

## 10. Responsive summary and structural floors

**Breakpoints are the codebase's: `640px`, `768px`, `1024px`. Phone-first throughout: every component is specified single-column first; wider layouts are enhancements that never change DOM order, link sets, or content.**

| Concern | Phone (<640px) | Small tablet (640–767px) | Tablet (≥768px) | Desktop (≥1024px) |
|---|---|---|---|---|
| Page measure | Full `.shell-main` width (72rem cap is inert), 1rem padding | Same | Prose sections cap at 48rem; grids use full width | Same as tablet; shell caps at 72rem |
| Section 0 | Hero below standfirst; contents list 1 column | Contents may go 2 columns | Standfirst/contents left, hero right | Same as tablet |
| Role subsections (§2) | Single column, five parts in order | Single column | Text/slot side-by-side per subsection; subsections still stack | Same, wider slot column |
| Proportions (§3) | Bands stack; links wrap under text | Bands stack | Band text/links side-by-side | Same |
| Build order (§4) | Steps stack; figure above text | Steps stack | Figure/text side-by-side per step; steps still stack | Same |
| Recipe (§3) | Rows wrap to 2 lines | Rows mostly 1 line | Single-line ruled rows | Same |
| Starter sets (§6) | Sets stack; portrait above list | Sets stack | Portrait/list side-by-side per set | Two sets side-by-side; each internally stacked |
| Exit row (§7) | Wraps to multiple lines | Wraps | Wraps or one line | One line expected, wrapping still allowed |
| Homepage role cards (§8) | 1 column | 2 columns | 3 columns | 3 columns |

**Structural floors (all widths, all components):**

- **Targets:** every link that stands alone as an action/exit carries class `tap` (min-height/min-width 44px, the codebase's Ada floor — `.tap` in `templates.css`, `.home-section-link` already pairs with it on the homepage). In-text prose links inside a paragraph (e.g. §1's `#six-jobs` link, recipe alternates) follow the **EXISTING** `.prose-plain a` rule (underlined, identified by underline not colour alone) and are exempt from the 44px box only where they are genuinely inline in a sentence — every *row* link (recipe roles, starter rows, band links, exit links) is a `tap` target.
- **320px:** no horizontal scroll anywhere. Grids use the codebase's `minmax(0, 1fr)` track pattern (`.crop-grid` precedent — tracks yield below content minimums so enlarged text can never force the page sideways); flex rows wrap; long words (e.g. "Bupleurum", Latin names) may wrap — no `nowrap` on any link row on this page.
- **200% text:** layout is rem-based throughout the codebase; at 200% the side-by-side arrangements must collapse gracefully — side-by-side is a `min-width` grid enhancement, and content that no longer fits reflows because tracks are `minmax(0,1fr)`/flexible fractions, never fixed pixel columns. Verification at 200% is a gate item (Nadia §7), not an assumption.
- **Heading outline (component structure, exact):** one `<h1>` (Section 0) → `<h2>` per section in reading order (Section 1 idea; `#six-jobs`; `#how-much`; `#build-order`; `#first-bouquet`; `#pick-one-of-each`; `#browse-by-role`; `#find-a-workshop` when rendered) → `<h3>` only in two places: the six role names under `#six-jobs` (in filter order), the `DualRoleNote` heading after them, and "Spring set"/"Summer set" under `#pick-one-of-each`. Build steps, recipe rows, proportion bands, and contents items carry **no** headings. No level is skipped; no heading text is duplicated.
- **Colour independence:** role identity is always name + definition in text (Nadia §6); no component in this spec uses colour, icon, or position alone to distinguish roles. Any iconography is Elena's pass and must remain decorative/redundant.
- **Alt text:** `GuideFigure` alts describe form and job (Nadia's example pattern: "a tall spire of snapdragon blooms — the spike's outline shape"); `CropCardImage` thumbs keep their existing `"{name} — illustration"` alt (§2.4); no teaching image ships with `alt=""`.
- **Focus:** `:focus-visible` is the shell's existing 3px focus ring (`--sys-color-focus`); nothing on this page suppresses it, and no sticky/fixed element on this page can cover a focused target (there is no sticky element on this page — §7).
- **Motion:** no animation is specified by any mechanic on this page; anchor jumps use native behaviour, which the shell's existing `prefers-reduced-motion` handling already governs elsewhere — no smooth-scroll is added.

---

## 11. Conflicts, confirmations, and blockers

### Confirmed against the codebase (no conflict)

- **V1 — Canonical index route is `/crop`** (singular), crop detail `/crop/<slug>`, variety index `/variety`. Resolved from `app/` route files, nav, footer, sitemap, and redirects (§0). Nadia's `/crops` spelling and Willa's `/crops` spelling are both superseded by the code.
- **V2 — Filter-value slugs:** Nadia's proposed `focal / spike / supporting / filler / foliage / airy-trailing` are confirmed as the set to build to (§2.1) — consistent with the filter draft's `?role=focal` example and the codebase's param-value style. No competing slug set exists in code (there is no role code yet).
- **V3 — Counts:** primary-only counting, six counts summing to the catalog total, dual-role crops matched under both filters — Nadia (floral page), Willa §3, and the filter draft §1 all agree. Expected values at today's catalog: 7 / 19 / 38 / 30 / 13 / 17 = 124.
- **V4 — Every named crop slug verified** against the catalog except as flagged in §6 (trailing amaranth → `amaranth`). Dahlia, snapdragon, zinnia, feverfew, bupleurum, nigella, celosia, ranunculus, larkspur, sweet-william, basil, statice, corn-cockle all exist exactly as Nadia wrote them.
- **V5 — Homepage facts:** Start Here exists as Nadia describes (PR #102, `app/pages/index/+Page.tsx`): Step 1 defines focal + filler only and links to `/crop` (unfiltered). The condensed chapter mechanics in §8 slot into that real structure without moving it.
- **V6 — Crop index facts:** `/crop` today carries exactly the A–Z bar + Common/Latin pills and no filters (`CropIndex.tsx`, `cropIndexSort.ts`); its in-place mode-switch, scrollspy, and no-JS-floor patterns are the precedents cited throughout.

### Conflicts — flagged, not silently redesigned

- **C1 — Single-role vs multi-select role filter (the material conflict).** Nadia's floral-page spec states the filter "is single-role by settled decision" and builds §3's proportions mechanics on it (separate links, no combined URL); the task brief for this pass repeats that. Nadia's own filter draft (CROPS-FILTER-UX-DRAFT §2) states the opposite: "**Multi-select everywhere**… The one exception is none — even Season's two values OR cleanly," with Role as a group like any other, and Willa §5's earlier note ("One role at a time is the beginner-honest default") sides with the floral-page spec. **This mechanics pass follows the floral-page spec + brief (§5 as written)** because that is the instruction for this page — but the two Nadia documents cannot both be built. **What the lead must rule before the filter build:** if multi-select wins, (a) a combined proportions URL becomes *possible* and §5's five-link mechanic should be re-decided by Nadia (the bands could link to a two-role view — or deliberately still not); (b) the multi-value URL encoding must be fixed (the filter draft does not specify it — comma-joined `?role=focal,foliage` vs repeated params — and this page's §2.2 single-value hrefs remain valid under either encoding, so **nothing else in this spec changes**); (c) homepage cards and role exits are unaffected (they link one role each under both rulings).
- **C2 — Filter draft's description of today's `/crop` page order is stale.** The draft (§2) describes "masthead → A–Z bar (sticky) → Common/Latin toggle → letter sections." The production `CropIndex` order is Breadcrumbs → H1 → count line → selector row (label + pills) → Latin note → sticky-contained A–Z bar + letter groups. This page's mechanics do not depend on the order, but the filter build must place the role group against the real order (and against the draft's own requirement that the filter block sit above the bar's sticky range with applied tags repeating in a slim sticky strip under the bar — a strip `CropIndex` does not have today). Flagged so the filter build does not design against the draft's sketch.
- **C3 — The teaching link and per-role definition link on `/crop` are specified by Nadia's floral page (§2.2, entry point 2) but appear nowhere in the filter draft.** The draft specifies groups, tags, counts, and empty states — no "New to this? Learn the six jobs →" link beside the filter, and no one-line role definition in the filtered view to hang a link on. Nadia marks the teaching link "required at launch." **Status: unconfirmed by the filter draft — the filter build must explicitly include both, or the lead must waive them; this page's spec assumes they ship with the filter and adds nothing to compensate if they don't.**
- **C4 — `RouteAnnouncer` focus-on-navigation vs Back scroll restoration.** §7 specifies the test and assigns any fix to the shell. Until Quinn runs the installed-PWA Back test, Nadia's "same scroll position" requirement is **specified but unverified** — it is the one mechanic in this pass that rests on an untested shell behaviour rather than on code I could read.
- **C5 — Nadia's contents list includes `#find-a-workshop` unconditionally; §9's render rule forbids a dead anchor.** Resolved mechanically in §7 (contents generated from the same flag), which *changes* Nadia's list until the flag flips. Flagged as a deliberate, necessary deviation from the letter of her §0/§3 text in service of her own no-dead-promises rule.

### Blocked — what this page still waits on

- **B1 — Role data does not exist in the data layer.** `ApiCrop` has no role fields; there is no role column surfaced through the API, and `loadCropIndexData` cannot return what the API does not send. Willa's mapping (124 crops, primary + secondary) must land as data (D1 → API → `ApiCrop` per §2.1's contract) before counts, filter, homepage cards, or this page can ship. This is the same blocker as Nadia §8.3, restated in build terms.
- **B2 — The `/crop` role filter itself.** Every exit on this page targets `/crop?role=…`, which today is an *ignored* param (`+data` for `/crop` parses only `sort`; an unknown `role` value renders the unfiltered index — the link would not 404, it would silently show all 124 crops, which is worse than an error because it looks like it worked). Willa's rule binds: this page must not ship ahead of the filter. The filter build also owns: the filtered view's count line, dual-role labelling inside the view (primary role shown), the C3 teaching links, and the C1 ruling's implementation.
- **B3 — Workshops listing route + ship date** (owned by the workshops commission). §9's flag mechanism is complete without it; `WORKSHOPS_PATH` stays `null` until that pass lands.
- **B4 — Elena's fifteen slots.** The page structures without art (§1.10) but the launch decision on placeholder-free teaching slots is the lead's per Nadia §8.5; mechanics impose only the no-placeholder-box rule.
- **Not blocked:** the CROPS-FILTER-UX-DRAFT itself. Nadia §8.1 was written when it had not landed; it is now in `hidden_files/` and was read for this pass. Items C1–C3 above are what remains genuinely open from it — the draft's existence is no longer a blocker, its disagreements with the floral-page spec are.

---

*— Mina, UI mechanics. Next seat: Elena (visual design pass) on this mechanics spec + Nadia's structure; the build team works from §§0–10, the lead rules on §11 C1 before the filter build starts.*

---

# PART 3 — VISUAL DESIGN + ILLUSTRATION PLAN (Elena)

# Visual Design Pass + Illustration Plan — "Basics of Floral Design" Page, Seed Directory (seeds.hues.flowers)

**Seat:** Elena, art direction & illustration specialist
**Date:** 2026-12-03
**Status:** DESIGN ONLY. This pass plans the visual layer and the paintings. No image has been painted or generated. Nothing in the repo was modified.
**Inputs read in full:** Nadia's UX pass (`/tmp/nadia-ux-floral-page.md`, structure settled — not re-decided here); Mina's UI mechanics pass (`/tmp/mina-mechanics-floral-page.md`, components/breakpoints/heading outline settled — not re-decided here); Willa's `FLORAL-ROLE-RESEARCH.md` (definitions, proportions, build order, recipe, starter sets); the production SPA on `origin/main` in `~/workspace/seeds-hues` (`app/src/design-system/tokens.css`, `tokens.sys.json`, `fonts.css`, `shell.css`, `templates.css`, `ThemeArt.tsx`) — read only.
**Route note:** Mina §0 resolves the crops index as `/crop` (singular). Every exit this page designs for is `/crop?role=<slug>`; Willa's and Nadia's `/crops` spelling is superseded by the code.

---

# PART A — VISUAL DESIGN

## A1. The page's visual character — a lesson in the same book

The catalog pages (`/crop`, `/variety`) are **indexes**: card grids, an A–Z bar, pills — furniture for finding. This page is **a lesson**: it should feel the way `/about` feels next to the indexes — same paper, same ink, same type, but read top to bottom like a chapter instead of scanned like a shelf. The distinction is carried entirely by rhythm and emphasis, never by a new palette or a new typeface. If a screenshot of this page were cropped to any single section, it must still be unmistakably seeds.hues.flowers.

**Tokens used (all existing, values as resolved in `tokens.css`):**

| Role in this page | Token | Value |
|---|---|---|
| Page ground | `--sys-color-bg` (paper-1) | `#f7f1de`, with the shell's existing paper-grain overlay |
| Figure/panel surface | `--sys-color-surface` (paper-0) | `#fffdf4` |
| Panel fill (dual-role note, workshops hook) | `--sys-color-bg-deep` (paper-2) / `--comp-notice-background` | `#f1e8cf` |
| Body ink | `--sys-color-text` (park ink) | `#2e4438` |
| Headings | `--sys-color-accent-strong` (as `.page-title` already uses) | `#1B4332` |
| Strong ink (counts, step leads) | `--sys-color-text-strong` | `#23362b` |
| Secondary ink (captions, meta) | `--sys-color-text-muted` | `#4e5d47` |
| Links | `--sys-color-link` / `--sys-color-accent-ink` (gold-ink) | `#7d621c`, always underlined in prose (existing `.prose-plain a` rule — gold on ink is 2.03:1, so underline, not hue, identifies prose links) |
| Hairlines / figure frames | `--sys-color-border` | `#e0d5b8` |
| Stronger rules (chips, exit row) | `--sys-color-border-strong` | `#91825C` |
| Soft green field (proportion band 1, in-stock family) | `--sys-color-accent-tint` | `#e3ead8` |
| Petal | `--sys-color-petal` | `#8e2a52` — **paintings only**, as the focal accent hue family; never UI chrome on this page |
| Stem rule | `--sys-color-stem-rule` | `rgb(151 134 95 / 0.45)` |
| Focus | `--sys-color-focus` | `#7a3e10` — existing 3px `:focus-visible` ring, untouched |

**Type treatment for a long teaching page (all existing faces):**

- **Headings: Fraunces** (the shell's `h1/h2/h3` face), `line-height: 1.2`, balanced wrap. H1 is `.page-title` as Mina specifies (1.875rem, accent-strong). Section H2s are the `.prose-plain h2` size (1.5rem).
- **Body: Newsreader** at the shell's 1.0625rem / 1.6 — the site's reading serif. A 5–7 minute lesson is read, not scanned; Newsreader at the existing measure (`.prose-plain`, `max-width: 48rem`) is the right instrument and changing it would make the page a stranger on its own site.
- **Labels, eyebrows, captions, link rows, counts-as-labels: Source Sans 3** — the site's UI face. This is the page's one systematic type contrast: **serif teaches, sans labels.** Definitions and explanations are Newsreader; anything that functions as furniture (contents list, "Job 3 of 6" eyebrows, figure captions, browse-exit links, recipe role links) is Source Sans 3. A reader learns to feel the difference between *the lesson* and *the apparatus* without ever being told.
- **The standfirst and each role definition** take the existing `.prose-lede` treatment (1.125rem). The definition is the sentence each subsection exists to deliver; it is set one step larger than the recognition copy that follows it, every time, identically — repetition of that emphasis pattern across six subsections is itself a teaching device.
- **Numerals that carry meaning** (proportion fractions ½ ⅓ ⅕, build-step numbers, recipe stem counts) are set in **Fraunces, gold-ink** (`--sys-color-accent-ink`). Fraunces has handsome old-style figures; gold makes numerals a recognisable class of information — "a number in gold is a quantity to remember" — redundant with the words beside them, never the sole carrier.

**Section rhythm and dividers (Mina left divider choice to this pass — decided here):**

1. **Between major sections (H2 level): the existing stem motif only.** `.prose-plain h2::before` already prints the `divider-stem.svg` motif (220×24, centred) above every prose H2. That *is* the divider system for this page. `PodDivider` and `HomeMotifDivider` are **not** used anywhere on this page — stacking a second divider device on top of the stem motif would give the page two competing rhythms and dilute the one the site already owns. Where Mina's grid-led sections (2, 4, 6) sit outside `.prose-plain`, the build reproduces the same motif above the section H2 (same SVG, same size, same centred placement) so the rhythm never breaks.
2. **Between role subsections (§2) and between build steps (§4): no motif.** A hairline in `--sys-color-border` plus generous space (2.5rem above, at every width). Six motifs in a row would turn a chapter ornament into wallpaper; the subsections are verses, the sections are chapters, and only chapters get the ornament.
3. **Vertical cadence:** sections breathe at roughly double the within-section spacing. The eye should feel the page as eight clear landings, not one long slope — this is what makes a 5–7 minute scroll feel short.

**Colour script for the page as a whole** (temperature/saturation per section, so the paintings are directed as one work, not seventeen accidents): the page opens **warm and mid-key** (hero), cools and quiets for the vocabulary sections (§§1–2, high-key, lots of paper), **gains saturation stage by stage** through the build (§4 — the bouquet literally fills with colour as the reader learns), peaks at the recipe (§5, the richest painting on the page), then splits into the two seasonal keys — **spring cool and low-saturation, summer warm and high-saturation** (§6) — and ends with no painting at all (§§7–8), so the last thing on the page is the reader's own next action, not my art.

## A2. Section-level visual treatment (visual layer only — structure, order, links and components are Mina's)

**Section 0 — Page head.** The hero painting sits in the existing `.art-frame` dress (1px `--sys-color-border`, radius 18px, paper ground, **no shadow** — the site's theme art is "painted to its cream edge," and every figure on this page follows that dress without exception). On phone the hero is the first large colour the visitor meets, directly under the standfirst; at ≥768px it takes the right column of Mina's two-column head. The contents list is quiet apparatus: a Source Sans 3 list under an existing `.eyebrow` label ("On this page"), gold-ink anchor links, no panel, no border — it should read as a table of contents in a book, not a navigation widget. Nothing in the head competes with the hero: H1, two lines, contents, painting.

**Section 1 — The idea.** The quietest section on the page: two short paragraphs, then the contrast figure at full prose measure. The figure gets a `<figcaption>` (see B, contrast slot) in Source Sans 3, `--sys-color-text-muted`. The visual argument of the whole page lands here, so the section around it is deliberately plain — no panel, no tint, nothing framed except the painting itself.

**Section 2 — The six jobs.** Each subsection is a small, identical ceremony, and the identity of the treatment *is* the design: H3 role name (Fraunces) → a Source Sans 3 eyebrow above it reading **"Job 1 of 6"** through **"Job 6 of 6"** (see A3) → definition at lede size → two or three lines of recognition copy → the role-spot figure in `.art-frame` dress → the example-crop row → the browse exit. The example-crop row is visually **subordinate by design**: the existing `CropCardImage` thumbnail is small, the name is a plain prose link — it must never out-shout the spot figure beside it, because the spot teaches form and the thumbnail only names a crop. The browse exit link is the subsection's full-stop: Source Sans 3, gold-ink, on its own line with clear space above it. Subsections are separated by the hairline-and-space rule of A1. The closing **DualRoleNote** is set as a notice panel (`--comp-notice-background` `#f1e8cf`, 1px `--sys-color-text-soft` border per `--comp-notice-border`, radius matching `.card`) — the one tinted block in the section, so a reader scrolling fast still registers "this is a footnote to the system, not a seventh job."

**Section 3 — Proportions.** The three bands are set as three calm stacked blocks, each led by its **fraction as a large Fraunces gold-ink glyph** (½, ⅓, ⅕ — set at roughly H2 size, floated as the band's lead element, with the words "about half / about a third / the rest" in text beside it; the glyph is emphasis, the words are the content). Band 1 (foliage + filler) may sit on a whisper of `--sys-color-accent-tint` `#e3ead8` — the green band gets the green tint, a redundant cue only; bands 2 and 3 sit on the plain paper ground. Bands are separated by hairlines, never boxed as cards: they are quantities of one bouquet, not three products. The proportions figure follows the bands (phone) or sits beside them (≥768px) in `.art-frame` dress.

**Section 4 — Build order.** The most rhythmic section on the page. Each step repeats one internal arrangement (Mina: figure-first on phone, figure/text side-by-side ≥768px, DOM order fixed). The step numeral takes the existing `.home-step-num` dress, with the numeral itself in Fraunces gold-ink per A1. The five stage figures share an identical frame, ground and vase (see B) so that flipping down the section feels like watching one bouquet grow — the visual continuity is the lesson. A thin vertical stem-rule (`--sys-color-stem-rule`) running down the figure column at ≥768px, connecting the five frames, is permitted as pure decoration (it carries no information and the `<ol>` semantics carry the order without it); if the build finds it fussy at any width, it is the first thing cut.

**Section 5 — Recipe.** The ingredient rows take the existing `.recent-list` dress Mina named: full-width ruled rows, hairline dividers in `--comp-listing-divider`. Within a row the hierarchy is: **stem count** (Fraunces, gold-ink, strong) · **crop name** (Newsreader, the row's lead) · **role link** (Source Sans 3, gold-ink, quieter). The dahlia tip sits inside its row as a second line in `--sys-color-text-muted` at prose size — visibly a note, not a seventh ingredient. The recipe figure is the section's crown: `.art-frame`, the richest painting on the page (see colour script, A1), placed so the reader meets the finished bouquet with the ingredient list — the eye should be able to travel list → painting → list and check stems off. The total line ("≈ 24–26 stems") is set as a `.prose-lede`-weight line, not a footnote: it is the proof that §3's fractions became countable things.

**Section 6 — Starter sets.** Each set is introduced by its portrait (`.art-frame`), then its six dual-link rows in the same ruled-row dress as the recipe — the repetition tells the reader "this is the same kind of list, now it's yours." The two portraits carry the seasonal colour script (A1): spring cool/pastel/low-saturation, summer warm/saturated. At ≥1024px, where Mina places the sets side by side, that temperature contrast is the section's whole visual argument — no banner, badge or label needs to say "these seasons feel different" (and per Mina, no season filter or badge is implied anywhere). The summer set's trailing amaranth is named in its row as the set's spiller (Nadia's copy point); visually, the amaranth's cascade over the portrait's edge is what teaches the word.

**Section 7 — Exit row.** No figure (Nadia). The six role links are dressed as **chips** in the existing comp-chip language (`--comp-chip-background` surface, `--comp-chip-border` border-strong, ink text, Source Sans 3) — the same dress the reader will meet on the `/crop` filter they are about to land on, so the exit visually *previews the destination's furniture*. The unfiltered "See all {total} crops" link is **not** a chip: it is a plain gold-ink text link after the chips, deliberately quieter — the six jobs are the lesson's ending; "all" is the footnote. The secondary varieties line sits below in `--sys-color-text-muted` prose dress.

**Section 8 — Workshops closing step.** Set as a notice panel in the DualRoleNote dress (`#f1e8cf` fill, text-soft border) but given the full H2 + stem-motif section treatment above it, so it reads as a graduation step with its own heading — not a seventh browse link and not an ad. One heading, one sentence, one link (Source Sans 3, gold-ink). Nothing else. Its warmth comes from the tinted panel; its dignity comes from everything that is *not* in it. (It renders only under Mina §9's flag; the design is complete as heading + sentence + link, per Nadia.)

## A3. How role identity is carried visually — without colour alone

Mina's floor is absolute and this design holds it: **every role always carries its name and its one-line definition in real text.** Everything below is redundancy layered on top of that floor — if every visual device in this section were stripped, the page would lose charm and speed, and no information.

**Deliberately rejected: a colour per role.** The palette has no six hues that are (a) mutually distinguishable at small sizes, (b) all legible against paper-1, and (c) native to this site's system. Inventing six role colours would import a foreign rainbow into a paper-and-ink site *and* fail the readers who need redundancy most. Colour is never a role carrier on this page.

The identity system is instead **form + word + number**, three redundant carriers:

1. **Form (the spot illustrations).** Each role spot is painted to one strict composition grammar (see B): same paper ground, same scale band, stems entering from the bottom edge, and *one large form gesture* that is the job made visible — a spire, a round face, a clustered spray, a leaf stem, a wisp. Similarity of treatment groups the six spots as a set (they belong to one lesson); difference of silhouette separates them (each form is recognisable in solid black — the UPA/silhouette test applied per spot at painting QA). A reader who has only *seen* the six spots can sort real stems at a market table; that is the spot's job, and form — not colour — does it.
2. **Word (typographic label treatment).** Everywhere a role appears outside its subsection — proportion bands, build steps, recipe rows, starter-set rows, the exit row — it appears in the same dress: the role's full name in Source Sans 3, sentence case as in the filter ("Foliage", "Airy & trailing"), gold-ink when it is a link, ink when it is a label. No abbreviations, no icons substituting for names, no role ever referred to by pronoun or position alone.
3. **Number (ordinal eyebrow).** Each role subsection carries the eyebrow **"Job *n* of 6"** in the existing `.eyebrow` dress (Source Sans 3, 0.75rem, 700, letterspaced, text-muted) above its H3, in filter order. The number is a third, independent carrier: it fixes the role's place in the system the filter also uses, and it gives a returning reader a recognition hook ("the fifth job") that is neither colour nor shape.

**One optional fourth carrier, proposed with its fallback stated:** six small **form-marks** — single-weight line glyphs drawn in park ink (a star-face, a spire, a disc, a spray cluster, a leaf, a trailing wisp), used at ~16px beside the role name in the exit-row chips and the contents of §2 only. They are decorative (`aria-hidden`), identical in colour and weight for all six roles, differentiated by shape alone, and always adjacent to the full role name in text. **Gap:** no icon/glyph set exists in the codebase today (see A4) — if the build cannot take new SVG assets in this pass, the form+word+number system above stands complete without them. The marks are a nicety, never a dependency.

**Captions as carriers.** Each role spot's `GuideFigure` carries a `<figcaption>` in the caption dress (A4): *"The form to look for: a tall spire of blooms stacked up one stem."* — one line, naming the form in words, directly under the painting that shows it. (Mina's `GuideFigure` renders a figcaption only where a section spec calls for one; this pass calls for one on the six role spots and on the contrast figure, and nowhere else.)

## A4. Token and component-appearance gaps the build will hit

Named in the site's token language; proposed values reuse existing tokens wherever an existing token honestly fits. Only two items ask for anything new.

| # | Gap | Proposal |
|---|---|---|
| G1 | **`GuideFigure` caption dress does not exist.** `ThemeArt` has no caption; nothing in `templates.css` styles a `figcaption`. | New comp mapping, no new colour: `--comp-guide-caption-text: var(--sys-color-text-muted)`, set in Source Sans 3 at 0.875rem / 1.45, margin-top 0.5rem. If the build prefers no new token, the literal class using those values is acceptable — but the values must be these, so captions match `.prose-meta`'s register. |
| G2 | **No role form-mark assets exist** (A3, optional carrier). | Six new inline SVGs, stroke `currentColor`, 1.5px weight at 16px, drawn to the spot silhouettes. New assets under `app/public/theme/` beside `divider-stem.svg`. Optional; absence blocks nothing. |
| G3 | **Panel dress for `DualRoleNote` / `WorkshopHook` is implied by Mina but not named.** | Reuse the existing notice comp tokens verbatim: `--comp-notice-background` (`#f1e8cf`), `--comp-notice-border` (`--sys-color-text-soft`), `.card` radius. No new token. |
| G4 | **Proportion-band tint has no comp token.** | Band 1 only: `--sys-color-accent-tint` (`#e3ead8`) applied directly as a sys-level fill (the same way `.code-chip` already consumes it). No new token; bands 2–3 take no fill. |
| G5 | **No aspect tokens for guide figures — by design, not omission.** Mina settled that `GuideFigure` takes aspect from each delivered asset's real `width`/`height`. The painting plan in Part B therefore specifies a pixel master per slot; the build must not round these to the 1:2 crop-plate standard. Flagged here so nobody "fixes" a 4:5 spot into a 1:2 frame. |
| G6 | **Step-numeral / fraction-glyph colour has no named home.** | `--sys-color-accent-ink` (gold-ink `#7d621c`) in Fraunces, per A1. It is emphasis on large glyphs only — never body text at that size/contrast. No new token. |
| G7 | **Paint ground.** All guide paintings are painted **to a paper ground matching paper-1/paper-0** and are never placed on a dark ground — the house rule "never place a dahlia painting on a dark green ground" is absolute, and the build sequence contains dahlias in five of its frames. No token needed; recorded so the build never inverts a figure frame for "variety." |

---

# PART B — ILLUSTRATION PLAN (gouache — plan only, nothing painted)

**Style, binding on every slot:** the site's established gouache — opaque gouache with visible brushwork and soft broken edges, painted to its own cream-paper edge, matching the existing crop plates and `ThemeArt` pieces in handling. No text, no lettering, no hands, no people, no seed packets, no photographic rendering. Every subject is drawn **whole, from its own multi-angle reference set** (house rule, 2026-12-02): face-on **and** side/profile at minimum, the bloom **with its own foliage**, and **no part of any existing plate, and no part of any other slot in this plan, is reused in another slot** — shared subjects across slots are *repainted* each time from the reference set, never copied. Where two slots show the same arrangement (build sequence / recipe), continuity is achieved by painting from one locked staging study, not by reusing painted elements.

**Sizes:** "Seen at" uses Mina's layouts — phone figure width ≈ 358px (390px viewport inside `.shell-main` padding); desktop role/build slot column ≈ 380–430px; prose-measure figures up to 768px; hero up to ~500px in its ≥768px column, 358px on phone. Masters below are sized at roughly 2× the largest display width, in the site's existing delivery pattern (own CDN via `imageUrl()`, never hotlinked).

## B1. Slot-by-slot plan

### Slot `hero` — Section 0
- **Job:** Prove the outcome is achievable and attractive before a word of theory — a *mixed* bouquet whose layers are distinguishable.
- **Composition:** One generous mixed bouquet in a plain clear-glass cylinder vase (glass chosen for the hero only: the visible stems and waterline quietly promise "this is just stems in water, you can do this"). Straight-on, eye-level view, bouquet centred slightly right of centre on the rule-of-thirds vertical so the ≥768px two-column head has calm paper to its left. Layers must read in one glance: bupleurum base, three snapdragon spires setting the outline, **two** dahlias (one large, low and central; one smaller, higher) — deliberately *not* the recipe's three-dahlia count or palette — zinnia faces in the middle band, feverfew clusters tucked at the edges, two nigella stems floating above the mass and one trailing stem breaking the rim line at lower right. Warm mid-key palette (apricot, coral, cream, green). This is a *different bouquet in a different vase* from the recipe/build arrangement — the hero sells the idea; §5 proves a specific one.
- **Format:** 3:2 landscape, master **1600×1067** (the `ThemeArt` hero's own proportions — the head layout already knows how to hold this shape). Seen at ~500px desktop / 358px phone.

### Slot `contrast` — Section 1
- **Job:** Make the thesis — same flowers, two ways — visible in one glance, before any vocabulary.
- **Composition:** **One canvas, two vases**, a true diptych on one shared ground line and one shared eye level, divided only by a generous column of empty paper at centre. **Left vase:** the *same stem set* crammed as an all-focal bunch — five dahlias alone, all heads at one level, flat-topped, crowded, stems visibly jammed into a vase one size too small, no greenery, no height variation: a handsome mound that reads as a traffic jam. **Right vase:** the identical kinds and counts rearranged by the rules — the same five dahlias now at three varied heights (biggest low and central) over a bupleurum base, snapdragon spires behind, zinnia and feverfew filling the middle, one nigella wisp above. The pairing reads because *nothing changes except arrangement*: same flowers, same total stem count, same two plain vases (matching cream stoneware, neither the hero's glass nor §4's vase — this pair is its own little world), same light. Left side slightly lower value-contrast and tighter spacing; right side airier with clear negative space between spires — the eye should *feel* the difference before it can name it. Figcaption (A3): one line naming what the eye just saw, in words.
- **Format:** 8:5 landscape, master **1600×1000**. Seen at up to 768px (prose measure, desktop) / 358px phone — at phone width each vase is ~170px wide, which is why the two arrangements are kept bold and simple: five focal heads left, one clear silhouette right.

### Slots `role-focal`, `role-spike`, `role-supporting`, `role-filler`, `role-foliage`, `role-airy-trailing` — Section 2 (the six role spots)

**Shared grammar (all six):** a single crop, shown as **three stems** (five for feverfew — see below) cut and held upright as if just lifted from a bucket, stems entering from the bottom edge of the frame, on the plain paper ground, no vase, no props. One form gesture, large. Painted at one consistent scale band so the six read as a set. **Format for all six: 4:5 portrait, master 1120×1400** — tall enough for a spire and a trailing wisp, wide enough for a face; the 1:2 crop-plate standard is *not* used here because these are form studies of cut stems, not plant portraits, and 1:2 would shrink the defining gesture at the ~400px slot width. Seen at ~380–430px desktop / 358px phone.

| Slot | Crop — confirmed or argued | Why this crop teaches the form best |
|---|---|---|
| `role-focal` | **Dahlia — CONFIRMED.** Paint one large decorative-form dahlia, fully open (per Willa's harvest honesty: dahlias are cut fully open), face-on as the lead stem, flanked by a three-quarter and a profile stem so the head's depth — layered petals, real ball-of-petals volume, not a flat daisy disc — is established in the one image. | The focal job *is* size + layered showiness; the dahlia is the directory's archetypal star and the recipe's focal, so the form learned here is spent again in §§4–5. No other focal crop (sunflower reads as a flat disc at spot scale; ranunculus is a tighter, smaller spiral) teaches "biggest, showiest, fewest" as honestly. |
| `role-spike` | **Snapdragon — CONFIRMED.** Three spires at staggered heights, florets graded honestly up each stem — open throated florets at the base, swelling buds, tight green tip — with the stem's own narrow leaves visible low. One spire in strict profile to show the raceme's one-sided stacking. | The textbook line flower (Willa/AIFD). Its silhouette is a pure vertical exclamation; a beginner who can recognise a snapdragon spire can recognise the *job* in any spire. Larkspur (the spring set's spike) is airier and less legible at spot size; delphinium is grander but less grown by beginners. |
| `role-supporting` | **Zinnia — CONFIRMED, form specified.** Dahlia-flowered / Benary's-Giant-type zinnias: three round, domed, fully-double faces at staggered heights, face-on lead + profile to show the dome. **Not** cactus-flowered (spiky petals read as focal texture) and **not** scabiosa-flowered (small pin-cushion heads read as filler). | Willa's judgment call stands: most zinnia varieties behave as supporting, and the zinnia is the most-grown supporting crop in the directory. Its round friendly face *is* the disk/mass form; at spot scale it must read as "round middle flower," which the domed double form does and the other zinnia forms do not. The profile stem matters: the dome (not flat disc) is what fills volume in a vase. |
| `role-filler` | **Feverfew — CONFIRMED.** Five stems (filler is never one stem — its form is *multiplicity*), each branching into a spray of small white daisy buttons with yellow centres, the crop's own finely-cut leaves low on the stems. The sprays overlap into one loose cloud with paper showing through. | An AIFD-listed filler habit (Willa). Feverfew teaches the two things filler *is* — small clustered blooms and branching spray structure — in one silhouette. Statice (the alternative) is a stiffer, flatter cluster that reads as texture more than spray; baby's breath is airier and would blur the filler/airy boundary this page works to teach. |
| `role-foliage` | **Bupleurum — CONFIRMED, with the plan's thinnest reference set (see B3).** Three stems shown whole and tall: the form is the stem itself — smooth, branching, with the crop's distinctive rounded blue-green leaves *clasping* the stem (perfoliate — the stem appears to grow through the leaf), topped by the small chartreuse umbel bracts. No flower head competes; the leaf-and-stem architecture fills the frame. | Bupleurum is the recipe's foliage and the spring set's foliage; its clasping leaf is unmistakable and cannot be confused with a flower stem, which is exactly the beginner's foliage lesson: *the job is the green structure, not a bloom.* Basil (the summer foliage) is bushier and leaf-heavier; it gets its portrait in the summer set. Eucalyptus would teach the form too but is not the crop the page's own recipe spends. |
| `role-airy-trailing` | **Nigella (love-in-a-mist) — CONFIRMED, with a two-habit staging.** Three stems: one in flower (the spidery blue-white bloom inside its ferny green bract collar, face-three-quarter), one carrying the inflated striped seed pod, and one stem arcing out of the frame's top-right and *down* — the wisp gesture. The feathery, thread-fine foliage is painted as the crop's own, never generic fern. | Nigella is Floret's air exemplar and the recipe's airy stem. Honesty note, stated in the plan so the painting doesn't lie: nigella is **airy, not a true trailer** — its stems are upright and wiry. The spot therefore teaches the *airy* half of the role with the arc gesture suggesting lightness and movement, and the *spiller* half is taught where it truly lives: the trailing amaranth in the summer set portrait (§6) and the recipe's one rim-trailing nigella stem, which is a placed stem, not a growth habit. Splitting the role's two habits across the slots that can show them honestly is better than painting nigella draping like a vine, which it does not do. |

### Slot `proportions` — Section 3 — **RULED: YES, it earns its place**
- **Ruling:** The visual stays. The bands' copy states the ratio; only the painting makes it *countable* — Nadia's job for the slot — and a beginner believes a pile she can see over a fraction she must imagine. No chart, graph or abstract diagram is substituted (a chart would be the site's first piece of data-graphics furniture and would break the page's paper-and-gouache world).
- **Job:** Show one bouquet's worth of stems sorted into three piles, the green pile visibly the biggest.
- **Composition:** A flat-lay on the paper ground, seen from directly above at a slight (≈70°) tilt so stems read as objects, not a diagram. Three loose piles in a left-to-right row matching the bands' order: **(1)** the big pile — bupleurum and feverfew stems intermixed, roughly half the canvas, foliage spilling widest; **(2)** the middle pile — zinnia stems, roughly a third; **(3)** the small pile — three dahlias, three snapdragons, two nigella stems together, roughly a fifth, the dahlias' faces giving this smallest pile the strongest colour (extension contrast: least area, most saturation — the painting quietly teaches why the smallest pile still matters). Stem counts in the painting follow the §5 recipe's counts, so §3 and §5 are the same bouquet's worth of stems — the reader who counts either gets the same answer. Generous paper between piles; no labels, no numbers in the paint (the bands' text does that work).
- **Format:** 3:2 landscape, master **1600×1067**. Seen at up to ~560px beside the bands at ≥768px / 358px phone.

### Slots `build-1` … `build-5` — Section 4 — **the build sequence**
- **Decision (stated as required): the arrangement built across the five stages IS the §5 recipe bouquet** — bupleurum, snapdragon, dahlia, zinnia, feverfew, nigella, in the recipe's counts. §4's stage 5 and §5's finished bouquet are the same vase, the same stems, the same arrangement. Reason: the page's pedagogy is one continuous proof — proportions (§3, same stem counts) → order (§4) → recipe (§5) — and a reader who reaches §5 should feel recognition, not meet a second, unrelated bouquet. Any other arrangement would spend the page's scarcest resource (a beginner's attention) on learning two bouquets badly instead of one bouquet well.
- **Continuity lock (applies to all five stages and the recipe slot):** ONE vase — a plain, straight-sided, matte **cream stoneware** cylinder, unglazed band at the rim, no pattern, no handle; ONE viewpoint — straight-on, eye level at the bouquet's mid-height; ONE framing — vase centred, its base on a shared ground line at the same position in every frame; ONE light — soft, from upper left; ONE palette, gaining saturation per the colour script as stems accumulate. The five stages are painted as **five separate canvases in one painting session**, working from a single locked staging study (a drawn map of every stem's position, fixed before stage 1 is painted), so stage *n*+1 is stage *n* plus its stems — painted fresh each time, never by copying or extending the previous canvas's painted elements.
- **Format (all five):** 4:5 portrait, master **1120×1400** each. Seen at ~430px desktop (figure column) / 358px phone.
- **The stages, precisely:**

| Stage | State of the vase |
|---|---|
| `build-1` — Foliage first | The empty cream vase + **5 bupleurum stems only**, arranged as the open framework: stems at the bouquet's final height and width, an airy green dome with clear gaps and paper showing through the structure. Nothing else. The skeleton's *emptiness* is the lesson — paint the gaps honestly. |
| `build-2` — Spikes next | Stage 1 + **5 snapdragon spires** set into the framework: three tall at the back defining the outline's peak, two shorter forward-left and forward-right. The silhouette is now taller than it is wide; the bupleurum dome still clearly visible beneath. |
| `build-3` — Focals | Stage 2 + **3 dahlias at three varied heights**: the largest low and central, sitting just above the vase rim; the second mid-height, left; the third smaller, higher, right. Never a flat top. The three faces are the frame's highest-contrast points — the eye lands here first, as it should. |
| `build-4` — Supporting, then filler | Stage 3 + **5 zinnias tucked in grouped clusters** (a cluster of three low-right, two mid-left — grouped, not dotted) and **4 feverfew stems** sprayed into the remaining gaps at the edges. The middle is now full; individual stem journeys disappear into mass, which is the point of this stage. |
| `build-5` — Airy & trailing last | Stage 4 + **3 nigella stems**: two threaded up through the mass so the wispy blooms and ferny bracts float *above* the bouquet's surface, one placed to arc over the rim at front-right, its head hanging below the rim line — the single deliberate spill. The finished recipe bouquet, straight-on teaching view. |

### Slot `recipe` — Section 5
- **Job:** Verifiability — the finished bouquet of this exact recipe, close enough to match ingredient to visible stem.
- **Composition:** The same arrangement as `build-5`, the same cream stoneware vase, the same stems in the same positions — **painted as its own, separate painting** (Nadia: a distinct slot; the hero file and the build-5 file are both forbidden substitutes). Two deliberate differences carry its different job: the viewpoint is a **three-quarter view** (turned ~30°) and the framing is **closer** (vase and bouquet fill more of the frame), so stems hidden behind others in the straight-on teaching view become visible and countable from this second angle — the reader verifies the recipe by comparing two honest views of one bouquet, exactly as they would walk around a real vase. Saturation and finish are the highest on the page (colour script peak).
- **Format:** 4:5 portrait, master **1120×1400**. Seen at up to ~430px / 358px phone, beside or above the ingredient rows.

### Slots `set-spring`, `set-summer` — Section 6 (the two set portraits)
- **Job (both):** Show one whole starter set together as a group portrait — six different forms side by side — and make the two seasons feel different. Crop identification is carried by the adjacent linked rows (real text), never by text in the art.
- **Composition (shared staging):** The set's six crops as cut stems standing in **one row of six plain glass jars** (small, identical, unpatterned — a seed-grower's lineup, not six vases competing for attention), on one shared ground line against the paper ground, in **filter order left to right** (focal, spike, supporting, foliage, filler, airy & trailing) so the portrait silently rehearses the system one last time. Each jar holds only its own crop, stems at their natural relative heights — the spike towers, the airy wisp floats, the foliage jar is pure green structure. Relative scale is honest: no enlarging a small crop to match its neighbours.
- **`set-spring`:** Ranunculus (focal — layered, tissue-petalled faces, cool pink/cream) · Larkspur (spike — soft blue-lavender spires) · Sweet William (supporting — flat clustered heads, pink/white/bicolour) · Bupleurum (foliage) · Feverfew (filler) · Nigella (airy — early blooms, ferny bracts). **Cool, low-saturation, high-key** — the page's spring light.
- **`set-summer`:** Dahlia (focal — warm coral/red, the set's saturation peak) · Snapdragon (spike) · Zinnia (supporting — hot pink/orange faces) · Basil (foliage — Aromatto-type, green flushed purple, leaf-heavy stems with their small flower spikes) · Statice (filler — papery clustered heads, lavender/white) · **Trailing amaranth (airy & trailing — the set's spiller: long coral tassels — Coral Fountain type — pouring over its jar's rim and down toward the ground line, the one cascade in either portrait)**. **Warm, high-saturation.**
- **Format (both):** 3:2 landscape, master **1600×1067**. Seen at up to ~560px (per-set column at ≥1024px) / 358px phone. At phone width each jar is ~55px wide — the portraits are therefore painted bold: one unmistakable silhouette per jar, fine detail reserved for the focal jar.

## B2. Alt-text direction per slot (for the build; Mina §10 pattern — form and job, never "image of flowers")

Hero: "a finished mixed bouquet in a glass vase — greenery, spires, large dahlias, round zinnias and wispy stems layered together." Contrast: "the same flowers arranged two ways — a crowded bunch of dahlias alone beside a balanced bouquet of mixed stems." Role spots: Nadia's pattern, e.g. spike: "three tall spires of snapdragon blooms stacked up their stems — the spike's outline shape"; foliage: "three bupleurum stems, rounded leaves clasping the stems — the greenery a bouquet is built on." Proportions: "one bouquet's worth of stems in three piles — the greenery and filler pile largest, then zinnias, then a small pile of dahlias, snapdragons and nigella." Build stages: "the recipe bouquet at stage *n* of five — [state, per B1 table]." Recipe: "the finished first bouquet from the recipe — dahlias, snapdragons, zinnias, feverfew, bupleurum and nigella in a cream vase, seen from a three-quarter view." Sets: "the spring starter set as six jars of cut stems — ranunculus, larkspur, sweet william, bupleurum, feverfew and nigella" (summer likewise, naming the trailing amaranth's cascade).

## B3. Reference-photo needs (house multi-angle rule — audited against what exists)

**What exists (verified by directory audit, 2026-12-03):** `~/workspace/seeds-hues/reference-photos/` holds **93 crop folders, 1,551 files**, gathered for the crop-plate work. `~/workspace/seeds-hues/artwork-seed-form/refs/` holds additional sets for the **seed-form** plates (e.g. snapdragon, nigella, zinnia, feverfew) — those are photographs of *seed heads and seed*, useful for pod/seed detail only; they do **not** establish bloom form and are not a substitute for bloom reference sets. The existing gouache crop plates themselves are **style reference only** — no part of any plate may be reused in any slot (house rule), so a crop "already having a plate" does not reduce its reference need by one photograph.

**Honesty caveat on the audit:** file *counts* per folder were verified; the *angle coverage inside each folder* (face-on + profile + bloom-with-own-foliage) was not photo-by-photo verified in this pass. The painting commission's first step for every subject below is therefore a **set audit**: open the folder, confirm at least one face-on, one side/profile, and one bloom-with-its-own-foliage shot of the *chosen form*; any leg missing is gathered before painting, and a subject whose form cannot be established is flagged and left undrawn rather than guessed.

| Subject (slots) | In the archive | Verdict |
|---|---|---|
| Snapdragon (spike spot, hero, build, recipe, proportions, summer set) | `snapdragon/` — **50 files**, many varieties ×3 shots | **Draw on existing set**, after angle audit. Richest spike set in the archive. |
| Zinnia (supporting spot, hero, build, recipe, proportions, summer set) | `zinnia/` — **133 files** | **Draw on existing set**, after audit; select the dahlia-flowered/Benary's-Giant form's shots specifically. |
| Dahlia (focal spot, hero, contrast, build, recipe, proportions, summer set) | `dahlia/` — **12 files, only 3 varieties** (Bee's Choice, CanCan Girls, Petite Florets) | **TOP UP REQUIRED.** Thin for the page's most-painted subject. Gather: the chosen decorative form face-on, profile (head depth), three-quarter, back, and bloom-with-own-foliage, plus whole-plant context. Do not start the focal spot until this set passes audit. |
| Feverfew (filler spot, hero, build, recipe, proportions, spring set) | `feverfew/` — **11 files** (Magic Lime Green, Tetra White, Vegmo Single forms) | **Draw on existing set, audit closely** — the risk is whole-spray/profile shots of the branching cluster habit; top up with spray-in-hand / spray-in-bucket shots if the audit finds only head close-ups. |
| Bupleurum (foliage spot, hero, build, recipe, proportions, spring set) | `bupleurum/` — **3 files, one variety** (Griffithii) | **TOP UP REQUIRED — thinnest set of the six role subjects.** Three shots cannot establish whole-stem architecture, branching, and the clasping-leaf detail at painting scale. Gather whole-stem, leaf-clasp close-up, top umbel, and in-bucket scale shots before the foliage spot is painted. |
| Nigella / love-in-a-mist (airy spot, hero, build, recipe, proportions, spring set) | `love-in-a-mist/` — **23 files** (folder is under the common name, not "nigella" — the commission must look in the right place) | **Draw on existing set**, after audit; must include both open bloom with bract collar *and* striped pod stems — if pods are missing, top up (the spot's staging needs both). |
| Larkspur (spring set) | `larkspur/` — **36 files** | **Draw on existing set**, after audit. |
| Basil (summer set; recipe alternate in text only) | `basil/` — **12 files** incl. Aromatto | **Draw on existing set**, after audit — Aromatto's purple-flushed leaf form is present, which is the form the summer portrait specifies. |
| Statice (summer set) | `statice/` — **11 files** | **Draw on existing set, audit closely** for whole-cluster profile shots; top up if only face close-ups exist. |
| Amaranth, trailing forms (summer set) | `amaranth/` — **18 files**, incl. Coral Fountain and Green Tails (the trailing types) | **Draw on existing set, audit specifically for the cascade**: the portrait's whole point is tassels hanging at full length; if no shot shows a trailing stem at length against a neutral ground, top up before painting. |
| Corn cockle (recipe alternate — text link only, **not painted** in any slot) | `corn-cockle/` — 6 files | No painting need. Listed so nobody commissions it by mistake. |
| Celosia (dual-role block — **no illustration slot**, per Nadia/Mina) | `celosia/` — 53 files | No painting need in this plan. |
| **Ranunculus (spring set focal)** | **No folder exists — 0 files** | **⚠ FORM CANNOT BE ESTABLISHED FROM AVAILABLE REFERENCES. GATHER BEFORE PAINTING — this is the plan's one hard flag.** A full multi-angle set (face-on showing the concentric petal spiral, profile showing head depth and the tight bud form, three-quarter, bloom with its own divided foliage, whole plant) must be gathered and audited before `set-spring` is painted. The spring portrait does not start without it; ranunculus is not drawn from a generic idea of a ranunculus. |
| **Sweet William (spring set supporting)** | `sweet-william/` — **3 files, one mix** | **TOP UP REQUIRED.** Gather face-on cluster, profile (cluster depth on the stem), and whole-plant-with-foliage shots before `set-spring`. |

**Vase and props:** the cream stoneware vase, the hero's glass cylinder, the contrast pair's vases, and the set portraits' glass jars are props, not botanical subjects — no reference sets are required, but the build/recipe vase's exact silhouette is fixed in the locked staging study (B1) and held constant across all six paintings that contain it.

## B4. Production order and painting count

**Distinct paintings: 17.** (Mina §1.10's enumeration — hero, contrast, 6 role spots, proportions, 5 build stages, recipe, 2 set portraits — is 17 assets; where Mina's §11 B4 says "fifteen slots" it undercounts its own list by the two set portraits. The commission should be budgeted at **17 paintings**.) No painting yields two slots: the only multi-slot session is the build sequence, which is five separate canvases painted in one session for continuity — one *session*, five *paintings*, honestly counted.

**Order (teaching-critical first; dependencies stated):**

1. **The six role spots** — first, as one batch. They are the page's vocabulary, they lock each crop's painted form and the page's gouache handling for everything downstream, and the dahlia/bupleurum reference top-ups (B3) gate this batch, so gathering starts here. Every later painting that contains these crops is painted *to match the forms established in the spots* (checked against the reference sets, never copied from the spots).
2. **The build sequence (`build-1`…`build-5`)** — second, as a single commission, one session, painted in stage order from the locked staging study. Depends on batch 1 (forms locked) — a stage painted before the spots would risk the bouquet's dahlias disagreeing with the focal spot's dahlias.
3. **The recipe bouquet (`recipe`)** — third, immediately after the build set while the staging study is live; its own canvas, three-quarter view (B1). Depends on batch 2 by definition (same arrangement).
4. **The contrast diptych (`contrast`)** — fourth. The page's peak teaching visual, but it is *simpler* than the sequence (two small arrangements, one shared stem set) and benefits from the forms locked in batches 1–2.
5. **The proportions flat-lay (`proportions`)** — fifth. Technically the simplest painting in the plan (three piles, no vase, no perspective staging) and wholly dependent on locked forms; it is also the slot whose absence would least damage a staged launch if the lead ever had to sequence one — stated as a production fact, not a recommendation to ship without it (Nadia §8.5: the teaching slots are the teaching; launch gating is the lead's).
6. **The hero (`hero`)** — sixth. It is the page's face but its *least* teaching-critical painting, and painting it late means its bouquet is built from forms already proven across thirteen prior canvases instead of inventing the page's botanical language in its most visible slot.
7. **The two set portraits (`set-spring`, `set-summer`)** — last, as one batch. They involve the most subjects (twelve crops), the two still-incomplete reference sets (ranunculus — a hard gather; sweet william — a top-up), and forms (larkspur, basil, statice, amaranth) that appear nowhere earlier to lock them. Summer may be painted before spring if the ranunculus set is still being gathered; spring waits for its references, without exception.

**QA gate for every painting (before handoff, per my playbook):** checked at its real display size and at phone-thumbnail size; grayscale/value check (subject separates from the paper ground on value alone); silhouette check for the role spots (form recognisable in solid black); feature-by-feature check against its own reference set (form, petal structure, foliage — leaf shape, size and edge — named against the references used); no dahlia on a dark ground; no reused element from any other plate or slot; fresh filename per revision; the verbatim generation/production prompt saved with each piece per house practice.

---

## Decisions and flags for the lead

1. **Build arrangement = §5 recipe bouquet** — decided in B1, with reasoning; §3 proportions use the same stem counts. One bouquet, learned three ways.
2. **Proportions visual: kept** — ruled in B1 with reasoning; no chart substitute.
3. **All six of Nadia's example crops confirmed** — with form-level specifications for zinnia (domed double form only) and nigella (airy half of the role in its spot; the spiller half honestly relocated to the summer portrait's trailing amaranth), per B1.
4. **Reference hard flag: ranunculus has no reference set at all** (0 files), and bupleurum (3 files) and sweet william (3 files) and dahlia (12 files / 3 varieties) need top-ups — gathering for these four starts before batch 1 painting; `set-spring` cannot be painted until the ranunculus set exists and passes the angle audit (B3).
5. **Painting count is 17, not 15** — Mina's §11 B4 undercounts its own §1.10 enumeration by two (the set portraits). Budget and schedule should use 17.
6. **Divider decision (left to this pass by Mina):** the existing stem-motif H2 treatment is the page's only divider device; `PodDivider`/`HomeMotifDivider` are not used (A1).
7. **No per-role colours** — role identity is form + word + number (A3); the optional form-mark SVGs (gap G2) are the only new assets proposed, and the system is complete without them.

*— Elena, art direction & illustration. Next: the painting commission (on the lead's sequencing, after the B3 reference gathering) and the build (on Mina's mechanics + this visual layer). No images were painted or generated in this pass.*
