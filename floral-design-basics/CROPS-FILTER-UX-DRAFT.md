# Crops-Page Filter Set — UX Draft

**Prepared by:** Nadia, UX — 2026-12-03
**For:** Hue (lead), then Mina (UI mechanics) → Elena (design)
**Inputs:** Dustin's direction (2026-12-03); Priya's data inventory (`CROPS-FILTER-DATA-INVENTORY.md`, same folder); Willa's role research (`FLORAL-ROLE-RESEARCH.md`, same folder — landed).
**Scope:** Design only. No site changes.

**What Dustin asked for:** filters on the /crops page for whole-crop attributes — season class (cool-season hardy annual vs warm-season tender annual), life cycle (annual / biennial / perennial — **his tentative pick, flagged as such below**), bloom season ("we need to have that filter as well"), and days to harvest as **ranges**. Not colors, not sellers. Plus any other whole-crop attribute the team proposes.

---

## 1. The proposed filter set

Five groups ship in the design. Two are data-ready now, one needs a small cleanup, two are designed now and built when their data pass lands — a group never renders until its data exists (an empty or proxy filter is worse than no filter).

| # | Group | Values | Data status | Ship |
| --- | --- | --- | --- | --- |
| 1 | **Role in the arrangement** | Focal · Spike · Supporting · Filler · Foliage · Airy & trailing | Assignment pass (Willa's mapping) | With the role build — this is the group's home Dustin named |
| 2 | **Season** | Cool-season hardy annual · Warm-season tender annual | Live, 88/124 | First build |
| 3 | **Life cycle** ⚠ Dustin's tentative pick | Annual · Biennial · Perennial | Present 121/124, needs normalization | First build, after the cleanup pass |
| 4 | **Sowing method** | Direct sow · Start indoors (transplant) | Live, 120/124 | First build |
| 5 | **Days to bloom** | Under 70 · 70–89 · 90–109 · 110+ days | **Blocked on the maturity data pass** | Second build — slot designed now |
| 6 | **Bloom season** | Spring · Early summer · Summer · Late summer · Fall | **Blocked on the bloom-time data pass** | Second build — slot designed now |

Group order is deliberate: Role first (it's the teaching filter, and Start Here links land here), then the two planning facts a grower thinks in (Season, Life cycle), then how-you-start-it (Sowing method), then the two timing groups when they arrive. Groups 5–6 slot in after Sowing method in that order; nothing re-orders when they land.

### Group notes

**Role.** Per Willa: one primary role per crop; a crop with a genuine second role also matches under it ("also serves as"). Match rule: selecting a role shows crops whose primary *or* secondary role it is. Counts beside options count each crop once, under its primary role only — so the six counts sum to the catalog total and never double-count, following the house facet-count discipline (a group's counts exclude that group's own selection). This is the group the Start Here expansion links into: each role link lands on /crops with that role pre-applied (URL state, §3).

**Season.** Two values only — that is the honest vocabulary. The structural caveat from the inventory: the 36 unclassified crops are mostly perennials/biennials, for whom the annual two-value class doesn't apply. Design response, two parts: (a) unclassified crops appear in the unfiltered list and under any *other* group's selections, and drop out only when a Season value is actively selected — standard honest-unknown behavior; (b) the Season group carries a one-line note, in plain words, that perennial crops aren't classed by season — they live under Life cycle. That note is what stops the gap reading as a bug. If Dustin later rules a third perennial treatment, it becomes a third value in this group and the note goes away.

**Life cycle.** Three values — Annual, Biennial, Perennial — from the normalized vocabulary. The normalization's secondary fact ("grown as an annual," true of most tender perennials and several biennials) is **not** a fourth filter value; it stays where it already lives, as text in the crop's header facts. A crop matches exactly one life-cycle value (its primary cycle), so this group's counts sum cleanly. ⚠ Flagged: this group is in the set because Dustin said "maybe" — it is designed in full, but Hue should confirm it's a yes before Mina builds it; dropping it costs nothing at this stage.

**Sowing method.** Two values, multi-select (a crop can be both — 27 are). This group is my addition to Dustin's list, justified in §5. It reuses the exact vocabulary and URL params already live on variety browse (`method=direct`, `method=transplant`), so a visitor who learned it there finds the same words here.

**Days to bloom.** Ranges, per Dustin's confirmation — never exact days at crop level. Match rule: a crop matches a band when its *typical span* (its varieties' published figures, rolled up by the maturity pass) overlaps the band. The group's label says "Days to bloom (typical)" and a one-line note under the group states that a crop can appear in more than one band because varieties differ — this is the honest consequence of range data, stated up front instead of discovered. Band edges (Under 70 / 70–89 / 90–109 / 110+) are fitted to the actual distribution the inventory measured (median variety 85 days; the catalog's mass sits 60–120) and must be re-derived from the populated production figures before the group ships — if the real distribution moves the natural breaks, the bands move. Perennials/biennials whose only figures count to second-year bloom carry no days value unless the data pass rules otherwise; they simply never match a days band.
**Dependency flag:** this group does not exist on the page until the germination/maturity pass populates variety days-to-bloom figures with their basis labelled, and Dustin rules the open disagreement question in that pass. No interim version, no Floret-capture shortcut around the pass's sourcing rules.

