# COPY DECK — Seed Directory homepage: welcome + walkthrough

- **Surface:** seeds.hues.flowers homepage (`/` only), copy for the structure fixed in `UX-SPEC.md` (Nadia, 2026-12-02). This deck supplies wording only — no section, element, or order here departs from the spec.
- **Author:** Wren (copywriting specialist), 2026-12-02. For Hue's verification, then the bench build.
- **Positioning (binding, Dustin 2026-12-02):** a discovery and learning site for people new to cut flowers. Learning first, curious, welcoming. The retired framing appears nowhere in the copy below.
- **Capability honesty (binding):** the catalog knows planting class (cool-season hardy / warm-season tender — when a kind is started), not bloom season. Nothing below phrases the season facet as bloom time, promises bloom filtering or a bloom calendar, or promises a focal/filler filter or category. Step 1 teaches the two concepts only.
- **Placeholders:** counts are the spec's live tokens, used exactly as written — `{{varietyCount}}`, `{{cropCount}}`, `{{sellerCount}}`, `{{listingCount}}`, `{{withSellersCount}}`, `{{lastUpdated}}`, `{{noSellerCount}}`. No number is hard-coded anywhere in this deck's copy.
- **Names:** homepage prose names no individual seller. "We don't sell seed." appears verbatim, straight apostrophe, early in Step 3 (§3 below).

---

## 1. Hero (§4.1)

