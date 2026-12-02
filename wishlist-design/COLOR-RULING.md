# Color ruling — Seed Directory wishlist, Delete list dress (Iris, color theory)

**Seat:** Iris, Color Theory (specialist_color_theory). **Status:** Final ruling for the design set — no sign-off checkpoint, nothing escalated (Dustin's 2026-12-02 process rule). Quinn's design gate reviews the set afterward.
**Question:** UI-DESIGN.md §11 item 4 (flagged by Mina) — the wishlist's one destructive action, Delete list, is dressed quiet (`.btn-secondary`) at rest, with `.btn-primary` on the confirmation's Delete button, mirroring the shipped account-deletion precedent. Should a danger red be admitted to the public palette for this confirmation instead?
**Scope of this seat:** color feeling and semantics only. The WCAG contrast floor is Ada's seat (§11.3 of SPEC.md); no contrast ratio is ruled here.

---

## Ruling

**The public destructive signal stays exactly as Mina composed it. No danger red is admitted to the public palette — not at rest, and not in the confirmation.**

- **At rest (list-page foot, UI-DESIGN §5.6):** Delete list stays `.btn btn-secondary` verbatim — background `--sys-color-surface` #fffdf6, text `--sys-color-accent-strong` #1B4332, border 1px solid `--sys-color-border-strong` #91825C. No icon, no red text, no red border, no tint.
- **In the confirmation (SPEC §6.4):** Cancel stays `.btn btn-secondary` and takes initial focus; Delete stays `.btn btn-primary` verbatim — background `--sys-color-accent-strong` #1B4332 (hover `--sys-color-accent` #2D6A4F), text #ffffff.
- **No new token, class, or variant is created.** `--sys-color-danger` #8F1D12 stays where the shipped token files already put it: provisional, noted "As-is (admin-only)" (`theme.seeds.json`), with its only dress, `.btn-danger`, defined in `admin.css` — a stylesheet that does not load on public routes. This ruling creates no public use for it.
- **The account-deletion precedent is unchanged** — in dress and in meaning. Nothing in this ruling re-colors, or licenses re-coloring, any other public surface.

## Reasoning — color semantics

### 1. Red is a learned signal, and what it has been taught to say is out of proportion to this act

Red's warning power is not a property of the hue; it is a taught association — errors, stops, warnings — and it works because it was taught consistently (color-in-context theory, Elliot & Maier; the corrected red file in this seat's playbook). Evidence grade: **strong** for the association, **weak** for any induced behavior — red does not make people careful; it makes a thing *read* as dangerous.

What `--sys-color-danger` would say here, in its own terms: approximately R hue, value ≈ 3/10 (dark), high chroma — the darkest, most saturated red-family object that would exist anywhere in the public app. On the confirmation it would read as *system danger: harm, error, stop* — the register of destroying something that matters and cannot be recovered.

That is not what list deletion is. Per SPEC §6.4 and §3.4, deleting a list removes one organizational container and nothing else: the varieties stay in the catalog, stay in every other list that holds them, waiting-list memberships are untouched, no money moves, no account is affected, and any variety can be saved again. The confirmation itself is required because the list *as a named grouping* cannot be undone — a real but low, private, self-scoped consequence. A signal calibrated for danger, worn by a tidy-up act, is a false claim in color. A palette that lies about severity in the loud direction is as broken as one that lies in the quiet direction.

### 2. The severity ladder forbids it: the greater act does not wear red, so the lesser act cannot

The shipped public precedent was verified on `origin/main` (`AccountPanel.tsx`), not taken on description:

- "Delete my account" rests as `.btn btn-secondary`, beside Sign out, in the same dress.
- Its confirmation states the consequence in words — "This permanently deletes your account, your waiting lists and any queued alerts. It can't be undone." — demands the visitor type DELETE, and its committing button is `.btn btn-primary`.

Account deletion is permanent, total, and includes the very lists this question is about. List deletion is strictly lesser on every axis: narrower scope, no identity loss, contents recoverable by re-saving. If the lesser act wore red while the greater act stayed in primary green, the public palette's severity scale would invert — a visitor who met both would learn that red marks the *smaller* loss, and the account confirmation would thereafter read as the calmer, safer act. Color semantics are comparative across a product, never local to one dialog. Admitting red here therefore does not stay here: as Mina flagged, it re-opens the account precedent's meaning and pressures it to escalate to red to restore the ladder — recoloring the most serious flow in the account system as a side effect of a wishlist tidy-up. That trade buys nothing (see §3) and is refused.

### 3. The confirmation's words already carry the weight — red would add arousal, not information

SPEC §6.4 already builds the protection out of the channels that actually protect:

- the confirmation **names the specific list** being deleted;
- it **states the consequence in plain terms**, including what survives (catalog, other lists) and that varieties can be saved again;
- **Cancel is the initial focus and the safe default**, so the committing action must be deliberately chosen, never fallen into;
- the resting control sits at the page's foot, separated by the design's largest step (UI-DESIGN §5.6), away from the ordering work.

That is specific, truthful, and proportional. Red layered on top would contribute no fact the words do not already state — its only contribution is arousal, and arousal is driven mainly by chroma, not hue (Valdez & Mehrabian 1994; Wilms & Oberfeld 2018). Raising arousal without raising information is how a confirmation starts to read as a hazard warning about the *system* rather than a clear statement about the *act*. The honest sentence is the safeguard; the color's job in this dialog is the narrower one in §4.

### 4. On public surfaces, primary green is the commit color — that is its assigned meaning, and this design keeps the assignment