**Bloom season.** Multi-select seasons (a crop can bloom across two). Match rule: a crop matches a season when its varieties' published bloom windows (the approved bloom-time data idea, riding the same data pass) reach into it. **Dependency flag:** identical discipline — the group ships only when real window data exists, at whatever coverage the pass has honestly reached, with unwindowed crops behaving as honest unknowns. No derivation from season class or days figures, ever: that inference is exactly what the data rules forbid.

## 2. How the controls look and behave

The /crops page today is: masthead → A–Z bar (sticky, with scrollspy) → Common/Latin two-pill toggle → letter sections of crop cards. The filter set joins that page without disturbing its skeleton.

- **Control shape — the site's existing pill rows.** Each group is a labelled horizontal pill row, the same component family as variety browse's filters: unselected pills are quiet, the selected pill is the dark deep-green, and each pill carries its match count (`Focal · 24`). On narrow screens the rows scroll horizontally with the same edge-arrow treatment the variety filter rows already use. No new control inventions: a visitor who has filtered varieties already knows how to filter crops.
- **Multi-select everywhere.** Within a group, selecting two values ORs them (Focal + Filler shows both kinds). Across groups, selections AND (Focal AND Cool-season shows cool-season focals). This is the house rule from the UX playbook and matches variety browse. The one exception is none — even Season's two values OR cleanly.
- **Applied filters — the existing tag pattern.** As soon as anything is selected, the "Applied filters" label appears above the results with one cream tag per selection (gold × to remove just that one) and "Clear all filters" as the underlined link — the exact pattern shipped on variety browse in December. Removing the last tag returns the page to its unfiltered state with no reload.
- **In place, always.** Filtering updates the list in place — no navigation, no reload, focus stays on the control the visitor used, and the previous list stays visible (dimmed at most) until the new one paints. URL query params carry the state (`?role=focal&season=cool&cycle=annual&method=direct&days=70-89&bloom=summer`), updated via the History API so Back steps back through filter states and a filtered link can be shared or bookmarked — Start Here's role links are simply links to these URLs. Param names and value slugs reuse variety browse's wherever the concept already exists there (`season=`, `method=`), so the two surfaces speak one language. First paint at any filtered URL is server-rendered correct (the no-JS floor: pills render as links to the same state URLs).
- **Result count.** One line above the sections, in the directory's plain style: "38 crops" — and when filters are applied, "38 of 124 crops." It updates in place with the list.

## 3. What filters do to the A–Z bar and letter sections

The A–Z index is the page's spine; filters narrow the set the spine organizes — they never replace it.

