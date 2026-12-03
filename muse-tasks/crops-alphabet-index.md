# Build — Crops page: A–Z alphabet index + Common/Latin sort selector

Repo: dustinboling/seeds-hues. Scope: `app/` ONLY — the crops index page
(`app/pages/crop/index/`), its styles in `app/src/templates.css`, any new
component under `app/src/components/`, and tests under `app/tests/`.
No `v2/`, no `.github/workflows/`, no other pages. If you conclude another
page or the server layer must change to meet the no-JS floor below, that is
in scope ONLY where this brief says so; anything else, stop and say so in
the PR body instead of changing it.

## Why

Dustin (voice call, 2026-12-02): "The crops page needs an alphabet." The
/crop index lists 124 crops in one flat grid — too many to scroll blind.
The page gains: (1) a sticky A–Z index bar that jumps to letter sections,
(2) visible letter section headings styled after the hues.flowers Dahlias
page's A–Z headings, and (3) a two-pill Common name / Latin name selector —
in Latin mode the list re-sorts by Latin name and the bar and headings
re-key to the Latin (genus) initial. Design rulings by Nadia (UX), Elena
(visual), and Thea (typography) are quoted verbatim in the sections below;
build exactly what they say. Where Nadia and Thea differed, the
coordinator's reconciliation is marked [RECONCILED] and is binding.

## Current state (verified at origin/main)

- `app/pages/crop/index/+Page.tsx` renders: Breadcrumbs, H1 "Crops", the
  count line (`<p className="crop-index-count" aria-live="polite"
  aria-atomic="true">`, text today: "124 crops in the directory,
  alphabetical."), then ONE `<ul className="crop-grid">` of all crops
  sorted by commonName. Card: CropCardImage, `<h2>` name link to
  `/crop/<slug>`, optional Latin line (`<p className="crop-card-latin"><i>`),
  variety-count line. Grid: 2 cols, 3 at ≥640px, 4 at ≥1024px
  (`.crop-grid` in templates.css, `margin: 1.5rem 0 0`).
- Data comes from `loadCropIndexData` (+data.ts) — crops carry
  commonName, latinName (nullable), slug, varietyCount, media.
- 118 of 124 crops have a latinName. The 6 without — Candytuft, Clarkia,
  Cress, Euphorbia, Ornamental Grass, Statice — are deliberately unrecorded;
  NEVER invent or guess a Latin name for them anywhere in this build.
- The page is prerendered; the app server also renders on demand (the
  +data hook runs server-side with the shared catalog cache). Complete
  primary content in the served HTML, working with no JavaScript, is a
  hard house rule; JS only enhances.

## 1. Page structure (both modes)

Page order, top to bottom: Breadcrumbs → H1 "Crops" → count line →
selector row → (Latin-mode note, Latin mode only) → A–Z bar → letter
groups → (existing footer content unchanged).

- **Count line** stays a persistent live region: present in the prerender,
  `aria-live="polite"`, `aria-atomic="true"`, never remounted by the JS
  layer; its text change on a mode switch is the screen-reader
  announcement of the new mode, exactly once per deliberate switch.
  Text — Common mode: "{total} crops in the directory, alphabetical by
  common name." Latin mode: "{total} crops in the directory, alphabetical
  by Latin name." ({total} is the live count, 124 today; identical in both
  modes.)
- **Groups:** one `<section>` per non-empty letter, in the current mode's
  A–Z order, `aria-labelledby` its heading. Each section contains its
  heading and that letter's crop grid (the existing `.crop-grid` card
  markup, grouped). Empty letters get NO section.
- **JSON-LD:** the ItemList in +Page follows the rendered mode's order and
  names (Latin mode lists the crops in Latin order; use the name the card
  heading shows for that mode).

## 2. Letter group headings (Thea's ruling, verbatim substance)

Reference: the hues.flowers Dahlias page — a Fraunces gold letter followed
by a straw hairline running to the row's edge. Translate into seeds'
tokens, never copied hex values.

- Heading element: `<h2>` with `id="crop-letter-<lowercase letter>"`,
  `tabindex="-1"` **in the prerendered HTML**, `margin: 0`.
