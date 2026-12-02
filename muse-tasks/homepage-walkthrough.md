# Homepage — welcome + feature walkthrough (crops off the homepage)

## Why (Dustin's direction, 2026-12-02, voice call)

Three directions from Dustin, all binding:

1. **Crops come OFF the homepage.** "I don't like that we have crops on the homepage because I don't know it's confusing. Like it's not all of the crops and it's not noticeable that it's only showing a small amount of them." The "Browse by crop" section shows 12 of 124 crops and nothing at first contact says "partial." The `/crop` index is untouched — homepage only.
2. **The homepage becomes a welcome + feature walkthrough.** "We should have the homepage kind of point out the features of the app" / "maybe like a walkthrough on the homepage of what they can expect in the app." Plus, seconds later: "Inviting farms to add themselves to the directory" — the seller invitation is a NAMED section with its own heading and CTA to `/add-your-farm`, not a line in the steps.
3. **Positioning reframe (binding on all copy).** The directory is a DISCOVERY site for people new to cut flowers — "more of researching or learning what is out there for people that are just not familiar with cut flowers… people want to start farming flowers, but they don't know what types of fillers and flowers and what's in season when." NOT a hard-to-find-seed hunting site. No treasure-hunt framing anywhere. And **capability honesty**: the catalog carries planting class (cool-season hardy / warm-season tender — when a kind is started), NOT bloom season; never promise or imply bloom-time filtering, a bloom calendar, or "what's in bloom when." No focal/filler filter or category exists — the concepts are taught, browsing is by crop.

## Inputs (committed with this brief — read all four before writing code)