- **Letter sections:** a section renders only if at least one matching crop sits under it. Sections that empty out disappear entirely (heading and all) — no "No crops here" husks.
- **The bar:** letters with no matching crops take the same greyed, non-clickable treatment the bar already uses for letters with no crops at all (today: U in Common mode; F, K, Q, U, W, Y in Latin mode). Letters with matches stay live, and scrollspy keeps working over the surviving sections exactly as it does now.
- **Latin mode:** identical behavior, keyed to Latin names — the filter set doesn't care which name the list is sorted by, and switching Common ↔ Latin with filters applied keeps the filters and re-keys the bar and sections. The six crops without a Latin name stay findable in both modes, as they do today.
- **Sticky order on the page:** A–Z bar stays the sticky element (it's the navigation spine). The filter block sits between the page head and the first letter section, *above* the bar's sticky range — when a visitor has scrolled deep into the letters, the applied-filter tags are the thing that must remain reachable, so the tags row (not the whole filter block) repeats in a slim sticky strip under the A–Z bar whenever filters are active. Removing a tag from the strip updates everything in place. (Mechanics of the strip are Mina's to spec; the requirement is: applied state is never scrolled away from.)

## 4. Empty states

- **A combination with no matches** (e.g. Focal + Biennial + Direct sow): the sections area shows one plain message — "No crops match all of those together." — the applied tags stay visible above it so the visitor can see exactly what to loosen, and "Clear all filters" sits in the message as well as in the tags row. No suggestions engine, no "did you mean" — the tags are the explanation.
- **A letter with no matches:** no state at all — the section simply isn't there (§3).
- **A group whose data doesn't exist yet** (Days, Bloom season before their passes): the group is absent from the page. Absence is the empty state. It appears in the release that ships its data, in its designed slot, with no announcement banner.
- **A crop with an unknown value** (unclassified season, unwindowed bloom): it is in the full list, matches selections in every other group, and matches nothing in its unknown group. It is never silently assigned the nearer value.

## 5. Additional whole-crop attributes I propose (beyond Dustin's list)

Each with its reasoning in one line; data status from Priya's inventory.

1. **Sowing method** — *in the set (§1).* A grower's first practical question is "can I direct-sow this or do I need trays and a heat mat?" — and the data is already live for 120/124 crops with a proven filter pattern to copy.
2. **Height class** (Short / Medium / Tall, derived from the crop's typical height span) — *later, rides the maturity pass's extraction.* Cutting-garden planning is spatial: what goes at the back of the bed is a height question, and the same Floret Details lines that carry days-to-maturity carry height, so this costs the pass nothing extra.
3. **Sun exposure** (Full sun / Part shade) — *later, same extraction.* The other spatial planning fact; crop-level sun is nearly always uniform, making it one of the most trustworthy rollups — but it ships only when the sourced values exist, not before.
4. **USDA zone** ("hardy in my zone") — *not proposed for this filter set.* The data is prose-only today, and for the annuals that dominate the catalog a zone filter promises a survival answer zones don't give annuals (they govern timing instead); adding it here would teach the wrong lesson. It belongs, if anywhere, beside the ZIP/zone utility the facts schema already contemplates — flagged for a future conversation, deliberately excluded now.
5. **Has seed for sale** — *not proposed as a filter group.* It's true of the whole crop and the data is live, but it's catalog state, not a plant attribute; mixing "what the plant is" with "what we currently list" in one filter block muddles both. The crop cards already show availability; leave it there.

## 6. Dependencies and build order (for Mina's brief)

| Build | Groups | Blocked on |
| --- | --- | --- |
| First | Role · Season · Life cycle · Sowing method | Role assignment pass (Willa's mapping, in flight); life-cycle normalization (small data pass); Dustin's yes on Life cycle |
| Second | Days to bloom · Bloom season (+ Height, Sun if adopted) | Germination/maturity + bloom-time data pass — which itself waits on Dustin's disagreement-rule call inside that project |

Nothing in the first build's layout changes when the second build's groups arrive: the slots, order, tag pattern, and URL scheme are all set by this draft.