- Heading content: the capital letter, then the group's count as muted
  inline text — visible form `T` + `12 crops` (singular `1 crop`).
  Accessible name is the content ("T 12 crops"). [RECONCILED: no
  aria-label override on the heading — an override would strip the count
  from the accessible name; the content name is intelligible in the
  outline as-is. Thea's proposed aria-label does not ship.]
- The letter: Fraunces (seeds' existing display stack), `font-weight: 640`
  (a real interpolated weight in the loaded variable font — never
  synthesize, never substitute 600), size `1.625rem` (26px),
  `font-optical-sizing: auto` and NO `font-variation-settings` (never copy
  Hues' `opsz 40`), `letter-spacing: 0`, `line-height: 1.1`, colour
  `var(--sys-color-accent-ink)` (never the copied hex #927128).
- The hairline: the heading is a flex row (`display: flex; align-items:
  center; gap: 0.75rem`); the rule is an aria-hidden element or
  pseudo-element at `flex: 1; height: 1px; min-width: 2rem; background:
  var(--sys-color-border)`. It is centred on the letter's optical
  mid-height via the flex alignment — never baseline-aligned (that reads
  as an underline). The rule exists only inside the heading row and ends
  at the row's right edge.
- Spacing: first group `margin-top: 1.5rem`; every subsequent group
  `margin-top: 2.5rem`; heading → its grid `1rem`; and `.crop-grid`'s own
  `margin-top` is reset to `0` inside grouped sections (the existing
  1.5rem must not stack on the 1rem).
- `scroll-margin-top: 60px` on every letter section/heading [RECONCILED:
  Nadia's fixed 60px = the 52px bar + 8px; it matches the §4 scrollspy
  detection line exactly, so a jumped-to letter becomes current on
  landing. Elena proposed carrying over Hues' 7rem as a floor — NOT
  adopted: that figure was sized against hues.flowers' sticky site
  chrome; seeds' header is not sticky and its only obstruction is the
  52px bar, which 60px clears fully with the gold letter visible. A 7rem
  margin would also strand jumped headings below the scrollspy line and
  break §4's governing definition. 60px is binding.] This covers
  fragment jumps, deep-link first paint (`/crop#crop-letter-t`), and
  keyboard focus (WCAG 2.4.11).
- Failure modes (Thea): never float the letter, never set it inline with
  the first card, never put it in a circle/box/tint panel, never larger
  than the page title — it is a section heading, not a drop cap or badge.
- **Companion change (mandatory, Thea):** card names demote from `<h2>`
  to `<h3>` with ZERO visual change (same 1.125rem / 600 / margin 0;
  update the `.crop-card h2` selector). Leaving cards at H2 makes the
  outline a flat list of peers and fails this build.

## 3. The A–Z bar (Nadia's ruling, verbatim substance)

- **One bar, one DOM instance, all form factors.** Structure:
  `<div class="az-sticky">` → `<nav aria-label="Browse crops by letter">`
  → `<div class="az-scroll">` → the 26 letter keys A–Z. Never a second
  desktop/mobile/fixed clone (a duplicate bar doubles every letter in
  screen-reader link lists and Tab order and fails).
- **Sticky:** the OUTER wrapper only: `position: sticky; top: 0;
  z-index: 20`. Its parent wraps only the bar + letter groups, so the bar
  un-sticks at the end of the list and never sticks over the footer. The
  header is non-sticky; no header offset. `overflow-x: auto` goes on the
  INNER scroller only; no ancestor between bar and viewport may carry
  overflow/transform/filter (breaks sticky, iOS Safari included).
- **Fixed dimensions:** letter keys 44px high; bar vertical padding 4px +
  4px; **total bar height 52px at every width**, invariant across
  hydration, font load, mode switch, and current-letter change (CLS = 0
  for this component). Background fully opaque at all times with a bottom
  border; no shadow change and no JS "stuck" class.
- **Keys:** single row, `nowrap`, `flex: 1 0 44px` (grow, never shrink) —
  every key ≥44×44px on every form factor (WCAG 2.5.8 floor is 24px; the
  ruled size is 44px; any build that shrinks, tightens, or wraps keys to
  fit a width fails). Total key width 26 × 44 = 1,144px.
  - Phone (<640px) and iPad portrait: inner scroller `overflow-x: auto`,
    scrollbar hidden — scrolling is the design.
  - iPad landscape (≥1024px): same strip; it may still scroll slightly at
    1024–1180px. Do not shrink keys or invent a tablet variant.
  - Desktop (≥1280px): all 26 keys fit and grow to fill the bar; no
    scrolling, no fade.
- **Scroll cues (both required, no-JS floor included):** (1) natural
  cut-off — visible width is never a whole number of keys, so a letter is
  visibly sliced at the right edge; (2) a 24px right-edge fade (bar
  background → transparent) on the wrapper, `pointer-events: none`. No
  scroll arrows, no visible scrollbar, no "swipe" hint text. The scroller
  carries 28px of end padding after Z so the fade never sits over Z when
  scrolled fully right. JS enhancement may remove the right fade at
  scroll-end and add a left fade once scrolled; the static floor keeps
  the right fade only.
- **Letter links:** real `<a href="#crop-letter-<letter>">` elements —
  never buttons (buttons break the no-JS floor, Back, and
  open-in-new-tab). Accessible name is the single visible letter; do NOT
  add verbose aria-labels to the 26 links. No `role="toolbar"`, no roving
  tabindex, no arrow-key pattern — every live letter is its own Tab stop
  in A–Z order. JS must NOT intercept these clicks: no preventDefault, no
  focus management, no history rewriting — native fragment navigation is
  the design. `scroll-behavior: auto` for these jumps; `smooth` must
  never be applied on this route (instant also satisfies
  prefers-reduced-motion — one behaviour to test).
- **Empty letters:** a plain `<span>` in the identical 44×44 box (spacing
  never shifts), containing the letter plus visually-hidden text
  (e.g. "X, no crops"). No href, no tabindex, no role, no aria-disabled,
  no aria-hidden, no hover/active styling, no strikethrough. Muted colour
  that still measures ≥4.5:1 against the bar background (the
  disabled-state contrast exemption does NOT apply — emptiness is
  information); differentiation also comes from the absence of link
  fill/styling, never colour alone; never reduced opacity (washes out in
  forced-colors — the colour must resolve to a GrayText-equivalent).
- **iOS/touch details:** inner scroller `overscroll-behavior-x: contain`,
  `touch-action: pan-x pan-y`; letter links `touch-action: manipulation`
  with an `:active` state change inside 0.1s.
- **Reflow:** at 320px and 200% text the PAGE never scrolls horizontally;
  horizontal scrolling exists only inside the strip.

## 4. Current-letter indicator (JS enhancement only)

- Scrollspy via IntersectionObserver observing the H2 headings with
  `rootMargin: "-60px 0px -100% 0px"`, `threshold: 0`. Governing
  definition: the current letter is the last group in DOM order whose
  heading top has reached or passed the 60px line (a jumped-to letter
  lands exactly on that line and becomes current immediately).
- Appearance: the current key gets a filled pill (visual pill inset
  inside the unchanged 44px hit area), inverse text, PLUS bold weight and
  underline — colour alone is never the only channel. JS moves
  `aria-current="location"` to the current link, removing it from the
  previous one. Empty-letter spans can never be current.
- Above the first section: NO letter is current (never default to the
  first letter). Below the last heading: the last letter stays current.
- On a mode switch / re-render: disconnect, re-observe the identically
  IDed headings, clear current, re-evaluate from the (reset, §6) scroll
  position.
- Strip auto-scroll (JS only): when the current letter changes due to
  vertical page scrolling and its key is not fully visible in the strip,
  scroll the strip horizontally — instant, computed on the strip's own
  scrollLeft, key lands fully visible with an 8px inset. NEVER
  scrollIntoView (it scrolls the page too). Do nothing if the key is
  already fully visible, while the user's pointer/touch is down on the
  strip, or in response to a key tap.
- **No-JS floor: no indicator at all.** No aria-current in the prerender,
  no CSS :target proxy. If IntersectionObserver is unavailable the
  indicator fails silent — no scroll-listener polling fallback.
- Forced-colors: the fill maps to system colours and bold + underline
  carry the meaning if the fill is overridden.
- No `:target` heading highlight competing with this indicator; headings
  show their `:focus-visible` ring (site standard: 2px
  `var(--sys-color-focus)` treatment) and nothing else.

## 5. The Common/Latin selector (Nadia's ruling, verbatim substance)

- **Form (Dustin's decision):** two separate pills with an 8px gap — the
  site's pill vocabulary — labelled "Common name" and "Latin name". Not a
  joined segmented track, not a `<select>`, not a switch. Each pill:
  minimum height 44px, horizontal padding 16px, 1rem text. Default
  selected: Common name.
- **Placement:** in flow directly below the count line and above the A–Z
  bar, left-aligned, preceded by a visible muted label "Alphabetize by".
  The selector is NOT sticky. The pills sit in a `role="group"` labelled
  "Alphabetize crops by"; each pill is a **link**; the active pill
  carries `aria-current="true"`. No aria-pressed, no buttons.
- **Mode obviousness:** the active pill is a SOLID FILLED pill
  (accent-token fill, bold on-accent text) and the inactive pill is a
  PLAIN OUTLINED pill (outline border, regular weight) — filled vs
  outline plus bold, never tint vs tint. Binding floors: on-accent text
  on the accent fill ≥4.5:1; the inactive pill's border ≥3:1 against the
  surface; the distinction survives forced-colors via fill/outline/weight
  channels, not colour alone.
- **URLs:** Latin mode is exactly `/crop?sort=latin`. Common mode is the
  canonical `/crop` — there is no `?sort=common`; any other `sort` value
  or its absence renders Common mode.
- **No-JS floor (exact):** the pills are plain links (Common → `/crop`,
  Latin → `/crop?sort=latin`) and the server render honours the param:
  BOTH URLs return complete, correct HTML for their mode — sort order,
  re-keyed bar, group membership, count line, card layout, active pill —
  with no client-side correction after load. (This is the one place the
  server render path for this page must honour a query param; the
  prerendered static file remains the Common mode.)
- **JS enhancement (exact):** a pill tap is intercepted — no document
  load. The list sections, A–Z bar, card name lines, and count line
  re-render in place from data already on the page: no fetch, no spinner,
  no skeleton. The pill state flips immediately on tap and the re-sorted
  list paints in the same interaction. Exactly ONE history entry is
  pushed (to the target URL); the switch fires no page-view analytics.
  Focus stays on the activated pill — the selector lives outside the
  re-rendered list region and must not unmount/remount; only pill states
  and the list region change. Re-tapping the active pill is a complete
  no-op (no entry, no re-render, no announcement). Back/Forward restore
  the corresponding mode in place — pills, count line, bar keying,
  groups, card lines together — with no reload.
- **SEO:** Latin mode is a filtered view of the canonical page: it
  carries `noindex` and a canonical link to `/crop` (the house pattern
  for filtered views, cf. seller shops). Common mode keeps its existing
  indexing exactly as today.

## 6. Latin mode: sorting, the 6 fallback crops, card swap, scroll reset

- **Sort key:** one string per crop — the Latin name if recorded, else
  the common name. All 124 keys sorted together, case-insensitively.
  Latin ties break on the remainder of the name ignoring the hybrid "×"
  ("Viola × wittrockiana" sorts as Viola, then wittrockiana), then on
  common name. The A–Z letter for a Latin-named crop is its genus initial
  (first word of the Latin name); for a fallback crop it is its
  common-name initial.
- **The 6 fallback crops** (Candytuft, Clarkia, Cress → C; Euphorbia → E;
  Ornamental Grass → O; Statice → S) interleave alphabetically among the
  Latin names in those sections by their common-name string, inside the
  normal group section under its normal heading, counted in its group
  count. Never dropped, hidden, sectioned off, or given a placeholder
  Latin line. There is no separate "no Latin name" section.
- **Bar/group integrity (absolute, both modes):** bar letters, headings,
  and group membership are all derived from the SAME per-mode key set at
  render. A live bar letter guarantees a landing section; a landing
  section guarantees a live bar letter. A letter whose only Latin-mode
  crops are fallback crops is a live linked letter with a real group.
  Empty treatment is derived independently per mode.
- **The note (Latin mode only):** one muted line directly below the
  selector row and above the A–Z bar, in flow, not sticky: "{n} crops
  have no Latin name recorded — they are filed by their common name."
  {n} is derived from the data (6 today), never hard-coded. No note in
  Common mode; no other mention anywhere.
- **Card swap in Latin mode:** the Latin name becomes the card's heading
  line AND link text (destination unchanged, `/crop/<slug>`; italic
  styling as the Latin line carries today), and the common name drops to
  the secondary line in roman type where the Latin line sat. In Common
  mode the card is exactly as today. Fallback crops keep their common
  name as the heading line in both modes, with NO secondary line in Latin
  mode (no empty line, no placeholder text).
- **Scroll reset on mode switch (exact):** switching modes (pill tap, and
  equally a Back/Forward mode restore) returns the window INSTANTLY to
  the top of the page — no smooth scroll; the re-ordered list has no
  preservable position. Mandatory consequences: the current-letter
  indicator resets (at the top: none current); the bar strip scrolls back
  to its start (`scrollLeft = 0`); the mode-switch URL carries no letter
  fragment; focus stays on the activated pill, which is fully visible at
  the top after the reset — focus is never moved to a heading or the list
  as a side effect of switching.

## 7. Visual treatment (Elena's ruling)

The letter headings are fully ruled in §2 (Elena's item 4 concurs with
Thea: Fraunces, --sys-color-accent-ink, 1.625rem retained deliberately as
an off-step value for this component, hairline --sys-color-border, 2.5rem
group rhythm / 1.5rem first group / 1rem to the grid; weight 640 stands
because Thea verified seeds' Fraunces is the variable face).

Bar + pills (Elena's ruling, verbatim substance; tokens only, never hex):

- **New token required:** no on-accent text token exists. Create
  `--sys-color-on-accent` with the value of `--sys-color-surface`.
  tokens.css is GENERATED ("do not edit by hand") — add the token at the
  token-mirror source and regenerate (`npm run gen:tokens-css`); a
  hand-edit of the generated file fails this build.
- **Bar surface:** background `--sys-color-surface`, fully opaque;
  border-bottom 1px solid `--sys-color-border-strong` (the stronger
  border holds the layer separation where surface-coloured cards scroll
  beneath; `--sys-color-border` would vanish there). No shadow.
- **Live letter keys:** Source Sans 3, 1rem, weight 600, resting colour
  `--sys-color-link`. Hover: inset pill background
  `--sys-color-accent-tint`, colour `--sys-color-accent-strong`, plus
  underline — a pale wash, never a fill, so hover can never be mistaken
  for current. Focus: 2px solid `--sys-color-focus` outline,
  outline-offset -2px, pill radius (the site's card focus standard, inset
  so the horizontal scroll never clips it).
- **Current key:** inset pill fill `--sys-color-accent-strong`, text
  `--sys-color-on-accent`, weight 700, underlined (est. ~10:1 —
  unmistakably active, explicitly NOT a pale-green tint treatment).
  Hover on the current key changes nothing. Focus on the current key:
  2px solid `--sys-color-focus` outline at +2px offset, on the bar
  surface outside the dark pill where it stays visible; the fill is
  never removed or lightened for either state.
- **Empty letters:** `--sys-color-text-muted`, Source Sans 3, 1rem,
  weight 400, 100% opacity, bare glyph, no fill/ring/chip, not
  focusable, no hover (est. ~7:1 on the bar surface, clearing the 4.5:1
  floor). Emptiness is carried by the absence of link colour, weight,
  and shape — never by fading the glyph.
- **The fade:** gradient from `--sys-color-surface` to transparent —
  exactly the bar surface.
- **Density:** individual cells, never running letters; each glyph
  centred in its 44px cell; the inset pill leaves 4px clearance top and
  bottom; no dividers or separators.
- **Selector pills:** Inactive — background `--sys-color-surface`, 1px
  border `--sys-color-border-field` (est. ~3.9:1 against the surface,
  clearing the 3:1 floor; `--sys-color-border` fails it and is not
  used), text `--sys-color-text`, weight 400. Active — fill
  `--sys-color-accent`, text `--sys-color-on-accent`, weight 700 (est.
  ~6.3:1, clearing 4.5:1); solid fill + bold + on-accent text is the
  active read, and fill-vs-outline survives forced-colors. Hover
  (inactive only): background `--sys-color-accent-tint`, border
  `--sys-color-border-field`, text `--sys-color-accent-strong` — warms,
  never fills. Focus (both): 2px solid `--sys-color-focus` outline,
  outline-offset 2px. The "Alphabetize by" label: `--sys-color-text-muted`,
  0.875rem, weight 600, sentence case.
- **Harmony guard:** pills and current key are deliberately different,
  same family — pills are `--sys-color-accent` at full pill scale (a
  mode you set); the current key is darker `--sys-color-accent-strong`,
  a small inset pill plus underline inside the bar (a position you are
  at). Different shade, scale, and context; only the key is underlined.
- **Card emphasis in Latin mode (exact values for §6's swap):** exact
  slot swap, no new sizes — Latin name takes the heading slot: italic
  (its existing style), 1.125rem, weight 600, colour
  `--sys-color-text` (full text colour, never muted, so the italic does
  not read as a demotion). Common name drops to the secondary slot:
  roman, 0.9375rem, weight 400, colour `--sys-color-text-soft`. No
  accent colour on either line; `--sys-color-accent-ink` stays reserved
  for the letter section headings. (Common mode's card is untouched per
  the invariants — its Latin line keeps today's 0.875rem muted styling.)
- **Failure mode (Elena):** if this reads as a generic grey SaaS filter
  toolbar — faded empty letters, a pale-green "selected" state that
  looks disabled, or pills and current key sharing one treatment — it is
  wrong in the Hues world, no matter how tidy it is.

## Acceptance — tests first, recorded failing on the starting tree

Write these BEFORE the implementation and record them failing in the PR
body (house discipline: discriminating tests first, red on the base tree):

1. **Derivation unit tests** (pure function(s) for sort + group + bar
   derivation): Common mode groups match common-name initials with exact
   counts summing to the total; Latin mode keys Antirrhinum under A (not
   S); the 6 fallback crops land under C/C/C/E/O/S interleaved by string;
   "Viola × wittrockiana" sorts as Viola/wittrockiana; a letter live in
   one mode and empty in the other derives its treatment per mode; bar
   letter set == group letter set in both modes.
2. **Prerender/build tests** (extend the slice2-surface "/crop index"
   family or a sibling file): the built /crop HTML contains the selector
   pills (Common active), the bar with 26 keys (live letters as
   `#crop-letter-*` links, empty letters as non-link spans), grouped
   sections with `crop-letter-*` ids, `tabindex="-1"` headings, card
   names as `<h3>`, and NO aria-current anywhere in the bar.
3. **Server-floor test:** a request for `/crop?sort=latin` through the app
   server returns complete Latin-mode HTML (Latin order, re-keyed bar,
   note line with the derived count, Latin card headings, canonical +
   noindex) with no JavaScript executed.
4. **DOM tests** (jsdom, established patterns): pill tap re-sorts in
   place with no document load, exactly one history entry, focus retained
  on the pill, count-line text flips, scroll reset invoked; re-tap of the
   active pill is a no-op; Back restores the prior mode in place; bar
   link activation moves focus to the heading (tabindex=-1 floor);
   scrollspy marks the jumped letter current and clears above the first
   section (mock IntersectionObserver per the house pattern if one
   exists; if the mechanism can't be driven in jsdom, say so in the PR
   body and pin everything around it that can be pinned).

`npm run verify` in `app/` must pass in full (lint + typecheck + tests) —
report the app/ tally in the PR body (files/tests), NOT the v2/ tally.
Grep your own diff before finishing: every class, id, and function you
reference must exist; no referenced handler left unwritten.

## Invariants — do not touch

- Card content and destinations in Common mode are byte-for-byte today's
  (image, name link, Latin line, variety count) apart from the h2→h3
  demotion and the grouping.
- No crop is ever dropped, in either mode, for any reason. Both modes
  list all {total} crops; group counts sum to the total in both modes.
- No Latin name is ever invented for the 6 unrecorded crops.
- No changes to other pages, the crop DETAIL page, the API, or the data
  layer's contracts. `templates.css` changes are confined to the crops
  index (existing selectors for this page + the new classes); note that
  PRs #89/#102 also touch templates.css — keep this diff's CSS in one
  contiguous, clearly-delimited block for the crops index so a rebase
  stays trivial.
- No smooth scrolling anywhere on this route; no second bar instance; no
  pre-marked current letter in shipped HTML.
