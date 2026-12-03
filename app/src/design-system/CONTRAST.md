# Contrast table — warmth alignment (previous ground `#f8f6ec` → paper-1 `#f7f1de`)

Generated from the token mirror (`theme.seeds.json` via `tokens.ts` + `contrast.ts`);
do not edit by hand — run `npm run gen:contrast`. The freshness test
(`tests/unit/contrast.test.ts`) fails if this file differs from the generator output,
and the ratio test cross-checks the generator against THEME-REPORT.md's recorded
ratios before trusting any new-ground number below.

Scope: every text/background pair the warmth delta touches (see `contrast-table.ts`
for the coverage rule — this delta supersedes the Q3 ground framing).
WCAG 2.x relative-luminance math. Every row must meet its floor: a NO row
is a failed build, not a note.

| Pair | On previous ground `#f8f6ec` | On paper-1 `#f7f1de` | Floor | Pass |
| --- | --- | --- | --- | --- |
| ink on ground | 9.69 | 9.30 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| pine-2 on ground | 7.53 | 7.22 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| sage-ink on ground | 6.50 | 6.24 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| link on ground | 5.33 | 5.11 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| accent-strong on ground | 10.23 | 9.81 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| petal on ground | 7.45 | 7.14 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| accent-ink on ground | 5.33 | 5.11 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| focus on ground | 7.68 | 7.37 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| line-strong on ground | 3.49 | 3.35 | 3.0 (WCAG 2.2 AA UI boundary (1.4.11; Ada's floor)) | yes |
| line on ground (decorative) | 1.35 | 1.29 | — (none — decorative hairline, never carries text) | n/a (decorative) |
| text-soft on tab-bar wash | 6.74 | 6.72 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| accent-strong on tab-bar wash | 9.15 | 9.13 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| text-muted on grain-darkened ground (worst case) | 5.63 | 5.39 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |

Additional grounds (pairs as rendered now):

| Pair | Foreground | Background | Ratio | Floor | Pass |
| --- | --- | --- | --- | --- |
| ink on paper-0 | sys.color.text #2e4438 | sys.color.surface #fffdf4 | 10.30 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| ink on paper-2 | sys.color.text #2e4438 | sys.color.bg-deep #f1e8cf | 8.59 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| pine-2 on paper-0 | sys.color.text-soft #43534a | sys.color.surface #fffdf4 | 8.00 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| pine-2 on paper-2 | sys.color.text-soft #43534a | sys.color.bg-deep #f1e8cf | 6.67 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| sage-ink on paper-0 | sys.color.text-muted #4e5d47 | sys.color.surface #fffdf4 | 6.91 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| sage-ink on paper-2 | sys.color.text-muted #4e5d47 | sys.color.bg-deep #f1e8cf | 5.77 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| link on paper-0 | sys.color.link #7d621c | sys.color.surface #fffdf4 | 5.67 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| link on paper-2 | sys.color.link #7d621c | sys.color.bg-deep #f1e8cf | 4.73 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| link on accent-ink-tint | sys.color.link #7d621c | sys.color.accent-ink-tint #f7edd3 | 4.95 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| accent-ink on paper-2 | sys.color.accent-ink #7d621c | sys.color.bg-deep #f1e8cf | 4.73 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| accent-ink on accent-ink-tint | sys.color.accent-ink #7d621c | sys.color.accent-ink-tint #f7edd3 | 4.95 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| paper-0 on accent-strong | sys.color.surface #fffdf4 | sys.color.accent-strong #1B4332 | 10.87 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |
| paper-0 on accent | sys.color.surface #fffdf4 | sys.color.accent #2D6A4F | 6.27 | 4.5 (WCAG 2.2 AA body text (1.4.3)) | yes |

Notes:

- The old column renders current foregrounds on the previous ground: it
  isolates the ground move. Floors gate the new column only.
- `text-soft`/`accent-strong` on tab-bar wash: the ported live tab bar (see `TabBar`);
  the composite is carried so Iris + Ada re-verify the exact pair at
  Quinn's gate.
- Grain worst case follows THEME-REPORT.md's method (darkest grain pixel 6.5% black).
- `line on ground` has no floor: the hairline is decorative and never carries text.
- Reverse pairs prove the filled chip/button grounds (paper-0 labels on
  accent-strong and accent); gold fills stay out of normal-text roles (Ada §5).
