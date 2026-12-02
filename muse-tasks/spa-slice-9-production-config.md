# Slice 9 — Production Wrangler config for the converted app

Create the production deploy config for the app in `app/`, mirroring `app/wrangler.preview.jsonc` (read it first — same build output, same asset posture) with the production differences below. Config + one npm script only; no source changes.

## `app/wrangler.production.jsonc`

- `name`: `seeds-hues-app` — a NEW Worker service. The v2 service keeps the name `seeds-hues` and stays deployed as the backend; the app must not overwrite it.
- `main`: `dist-worker/worker/index.js` (same as preview — `npm run build:worker` output).
- `compatibility_date`: `2026-11-01`; `compatibility_flags`: `["nodejs_compat"]`; `account_id`: `51080ac04974bef5a30d7ceb5b79e9e2` (same as preview config).
- `workers_dev`: `true`.
- `routes`: `[{ "pattern": "seeds.hues.flowers", "custom_domain": true }]` — the steady-state truth for this service (the coordinator handles the domain hand-off mechanics at deploy time).
- `assets`: identical posture to preview — directory `dist-worker/client`, binding `ASSETS`, `run_worker_first: true`, `not_found_handling: "none"` (with the same explanatory comment, adjusted: the edge header set and robots handling must apply to asset responses too).
- `d1_databases`: binding `DB` → database `seeds-hues`, id `dcc6098e-e48c-4906-ac79-72cc77e04042` (read by the variety-status mount only — same comment as preview).
- `vars`:
  - `SEEDS_API_BASE`: `https://og.seeds.hues.flowers/api/v1` — the backend (v2) stays reachable on the og host; all catalog reads, the `/api/v1` relay, the admin service, and the OG-card relay target that origin.
  - `SEEDS_TURNSTILE_SITE_KEY`: `0x4AAAAAAGE35WdI5cJcSOVu` (the same public site key the preview config carries).
  - NO `SEEDS_PREVIEW` — production carries no noindex shield.
- No secrets in the file. Add a comment noting `SEEDS_REVALIDATE_SECRET` is set as a Worker secret by the coordinator at deploy time (deliberately absent from the file, as in preview).
- `observability`: `{ "enabled": true }`.
- Header comment in the preview file's style, stating plainly: this is the production Worker for seeds.hues.flowers; deployed by the coordinator from the merged tree (`npm run build:worker`, then `npm run deploy:production`); the backend (D1, /api/v1, ingest, admin auth) stays on the `seeds-hues` service at og.seeds.hues.flowers.

## `app/package.json`

- Add script `deploy:production`: `wrangler deploy -c wrangler.production.jsonc` (mirroring `deploy:preview`).

## Tests / gate

- If any existing test reads `wrangler.preview.jsonc` (search first), extend the same coverage to the production config (name, API base, absence of `SEEDS_PREVIEW`); if none exists, add none — the config is verified by the coordinator's deploy.
- `npm run verify` in `app/` green. No changes under `v2/`. No workflow files. US spelling.

## Accounting (C1)

Append to the PR body: the config's key values (name, route, API base), the script added, and confirmation that no `SEEDS_PREVIEW` or secret appears in the file.
