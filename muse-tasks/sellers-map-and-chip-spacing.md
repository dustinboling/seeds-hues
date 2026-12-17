# Sellers page: painted US map hero + filter-chip count spacing fix (Dustin, 2026-12-17)

Two changes from Dustin, both on the live SPA in `app/` (the Vike app
that serves seeds.hues.flowers). Do both in one PR. Do not touch `v2/`
(it is the legacy port source / backend, not the deployed seller page)
and never touch `.github/workflows/*`.

Approval: Dustin's standing auto-approval covers running this repo's
own code (installs, builds, tests) — proceed without waiting for any
approval. Implement first, checkpoint-push early, run gates in the
foreground stage by stage, and never end a turn waiting on a
backgrounded command.

---

## Part A — Sellers page hero: replace the farms artwork with the painted US map

Dustin's direction, verbatim in substance: the sellers page gets a map
of the United States as an illustration — a painting. Remove whatever
hero image is currently on the sellers page and put the map in its
place.

### What is there now (verified on origin/main)

- `app/pages/seller/index/+Page.tsx`, line 36, directly under the
  `<h1 className="page-title">Flower seed sellers</h1>`:

  ```tsx
  <ThemeArt name="farms-basket" priority className="art-frame seller-index-art" />
  ```

- `ThemeArt` (`app/src/components/ThemeArt.tsx`) renders the
  `farms-basket` registry entry: `/theme/farms-basket.webp`,
  1400×933, decorative (`alt=""`), eager/high-priority when
  `priority` is set. In `app/`, `farms-basket` is used ONLY by this
  page (plus its registry entry and one test, below).

### The replacement artwork (already painted and hosted — do not regenerate or re-host it)

- URL: `https://media.hues.flowers/seeds/sellers/us-map-painting.webp`
- It is a hand-painted gouache map of the United States (cream paper
  ground, states in sage green / wheat gold / dusty rose / terracotta,
  Alaska and Hawaii lower-left, no text). 2048×1152 px, WEBP. The URL
  is live (verified HTTP 200, `image/webp`).