- `homepage-walkthrough-design/UX-SPEC.md` — Nadia's structure: section order, the four rulings, the data contract (§6), the verification checklist (§10). This is the structural source of truth.
- `homepage-walkthrough-design/COPY-DECK.md` — Wren's copy. Every string in §"The copy" below comes from it verbatim; the deck governs wording.
- `homepage-walkthrough-design/VISUAL-SPEC.md` — Mina's visual layer: exact classes, tokens, values, and measured contrast for every new element. The build implements these values; it does not redesign them.
- `homepage-walkthrough-design/LEAD-DECISIONS.md` — Hue's rulings on the specialists' flags (Step 3's one link = "About the data"; SITE_TITLE + SITE_DESCRIPTION both change; manifest must change with them).

## The new homepage (in page order)

1. **Hero — machinery unchanged, copy replaced.** Same art, layout, `SearchForm`, coverage line (same live placeholders from `counts`/`coverage`). Replace eyebrow, H1, lede with the copy below.
2. **Notice strip — ONLY when `legacyFilterNotice` is non-null** (see Data). Directly under the hero, before `HomeMotifDivider`. Plain `<section>`, no `role="alert"`, no `aria-live`, not dismissible. Dress per VISUAL-SPEC §5.
3. `HomeMotifDivider` — unchanged, in its slot.
4. **Walkthrough region** (one common region, `.home-how` geometry/ground — VISUAL-SPEC §§3–4):
   - H2: "New to cut flowers? Start here"
   - Part 1: `<ol>` of 3 step cards (`.home-how-grid` + `.card`), each: `<span class="home-step-num">N</span>`, H3, paragraph, ONE link as a ≥44px link row (`.tap` + `.home-section-link` pattern, `margin-top: 0.75rem`). Step 1's paragraph sets **focal** and **fillers** in `<strong>` (weight only).
   - Intro line (a `<p>`, no heading): "Two more things, here when you need them:"
   - Part 2: `<ul>` of 2 feature cards (new `.home-feature-grid`, 2-across ≥768px), same card family, NO numeral, H3 + text + one link row each.
5. `PodDivider` cosmos bundle.
6. **Recently restocked and newly listed — moved here, otherwise unchanged** (same data, rows, empty state "Nothing new yet.", same H2). No CSS change (VISUAL-SPEC §9 verified position-independence).
7. `PodDivider` sunflower bundle.
8. **Seller invitation band** (VISUAL-SPEC §6): full-content-width band on `--sys-color-bg-deep`, radius 18px, border 1px `--sys-color-border-strong`, padding 1.5rem 1rem (inline 1.5rem ≥768px), margin-block 1.5rem. Contents in order: H2 (`.home-section h2` values), paragraph (Newsreader body, `--sys-color-text-soft`, `max-width: 42rem`, margin-top 0.75rem), proof line (`.home-coverage` dress, margin-top 0.75rem), CTA row (margin-top 1rem) with `<a class="btn btn-primary btn-pill" href="/add-your-farm">Add Your Farm</a>`.
9. Footer — unchanged.

**Removed entire:** the "Browse by crop" section — `HomeBrowse`, its Season + Sowing-method strips, applied-filter row, count line, cap line, "All crops" section link — and the old "How this directory works" section (its two clean cards are absorbed into Step 3; the third is retired). `HomeBrowse` has no other importer (verified in UX-SPEC); retire the component and its homepage-only helpers (`HOME_CROP_CAP` etc.) with it.

## The copy (Wren's deck, verbatim — placeholders map to data, §Data)

- Eyebrow: `New to cut flowers · stock as last seen · direct links`
- H1: `Discover cut flowers, and where to get their seed`
- Lede: `This is a directory for discovering cut flower varieties, made especially for people who are starting out. It catalogs {{varietyCount}} varieties across {{cropCount}} crops, from {{sellerCount}} sellers. Each variety's page shows who has it, its stock as last seen, the date we checked, and a direct link to the seller's shop — and if you already have a name in mind, you can search for it by any name it goes by.`
- Step 1 — H3 `Start with the basics`; paragraph: `Every bouquet is built the same way. The **focal** flowers are the ones the bouquet is built around — the big, eye-catching blooms. The **fillers** are the supporting flowers and foliage that fill it out around them. A good starter patch grows both kinds, so the basics are always a mix, never a single flower.`; link `Browse all crops` → `/crop`
- Step 2 — H3 `See what else you can grow`; paragraph: `Once you know the basics, browse the whole catalog: {{varietyCount}} varieties across {{cropCount}} crops. You can narrow it by planting class — cool-season kinds are started early and are hardy, warm-season kinds are tender and start after frost — and also by sowing method (direct sow or start indoors), life cycle, color, and small farms. And if you already have a name in mind, search finds it by any name it goes by.`; link `Browse all varieties` → `/variety`
- Step 3 — H3 `See who has it, and buy it at their shop`; paragraph: `When a variety catches your eye, its page brings everything together: every seller who carries it, the packet sizes each one lists, its stock state as last seen, and the date we checked. We don't sell seed. Every Shop button goes straight to the seller's own shop, where you buy it from them.`; link `About the data` → `/about/data` (Step 3's ONLY link — Lead Decision 3)
- Card A — H3 `Every seller has a shop page`; text: `Each of the {{sellerCount}} sellers in the directory has a shop page of their own, gathering everything they list in one place, with where they are and their notes on ordering.`; link `Browse the sellers` → `/seller`
- Card B — H3 `Waiting for a variety?`; text: `{{noSellerCount}} varieties in the catalog have no seller yet, and each of those pages carries a waiting list. Join with your email address, and you can add text alerts too. Your alerts start once your contact is confirmed, and the first seller to list the variety is the news you'll hear.`; link `Browse varieties` → `/variety`
- Invitation — H2 `Sell flower seed? Join the directory`; paragraph: `If you sell flower seed in the US — a farm or a seed company, of any size — you can be listed here. Listing gives you a shop page of your own, puts your listings beside every other seller of the same varieties, and sends buyers straight to your shop to buy from you.`; proof line: `{{sellerCount}} sellers are already listed.`; CTA `Add Your Farm` → `/add-your-farm`
- Notice strip template: `This link came with a filter: {{filterNames}}. Browsing crops by season and sowing method now lives with the full variety browse, where the same filters narrow every variety in the directory.` + primary link `Browse varieties with this filter` (`.btn` + `.btn-secondary` dress) → the pre-built filtered `/variety` href from the data hook + secondary link `Browse all crops` (plain text link) → `/crop`. Display words: season cool → `Cool season`, warm → `Warm season`; method direct → `Direct sow`, trays → `Start indoors`; two filters join with "and"; the filter name(s) are set in `<strong>`.

## Data contract (UX-SPEC §6 — implement exactly)

In `app/pages/index/+data.ts` / the home resolver in `app/src/server/browse-route.ts`:

- **Keep:** `counts`, `coverage` (the page consumes only the `withSellers` and `lastUpdated` aggregates — do not re-derive them in two places), `recent`. Do not orphan the `counts`/`coverage` cache-entry path registrations (they also serve `/llms.txt`); the shared `crops` cache entry stays (`/crop`, `/llms.txt` consume it).
- **Add `legacyFilterNotice`:** forgiving parse of the raw query for the `season` and `method` groups only, exactly as `readBrowseFiltersForGroups(sp, ["season","method"], "single")` parses today. `null` when neither yields a known value. Otherwise: parsed state, display labels (table above), and the pre-built target href (`/variety?…` carrying the parsed parameters in canonical form).
- **Add `noSellerCount`:** `counts.varieties − withSellers`, derived in the resolver, no new fetch.
- **Drop `browse: HomeBrowseData`** and the homepage's `api.listCrops()` read; `cropBrowseCounts` / read-side crop filtering no longer run per home render.
- Prerender contract unchanged: bare `/` prerenders with live data; query-carrying requests bypass to SSR (below).

## Site strings (Lead Decisions 5–7)

- `app/src/site.ts`: SITE_TITLE → `seeds.hues.flowers — Discover Cut Flower Seed, and Where to Buy It`; SITE_DESCRIPTION → `Discover cut flower varieties, learn the basics, and see which US farms and seed companies sell each one — stock as last seen, the date checked, and a direct link to the seller.`
- `app/public/manifest.webmanifest`: its `description` must equal the new SITE_DESCRIPTION — `app/scripts/assert-pwa.mjs` checks them against each other; change together or the build fails.

## Invariants (all must hold)

- **PR #90 bypass untouched.** Do not modify `shouldBypassStaticAsset` (`app/src/server/edge-cache.ts`) or its behavior: `/` + `season`/`method` param (any value) and any `.pageContext.json` + query request bypass the resting prerender. Filtered-URL matrix (UX-SPEC §10): `/?season=cool` → 200 SSR (not the prerender bytes), strip present, primary href exactly `/variety?season=cool`; `/?method=trays` → strip, `/variety?method=trays`; `/?season=warm&method=direct` → strip naming both, href carrying both; `/?season=banana` → 200 SSR, no strip, no error; `/` → resting prerender unchanged.
- **"We don't sell seed." exact bytes** — straight apostrophe, in Step 3, with the current unescaped-rendering treatment (or an equivalent producing the exact bytes in served HTML).
- **No hard-coded counts anywhere** — every number on the page traces to `counts` / `coverage` / the two derivations. (869 / 124 / 83 are today's snapshot, never copy.)
- **Framing audit = zero.** Served homepage HTML contains none of: "hard-to-find", "hard to find", "rare", "track down", "hunt" — in copy contexts (code comments quoting this brief are not served copy).
- **Capability honesty.** No bloom-time language or promise anywhere; the season facet is named only as planting class (when a kind is started); no focal/filler filter, tag, or category is named or implied.
- **No-JS prerender carries everything:** steps, both cards, invitation, the settled string — in the prerendered HTML. No tabs, accordions, or hydration gates. No new client-side interactivity (links, the existing search form, and feed links only).
- **Exactly one link per step and per card** (Step 3's is "About the data"). The hero gains no second CTA. The band has exactly one CTA.
- **Visual values are Mina's** (VISUAL-SPEC §§3–6): reuse `.home-how` / `.home-how-grid` / `.card` / `.btn` values as specced; the band frame uses `--sys-color-border-strong` (Ada's nearest-passing-value substitution, recorded in the spec — do not "restore" `--sys-color-border`); no new hex, no new type/spacing values, no `white-space: nowrap` on the strip's button (its label must wrap at 320px).
- Heading outline: one H1; H2s in page order; steps/cards H3. Step numerals are real text elements, not CSS counters, not `aria-hidden`.

## Out of scope (do not touch)

- `/crop` and every other route; `v2/`; the header, tab bar, footer; `+config.ts`; the JSON-LD; `/add-your-farm` and the waitlist flow themselves; token files (`tokens/*.json`, `app/src/design-system/tokens.css`); workflow files; `app/src/server/edge-cache.ts`.
- The diff is confined to: `app/pages/index/*`, `app/src/server/browse-route.ts` (+ its data-path helpers if the contract requires), `app/src/components/home/*` (removal), `app/src/templates.css` (home rules), `app/src/site.ts`, `app/public/manifest.webmanifest`, and `app/tests/*`.

## Tests first (discriminating — write them, record them failing on the unmodified tree, then implement)

- **DOM (homepage):** renders the 3 steps in order with their H3s and numerals; NO crop grid, NO filter strips, NO `HomeBrowse` on the resting homepage; invitation band present with CTA href `/add-your-farm`; the exact string "We don't sell seed." present; counts render from FIXTURE data (use fixture counts that differ from production's — a hard-coded number must fail these tests); feature cards unnumbered with their links.
- **Unit (notice derivation):** `season=cool` → notice with label "Cool season" and href `/variety?season=cool`; `method=trays` → "Start indoors", `/variety?method=trays`; both params → both labels joined, href carrying both; `season=banana` → null; no params → null.
- **Routing (rewrite, never delete):** `app/tests/build/home-filter-routing.test.ts` and the HomeBrowse suites (`tests/dom/home-browse.test.tsx`, `tests/unit/home-browse.test.ts`) are REWRITTEN to the new expectations — bypass still happens, filtered requests still never receive the resting prerender, assertions now check (200, SSR, strip present with the correct href, no crop grid). `home-recent.test.tsx` and the coverage-line assertions stand unmodified in intent.
- **Framing:** an assertion (test or build check) that the rendered homepage contains none of the five banned framings.
- Every pre-existing test outside the named suites keeps passing unmodified in intent; adapting a fixture is fine, weakening an assertion is not.

## Verify (the workflow gate only covers v2/ — you must self-verify app/)

- `cd app && npm ci` (the workflow installs only v2 deps), then `npm run verify` AND `npm run build` in `app/` — all green, with the outputs' tails in the PR body.
- `cd v2 && npm run verify` stays green (you touched nothing there).
- Before finishing, grep your own diff: every class referenced in TSX exists in the CSS you wrote; nothing outside the confined file list changed; no handler, route, or function referenced is left unwritten.
