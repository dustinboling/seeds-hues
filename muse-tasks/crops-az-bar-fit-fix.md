# Fix — Crops A–Z bar: all 26 letters visible at ≥768px (no silently hidden Z)

Repo: dustinboling/seeds-hues. Scope: `app/` ONLY — the A–Z bar styles in
`app/src/templates.css`, and tests under `app/tests/`. A change to
`app/src/components/crop/CropIndex.tsx` is in scope ONLY if you can show
in the PR summary why CSS alone cannot meet the invariants below;
anything else (v2/, other pages, `.github/workflows/`, the Common/Latin
selector, letter headings, FilterStrip) is out of scope — stop and say so
instead of changing it.

## The defect (observed live, post-PR #118)

Hue's live proof drive of the shipped crops A–Z index (deploy 361e20d4),
at a 1919px-wide desktop viewport, in BOTH sort modes: the sticky A–Z bar
shows only A–Y. The letter Z sits just beyond the bar's right edge,
reachable only by horizontally scrolling the bar, with no effective
visible cue that anything lies beyond. A mouse user has no way to know Z
exists. This is the same failure class Dustin personally flagged on the
filter pill rows ("no way to get to the ones to scroll it. There's no
buttons to push."), so it is a must-fix, not a nit. Everything else on
the page passed the drive: sticky + scrollspy, letter jumps, greyed inert
empty letters, the two-pill selector with Common default, Latin
re-keying, the 6-crop note.

## Root cause (verified at origin/main)

`.az-key { flex: 1 0 44px }` — grow, NEVER shrink — sets a hard floor of
26 × 44px = 1,144px for the keys, and `.az-scroll` adds
`padding-inline-end: 28px`: the bar's content needs ≥1,172px before it
can fit without scrolling. The /crop content column never reaches that
width at ANY viewport (at 1919px the overflow is exactly ~one key). The
PR #118 design ruling assumed a ≥1280px viewport would fit the keys; the
binding constraint is the content column, not the viewport, so the bar
overflows by roughly one key at every desktop width and the last key
pays for it.

## The fix — CHOSEN: option (a), fit at ≥768px (option (b) rejected, below)

At viewport widths ≥768px the bar must FIT its container: all 26 keys
fully visible, no horizontal scrolling of the strip, no letter silently
hidden, at every width ≥768px, in both sort modes. Concretely, in
`app/src/templates.css`, inside `@media (min-width: 768px)`:

1. **Keys may shrink in width:** the key flex becomes `flex: 1 1 44px`
   (grow retained — wide columns still fill the bar exactly as today;
   shrink now permitted so the row always fits its container). This
   applies to the shared key box, so live links and empty-letter spans
   stay in identical boxes and spacing never shifts (PR #118 invariant).
   Key HEIGHT stays 44px and the bar's total height stays 52px at every
   width (CLS = 0 invariant stands). Expected widths: ≈41–42px at
   desktop column widths (imperceptible vs today), ≈26px at a 768px
   viewport — still above the WCAG 2.5.8 24px target-size floor; the
   44px height keeps the hit area tall.
2. **No dead end-padding:** `.az-scroll`'s `padding-inline-end` becomes
   `0` at ≥768px — with keys flexing to fill, the 28px scroll-runway
   padding would otherwise sit as an empty gap after Z and unbalance the
   bar. Z's cell ends flush at the bar's right edge, like A's at the left.
3. **No false cue:** the `.az-sticky::after` right-edge fade is disabled
   at ≥768px (e.g. `display: none`). There is nothing beyond the bar at
   these widths; a fade over Z's edge would falsely imply more content
   and wash out the last key.

Below 768px NOTHING changes: the base rules (`flex: 1 0 44px`, 28px end
padding, right fade, hidden scrollbar, swipe scroll) stay exactly as
shipped in PR #118 — scrolling is the design on phone, where swipe is
natural.

Keep `.az-scroll { overflow-x: auto }` in place at ≥768px as a safety
net (with shrink permitted it must never engage: strip scrollWidth must
not exceed clientWidth for the real 26-key bar), so the page itself can
never gain horizontal scroll from this component.

### Why not option (b) (filter-strip scroll arrows)

PR #114's arrows solve a long, genuinely overflowing strip. This bar is
~96% visible with a ~40px structural overflow: arrows would permanently
bracket it at both ends, enter the Tab order, and import JS scroll-state
machinery into a component whose design ruling is one bar, one instance,
no extra controls — to solve a problem that fitting removes entirely.
Fit is the better fix here; this paragraph is the record of the choice
(the gate record repeats it).

## Invariants — must not regress (all from PR #118, all still binding)

- One bar, one DOM instance, all form factors. Letter keys remain real
  `<a href="#crop-letter-…">` links; JS never intercepts their clicks.
- Sticky behaviour, scrollspy (60px line, IntersectionObserver, exact
  options), `aria-current="location"` mechanics, and the strip
  auto-scroll effect all behave exactly as today. With no overflow at
  ≥768px the auto-scroll must be a correct no-op (every key already
  fully visible); the mode-switch strip reset (`scrollLeft = 0`) still
  works. The existing DOM suites pin this — they must pass unweakened.
- Empty letters: identical box, muted ≥4.5:1, no link/focus/hover —
  unchanged, in both modes, per-mode emptiness unchanged.
- No-JS floor: the prerendered/server HTML is complete and correct as
  today; this fix is CSS-only in effect and must not change any markup.
- Forced-colors treatment of keys and the current-letter fill stands.
- The page never scrolls horizontally at any width (only the strip may,
  below 768px, exactly as today).

## Traps already paid for on this repo

- The visually-hidden "no crops" text inside empty-letter spans once
  stretched the PAGE sideways because its containing block sat outside
  the scroller (`.az-key-empty { position: relative }` is the cure) —
  do not disturb it.
- Grep the test suite for pins on the old sizing BEFORE you change CSS
  (`grep -rn "1 0 44px" app/tests app/src` and `az-key` in
  `app/tests/`): if an existing test pins `flex: 1 0 44px`
  unconditionally, re-scope that assertion honestly to the base (<768px)
  rule — never delete or weaken an assertion to reach green, and name
  any test you re-scope in the PR summary.
- jsdom has no layout engine: do not write a "test" that pretends to
  measure rendered widths. The discriminating test below is structural,
  in the house style of `app/tests/unit/filter-strip-containment.test.ts`.

## Tests

1. **NEW discriminating test, written FIRST and recorded red on the
   current tree** (state the red result in the PR summary): a CSS-contract
   unit test under `app/tests/unit/` in the style of
   `filter-strip-containment.test.ts` (parse the shipped CSS, comments
   stripped, media blocks brace-balanced) asserting:
   - inside a `@media (min-width: 768px)` block, a `.az-key` rule permits
     shrink (flex shorthand with shrink ≥ 1, or `flex-shrink: 1`+);
   - inside a ≥768px block, the `.az-sticky::after` fade is disabled;
   - inside a ≥768px block, `.az-scroll` end padding is 0;
   - preservation: the BASE `.az-key` rule (outside any media block)
     still forbids shrink (`flex: 1 0 44px` or equivalent), so phone
     behaviour is untouched.
   On the current tree the first three assertions fail (no such ≥768px
   rules exist) and the fourth passes — that is the red state to record.
2. All existing crop-index suites pass unweakened:
   `app/tests/dom/crop-index.test.tsx`, `app/tests/dom/crop-inplace.test.tsx`,
   `app/tests/build/crop-index-az.test.ts`, `app/tests/unit/crop-index-*.test.ts`.
3. Run the app gate yourself before finishing: `cd app && npm ci &&
   npm run verify` — green, and quote its file/test tally in the PR
   summary. (The workflow gate runs v2/'s verify; the app tally is
   completed at Quinn's gate, but your own run must be green first.)
4. Grep your own diff for every name it references; leave no function,
   selector, or test helper referenced but unwritten.

## Gate

Quinn gates this PR against this brief (usability standard: the fix is
judged on the behaviour above, not only on a green suite). PASS or
PASS WITH NOTES merges; a HOLD returns here with findings. No Dustin
sign-off at any step.