- Alt text, exactly: `Painted map of the United States`
  (This hero is a real content image, not decoration — do NOT carry
  over ThemeArt's blanket `alt=""`.)

### Requirements

1. On `/seller` (the seller index page only), remove the
   `farms-basket` ThemeArt hero and render the painted map in its
   place, in the same position (directly under the page H1, above the
   browse block).
2. Full-width hero treatment consistent with the site's other page
   heroes: keep the `art-frame` framing and the seller-index hero
   sizing (the `.seller-index-art` rules in `app/src/templates.css`,
   or an equivalent successor class if you restructure — the rendered
   result must look like the page's other art heroes, not a bare
   inline image).
3. Loading behavior matches the hero it replaces: eager loading,
   `fetchpriority="high"` (it is the page's LCP candidate), and fixed
   `width={2048}` / `height={1152}` attributes so the box is reserved
   and there is no layout shift.
4. Use the media.hues.flowers URL above as the image source. Do NOT
   route it through `app/src/lib/images.ts` / `imageUrl()`: that
   pipeline rewrites paths onto `images.seeds.hues.flowers` (bucket
   `seeds-hues-images`), where this object does not exist — it would
   404. Do NOT copy the file into the repo and do NOT add it to the
   ThemeArt `ART` registry (same reason). A plain `<img>` (inside a
   `<picture>` only if you genuinely need one — you don't) with the
   exact URL is the correct shape.
5. The map is a STATIC painted illustration. No interactivity: no
   links on states, no pins, no hover behavior, no `<map>`/SVG overlay,
   no click handling. (The site once had an interactive state map;
   Dustin removed it and does not want it back. This is a painting
   that sits where the hero sits, nothing more.)
6. Nothing else on the page changes: breadcrumbs, H1 text, the
   JsonLd blocks, the `SellerBrowse` block, pagination — all
   byte-identical in behavior. Update the page file's header comment
   so it no longer claims "same farms artwork".
7. Leave the `farms-basket` entry in the ThemeArt registry in place
   (other surfaces' registries and the v2 twin still reference the
   artwork; removing the registry entry is out of scope). Only the
   seller index page stops using it.
8. One existing test asserts the old hero: `app/tests/build/slice4-browse.test.ts`
   (around line 504) expects the seller page HTML to contain
   `farms-basket`. Update that expectation to the new hero (the map
   URL / its alt text) — update the assertion to assert the NEW
   correct content; do not delete the test or weaken it into a
   tautology.

## Part B — Filter chips: count renders jammed against the label (fix everywhere)

Dustin's report from the live site: on the sellers page, the state
filter chips show the seller count jammed directly against the state
name (like `Washington12`), and the same defect appears on the other
filter chips between the label and the parenthesized count (like
`Dahlia(12)` instead of `Dahlia (12)`).

### Root cause (already diagnosed — verify it, then fix the mechanism, not the symptom)

- `.chip-filter` is `display: inline-flex` (`app/src/templates.css`,
  ~line 1418). Inside a flex container, whitespace-only text nodes are
  not rendered — so the spacing the JSX appears to contain produces
  NO space in the rendered chip.
- The components rely on exactly that whitespace:
  - `app/src/components/seller/StateFilter.tsx`: `{s.name}{" "}` followed
    by `<span className="chip-count-plain">{n}…</span>` (both the
    hydrated `<button>` and the SSR `<a>` variants, and the
    `All states{" "}` chip).
  - `app/src/components/browse/BrowseFilters.tsx`: `{o.label} <ChipCount … />`,
    where `ChipCount` renders `<span className="chip-count"><span aria-hidden="true">({n})</span>…`.
  - `app/src/components/crop/CropDetailFilters.tsx`: its own
    `CropChipCount` renders `<span className="browse-chip-count">({n})…`,
    used the same way.
- The count span classes (`.chip-count`, `.chip-count-plain`,
  `.browse-chip-count` in `app/src/templates.css`) carry only color /
  font rules — no margin or other spacing of their own. So label and
  count sit directly adjacent: the reported jam.

### Requirements

1. Audit EVERY component that renders a `.chip-filter` with a label +
   count and fix the spacing in all of them. Known sites: `StateFilter.tsx`,
   `BrowseFilters.tsx` (`ChipCount`), `CropDetailFilters.tsx`
   (`CropChipCount`). Also audit `app/src/components/variety/SellerFilterSection.tsx`,
   `app/src/components/browse/SortChips.tsx`, `app/src/components/browse/FilterStrip.tsx`,
   and any other chip-with-count rendering you find (e.g. admin chips
   are OUT of scope unless they share these exact components/classes —
   if they share the classes, the CSS-level fix covering them is fine
   and expected).
2. After the fix, the rendered VISIBLE text of every such chip reads
   with a real space: `Washington 12`, `All states 12`,
   `Dahlia (12)` — exactly one space between label and count (or
   between label and the opening parenthesis).
3. The spacing must be carried by a mechanism that survives flex
   layout — e.g. `margin-inline-start` on the count spans, or the
   space included in the count span's own rendered text. It must NOT
   depend on a whitespace text node between elements, and it must NOT
   depend on flex `gap` (Safari 13.1 has no flexbox gap — standing
   browser-compatibility rule; this repo just shipped PR #156/#157
   for exactly that hazard family). A margin on the count classes in
   `templates.css` is the expected shape; if you choose a different
   mechanism, it must satisfy both constraints above.
4. Accessibility is frozen: the sr-only pattern stays exactly as is.
   Accessible names must still read `12 sellers` / `12 varieties`
   (the visible parenthesized numeral stays `aria-hidden`). Do not
   change count logic, `countFor`/`sellerCountFor`/`cropCountFor`,
   chip hrefs, aria-pressed/aria-current behavior, or the
   links→buttons hydration upgrade.
5. Add or update DOM tests (in `app/tests/dom/`, following the
   existing patterns there, e.g. `browse-inplace.test.tsx`,
   `home-browse.test.tsx`) that render the state chips and the browse
   facet chips and assert the rendered text content includes the
   space — i.e. assertions on the visible text sequence
   (`"Washington 12"`, `"Dahlia (12)"` style, using the fixtures'
   actual labels/counts), which FAIL on the current tree and pass
   after the fix. Assert on text content, not on class names or
   margins, so the test pins the user-visible outcome. (Note:
   `textContent` in jsdom concatenates element text without layout —
   construct the assertion so it genuinely discriminates: it must
   fail against the pre-fix components. If raw textContent cannot
   discriminate because the JSX space survives in textContent, assert
   on the mechanism instead — the count span carrying its own
   spacing — plus a comment in the test saying why. Do not ship a
   test that passes on both trees.)
6. Visual check: the added space must not visibly double-space any
   chip that already rendered correctly (e.g. chips whose label and
   count are in normal block/inline flow anywhere these classes are
   reused). Check every reuse of the three count classes before
   settling the value (0.25em–0.35em is the expected range; the
   screenshots below are the judge).

## Verification (all required before the PR is opened)

- `npm run verify` in `app/` passes in full (lint + typecheck +
  vitest). The workflow gate additionally runs `v2/`'s verify, which
  chains the SPA verify — both must be green.
- Rendered screenshots of the BUILT app at three sizes — phone
  390×844, iPad 768×1024, desktop (1280×800 or wider) — for:
  (a) `/seller` showing the new painted-map hero in place of the
  farms artwork, and (b) a page with facet chips (browse or a crop
  page) plus the `/seller` state chip cloud, close enough to read
  that chip labels and counts are spaced (`Washington 12`,
  `Dahlia (12)`). State in the PR body where the screenshots live.
  The visual verdict is a separate gate from verify — a green test
  suite alone does not ship this.
- PR body carries the build accounting (the workflow template
  supplies the verify summary and file census — make sure the
  Part A / Part B sections above are summarized under the gate
  record: what the old hero was, what replaced it, the chip
  root cause in one line, and which test files pin the spacing).

## Out of scope

- No other page heroes change. The home hero and other ThemeArt
  usages stay exactly as they are.
- No changes to seller data, counts, filtering behavior, or URLs.
- No interactive map features of any kind.
- The tab bar is being changed in a separate task — do not touch
  `TabBar.tsx`, the tab bar artwork, or `tabbar.lock.json`.
