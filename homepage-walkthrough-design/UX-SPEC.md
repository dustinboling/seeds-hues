# UX SPEC — Seed Directory homepage: welcome + feature walkthrough

- **Surface:** seeds.hues.flowers homepage (`/` only). Every catalog route — `/crop`, `/variety`, `/seller`, `/search`, detail pages — is untouched.
- **Commission:** Dustin, 2026-12-02 (voice call). Crops come off the homepage; the homepage becomes a welcome + walkthrough of the app's features; a named seller-invitation section points to the existing `/add-your-farm` flow.
- **Author:** Nadia (UX specialist). Copy is Wren's pass next — this spec names each section, its job, its content elements and their order, and where live counts slot in as data placeholders. It does not write final wording.
- **Positioning reframe (Dustin, 2026-12-02, ~09:54 PT — binding, supersedes the original brief where they differ):** this is a **discovery site** for people who are new to cut flowers — visitors learning what is out there, what the basic varieties to get going with are, and what else they can add. It is **not** a hard-to-find-seed hunting site. The walkthrough is learning-first, curious, and welcoming (§2, first bullet; §4.1; §4.3), treasure-hunt framing is retired wherever it currently lives (§1 finding 6), and no capability the catalog does not have today may be promised (§2, capability honesty).
- **Status:** Ready for Hue. No fork requires Dustin's decision (see §9).

---

## 1. Audit of the current homepage (before designing)

Read from `origin/main`: `app/pages/index/+Page.tsx`, `+data.ts`, `+config.ts`, `app/src/components/home/HomeBrowse.tsx`, the data path behind them (`app/src/server/browse-route.ts` → `resolveHomeBrowse`, `app/src/data/load.ts` → `loadHomeData` / `HomeData` / `HomeBrowseData`), the serving invariant (`app/src/server/edge-cache.ts` → `shouldBypassStaticAsset`), plus `SPEC-CANONICAL.md` and `SEASON-FILTER-REPORT.md`.

Current order: hero (theme art, eyebrow, H1, lede, `SearchForm`, live coverage line) → C3 Vine & Pods motif divider → "Recently restocked and newly listed" (live feed, 6 events) → "Browse by crop" (`HomeBrowse`: count line, Season + Sowing-method strips, applied-filter row, packet-card grid) → "How this directory works" (3 cards).

Findings, in severity order:

1. **The crop grid misrepresents the catalog (the commission's trigger, confirmed in source).** At rest, `HomeBrowse` slices the ordered crop list to `HOME_CROP_CAP = 12` of 124 and lifts the cap only when a filter is active. A cap line does exist — "Showing {n} of {total} crops — see all crops" (`data-testid="home-crop-cap"`) — but it renders *below* the grid, after twelve full packet cards, in the smallest text on the section. Dustin's read is correct: nothing at the point of first contact says "partial." A disclosure placed after the thing it qualifies does not disclose. (Heuristics: visibility of system status; match between system and the real world. The fix is removal per the commission, not a louder cap line — see §5, Ruling context.)
2. **The page explains itself last — and only explains mechanics.** "How this directory works" — the only teaching section on the page — sits *after* both content sections it explains, and what it teaches is purely transactional (find → sellers → buy): nothing on the current homepage teaches a newcomer anything about cut flowers themselves — no focals, no fillers, no basics — which, per finding 6, is the learning the actual audience came for. First-time visitors meet a restock feed and a filterable grid before they are told what a listing is, what "as last seen" means, or that there is no checkout here. The Paradox of the Active User: people start using the surface immediately and learn by doing; teaching that arrives after the doing is decoration.
3. **The recent feed leads with jargon a newcomer cannot parse yet.** "Restocked" / "Newly listed" event labels, availability badges, and checked dates are meaningful only once the directory's model is understood. As the second section on the page, the feed spends the visitor's freshest attention on the content that needs the most context.
4. **The homepage filter strips teach a wrong, narrower mental model.** The Season + Sowing-method strips on `/` filter *crops* (units = crops, single-select, counts exclude their own group). The same-named strips on `/variety` filter *varieties* across five groups (`season`, `method`, `lifeCycle`, `hue`, `smallFarm` — verified in `VarietyBrowse.tsx`). Same labels, different units, different result sets, different scope: a consistency violation that makes the fuller, real filter surface harder to learn, and a homepage surface that exists only to scope a grid the homepage should not be carrying.
5. **Two audiences, no acknowledgement of the second.** Sellers — the directory's supply side — get no presence on the homepage at all. "Add Your Farm" exists in the desktop header nav (lg only) and the `/add-your-farm` flow, but the homepage never invites. For a directory whose value is coverage, the invitation is a feature, and it is currently undiscoverable from the front door on a phone.
6. **The page's positioning is wrong for its actual audience (Dustin's reframe, 2026-12-02).** The directory serves people who are *not yet familiar with cut flowers* — people who want to start growing or farming flowers and don't yet know the types, the fillers, or what gets planted when. The current homepage instead speaks to a hunter tracking down a scarce variety, in at least three places, all verified in `+Page.tsx`: (a) the hero eyebrow — "Hard-to-find flower seed · stock as last seen · direct links"; (b) the hero lede, which opens on scarcity ("Some flower seed is hard to track down — a variety may turn up at only one seller, under a slightly different name, or not at all this year"); (c) the first "How this directory works" card, headed "Hard to find, in one place." A newcomer who has never heard of a filler flower reads all three as "this site is not for me" — the exact visitor Dustin says the site is for. All three framings are **retired** by this spec (§4.1, §4.3); the H1 is reframed with them (§4.1). This finding also corrects an earlier draft of this audit, which praised the lede as already teaching the model: its *mechanics* (who has it → stock → checked date → direct link) remain true and are preserved in Step 3, but its scarcity framing is the problem, not a strength.
7. **What is working and must survive:** the hero's machinery, not its message. The search form is the front door with a correct no-JS floor (plain GET to `/search`, combobox only after hydration); the coverage line is live-count proof of scale rendered from the data hook; the theme art and the hero's layout are settled. Of the three "How this directory works" cards, two are clean raw material ("A checked date on every listing"; "No checkout," which carries the settled string, §2) and one is retired for framing (finding 6c). The redesign keeps the machinery, replaces the message, and re-sequences around both.