Semantic colors must be assigned sparingly and consistently: one hue, one meaning, across the whole product. In the shipped public app, `.btn-primary`'s dark green fill does not mean "safe," "good," or "recommended" — it means **the action this form or dialog enacts**, the committing step, wherever it appears (account deletion's confirm included; the admin family's non-danger confirms use the same primary for the same reason). The label on the button and the consequence sentence above it say *what* is being committed; the fill says *this button commits it*. Cancel in secondary dress, at initial focus, says the reverse.

A red Delete button would break that assignment inside a single dialog: the visitor would have to decide whether green-vs-red is now the meaning-bearing distinction, on the one dialog where hesitation is most costly to comprehension. Keeping the commit color constant is what lets the words be the variable — and the words are where this design, correctly, puts the difference between deleting a list and deleting an account (account deletion adds the typed-DELETE friction; list deletion does not — friction scaled in interaction and text, not in hue).

### 5. The public red family is already fully assigned, and this page already contains it

The public palette's red-family seats are taken, each by a shipped, specific meaning:

| Token | Value | Assigned public meaning |
| --- | --- | --- |
| `--sys-color-petal` / petal-tint | #8e2a52 / #f7e8ec | Sold out — a shop's stock state, on `ListingRow` / `AvailabilityBadge` |
| `--sys-color-accent-ink` | #86691f (an ochre, not a red) | Field errors, failure lines, Unknown stock |
| `--sys-color-focus` | #7a3e10 | The focus ring |

A list page is precisely where the first of these lives: its groups render listing cards whose sold-out badges wear petal. Introducing a second, darker red meaning "delete" into the same viewport creates two reds with unrelated meanings in one visual field — "this seller has none" beside "destroy your list" — and dilutes both signals. It also spends the palette's highest chroma at the foot of a working page whose chroma budget is deliberately held at tint level, with the single filled emphasis reserved for the buying action (the `/go/` pill and the primary family). A danger fill would become the loudest object on the page, contradicting its own placement: quiet position, loud color, mixed message.

There is a further, practical weakness: danger #8F1D12 and accent-strong #1B4332 sit at closely similar low value, so in grayscale — and for protan and deutan viewers, for whom the red–green hue distinction is exactly the channel that fails — a red commit button and a green commit button separate poorly. The distinction would ride, as it must, on the button's text label anyway. Red thus adds its false severity claim while adding almost no discriminability for the viewers most dependent on non-hue channels.

### 6. Admin red is a different context, and context is where color meaning lives

`.btn-danger`'s existing home is coherent on its own terms and is not disturbed by this ruling: staff operators, on iPad-first admin surfaces, taking irreversible actions on *other people's and everyone's* data — removing varieties, sellers, and listings from the public catalog, deciding reviews — repeatedly, in dense queues, where a fast scanning signal earns its chroma. Same hue, different context, different audience, different stakes, different frequency: color-in-context theory predicts, and the shipped app already embodies, that the meaning does not transfer. Importing the operator's signal into the visitor's account does not make the visitor safer; it makes the visitor's private housekeeping read as an operator's catalog intervention.

### 7. Signal economy: red kept in reserve stays worth something

A signal that fires for routine, recoverable acts trains its audience to discount it. If red ever becomes necessary on a public surface — a genuinely hazardous, irreversible, visitor-facing act that words and friction demonstrably fail to protect — it will only work if visitors have not already learned from this app that red means "deleting a list you can rebuild." Reserving it is not squeamishness; it is how the signal keeps its value. The threshold for any future proposal, stated here so this ruling can be tested against it: irreversible loss of something the visitor cannot recreate, at account scale or beyond — and even then the proposal must be made as a whole-public-system change, argued against the account-deletion precedent directly, never introduced locally by one feature.

## The rejected alternative, considered in its strongest form

Red **only on the confirmation's Delete button**, resting dress left quiet, was considered — it is the strongest form of the proposal, because the resting button genuinely needs no signal. It is still refused, for the reasons above in their sharpest form: the ladder inversion (§2) happens at the confirmation, which is exactly where the account precedent's primary confirm sits; the words-plus-focus-default already carry the consequence at that moment (§3); and the commit-color assignment breaks at that moment (§4). A half-admission inherits all of the semantic cost and gains only emphasis the dialog does not lack.

## What this ruling does not do

- It does not touch admin surfaces: `.btn-danger`, the admin danger zones, and `DecideForms`' `danger` flag keep their shipped dress and meaning.
- It does not rule on any contrast pair (Ada's seat), any wording (Wren's C-slots carry the consequence text), focus behavior, or placement (Nadia's SPEC §6.4 and Mina's §5.6 stand as designed).
- It introduces no token and retires none: `--sys-color-danger` remains defined, provisional, and admin-only, exactly as `origin/main` ships it.

**Feeling read, stated as a read (evidence grade: strong for the associations relied on):** as composed, the delete zone is built to read as a quiet ledger entry — present, findable, unalarming — and its confirmation to read as a plain-spoken pause before a final act. That is the correct register for the wishlist's whole feeling target (a quiet organizer inside the account) and for an act whose real consequence is exactly as small as its confirmation says.

*— Iris, Color Theory. Ground truth: SPEC.md §6.4 / §3.4, UI-DESIGN.md §5.6 / §7 / §11 item 4, and `origin/main` via `git show` — `tokens.css` + `theme.seeds.json` (`--sys-color-danger` #8F1D12, provisional, admin-only), `admin.css` (`.btn-danger`, admin-only), `AccountPanel.tsx` (account deletion: `.btn-secondary` at rest, `.btn-primary` confirm, typed-DELETE friction), `templates.css` (public `.btn-primary` / `.btn-secondary` dress), admin `DecideForms.tsx` / `*Forms.tsx` (danger dress confined to staff flows). No code was written or changed; this file is the deliverable and is intentionally uncommitted.*
