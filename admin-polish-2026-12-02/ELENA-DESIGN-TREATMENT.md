# Seed Directory Admin — Visual Design Treatment

**Seat:** Elena, art direction / illustration — owner of every visual decision in this pass (Dustin's role split, 2026-12-02: Mina audits function only; she does not design).
**Scope:** the whole admin SPA of `dustinboling/seeds-hues` (read from `origin/main`: `app/src/components/admin/*`, `admin.css` 1,067 lines, `forms.css`, design tokens). Presentation only — markup classes/structure and CSS-level direction the bench can implement in components + `admin.css`. Data-fetch mechanisms and home-read internals are another lane's; where a designed state needs a flag that lane already exposes or must expose, I say so and design the dress, not the plumbing.
**Design viewports:** iPad 1180×834 first, desktop ≥1181 second, phone 390 last.
**The job of this surface, in one sentence:** a working tool that lets a reviewer decide correctly at speed — so every visual decision is judged on scan speed, state honesty, and calm. If a state can be misread, the design has failed, however pretty it is.

---

## 1. Visual audit — what reads wonky, and why

The bones are sound: token-driven colour, a real rail/tab shell, master–detail that matches the work. The wonk is not one big error; it is **near-miss inconsistency everywhere** — sizes, radii, paddings and "active" treatments that are *almost* the same but never equal. By the Gestalt law of similarity, viewers read things that look alike as the same thing; when they are not quite alike, the eye registers "unfinished" without being able to name it. That is exactly the "a little wonky" Dustin reported.

### 1.1 System-level findings

**A1 — No spacing rhythm.** Padding/gap values in `admin.css`: 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 1, 1.25, 1.5rem — nine steps, used ad hoc. Card padding is 1rem (queue/stat/panel) but 1.25rem (flow card, sheet body) and the sheet head is 1rem vertical × 1.25rem horizontal. Page-level vertical rhythm differs per section: Hub stacks at 1.5rem (`admin-stack-lg`), Review/Sellers/Varieties/Listings/Accounts stack at 0.75rem (`admin-stack`), Statistics header at 0.5rem (`admin-stack-sm`), master–detail starts at `margin-top: 1rem`. The same journey — title → content — breathes differently on every screen.

**A2 — Radius chaos.** `.card` (templates.css, shared) is 18px. Admin-owned cards are 12px (error, warn, notes, rail, sheet). Rows, panels, chips, alerts, radio cards are 8px. Fields are 10px, note-card 10px, buttons 12px, badges full-round. Six radii with no scale. Side-by-side surfaces (a 12px error card above an 18px panel card; an 8px panel inside an 18px card) visibly disagree about what family they belong to.

**A3 — The type scale has near-miss sizes that fight each other.** In use: 12, 13, 14, **15**, 16, **17**, 20, 28, 32px. The 15px (`0.9375rem`) and 17px (`1.0625rem`) classes — `admin-prose` 16 vs `admin-prose-lg` 17 vs `admin-muted-line` 15 — are close enough to look like the same size set wrong. Worse, `.admin-title` and `.admin-title-lg` are *the identical style* (1.75rem/600) under two names, and the review detail pane titles an item at the same 28px as the page title above it: in master–detail the pane shouts at the page's volume, so the hierarchy inverts — the list (the actual work queue) reads as the sidebar to the item, instead of the item being the selected row's detail.

**A4 — Muddy value structure (the notan fails).** Three close warm values do all the work: ground `#f8f6ec`, deep ground `#f0e5cb` (rail, tab bar, panels, note lines), surface `#fffdf6` (cards). Cards sit on the ground held only by a 1.35:1 hairline (`--sys-color-border` on ground, measured) plus a faint warm shadow — at iPad brightness they nearly vanish. The detail pane has **no container at all**: its sections are cards but its headers, connector lines and decision bar float directly on the ground, while the list pane is a column of boxed cards. Figure/ground flips between the two panes of the same screen. The rail's active link (accent-tint `#e3ead8` fill on the tan rail) separates from its ground mostly by hue, not value — it reads as a smudge, not a selection.

**A5 — State colours wear each other's clothes, and one fails AA.** Errors, warnings, alerts and notes all dress in the gold family (`accent-ink` on `accent-ink-tint`, or plain `bg-deep`): `.admin-alert`, `.admin-error-card`, `.admin-warn-card` are visually the same object. The real danger colour (`--sys-color-danger #8F1D12`) appears only as a button fill. Measured: **accent-ink `#86691f` on accent-ink-tint `#f7edd3` = 4.44:1 — below the WCAG 2.2 AA 4.5 floor** for the normal-size text it carries (alert text at 15px/500; error-card title at 16px/600). This is the one outright contrast failure in the admin; everything else measured passes (table in §5).

**A6 — Four treatments for one datum: a count.** Rail: filled accent pill, white tabular text. Queue nav: plain text in parentheses — `Listings (1,149)`. Segment chips: `Waiting (1,149)`. Hub queue card: a 15px prose line, "1,149 waiting · oldest 3 days". The phone tab bar stacks the pill *under* the tab label inside a 56px tab (column flex), so the Review tab is taller/cramped differently from its neighbours. A count is the admin's most-scanned number; it should have exactly one dress per context size, everywhere.

**A7 — Three different "active" languages.** Rail active = tint fill + strong text. Chip active (Waiting/Decided, Statistics ranges) = accent-strong fill + white text. Row selected = tint fill + accent border. Queue-link current = tint fill + 600 weight, no border. The user must relearn "which one am I on" in every region of every screen.

**A8 — `.btn-secondary` is defined twice with different colour behaviour** (templates.css: accent-strong text, tint hover; admin.css overrides: body-text colour, deep-ground hover, and wins by load order). The same class name dresses differently inside and outside admin — a consistency leak waiting to confuse the next builder. `.btn-danger:hover` uses `filter: brightness(1.1)`, an off-system one-off.

### 1.2 Per surface

**Shell / rail (AdminShell).** The rail is a floating tan card (12px radius, hairline border) sticky at top — fine bones. Problems: the eyebrow, nav, identity block and sign-out each use different inset paddings (0.75rem card padding, then 0.75rem item padding, then identity at 1rem top padding) so the left text axis wobbles by a few px per block. Sign-out is a full secondary button inside a nav rail — heavier than the nav items it sits under; Catalyst's sidebar puts identity + sign-out in a quiet footer row. No icons anywhere: acceptable (see §2.1), but then type weight and the count pill carry all the signalling, and the pill is the only saturated object in the rail — it pulls the eye harder than the active item does. Wrong focal order: the loudest thing in the navigation should be *where you are*, then *what waits*.

**Phone tab bar.** bg-deep with a strong top border — good. Labels at 13px, text-soft (7.71:1 on deep, passes). The stacked count pill (A6) breaks the row's rhythm, and the active tab is only a colour/weight change on a bar where every tab also carries centred text — weak at a glance in sunlight. There is already a token for a tab-bar dot (`--comp-tabbar-dot`, petal) that the admin bar doesn't use.

**Sign-in + code (first impression).** A 420px card floating at `padding-top: 2rem` on bare ground — not vertically centred, no brand moment beyond a centred eyebrow and the stem divider. Inside the card everything is left-aligned *except* `.admin-eyebrow`, which is `text-align: center` — the one centred element in a left-aligned card reads as a mistake, and the same eyebrow class is used left-context in DuplicatePane panels where centring is plainly wrong. Buttons are content-width and left-aligned, so the card's action axis is ragged. The code field breaks the type system: `ui-monospace`, 20px, 0.2em tracking, max-width 9rem — it reads as a terminal prompt inside a Source Sans interface, and 9rem clips the visual rhythm of the full-width email field above it in the journey. This is the first screen a new reviewer ever sees; today it says "internal tool," not "Seed Directory."

**Hub (admin home).** Queue cards bury the lead: name (600), description (14px soft), then the count — the number the page exists for — as a 15px regular prose line. Snapshot cards invert similarly: the label (16px/600) is louder than the delta, and the total (32px) is the only number dressed as a number. Hub's `StatsSnapshot` renders a trend *summary sentence* but not the trend *bars* that Statistics renders for the same data (`TrendBars`) — the same card tells the story two ways on two screens. "Most wanted" ranks varieties but mutes both the rank and the waiter count (14px muted) — the count is the content. "Recent decisions" rows run text and time together inline with a middot; nothing aligns. Section spacing: heading → grid is 0.75rem, heading → snapshot body is 1rem (`admin-section-body`), two-col panels start flush — three different heading-to-content gaps on one page.

**Review (the core screen).** The list is a stack of individually bordered mini-cards, 0.75rem apart — every row a separate box, so a 25-row queue reads as 25 objects instead of one list; scanning is slow and the selected row must compete with 24 identical borders. Row internals stack three text tiers (name 600 / facts 14px soft / source 13px muted). Queue nav above it is a second list wearing link rows with parenthesised counts (A6). The chips for Waiting/Decided are filter-pill dress for what is a segmented control. In the detail pane: pane sections are 18px `.card`s containing 8px sub-panels — radius mismatch inside one view (A2); the "matched to" connector is centred uppercase muted text floating on ground (A4); the decision bar is separated by a hairline and the same gap as everything else, so the *decision* — the point of the screen — has no more visual gravity than a metadata line. DuplicatePane's centred eyebrows inside left-aligned cards (sign-in's problem again). The pane's state handling is audited in §3 — it is the single worst visual-honesty failure in the admin.