---

## 2. Settled rulings this spec follows (flagged, not overridden)

- **Discovery positioning (Dustin, 2026-12-02, ~09:54 PT — binding).** The directory is a discovery and learning site for people new to cut flowers: learning what is out there, the basic varieties to get going with, and what else they can add — in Dustin's framing, for people who "want to start farming flowers, but they don't know what types of fillers and flowers and what's in season when." Consequences carried through this spec: the walkthrough's shape is a learning path, not a hunting path (§4.3); the words and frames of treasure-hunting — hard-to-find, rare, scarce, track down, hunt — appear nowhere in homepage copy (§1 finding 6 names the three current violations; §10 adds a grep gate); search is presented as one tool among several, for visitors who already have a name in mind — not as the site's premise.
- **Capability honesty (Dustin, 2026-12-02 — binding).** The catalog carries **planting class** — the existing `season` facet, whose values are cool-season hardy annual vs. warm-season tender annual: when a crop is sown/started, not when it blooms. The catalog does **not** carry bloom season (no early-spring → fall bloom-time data exists yet; it is being scoped separately, outside this spec). Therefore: no homepage element may promise, imply, or visually suggest bloom-time filtering, a bloom calendar, or "what's in bloom when" discovery. Where the learning content touches "what's in season when," it is framed only as what the site genuinely supports today — learning the planting classes and browsing by crop (§4.3, Step 2) — and the season facet is always named as a planting class in plain words (cool-season / warm-season), never shortened to "season" in a way a newcomer could read as bloom time. If bloom-season data ships later, featuring it needs a new direction from Dustin; this spec does not pre-build the slot.
- **"We don't sell seed."** — exact string, straight apostrophe, settled copy. It survives verbatim on the homepage, in Step 3 of the walkthrough (§4.3). The current implementation renders it unescaped on purpose (React would entity-escape the apostrophe); the build keeps that treatment or an equivalent that produces the exact bytes.
- **PR #90 / Quinn F1 invariant (load-bearing).** Static-asset matching ignores the query string, so `shouldBypassStaticAsset` bypasses the resting prerender for: (a) `/` or `/index.html` carrying a `season` or `method` parameter (any value), and (b) any `.pageContext.json` request carrying a query string. `/?season=cool` and `/?method=…` must keep returning **200, server-rendered, never the resting prerender, never an error**. Ruling 3 (§5) designs what those URLs render; the bypass itself is not negotiable and the build must not "simplify" it away now that the grid is gone — the temptation to delete it is exactly the regression PR #90 fixed.
- **Motif placements.** The C3 Vine & Pods motif (`HomeMotifDivider`) is the settled ornament for the hero → first-major-section break on the homepage (PR #48; Motif B placement guidance: centred ornament for major breaks, not a general divider). It stays in that slot — the section after the hero changes, the break does not. The two `PodDivider` bundles (cosmos, sunflower) are the homepage's rotating single-plant bundle dividers; both stay, reassigned to the new section breaks (§4). The footer-adjacent motif centrepiece and its bundle-ending suppression rule are outside the page body and unchanged.
- **Decision 27 (SPEC-CANONICAL, 2026-11-22).** Zero-seller variety pages stay indexable. Consequence here: the waitlist is a real, load-bearing feature of the catalog — a substantial cohort of varieties has no seller yet — so it earns a named place in the walkthrough (§4.4), not a footnote.
- **Decision 26 (open directory, 2026-11-19).** Any US seller may be listed; "small" is a badge, not a listing test; "Add Your Farm" keeps its name. Consequence here: the invitation section (§4.6) addresses farms *and* seed companies of any size — the spec's audience note to Wren is "do not write small-farms-only language," and the CTA points to `/add-your-farm` under its existing name.
- **Decision 28** (variety prose names no seller) does not touch the homepage directly, but it sets the pattern the walkthrough follows: homepage copy names no individual seller. The recent feed's seller links are listing data, not prose, and are unaffected — they stay as they are.
- **Bea's prerender rule.** `/` stays `prerender: true` with live data loaded at build and regenerated on catalog-write invalidation (current `+config.ts` contract, unchanged). The JS-disabled prerendered HTML must carry the **full** walkthrough — every step, both feature cards, the invitation — never a metadata shell, never client-only content. Nothing in the walkthrough may hide behind a tab, accordion, or hydration gate.
- **Facet/filter history.** The homepage strips were restored in the SPA at production parity (PRs #88/#90) with v2 semantics. Removing them is a deliberate, Dustin-directed break from that parity — recorded here so the build does not treat it as an accident to be "restored" later. Season/method discovery has a surviving home (Ruling 3).

No conflicts found between the commission and the settled rulings. The one tension — PR #90's bypass existing *because of* the homepage filters — is resolved by Ruling 3, which gives the bypass a continuing job.

---

## 3. New section order (summary)

| # | Section | Job in one line |
| --- | --- | --- |
| 1 | Hero (reframed copy; search form + coverage line unchanged) | Welcome a newcomer, name the site as a place to discover and learn cut flowers, hand them search, prove scale with live counts. |
| — | C3 Vine & Pods motif divider | Settled major-break ornament between hero and the page's teaching body. |
| 2 | Walkthrough, Part 1 — the learning path in 3 numbered steps | Teach in the order a newcomer learns: the basics (focals & fillers) → discover what else exists → see who has it and buy at the seller's shop. |
| 3 | Walkthrough, Part 2 — two feature cards (seller shop pages; waitlist) | Cover the two real features that are branches off the journey, not steps in it. |
| — | Pod divider (cosmos bundle) | Bundle break between the teaching body and the live proof. |
| 4 | Recently restocked and newly listed (moved, unchanged data) | Live proof the directory is checked and current — now read *after* the visitor knows what a listing is. |
| — | Pod divider (sunflower bundle) | Bundle break before the second audience's section. |
| 5 | Seller invitation — named section, CTA to `/add-your-farm` | Invite farms and seed companies to add themselves, as the page's deliberate ending. |
| — | Footer (unchanged; motif centrepiece rule unchanged) | — |

One job per screen-section, one primary action per section: hero → search; walkthrough → its step links; recent → listing links; invitation → the single `/add-your-farm` CTA.

---

## 4. Section-by-section spec

### 4.1 Hero — keep the machinery, reframe the message

Elements, in current order: theme art (LCP image; above the headline on phone, right column on desktop), eyebrow, H1, lede, `SearchForm`, coverage line. The art, layout, search form, and coverage line are unchanged in function and data. The **eyebrow, H1, and lede are reframed** under the discovery positioning (§2) — this is the one place the original "hero stays" instruction is superseded by Dustin's later, binding direction, and it is flagged here rather than silently overridden:

- **Eyebrow — replaced.** The current eyebrow ("Hard-to-find flower seed · stock as last seen · direct links") is retired entire: its first clause is the lead treasure-hunt violation (finding 6a). Wren writes the replacement; its job is to name the audience and the offer in discovery words — new to cut flowers, learning what to grow — and it may keep the eyebrow's factual tail (stock as last seen · direct links are true mechanics, not framing) if it earns its space.
- **H1 — reframed.** The current H1 ("Find where to buy any flower seed") is a hunter's headline: it assumes the visitor already knows what they want. The replacement's job (Wren writes it): welcome a newcomer and promise discovery/learning first, buying second — the directory as the place to learn what cut flowers exist and find where to get them. It stays one line at phone width, plain words, no jargon ("focal," "filler" are taught in Step 1, not assumed in the H1).
- **Lede — reframed.** The current lede's opening scarcity sentence is retired (finding 6b). The replacement's structure, in order: (a) what this place is — a directory for discovering cut flower varieties, especially for people starting out; (b) the breadth, in placeholders (`{{varietyCount}}` varieties, `{{cropCount}}` crops, `{{sellerCount}}` sellers); (c) the mechanics the old lede taught, kept because they are true and reassuring — each variety's page shows who has it, stock as last seen, the date checked, and a direct link to the seller's shop. Search-by-any-name may be mentioned here as a convenience for visitors who arrive with a name in mind (aliases are a real catalog feature), but as a subordinate clause — never the lede's opening premise.
- The data path is unchanged: coverage line renders from `counts` + the coverage-derived aggregates (§6). Placeholders in the line stay exactly the live ones — `{{varietyCount}}`, `{{cropCount}}`, `{{withSellersCount}}`, `{{sellerCount}}`, `{{listingCount}}`, `{{lastUpdated}}` (friendly date, omitted when null, as today).
- The build may not hard-code any count anywhere on this page. (The figures in the commission brief — 869 / 124 / 83 — are a snapshot of the day, not copy.)
- No new elements are added to the hero. In particular, no second CTA ("browse crops," "add your farm") joins the hero: one primary action, and the invitation gets its own section with its own weight (§4.6) instead of competing at the top.

### 4.2 Motif divider — keep in slot

`HomeMotifDivider` (C3 Vine & Pods) stays directly after the hero. Its settled job is "major break after the hero"; the walkthrough is the major section that now follows. Decorative, `aria-hidden`, as today.

### 4.3 Walkthrough Part 1 — the learning path, 3 numbered steps

**Form: a real ordered list.** `<ol>` semantics, visible numerals, one column stacked on phone (390px), three columns on desktop (the existing `home-how-grid` layout pattern carries over). Numbering is honest here — but what it numbers has changed under the reframe: not a hunter's sequence (search → compare → buy) but a **newcomer's learning path**, in the order a person new to cut flowers actually builds understanding: learn the basics → discover the breadth → get the seed. (Full form justification: Ruling 1, §5.)

Section heading: the existing section name "How this directory works" is retained as the spec name; Wren may retitle, but the heading must keep the section's promise — a welcoming orientation for someone starting out, in the visitor's words, no jargon, no hunting language.

Each step has: numeral, a short heading (Wren), one short paragraph (Wren), and exactly one link — the step's own exit into the app. Content elements per step:

- **Step 1 — Start with the basics: focals and fillers.** Job: teach the two words a newcomer needs before any catalog makes sense, in plain language, right here on the homepage — this step is the homepage's own learning content, not a feature claim. Elements, in order: (a) what a **focal** flower is — the flowers a bouquet is built around; (b) what a **filler** is — the supporting flowers and foliage that fill a bouquet out; (c) that a starter patch needs both kinds, so the basics are a mix, not a single flower. Keep both definitions to a clause each — this is orientation, not a lesson; depth lives on the crop pages. The step's link points to `/crop` — the full crop index, where the visitor can meet the actual crops behind the two words. Do **not** spec or imply a focal/filler filter, tag, or category browse: none exists in the catalog today (capability honesty, §2). The concept is taught; the browsing is by crop.
- **Step 2 — Discover what else you can grow.** Job: open the catalog up as a field to explore, for a visitor who now knows the basics and is curious what else exists. Elements, in order: (a) browse everything — the link into `/variety`, carrying the live placeholders `{{varietyCount}}` varieties across `{{cropCount}}` crops; (b) narrow by **planting class** — cool-season hardy vs. warm-season tender, named in plain words as *when each kind gets started* (sown/started early and hardy, or started after frost) — this is the existing `season` facet, honestly described: it is about planting, and this step must never phrase it as when things bloom (§2, capability honesty); (c) the other real narrowings on `/variety`, named plainly: sowing method (direct sow / start indoors), life cycle, colour, small farms; (d) search, in its proper place — one closing clause for the visitor who already has a name in mind: search finds it by any name it goes by (aliases are a real catalog feature). This step is also where season/method discovery is *taught* on the homepage after the strips go (Ruling 3); the filters themselves live on `/variety`. No filter controls on the homepage.
- **Step 3 — See who has it, and buy it at their shop.** Job: once a variety has caught the visitor's eye, its page is where discovery turns into getting seed — and the no-checkout expectation is set *before* the first click-out, so the outbound jump reads as the design, not a bounce. Elements, in this order: every seller who carries the variety sits on its one page; packet sizes as listed by each seller; stock state **as last seen**; the date it was checked; the settled string **"We don't sell seed."** verbatim, early in the step's text — it is the step's load-bearing sentence, not a disclaimer at the end; every Shop button goes straight to the seller's own shop (the listing's own product page, per the settled outbound-URL ruling). The existing `/about/data` link ("About the data") stays attached to this step, where the current "No checkout" card already carries it. Do not link a specific variety as an example (decision 28's no-favourites pattern, and a named example would age).

Absorption map for the current cards: "A checked date on every listing" → Step 3; "No checkout" → Step 3, entire. "Hard to find, in one place" → **retired, not absorbed** (finding 6c) — its one true fact, that every seller of a variety sits on that variety's page, survives inside Step 3's first element, reframed as a convenience of discovery rather than a triumph of hunting.

### 4.4 Walkthrough Part 2 — two feature cards

**Form: an unnumbered card pair**, visually grouped with Part 1 under the same section heading (Gestalt: common region + proximity — one walkthrough, two groups), but *not* numbered and not styled as steps. These are branches, not sequence: a visitor takes them only when their situation calls for them. Giving them numerals would promise an order that does not exist.

Sub-group introduction: one short line (Wren) that frames the pair as the two things beyond the main loop. No separate H2 — the pair lives inside the walkthrough section, cards carry H3s, matching the current card hierarchy.

- **Card A — Seller shop pages.** Job: every seller in the directory has a shop page gathering everything they list. Elements: (a) what a shop page holds — that seller's listings in one place (seller detail carries the full listing set, location, ordering notes); (b) the link: `/seller` (the seller index). Placeholder available: `{{sellerCount}}`. This card is also the invitation section's quiet preview — a browsing visitor who later sells has already seen what a shop page is before §4.6 asks them to make one.
- **Card B — Waitlist.** Job: a variety nobody carries yet is not a dead end. Elements, in order: (a) varieties with no seller yet carry a waiting list on their page; (b) joining takes an email address, with text alerts as the second channel (the shipped `WaitlistBlock` offers email and text — spec both, in reader words: "email" and "text," never "sms"); (c) alerts start once the contact is confirmed (the shipped flow verifies by code — the card says alerts follow confirmation, without teaching the whole flow here). Placeholder: `{{noSellerCount}}` — varieties cataloged with no seller yet, derived from data already on the page (§6), never hard-coded. No form on the homepage: the signup lives on the variety page where the visitor's intent is specific; the card's link points to `/variety`.

### 4.5 Recently restocked and newly listed — kept, moved here

Same section, same data (`recent`, 6 events), same row anatomy (variety link, seller link, event label, friendly date, availability badge), same empty state ("Nothing new yet." — Wren may re-voice, the state must exist). What changes is only position and therefore meaning: after the walkthrough, the feed reads as evidence — *this is the checking the walkthrough promised, happening* — instead of as unexplained jargon. It keeps its H2 and its identity as a live feed; it is demoted in sequence, not in styling weight. Full justification: Ruling 2 (§5).

The two `PodDivider` bundles reassign to the new breaks: cosmos between the walkthrough and this section, sunflower between this section and the invitation. Both stay homepage bundle dividers per the rotation ruling; no new ornament is commissioned.

### 4.6 Seller invitation — named section, page ending

**Placement: last content section on the page**, after the recent feed. **Weight: a full-width band** — a visually distinct common region (the site's deeper ground tint, framed as the hero's plate is framed), H2 at the same size as the page's other H2s, one primary-style CTA button. It is the heaviest section after the hero, deliberately: it must read as a named invitation, not a line buried in the steps (the commission's explicit bar). Full justification: Ruling 4 (§5).

Elements, in order:

1. **Its own H2** naming the invitation (spec name: "Sell seed? Join the directory" is Wren's to write — the heading must name the audience and the act, in plain words; it must not borrow the flow's name as its only text).
2. **One short paragraph** (Wren): what listing means, in the terms the walkthrough just taught — your own shop page, your listings beside every other seller of the same varieties, buyers sent straight to your shop. Warm invitation, not sales pitch; no fees, rankings, or reach promises (none exist in the product — do not invent them).
3. **Proof line** with the live placeholder: the count of sellers already listed, `{{sellerCount}}` — the same datum as the hero's coverage line, reused, no new fetch.
4. **The CTA**: one button-styled link, ≥44px target, to `/add-your-farm`. Label spec: an action phrase naming the destination's own name ("Add your farm" is the flow's settled name — decision 26 — and the label should carry it or plainly contain it, so the promise and the landing page's title match: information scent end to end).
5. Audience scope note for Wren: farms *and* seed companies, any size, US sellers (decisions 26 + 7). The section speaks to a seller who has never heard of the directory; it assumes nothing.

No form, no email capture, no second CTA in this section. The `/add-your-farm` page owns the form (including its no-JS floor and Turnstile behaviour, both unchanged).

---

## 5. The four rulings

### Ruling 1 — Walkthrough form: hybrid. Numbered steps for the learning path, unnumbered cards for the branches.

**Justification.** The app's features split into two kinds, and the form must not lie about either. Under the reframe the numbered spine is a learning path — basics → discovery → getting seed — which is a true sequence for the site's actual audience: a newcomer genuinely does need "what is a filler?" before a catalog of 124 crops means anything, and does meet sellers only after a variety has caught their eye. Numbering it teaches that order for free (Serial Position: the first and last steps are the ones remembered — the basics first, "We don't sell seed." last, which is exactly the pair a newcomer most needs). Shop pages and the waitlist are conditional branches; numbering them would invent a sequence and inflate the path to five steps a first-timer believes they must complete. Three steps + two cards also respects the working-memory budget (Miller: chunk into meaningful groups — a group of 3 and a group of 2, not a flat 5), keeps one visual system (the existing card grid) doing both jobs, and honours the playbook's onboarding rule: no front-loaded feature tour — this walkthrough is not a slideshow or a dismissible overlay; it is the page's own content, scannable, skippable, and fully present without JavaScript. Of the existing three cards, two are absorbed and one is retired for framing (§4.3 absorption map); the settled string lands in Step 3.

### Ruling 2 — "Recently restocked and newly listed": **keep, move** to after the walkthrough.

**Justification.** It is not a feature and does not belong in the walkthrough — but it is the homepage's only *live proof*, and proof is doing real work on a directory whose entire trust claim is "we check, and we date it." Dropping it would leave the walkthrough's Step 3 promise ("stock as last seen, with the date we checked") asserted but nowhere demonstrated on the page, and would waste data the hook already loads at zero additional cost. Keeping it in its current slot is the failure the audit names: context-free jargon spending the visitor's freshest attention. Moved below the teaching, the same rows become the demonstration of the lesson — recognition instead of recall. It also preserves continuity for returning visitors, for whom the feed is the homepage's news; they lose its position, not its presence.

### Ruling 3 — The filter strips go with the grid; `/?season=…` and `/?method=…` render the new homepage **plus a moved-filters notice**, server-rendered, 200.

**What the URLs render.** The bypass in `shouldBypassStaticAsset` stays exactly as it is (both cases: the `/` + season/method case, and the `.pageContext.json` + any-query case). Those requests reach the renderer, and the data hook forgivingly parses `season` / `method` from the query — the same forgiving parse `resolveHomeBrowse` performs today (unknown values never filter, never error). Then:

- **At least one parameter parses to a known filter** (season: `cool` | `warm`; method: `direct` | `trays`): the server renders the full new homepage, with **one additional slim notice strip inserted directly under the hero** (above the motif divider). The strip, in plain words (Wren voices it; elements fixed here): (a) it names the filter(s) the link carried, in display words ("Cool season", "Direct sow" — both, if both arrived); (b) it states that crop browsing by season and sowing method now lives with the full variety browse; (c) it carries **one primary link** to the equivalent filtered view, `/variety?season=cool` (carrying both parameters when both arrived — `/variety` accepts exactly these parameter names and values today), and **one secondary text link** to `/crop` for visitors whose intent was the crop index itself. The strip is ordinary server-rendered content — present in the SSR HTML and in the `.pageContext.json` data for client-side arrivals — not a toast, not a live region, not dismissible chrome. A visitor who ignores it has lost nothing: the homepage below it is complete.
- **No parameter parses to a known filter** (e.g. `/?season=banana`, `/?method=`): the request still bypasses and server-renders (200), and renders the plain new homepage with no strip. Forgiving as today: a junk value is ignored, never an error, never a 404 — home never 404s.
- **No parameters:** untouched. The resting prerender serves, exactly as Bea's contract has it today.

**Where season/method discovery lives instead.** On `/variety`, which already carries both filters (plus life cycle, colour family, and small farms) in its shipped browse — the homepage strips were always the subset; now the subset's home is the real surface. The homepage teaches the move in two places: Step 2 (§4.3) names planting class and sowing method as ways to narrow the browse, and the notice strip catches the legacy/shared links at the moment of need — teaching at the moment of need being the playbook's standing alternative to tours and docs. `/search` results also carry season/method filters today and are unaffected.

**Why not the alternatives.** *Silent ignore* (render the plain homepage, say nothing) keeps the letter of the invariant but breaks its spirit: a shared link promising "cool-season crops" would land on a page that never mentions season — the link's information scent dies at the door, and the sender's intent is silently dropped. *A redirect* to `/variety?season=cool` is ruled out by the invariant itself, which specifies 200. *Keeping a filtered crop grid* for these URLs is keeping the section Dustin removed, reachable by the back door — the partial-grid problem in a trench coat. The notice strip is the only option that preserves the URL, the intent, and the removal at once.

**Build consequences (named so they are not discovered):** the tests that guard this behaviour — `app/tests/build/home-filter-routing.test.ts` and the `HomeBrowse` suites (`tests/dom/home-browse.test.tsx`, `tests/unit/home-browse.test.ts`) — must be **rewritten to the new expectations, not deleted**: bypass still happens, filtered requests still never receive the resting prerender, and the assertions change from filtered-grid contents to (200, SSR, notice strip present with the correct `/variety` href, no crop grid). `home-recent.test.tsx` and the coverage-line assertions stand. `HOME_CROP_CAP` and `HomeBrowse` become homepage-dead; whether the component is retired or kept for other surfaces is the build's call — no other surface imports it today (the `/crop` index renders its own grid and is untouched either way).

### Ruling 4 — Farm invitation: **last section, full-width band, one CTA** — the page's deliberate ending, weighted second only to the hero.

**Justification.** Two audiences share this page, and sequence is how the page respects both. The visitor's job (find seed) is the primary job: it gets the hero, the walkthrough, and the proof, uninterrupted — placing the invitation earlier would tax every buyer visit with a seller pitch and split the page's one job in two (Hick: staged decisions beat parallel ones). But last is not least here: the Peak-End Rule says an experience is judged by its peak and its *end*, so the ending is a position of weight, and this design spends it on the invitation deliberately. A seller arriving from a shared link or a search lands, is first taught by the walkthrough exactly what being listed means (your varieties discoverable in the browse alongside everyone else's, your listings dated and checked, buyers sent to *your* shop, a shop page of your own — Cards and Steps that double as the invitation's explanation), meets the live feed as evidence the directory is active, and *then* is asked. The ask arrives informed, which is what makes it an invitation rather than a pitch. The band treatment (distinct ground, full width, H2 at full section size, primary CTA) gives it presence that a card among cards never would — meeting the commission's "not a line buried in the steps" bar — while the header nav's existing "Add Your Farm" (lg) and the footer keep secondary paths for the seller who already knows. One CTA only: a second action in the band ("see seller pages" / "browse first") would demote the invitation back into a crossroads.

---

## 6. Data contract — what the homepage needs from the data hook

The hook stays `app/pages/index/+data.ts` → the home resolver in `app/src/server/browse-route.ts`. The page's `Data` type changes shape as follows. **No new API calls are introduced; the homepage gets lighter.**

**Keep (unchanged shape, unchanged cache entries):**

| Field | Source today | Consumed by |
| --- | --- | --- |
| `counts: CatalogCounts` (`varieties`, `plants`, `sellers`, `listings`) | `api.counts(...)`, cache key `counts` | Hero coverage line + hero lede; placeholders `{{varietyCount}}`, `{{cropCount}}`, `{{sellerCount}}`, `{{listingCount}}` across hero, Step 2, Card A, §4.6 proof line |
| `coverage: ApiCoverageItem[]` | `api.coverage()`, cache key `coverage` | Only two aggregates are consumed — `withSellers = Σ varieties_with_sellers` and `lastUpdated = max(last_updated)` — by the hero coverage line and the derived placeholder below. The hook may keep returning the array (the `counts`/`coverage` cache entries also serve `/llms.txt`; do not orphan their path registrations) or return the two aggregates pre-computed; the page must not re-derive them in two places. |
| `recent: ApiRecentItem[]` (6) | `api.recent(6)`, cache key `recent` | §4.5 feed, unchanged |

**Add (derived in the resolver, no fetch):**

| Field | Derivation | Consumed by |
| --- | --- | --- |
| `legacyFilterNotice` | Forgiving parse of the raw query (`season`, `method` groups only, exactly as `readBrowseFiltersForGroups(sp, ["season","method"], "single")` parses today). `null` when neither parameter yields a known value. Otherwise: the parsed filter state, its display labels, and the pre-built target href (`/variety?…` carrying the parsed parameters in canonical form). | §5 Ruling 3 notice strip |
| `noSellerCount` (placeholder `{{noSellerCount}}`) | `counts.varieties − withSellers` — arithmetic over fields already loaded. | Card B (waitlist) |

**Drop (the redesign's whole data saving):**

| Field | Notes |
| --- | --- |
| `browse: HomeBrowseData` (`state`, `counts`, `items`, `total`) | The crop snapshot goes with the grid. Consequences the build must carry through: `loadHomeData` no longer needs the `api.listCrops()` read *for the homepage* (the shared `crops` cache entry itself stays — `/crop` and `/llms.txt` consume it; only the home path registration is the build's to adjust), and `cropBrowseCounts` / the read-side crop filtering run no longer execute per home render. Filtered homepage SSR (Ruling 3) therefore renders *less* per request than today's filtered grid did — the bypass's cost goes down, not up. |

Prerender behaviour is unchanged: the bare `/` prerenders with live data at build and regenerates on catalog-write invalidation; query-carrying requests bypass to SSR per Ruling 3. The walkthrough, cards, feed, and invitation are all in the prerendered HTML (Bea's rule, §2).

---

## 7. Removals and non-changes (scope fence)

**Removed from the homepage:** the "Browse by crop" section entire — `HomeBrowse` grid, the Season and Sowing-method strips, the applied-filter row, the count line (`filter-result` live region), the cap line, the "All crops" section link. (The `/crop` index keeps its own "All crops" destination role; the walkthrough's Step 1 and the notice strip link there where specified.)

**Untouched:** `/crop` and every catalog route; the hero's search form and its no-JS floor; `+config.ts` prerender + cache headers; the WebSite + Organization JSON-LD; the header, tab bar, and footer; `/add-your-farm` itself; the waitlist flow itself. **One conditional exception:** `head.ts` / `SITE_DESCRIPTION` — if the site title or meta description carries hard-to-find framing, it is reframed with the hero (§4.1) and Bea is notified; if it is already discovery-neutral, it stays untouched. Wren checks the actual strings before the build assumes either way. PWA/SPA behaviour unchanged — this is a content re-sequence of one route, with no new client-side interactivity anywhere on the page (the walkthrough is static server-rendered content; the only interactive elements are links, the existing search form, and the existing feed links).

**Flag for Hue → Bea (not a blocker):** the homepage stops linking to 12 crop detail pages. Internal linking to the full crop set survives via `/crop` (linked from Step 1's orbit, the notice strip, nav, and tab bar) and the sitemap is unchanged, but Bea should have the change on her record for the post-launch indexation reads.

---

## 8. States, responsive, and accessibility requirements

- **Phone-first (390px) is the primary layout; desktop (1280px) is a proper wide layout** — steps and cards go three-across / two-across on desktop via the existing grid patterns; nothing is a squeezed phone column centred on a wide screen.
- **States designed:** recent feed empty ("Nothing new yet." — kept); coverage line without a `lastUpdated` (segment omitted — kept behaviour); `legacyFilterNotice` absent (the common case — no reserved empty strip space, no layout shift: the strip exists only in SSR responses to filtered URLs, which are never the prerender, so CLS budget is unaffected on the resting page); data-hook failure behaviour unchanged from today (out of scope).
- **320px / 200% text:** steps, cards, strip, and band reflow without horizontal scroll, clipping, or overlap; the notice strip's two links stack rather than squeeze.
- **Semantics:** one H1 (hero). H2 per section in page order. Steps are a true `<ol>` with H3 headings; feature cards H3 under the walkthrough H2. Step numerals are content, not colour-only decoration. The notice strip is a plain section of the page (it is initial render, not a change — no `aria-live`, no `role="alert"`).
- **Targets and focus:** every link/CTA ≥44px effective target with clear space; the invitation CTA is button-sized, not a text link. Focus order follows DOM order (hero → walkthrough → feed → invitation); focus is never hidden behind the mobile tab bar — the band's CTA must clear it at the page's end on a phone viewport.
- **Contrast:** all text/background pairings, including the invitation band's tinted ground and the strip, measured to WCAG 2.2 AA (4.5:1 normal text) with a tool, not by eye; selected/disabled states do not exist on this page's new content, so no state-contrast exceptions are needed.
- **Reduced motion / forced colours:** the new content introduces no motion; band and strip meanings survive forced-colours mode (borders/regions are structural, not colour-only).

## 9. Forks for Dustin

**None.** All four decisions the commission left open are ruled above with reasons, and each sits inside the direction Dustin already gave (crops off; walkthrough; named invitation). The nearest candidate — whether legacy filtered URLs should explain themselves or land silently — is a UX judgment with a clear playbook answer (teach at the moment of need; never drop a visitor's intent silently), so it is ruled, not escalated. If Dustin dislikes the notice strip when he sees it on his phone, removing it is a one-section change that touches nothing else in this spec.

## 10. Verification checklist for the build's handoff (playbook standard)

- [ ] Screenshots of the real rendered surface at 390px and 1280px, full page, every section — shown before anything is called done.
- [ ] No-JS check: the prerendered `/` HTML contains the complete walkthrough (all steps, both cards, the invitation, the exact string "We don't sell seed." with a straight apostrophe in the served bytes).
- [ ] Filtered-URL matrix, over HTTP against the built app, no JavaScript: `/?season=cool` → 200 SSR (not the resting prerender bytes), notice strip present, primary link exactly `/variety?season=cool`; `/?method=trays` → strip, `/variety?method=trays`; `/?season=warm&method=direct` → strip naming both, href carrying both; `/?season=banana` → 200 SSR, no strip, no error; `/` → resting prerender, unchanged. Plus one `.pageContext.json` filtered request proving the data-path bypass still answers dynamically.
- [ ] Counts audit: every number rendered on the page traces to `counts` / `coverage` / the §6 derivations; a grep of the built page finds no hard-coded catalog totals.
- [ ] Framing audit (reframe gate): a grep of the served homepage HTML finds zero treasure-hunt language — "hard-to-find", "hard to find", "rare", "track down", "hunt" in copy contexts — and the eyebrow, H1, and lede read as discovery/learning per §4.1. (Code comments and this spec's own quotations of the old copy are not served copy.)
- [ ] Capability-honesty audit: no homepage text promises or implies bloom-time filtering, a bloom calendar, or "what's in bloom when"; every mention of the season facet names it as a planting class (cool-season / warm-season, when things are started); no focal/filler filter or category browse is promised anywhere — Step 1 teaches the concepts and links to `/crop` only.
- [ ] Keyboard walk of the full page: focus visible throughout, never obscured by header or tab bar, order matches §8.
- [ ] Screen-reader pass: step list announces as a list of 3; headings outline reads as the §3 order; seller names in the feed are links, not prose (decision 28 pattern intact).
- [ ] Targets measured in the DOM (both axes) at 390px: invitation CTA and all step/card links ≥44px.
- [ ] Contrast measured on the band and strip pairings; 320px + 200% text pass with no horizontal scroll.
- [ ] Installed-PWA pass: primary flow (search from hero, step link to `/variety`, invitation CTA to `/add-your-farm`) run in standalone mode; kill-and-restore mid-scroll returns place.
- [ ] Heuristic walk of the finished page recorded in the handoff, violations listed including any consciously accepted.

---

*End of spec. Next hands: Wren (copy for §4.1's reframed eyebrow/H1/lede and §§4.3–4.6, including the notice strip's wording — all under the discovery positioning and capability-honesty rulings in §2), then the bench build against §6's data contract and §10's checklist, then Quinn's gate.*
