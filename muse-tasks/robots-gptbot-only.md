# Task: robots.txt follow-up — GPTBot-only seller block (revises the 2026-12-10 O1+O2 amendment)

Standing auto-approval (Dustin, 2026-12-04, MEMORY.md): running OUR OWN repos' code through documented commands (installs, builds, tests, local preview) is auto-approved. Never stall for an execution approval. Scope is this repo's own code only.

## The ruling (Dustin, 2026-12-11)

This task REVISES one part of the seller-lookup amendment (PR #147, task `muse-tasks/seller-lookup-d1-fix-o2-amendment.md`). Everything else in that amendment stands.

Dustin's 2026-12-11 ruling: **only GPTBot stays blocked from `/seller/`.** `OAI-SearchBot` and `ChatGPT-User` come OFF the block list on BOTH hosts, so live search indexing (OAI-SearchBot) and user-triggered ChatGPT fetching (ChatGPT-User) are allowed on seller pages again. GPTBot (training crawl) remains blocked from seller pages only — exactly as it is today: `/seller/` only, never a whole-site block, with every carried disallow and (on the apex) every query-parameter disallow repeated in its group, and the `User-Agent: *` group unchanged.

## Scope — ONLY these six files may change

1. `app/src/data/robots.ts`
2. `app/tests/unit/robots.test.ts`
3. `app/tests/fixtures/robots-expected.txt`
4. `app/tests/build/slice8-hardening.test.ts`
5. `v2/app/robots.ts`
6. `v2/tests/unit/robots.test.ts`

Nothing else: no other source, test, fixture, config, wrangler, workflow, or migration changes. If you believe another file must change, STOP and say so in your final summary instead of changing it.

## Required changes

### 1. Apex — `app/src/data/robots.ts`

- `SELLER_BLOCKED_BOTS` from `["GPTBot", "OAI-SearchBot", "ChatGPT-User"]` to `["GPTBot"]`.
- Update the header comment: the 2026-12-10 ruling paragraph is revised by Dustin's 2026-12-11 ruling — GPTBot alone is blocked from `/seller/`; OAI-SearchBot and ChatGPT-User are deliberately allowed on seller pages again (live search indexing and user-triggered fetching). Also fix the header's closing line ("the three seller-block groups" → the one GPTBot seller-block group) and the `SELLER_BLOCKED_BOTS` doc comment (cite the 2026-12-11 ruling, superseding 2026-12-10 O1+O2 for the bot list; hosts and seller-only scope unchanged).
- `renderRobotsTxt` logic itself does not change — it already renders one group per listed bot.

### 2. Apex tests — `app/tests/unit/robots.test.ts`

- The `SELLER_BLOCKED_BOTS` assertion becomes `["GPTBot"]`.
- Update the header comment to the 2026-12-11 ruling.
- ADD a negative assertion: the rendered output contains NO `User-Agent: OAI-SearchBot` and NO `User-Agent: ChatGPT-User` line anywhere (so re-adding either bot later fails loudly).
- The byte-parity test against the fixture stays — it must pass against the regenerated fixture (§3).

### 3. Apex fixture — `app/tests/fixtures/robots-expected.txt`

- Remove the OAI-SearchBot and ChatGPT-User groups; the GPTBot group and everything else stay byte-identical.
- Honour the fixture's discipline: it is generated programmatically from `robots-live.txt` plus the parameter lines plus the seller-block group(s), never hand-transcribed. Regenerate it that way (a small script or the renderer's own output checked against live + insertions), so the byte-parity test remains meaningful.

### 4. Apex build test — `app/tests/build/slice8-hardening.test.ts`

- The seller-block group loop `for (const bot of ["GPTBot", "OAI-SearchBot", "ChatGPT-User"])` becomes `["GPTBot"]`.
- The sanctioned-line count assertion directly above it ("Once in the * group plus once per seller-block group") goes from 4 to 2 (one `*` occurrence + one GPTBot-group occurrence), and its comment is updated to match.
- Update the "Dustin's 2026-12-10 ruling (O1+O2)" comment to the 2026-12-11 GPTBot-only ruling.

### 5. og — `v2/app/robots.ts`

- The named-bot rule's `userAgent` from `["GPTBot", "OAI-SearchBot", "ChatGPT-User"]` to `"GPTBot"` (a plain string; `["GPTBot"]` is acceptable if the rendered output is identical).
- Its `disallow` stays `["/seller/", ...carried]` — all nine carried disallows, unchanged. The `*` rule is unchanged. og still has NO `?*` parameter lines.
- Update the file comment to the 2026-12-11 ruling (GPTBot only; the other two deliberately allowed again).

### 6. og test — `v2/tests/unit/robots.test.ts`

- `BOTS` becomes `["GPTBot"]`; header comment updated to the 2026-12-11 ruling.
- ADD a negative assertion: no rule entry names `OAI-SearchBot` or `ChatGPT-User` (check both string and array forms of `userAgent`).
- The "blocks seller pages only" test stays as-is.

## Tests first

Update the tests/fixture FIRST and show them failing against the unmodified sources (three-bot tree) for the right reason (bot list / missing negative assertions), then make the source changes and show everything green. Record both runs in the PR body.

## Verify (both trees, in-run)

- `npm run verify` in `app/` — exit 0.
- `npm run verify` in `v2/` — exit 0.

Report both results in the PR body, with test counts.

## PR body accounting (required)

- The rendered apex robots.txt (full text) and the og rules object / rendered equivalent.
- A statement that the `*` group, all nine carried disallows, and (apex) the three parameter disallows are byte-unchanged, and that NO group for OAI-SearchBot or ChatGPT-User remains on either host.
- The exact file list changed (must be the six files above, no more).
- Note: deploy is NOT part of this task — no wrangler, routes, or Cloudflare changes. Deployment happens separately after the gate.
- Note: og.seeds.hues.flowers stays detached (OG retirement); this PR changes the v2 Worker's robots code only, which serves on its workers.dev address until Phase 2 re-homes it.