**Eyebrow** (replacement — names the audience and the offer in discovery words; keeps the old eyebrow's factual tail, which is mechanics, not framing):

> New to cut flowers · stock as last seen · direct links

**H1** (reframed — discovery and learning first, buying second; one line at phone width; plain words, no jargon):

> Discover cut flowers, and where to get their seed

**Lede** (structure per §4.1, in order — a: what this place is; b: the breadth, placeholders inline; c: the mechanics; search as a subordinate closing clause only):

> This is a directory for discovering cut flower varieties, made especially for people who are starting out. It catalogs {{varietyCount}} varieties across {{cropCount}} crops, from {{sellerCount}} sellers. Each variety's page shows who has it, its stock as last seen, the date we checked, and a direct link to the seller's shop — and if you already have a name in mind, you can search for it by any name it goes by.

*Unchanged by this deck, per spec: the search form, and the coverage line rendered from `{{varietyCount}}`, `{{cropCount}}`, `{{withSellersCount}}`, `{{sellerCount}}`, `{{listingCount}}`, and `{{lastUpdated}}`.*

---

## 2. Walkthrough section heading (§4.3)

**Retitled.** The spec name "How this directory works" is replaced, per §4.3's test — the heading must be a welcoming orientation for someone starting out, in the visitor's words. The retitle names the audience in its first words, which is where scanners look:

> ## New to cut flowers? Start here

The three numbered steps and the two feature cards all sit under this heading, per §4.3–§4.4.

---

## 3. Walkthrough Part 1 — the learning path (§4.3)

### Step 1

**Heading:**

> ### Start with the basics

**Paragraph** (elements in spec order — a: focal defined in a clause; b: filler defined in a clause; c: a starter patch needs both):

> Every bouquet is built the same way. The **focal** flowers are the ones the bouquet is built around — the big, eye-catching blooms. The **fillers** are the supporting flowers and foliage that fill it out around them. A good starter patch grows both kinds, so the basics are always a mix, never a single flower.

**Link** (the step's one link → `/crop`):

> Browse all crops

*No focal/filler filter, tag, or category is named or implied — none exists. The concepts are taught here; the browsing is by crop.*

### Step 2

**Heading:**

> ### See what else you can grow

**Paragraph** (elements in spec order — a: browse everything, placeholders inline; b: narrow by planting class, named as when each kind gets started; c: the other real narrowings on `/variety`, named plainly; d: search as one closing clause):

> Once you know the basics, browse the whole catalog: {{varietyCount}} varieties across {{cropCount}} crops. You can narrow it by planting class — cool-season kinds are started early and are hardy, warm-season kinds are tender and start after frost — and also by sowing method (direct sow or start indoors), life cycle, color, and small farms. And if you already have a name in mind, search finds it by any name it goes by.

**Link** (the step's one link → `/variety`):

> Browse all varieties

*Planting class is described only as when a kind is sown or started — never as when it blooms.*

### Step 3

**Heading:**

> ### See who has it, and buy it at their shop

**Paragraph** (elements in spec order — every seller on the variety's one page; packet sizes as listed; stock as last seen; the date checked; the settled string early; every Shop button straight to the seller's own shop; the existing "About the data" link stays attached to this step):

> When a variety catches your eye, its page brings everything together: every seller who carries it, the packet sizes each one lists, its stock state as last seen, and the date we checked. We don't sell seed. Every Shop button goes straight to the seller's own shop, where you buy it from them.

**Link** (the step's one link → `/about/data`, carried over from the current "No checkout" card):

> About the data

---

## 4. Walkthrough Part 2 — two feature cards (§4.4)

**Intro line** (frames the pair as branches beyond the main loop, not steps):

> Two more things, here when you need them:

### Card A — Seller shop pages

**Heading:**

> ### Every seller has a shop page

**Text** (what a shop page holds; `{{sellerCount}}` inline):

> Each of the {{sellerCount}} sellers in the directory has a shop page of their own, gathering everything they list in one place, with where they are and their notes on ordering.

**Link** (→ `/seller`):

> Browse the sellers

### Card B — Waitlist

**Heading:**

> ### Waiting for a variety?

**Text** (elements in spec order — a: no-seller varieties carry a waiting list; b: email to join, text as the second channel; c: alerts follow confirmation; `{{noSellerCount}}` inline):

> {{noSellerCount}} varieties in the catalog have no seller yet, and each of those pages carries a waiting list. Join with your email address, and you can add text alerts too. Your alerts start once your contact is confirmed, and the first seller to list the variety is the news you'll hear.

**Link** (→ `/variety`; no form on the homepage):

> Browse varieties

---

## 5. Recently restocked and newly listed (§4.5)

**Call: KEEP both, unchanged** — the H2 "Recently restocked and newly listed" and the empty state "Nothing new yet."

*Why, in one line: moved below the walkthrough, the feed's words are no longer unexplained jargon — Step 3 has just taught stock-as-last-seen and the checked date, so the heading reads as the proof of that promise, and keeping it preserves the section's identity for returning visitors.*

---

## 6. Seller invitation (§4.6)

**H2** (names the audience and the act, in plain words):

> ## Sell flower seed? Join the directory

**Paragraph** (what listing means, in the walkthrough's own terms; farms and seed companies, any size, US sellers; no fees, rankings, or reach promises):

> If you sell flower seed in the US — a farm or a seed company, of any size — you can be listed here. Listing gives you a shop page of your own, puts your listings beside every other seller of the same varieties, and sends buyers straight to your shop to buy from you.

**Proof line:**

> {{sellerCount}} sellers are already listed.

**CTA** (one button-styled link → `/add-your-farm`; the label carries the flow's settled name):

> Add Your Farm

---

## 7. Notice strip (§5, Ruling 3) — template

Rendered only on server-rendered homepages whose URL carried a known `season` and/or `method` filter. Ordinary page content, directly under the hero. The build supplies `{{filterNames}}` from the parsed filter(s), in these display words:

| Parameter | Value | Display words |
| --- | --- | --- |
| `season` | `cool` | Cool season |
| `season` | `warm` | Warm season |
| `method` | `direct` | Direct sow |
| `method` | `trays` | Start indoors |

**Template** (one filter, or both — `{{filterNames}}` reads as the single name, or the two names joined with "and"):

> This link came with a filter: {{filterNames}}. Browsing crops by season and sowing method now lives with the full variety browse, where the same filters narrow every variety in the directory.
>
> **Primary link** (→ the equivalent filtered `/variety` view, carrying the arrived parameter or both): Browse varieties with this filter
>
> **Secondary link** (→ `/crop`): Browse all crops

**Worked examples, for the build's tests:**

- `/?season=cool` → "This link came with a filter: Cool season. …" — primary link `/variety?season=cool`
- `/?method=trays` → "This link came with a filter: Start indoors. …" — primary link `/variety?method=trays`
- `/?season=warm&method=direct` → "This link came with a filter: Warm season and Direct sow. …" — primary link carrying both parameters

---

## 8. Site title / meta description check (§7 conditional)

Read on `origin/main`: `app/pages/index/head.ts` takes both strings from `app/src/site.ts`. Current strings, verbatim:

- **SITE_TITLE:** `seeds.hues.flowers — Find Where to Buy Any Flower Seed`
- **SITE_DESCRIPTION:** `Search a hard-to-find variety, see US sellers who have it — with stock state as last seen, the date each listing was checked, and a direct link to the seller.`

**Finding: change needed.** SITE_DESCRIPTION carries the retired framing in its first clause, so the §7 condition is met and the reframe applies. SITE_TITLE carries no retired framing, but it is the old H1's twin — it assumes a visitor who already has a variety in mind — so a matching replacement is proposed for it as well, for Hue/Bea to approve as one change with the description.

**Proposed replacements:**

- **SITE_TITLE:** `seeds.hues.flowers — Discover Cut Flower Seed, and Where to Buy It`
- **SITE_DESCRIPTION:** `Discover cut flower varieties, learn the basics, and see which US farms and seed companies sell each one — stock as last seen, the date checked, and a direct link to the seller.`

*Build note, flagged for Hue → Bea: the same retired-framing sentence also lives in `app/public/manifest.webmanifest` (`description`), and `app/scripts/assert-pwa.mjs` checks the manifest against SITE_DESCRIPTION — so the manifest string and SITE_DESCRIPTION must change together or the PWA assertion fails. The verbatim quotations in this section are the audit record of the old strings, not copy; every new string proposed in this deck is free of the retired framing.*

---

## 9. Flags for Hue (judged tensions, not silent restructures)

1. **Walkthrough heading vs. the settled section name.** §4.3 retains "How this directory works" as the spec name but permits a retitle that passes its test. I retitled (§2) because the test asks for a welcoming orientation in the visitor's words, and the audience-naming heading passes it better. If Hue prefers the settled name for continuity, swapping it back touches nothing else in this deck.
2. **Step 1's heading vs. the spec's step name.** The spec names Step 1 "Start with the basics: focals and fillers," but the binding direction says "focal" and "filler" are taught in Step 1, not used before they are defined. I kept the heading to "Start with the basics" and let the paragraph's first two clauses do the defining, so no reader meets either word before its definition. The step's content and link are exactly as spec'd.
3. **Step 3's single link.** §4.3 gives each step exactly one link and also keeps the existing "About the data" link attached to Step 3 — I read those as the same link (it is Step 3's one exit), not two. If the build wants a second exit from Step 3, that is a spec change, not a copy change.
4. **Card B's closing clause.** The card's three spec'd elements end at "alerts follow confirmation"; I added one short closing clause ("the first seller to list the variety is the news you'll hear") to say what the alert *is*, in the site's plain voice. It promises nothing the flow doesn't do. Cut it if Hue wants the card held to the three elements and nothing more.
