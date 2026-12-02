# Lead decisions on specialist flags — homepage walkthrough (Hue, 2026-12-02)

On Wren's COPY-DECK flags (§9 of the deck):

1. **Walkthrough heading retitle ACCEPTED** — "New to cut flowers? Start here" replaces "How this directory works" (Nadia's §4.3 expressly allowed a retitle under its test).
2. **Step 1 heading ACCEPTED** — "Start with the basics" (focal/filler are defined in the paragraph's first clauses, not used in the heading before definition — the binding direction's own rule).
3. **Step 3's one link = "About the data" (/about/data) ACCEPTED** — Wren's reading: the retained /about/data link is Step 3's single exit. The build must NOT add a second link to Step 3.
4. **Card B closing clause KEPT** — it promises only what the shipped waitlist flow does.

On the §7 site strings (Wren's finding):

5. **SITE_DESCRIPTION change APPROVED** — the current string carries the retired hard-to-find framing; the §7 condition is met. Use Wren's proposed replacement.
6. **SITE_TITLE change APPROVED** — the current title is the retired hunter H1's twin; change together with the description (Wren's proposed replacement). Bea notification goes in the PROGRAM.md record (spec §7) and in Hue's report.
7. **Manifest invariant for the build** — `app/public/manifest.webmanifest` carries the same description sentence and `app/scripts/assert-pwa.mjs` checks the manifest against SITE_DESCRIPTION: manifest and `app/src/site.ts` must change together or the PWA assertion fails.

For the record (spec §7 flag): the homepage stops linking to 12 crop detail pages; full crop-set internal linking survives via /crop. Bea to be noted in the PROGRAM.md entry.