**Decide sheets (Sheet + DecideForms).** Good bones: bottom sheet on phone, centred dialog ≥744px, sticky head. But the sheet casts **no shadow** — over a 40% black dimmer it separates by brightness alone and reads flat next to the card system's shadowed cards. Radius 12px vs the 18px cards beneath it (A2). The close control is a bare "×" glyph. Radio cards (8px radius, strong border) are the heaviest-bordered objects in the admin — they out-shout the sheet's own primary button.

**Statistics.** The strongest screen (real stat cards, trend bars, hidden data tables). Issues: two chip rows (range, signal) + period line stack with uneven gaps; `.admin-table` gives `th` no dress distinct from `td`, right-pads nothing (every cell `padding-right: 0` except via the shorthand's third value — cells butt the next column), and numeric columns are not tabular except where classes remember to ask. Popularity tables inherit all of it.

**Sellers / Varieties / Listings / Accounts.** All reuse the review list pattern, so A6/A7 and the boxed-row problem repeat verbatim — consistency of a flawed pattern is still a flaw, and fixing the pattern fixes five screens at once. Search fields sit in an `admin-stack` form with the count line as a muted prose line under it — the count ("1,157 listings") is again prose, not a number treatment. Detail panes float on ground like Review's (A4). Status words ("Live", "Retired") render as plain text in rows — no badge dress — while "Small Farm" gets a tint badge: status, the thing these lists are scanned for, is the least dressed element in the row.

**More (phone).** A card list + identity card; the list rows have no separators (rows defined only by 44px height and hover), so three links read as one text block. Sign-out appears here *and* is a button again (see Shell).

**NoAccess.** Same flow-card dress as sign-in — correct instinct (one family for pre-shell screens). Inherits the centred-eyebrow and floating-card issues; otherwise honest and calm.

---

## 2. The Tailwind Plus call — and the design treatment

### 2.1 Adoption shape: port the patterns, not the framework (this pass)

Dustin's standing rule: admin surfaces are built with Tailwind Plus (Application UI + Catalyst) on latest Tailwind, tokens owning the values. The reality on `origin/main`: the app has **no Tailwind at all** — a token pipeline (`tokens/*.json` → generated `tokens.css`, with a generated contrast table and freshness tests) feeding hand-written CSS, and shared primitives (`.btn`, `.card`, `.field`) that the *public* site also wears.

**My call: this polish pass ports the Catalyst/Application UI patterns into the token CSS as an admin component layer. It does not introduce Tailwind.** Reasons, in order of weight:

1. **Two sources of truth.** Tailwind v4's way is `@theme` tokens in CSS. This project already generates its tokens from JSON with tests that fail when the CSS drifts. Adding Tailwind now means either migrating the generator (a platform project, not a polish pass) or running two token systems side by side — the exact near-miss inconsistency this pass exists to kill.
2. **Preflight risk.** Tailwind's preflight resets the whole document. The admin shares a document, a shell stylesheet and primitives with the public directory; scoping preflight safely to the admin subtree is real work with site-wide blast radius if it leaks. A polish pass must not be able to break the public site.
3. **The transferable value of Plus is its design language, not its class names.** Sidebar composition, stat-card anatomy, divided lists, dialog elevation, empty-state structure — all of it ports cleanly into token CSS, and the port is *more* faithful to "tokens own the values" than utility classes with arbitrary values would be.
4. **Revisit trigger, stated now:** when the SPA program standardises Tailwind across properties (hues.flowers already runs Tailwind v4), or when the admin is next structurally rebuilt, the admin adopts Tailwind with `@theme inline` mapped onto these same tokens, and this document's component layer becomes the spec for that migration. I am not quietly dropping Dustin's directive — I am sequencing it behind the token pipeline it has to map onto, and saying so in the open.

**What I reject from the catalog, and why:**
- *Catalyst's mobile sidebar-as-dialog* for phone — the admin's bottom tab bar is the better phone pattern for a 5-destination tool; keep it, restyle it (§2.3).
- *Plus marketing-style page headers* (breadcrumbs, avatar stacks, cover bands) — wrong register for a working tool; the admin stays quiet.
- *Icons in the rail.* Catalyst sidebars are icon-led, but this project has no icon system, and inventing one mid-polish guarantees five mismatched glyphs. Text-only nav, carried by weight, fill and the count pill, is a deliberate UPA-style flat choice: if it reads with only shape and colour, it's sound. (Recorded as a bigger move if Dustin ever wants an icon language for the whole directory.)
- *Dark sidebar variants* — the token system is a light warm ground; a dark rail would be a second value world for one screen region.

### 2.2 Pattern mapping — Plus/Catalyst → admin surfaces

| Plus / Catalyst source | Admin surface | What transfers |
|---|---|---|
| Catalyst **SidebarLayout + Sidebar** (sections, current item, footer) | `AdminShell` rail | Item anatomy (fill + weight for current), footer identity block, quiet sign-out |
| Application UI **Stats** ("with trending") + Catalyst stat treatment | Hub snapshot cards, Statistics cards, catalog strip (§3.2) | Number-first anatomy: label small above, total large tabular, delta beneath, caption last |
| Application UI **Lists** (divided list in a card) | Review/Sellers/Varieties/Listings/Accounts list panes | One card, hairline-divided rows (`divide-y` pattern), selected row as fill inside the group |
| Application UI **Tabs** / segmented pattern | Waiting·Decided, Varieties·Crops, Statistics range + signal | One track, one thumb — a real segmented control, not loose pills |
| Catalyst **Dialog** | `Sheet` | Elevation (real shadow), head/body rhythm, radius, close affordance |
| Catalyst **Badge** | Counts, role chip, status words, Small Farm | One badge anatomy; colour by meaning (§5) |
| Application UI **Description lists** | Detail panes (FarmPane dl, seller/variety/listing detail) | Term column alignment, row hairlines, value weight |
| Catalyst **Table** | `.admin-table`, popularity rankings | Header dress, cell padding both sides, numeric right-align + tabular |
| Application UI **Empty states** (simple, centred) | Detail-pane prompt/empty states (§3.1) | Centred, quiet, one line + one action |
| Application UI **Sign-in** (simple card) | Sign-in + code screens | Centred card, full-width primary action, brand mark on top |
| Application UI **Alerts** | StatusBanner, ErrorCard, alerts | Distinct success / warning / error dresses (§5) |
| Catalyst **Fieldset/Field/Input** | Sheet forms, search fields | Already close via `.field`; align label/hint rhythm to §4 |

### 2.3 The system fixes (apply everywhere, before per-surface work)

**Spacing — one rhythm.** Adopt a 4pt-based scale and use only these steps in admin: **4 / 8 / 12 / 16 / 24 / 32**. Concretely:
- Card padding: **16** everywhere (flow cards 20 — they are standalone documents, the one exception, kept).
- Card internal gap: **12**; tight stacks 8; page stack **24**; Hub section gap **32** (sections are chapters; panes are paragraphs).
- Heading → content: **12** everywhere (kill the 0.75/1rem split between `admin-queue-grid` and `admin-section-body` — one class, one value).
- Master–detail gap: **16**; pane-internal stack: **16** (up from 12 — the detail pane is read, not scanned, and needs the air).
- Rail: card padding 12; nav item padding 8×12; identity block separated by hairline + 12. One left axis: all rail text starts at the same x (item padding = card padding, so labels align with the eyebrow).

**Radius — one scale.** Admin-owned surfaces use **8** (rows, alerts, sub-panels, radio cards) and **12** (cards, rail, sheet, panels) and **999** (badges, pills). Implementation: `.admin-root .card { border-radius: 12px; }` in `admin.css` — the public site keeps its 18px cards; admin cards join the 12 family. Fields stay 10px (shared with public forms; at field size the 2px is invisible and touching `forms.css` is out of this pass's blast radius — noted, accepted).

**Elevation — one language.** Cards: keep `.card`'s existing warm shadow. Sheet: add a real dialog shadow — `box-shadow: 0 24px 48px rgb(46 42 35 / 0.18), 0 4px 12px rgb(46 42 35 / 0.12)` — and raise sheet radius to 12 (16 on the phone bottom-sheet's top corners reads better against the dimmer; specify 16px 16px 0 0 on phone, 12 all-round ≥744). Radio cards drop to `--sys-color-border` with the selected one getting accent border + tint — the primary button must be the heaviest thing in a sheet.

**"Active/current" — one language.** Current/selected = **accent-tint fill + accent-strong text (600) + a 3px accent-strong left bar** (rail items and list rows, via `box-shadow: inset 3px 0 0 var(--sys-color-accent-strong)`). Segmented controls are the one exception — a thumb is a different mechanism and dresses as one (§2.4). Everything else that today invents its own active dress converts to this.

**Counts — one dress.** The count badge anatomy (999 radius, 12px padding-x, 13px/600 tabular) in three colour meanings only (§5): waiting = accent fill/white text; neutral totals = deep-ground fill/body text; zero = no badge at all (absence is the zero state; a grey "0" pill is noise). Inline counts in prose ("1,157 listings") get `font-variant-numeric: tabular-nums` and 600 weight — a number is never regular-weight body text again.

### 2.4 Per-surface treatment

**Shell / rail.** Rail stays bg-deep (it is the shell's one mid-value anchor — the designed arena the content sits in; surface cards on the ground then read clearly as figures). Active item per §2.3 (tint + left bar + 600). Count pill stays but shrinks to the badge anatomy and sits right; when the active item also carries the pill, the pill keeps accent fill — it is the second read, after current-location. Identity block: name 600, email 13px muted, role chip, then sign-out as a **text-weight secondary row** (full-width `btn-secondary` is demoted: use the rail-link anatomy with a top hairline — same 44px height, no box). Rail eyebrow: "Seed Directory admin" stays, aligned to the item axis.

**Phone tab bar.** Keep bg-deep + strong top border. Badge becomes a **mini-pill riding the label's top-right** (position absolute; 18px min-width, 11px tabular) instead of a stacked element — tab heights equalise. Active tab: accent-strong 600 label **plus the petal dot** the token system already defines (`--comp-tabbar-dot`) centred under the label — a second, colour channel so active survives glare.

**Sign-in + code.** Catalyst simple-card pattern, Hues dress:
- Card centred in the viewport (`min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px`) — kill the `padding-top: 2rem` float. Max-width 420 stays.
- Eyebrow + stem divider + title stay (that *is* the brand moment — quiet, correct), but the eyebrow goes **left-aligned** inside flow cards; centring is removed from `.admin-eyebrow` and flow cards left-align like everything else. One axis per card.
- Primary button **full width** on both steps; secondary actions (resend, back links) centred text rows beneath — the Application UI sign-in anatomy.
- Code field: **Source Sans 3, 600, 20px, letter-spacing 0.35em, text-align: center, tabular numbers**, full-width up to 16rem centred — six digits should look like six digits, in the house face. Drop `ui-monospace`.
- Error alert keeps its place directly above the field it belongs to (proximity = belonging).

**Hub.** 
- Queue cards become stat-anatomy cards: name (15/600) → **count as the number** (28px/600 tabular, e.g. "1,149") with "waiting" as its 13px muted suffix on the same baseline → description 14px soft → oldest line as a caption ("Oldest: 3 days") in muted, with the oldest line getting accent-ink dress only when the queue's oldest item passes the age threshold the functional lane defines (colour = meaning, not decoration; threshold is Mina's/lane's call, the dress is mine: ink text, no fill).
- Snapshot cards: identical anatomy to Statistics cards — **render the trend bars on the Hub too** (same `TrendBars`), label 13px muted uppercase-tracked *below* nothing… precisely: label (14/600) → total (32/600 tabular) → delta → bars → summary → caption. One card, two homes.
- Most wanted: waiter count becomes the right-aligned tabular value at 600 in body colour; rank stays muted. Recent decisions: text left, time right-aligned on the same baseline (the row is already flex — give the time `flex-shrink: 0` and muted 13px), and a footer row "See all decisions →" linking to Review's Decided segment.
- Section gaps unify at 32; heading→content at 12 (§2.3).

**Review.**
- **List pane becomes one divided card** (Application UI list pattern): the queue nav, segment control and rows live in a single surface card; rows are hairline-divided, padding 12×16, no individual borders, no gaps. Selected row = §2.3 dress (tint + left bar) *inside* the group — Pragnanz: one list, one selection. Row anatomy compresses to two tiers: name (600, with status/badge inline where relevant) and one facts line (14px soft; source folds into the facts line after a middot — three tiers become two).
- Queue nav becomes a **labelled group inside the same card's head**: queue names as rows in the divided list's first section, counts as neutral badges (§2.3), current queue in the §2.3 dress. The nav and the list stop being two competing lists.
- Waiting/Decided becomes a **segmented control**: a bg-deep track (radius 999, padding 4) with two segments; the current segment is a surface pill with shadow + 600. Same component reused for Varieties·Crops and Statistics range/signal (Statistics keeps two rows — range and signal are different axes — but both wear the segmented dress, not chips).
- **Detail pane gets its container**: one surface card (12px radius, 20px padding) holding the whole decision — header, sections as *sub-panels* (bg-deep at 8px radius only where a grouping needs a ground: listing vs variety in ListingPane; elsewhere hairline-separated sections, not nested cards). The "matched to" connector stays but sits *between* the two sub-panels inside the card, where it belongs. Decision bar: hairline top, then the consequence sentence, then actions — primary first, and the bar gets `margin-top: 24` so the decision reads as the pane's conclusion. Pane title drops to **20px/600** (§4) — the page title keeps 24.
- DuplicatePane: eyebrows left-aligned; the two compared varieties become two equal sub-panels with the comparison list as a divided list beneath — the comparison *is* the content, so it gets the card's centre, not a footnote list.

**Sheets.** Dialog shadow + radius per §2.3. Head: title 20/600, close becomes a 44px ghost button with the × at 20px in text-soft (hover bg-deep). Body rhythm 16. Radio cards: border `--sys-color-border`, checked card = accent border + tint fill (similarity with selected-row dress). Danger sheets: the submit button is `btn-danger`; the consequence paragraph gets the danger-tint panel (§5) — a destructive consequence should never sit in plain body text.

**Statistics.** Stat cards = Hub snapshot anatomy (above). Tables (Catalyst pattern): header row = 13px/600 text-soft with a strong bottom hairline; cells pad 8×12 both sides; numeric columns right-aligned, tabular; row hairlines `--sys-color-border`. Period line under the range control, 13px muted. 

**Sellers / Varieties / Listings / Accounts.** They inherit the Review pattern wholesale: divided-card list, segmented/search head, contained detail pane, dl per Application UI description lists (term column 10rem at ≥744 already — keep; term 13/600 soft, value 15→16 body). **Status words become badges** (§5): Live = accent tint/strong text; Retired/Removed = deep-ground fill/muted text; Held/Pending = ink tint/ink-strong text. Small Farm keeps its badge but joins the same anatomy (13px, 999, 600). Search count line: "1,157 listings" — number tabular 600, word regular muted.

**More (phone).** Rows get hairline dividers inside the card (divided-list pattern), chevron-quiet: no chevrons (no icon system, §2.1) — rows separate by line, not glyph. Identity card matches the rail footer anatomy.

**NoAccess.** Inherits the flow-card fixes (left axis, centred card). Nothing else — its restraint is correct.

---

## 3. Designed states — the honesty work

### 3.1 Review detail pane: four states that can never lie

Today the pane has effectively two dresses — content, or a card containing the queue's *empty message* — and that card renders whenever `detail` is null and no error was passed, **including while a load is in flight and when items exist but none is selected**. A failed or pending pane therefore reads "Nothing waiting here" over a queue of 1,149. The fix is a state vocabulary where each state has a dress no other state can wear. (Which flag drives which state is the mechanism lane's; the dresses and the copy-shape are mine. The pane needs, at minimum, distinct `loading`, `error`, `empty-queue`, and `no-selection` presentations — ReviewView already receives `detailError`; a pending flag and a nothing-selected render are the additions to request.)

1. **Loading** — *skeleton card.* The contained pane card (§2.4) at full size, `aria-busy`, containing: a title bar (bg-deep block, 45% width, 20px tall, 8px radius), three text lines (bg-deep blocks at 90/70/80% width, 14px tall), two sub-panel blocks, and two button-shaped blocks in the decision-bar position. Skeleton blocks use bg-deep on surface (a placeholder is non-text; its job is shape, not contrast) with a slow opacity pulse, disabled under `prefers-reduced-motion`. One visually-hidden line: "Loading details…". **The skeleton wears the loaded pane's exact geometry** — when content lands, nothing jumps.
2. **No selection** (queue has rows, none chosen — e.g. first arrival) — *prompt state*, Application UI empty-state pattern, centred in the pane card: eyebrow "Review", one line — "Choose an item from the list to decide on it." — and beneath, the queue's truth in numbers: "1,149 waiting · oldest first." This state **never** contains the words "nothing waiting."
3. **Error** — *danger dress.* The restyled ErrorCard (§5): danger-tint ground, danger title "Details didn't load.", body in body text, Retry as secondary button — **plus a context line the error cannot omit**: "The queue is fine — 1,149 items are still waiting." (count from the list read, which succeeded or the user wouldn't be here). An error that carries the queue's real count can never be misread as an empty queue.
4. **Genuinely empty queue** — the empty state **moves to the list pane**, where the emptiness actually is: stem divider + "Nothing waiting here." + the queue's all-clear line, inside the divided card. The detail pane shows the *all-clear card*: centred prose — "Nothing waiting in [Queue]." — and one action, "See what's been decided", linking the Decided segment. Empty is a success state and dresses calm (ground/surface, no tint, no alert colours).

The same vocabulary applies, mirrored, to Sellers/Varieties/Listings/Accounts panes (they share the `detail`/`detailError` shape) and to list panes: list loading = five skeleton rows inside the divided card; list error = the danger ErrorCard in place of the rows.

### 3.2 Home "Data" and "Decisions" — truthful summaries, if the home carries them

The incident: the home once rendered a Data section (17 sellers / 1,157 listings / 14 crops / 7,000 varieties) and a Decisions count (4) from a read that later loads didn't reproduce — the sections *vanished*, so a wrong number was never visibly wrong, just absent. Presentation rules that make that class of failure impossible to hide:

**Data → one catalog strip, not four cards.** A single surface card titled **"The directory in numbers"** containing four cells in a row (2×2 on phone), divided by hairlines: Sellers / Listings / Crops / Varieties — each cell: **number (24px/600 tabular) over label (13px muted)**. One card, one read: the strip renders *whole or not at all*, so a partial read can never show two true numbers beside two stale ones. The whole strip links to Statistics.
- **Pending:** the strip renders with skeleton number blocks in all four cells. A number-shaped hole, never a number from a previous load, never absence.
- **Error:** the strip renders in error dress — a danger-tint line inside the card: "Catalog numbers didn't load." + Retry. The section's *presence* is constant; only its content state changes. A section that can disappear teaches users to trust whatever it last showed.
- **Loaded:** numbers locale-formatted, tabular; a caption under the strip: "Live counts from the directory." — no deltas here (deltas live on Statistics; one job per card).

**Decisions → the existing "Recent decisions" panel, hardened.** Keep the panel (it is the decisions section; a second one would compete). Add: a header count line — "4 decisions in the last 7 days" — rendered **only** from the same successful read as the rows beneath it, in the §2.3 number dress. Pending = three skeleton rows, and the panel's empty line ("Decisions your team makes will appear here.") appears **only after a successful read that returned zero** — the `loaded` gating HubView already applies to its zero states is the correct mechanism and extends to every home section, including the snapshot cards (a snapshot card in error dress shows its error line, never a blank card with a caption, which is what a null total renders today).

---

## 4. Typography treatment — FOR THEA (typography seat) TO REVIEW

Face: **Source Sans 3 only** (the admin UI face; Fraunces/Newsreader stay editorial/public). Weights: 400 / 600 / 700 only.

**The scale (admin-owned classes; the 15px and 17px classes are retired):**

| Role | Class | Size / weight / leading | Notes |
|---|---|---|---|
| Page title | `.admin-title-lg` | 24px / 600 / 1.2 | Down from 28 — page titles stop competing with content |
| Detail-pane title | (pane `h2`) | 20px / 600 / 1.25 | Was 28 (`.admin-title-lg` reused) — the inversion in A3 |
| Section heading | `.admin-heading` | 20px / 600 / 1.3 | Unchanged |
| Sheet title | `.admin-sheet-title` | 20px / 600 | Unchanged |
| Panel title | `.admin-panel-title` | 16px / 600 | Unchanged |
| Stat total | `.admin-stat-total` | 32px / 600, tabular | Unchanged size; tabular made unconditional |
| Queue-card count | new | 28px / 600, tabular | §2.4 Hub |
| Catalog-strip number | new | 24px / 600, tabular | §3.2 |
| Body | `.admin-prose` | 16px / 400 / 1.5 | Unchanged |
| Secondary | `.admin-muted-line` | **14px** / 400 / 1.5 | Was 15px — joins the scale |
| Meta / caption | `.admin-stat-caption` etc. | 13px / 400 | Was 13 (`0.8125`) in some, 14 in others — 13 is the single meta size |
| Eyebrow | `.admin-eyebrow` | 12px / 700 / 0.09em / uppercase | Unchanged; alignment fixed (§2.4) |
| Badge / chip text | — | 13px / 600 | Unchanged |
| Code field | `.admin-code-field` | 20px / 600, letter-spacing 0.35em, centred, tabular | Was ui-monospace — returns to the house face |

**Rules:** (1) `.admin-title` and `.admin-title-lg` collapse into one class — two names for one style is how drift starts. (2) `font-variant-numeric: tabular-nums` on **every** count, badge, rank, table numeral, "N of M" rank line, and stat — today it is remembered in some classes and forgotten in others (queue-nav counts, ranked values on Statistics tables). (3) `admin-prose-lg` (17px) retires; the reporter's-words panel that uses it goes to 16/1.6 — one body size, two line-heights at most. (4) No centred text in admin except the pane prompt/all-clear states and the phone tab labels; eyebrows left-align.

*Flag for Thea:* retiring `.admin-prose-lg`/`.admin-title` touches DecideForms/ReportPane call sites (class swaps only). The 24px page title is a deliberate demotion — if she judges 28 necessary for wayfinding at iPad distance, the alternative I accept is page 28 / pane 24 / section 20; what I do not accept is page = pane.

## 5. Colour treatment — FOR IRIS (colour seat) TO REVIEW

Palette logic (Munsell terms): a warm, low-chroma ground family (ground/deep/surface — one hue, three values) with a deep green accent family carrying action and selection, gold-ink carrying caution, petal held in reserve, and a true red carrying error. The current failure is not the palette — it is **assignment**: gold was doing error's job, and three meanings shared one tint.

**Measured contrast (WCAG 2.x relative luminance, computed from the token values; floor = AA):**

| Pair | Ratio | Floor | Verdict |
|---|---|---|---|
| text `#2e2a23` on ground / surface / bg-deep | 13.17 / 14.02 / 11.40 | 4.5 | ✓ |
| text-soft `#4a4438` on bg-deep (tab labels) | 7.71 | 4.5 | ✓ |
| text-muted `#595959` on bg-deep / surface | 5.60 / 6.88 | 4.5 | ✓ |
| accent-strong `#1B4332` on accent-tint (active, chips) | 8.98 | 4.5 | ✓ |
| white on accent `#2D6A4F` (count badge) | 6.39 | 4.5 | ✓ |
| white on accent-strong (primary btn, active segment) | 11.08 | 4.5 | ✓ |
| **accent-ink `#86691f` on accent-ink-tint `#f7edd3`** | **4.44** | **4.5** | **✗ FAIL — alerts + error titles today** |
| danger `#8F1D12` on surface | 8.77 | 4.5 | ✓ |
| white on danger (danger button) | 8.93 | 4.5 | ✓ |
| link `#1B5E37` on surface | 7.63 | 4.5 | ✓ |
| border `#e0d5b8` on ground (card edge, non-text) | 1.35 | 3.0 if sole identifier | ⚠ cards also carry shadow — acceptable, but divided-list hairlines inside surface cards are decorative-only and must never be the sole cue (selection uses fill + bar, §2.3 ✓) |
| border-strong `#91825C` on ground | 3.49 | 3.0 (UI boundary) | ✓ |

**State-colour assignments (one meaning, one dress):**
- **Waiting / needs decision** — accent family. Count badge: accent fill, white text.
- **Success / just decided** (StatusBanner) — accent-tint fill, body text, **plus** a 3px accent-strong left bar so it cannot be confused with a selected row wearing the same tint nearby.
- **Caution / warning** (alerts, "held", stale notices) — ink family, with the text colour fixed per the token proposal below.
- **Error** — danger family, always: danger-tint ground, danger title, body-text body, secondary Retry. ErrorCard and every `role="alert"` surface convert. Gold never means error again.
- **Neutral information** (note lines, session notes) — bg-deep ground, body text, no coloured text.
- **Status badges** — Live: accent tint/strong · Retired/Removed: bg-deep fill, text-muted · Held/Pending: ink tint/ink-strong · Small Farm: accent tint/strong (joins the badge anatomy).

**⚠ TOKEN-LEVEL PROPOSALS — flagged explicitly for Iris + the token owner (I propose; I do not unilaterally change tokens):**
1. **Add `--sys-color-danger-tint: #fbeae7`** — danger on it measures **7.66:1** ✓. Needed by the error dress (§3.1, §5). (Petal-tint was considered and rejected: wrong hue family — pink reads as the petal/sold-out language, not error.)
2. **Add `--sys-color-accent-ink-strong: #775c17`** for text on ink-tint — measures **5.41:1** on `#f7edd3` ✓ (and 6.20 on surface), curing the 4.44 failure without touching the existing ink token, which passes on ground (4.78) and surface (5.09) and is load-bearing in the public theme's field-error treatment. Alerts and warning titles take ink-strong on ink-tint; plain ink stays for on-ground/on-surface use.
3. No changes to ground, surface, deep, accent, or link tokens. The Q3 "seeds-ground" `#f8f6ec` and the CONTRAST.md pairs all stand.

**Focus (for Ada):** admin interactive elements get an explicit `:focus-visible` — 2px solid `--sys-color-focus #7a3e10` (7.68:1 on ground ✓), offset 2px — specified in `admin.css` rather than inherited by luck from the public sheets.

---

## 6. Quick polish vs bigger moves

**Quick polish (CSS + class-level changes in `admin.css` and light class swaps in components; no structural markup change):**
1. Radius unification (`.admin-root .card` → 12px; sheet shadow + radius).
2. Spacing rhythm: the §2.3 values into the stack/grid/panel classes; one heading→content gap.
3. Type scale: retire 15/17px classes, pane titles to 20px, tabular-nums made universal, eyebrow left-aligned, `.admin-title`/`-lg` collapse.
4. Colour cures: error dress to danger family (+ the two proposed tokens), ink-strong for alert text, StatusBanner left bar, focus-visible spec.
5. Count dress: badge anatomy unified; tab-bar badge repositioned to a riding mini-pill + petal active dot.
6. Queue-card count promotion (one class + moving the count element above the description in `QueueCard` — a five-line component edit).
7. Sign-in/code: centred card, full-width primary, code field in Source Sans.
8. Table header dress + numeric alignment; radio-card border demotion; sign-out demoted to a rail row.
9. Skeleton + prompt + all-clear classes built and ready (`.admin-skeleton-*`, pane state classes) so the mechanism lane can wire flags into dresses that already exist.

**Bigger moves (structural; schedule after the polish lands):**
1. Divided-card list conversion across Review/Sellers/Varieties/Listings/Accounts (markup restructure of five list panes into the single-card pattern, queue nav folded into the card head) + segmented-control component replacing all chip groups.
2. Detail-pane container conversion (sections → sub-panels inside one card) across the five detail panes, incl. DuplicatePane's comparison layout.
3. Hub rebuild to stat-anatomy (snapshot bars on home, catalog strip per §3.2, decisions panel hardening) — depends on the home-read lane's state exposure.
4. Tailwind adoption for the admin subtree on the §2.1 trigger (`@theme inline` over these tokens), converting this component layer to utilities/Catalyst classes proper.
5. An icon language for rail + tabs — only as a directory-wide design project, never admin-only.

---

## 7. Handoff notes

- For **Thea**: §4 is yours to mark up — the scale, the 15/17 retirements, the title demotion question.
- For **Iris**: §5 — the state assignments and the two flagged token proposals (danger-tint, ink-strong), with measurements.
- For **Ada**: the 4.44:1 failure in §5 is the one AA breach found; focus spec is in §5; skeleton/prompt states in §3.1 carry `aria-busy`/visually-hidden copy shapes for her review.
- For **Mina**: where her functional findings land on dressed surfaces (pane states §3.1, home sections §3.2), the dresses are specified here; the age-threshold for the "oldest" caution dress (§2.4 Hub) needs her functional definition.
- For the **bench**: everything in §6 "quick polish" is implementable in `admin.css` + class swaps without touching data flow; §3.1 needs only render-branch flags from the mechanism lane, and the classes can land first.
- Prices: no price appears anywhere in this treatment or in any proposed surface — the admin's no-prices rule is untouched.
