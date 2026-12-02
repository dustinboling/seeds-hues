# R2 Archive Manifest — Illustration Reference Photos

**Date:** 2026-12-02
**Direction:** Dustin (2026-12-02) — reference photos are downloaded onto our private server: PRIVATE R2 storage, a locked-down corner of the media infrastructure, NEVER public. These are copyrighted seller/breeder photos held back-end-only under the 2026-11-16 artwork policy; they must never be publicly reachable, linked, or served by any site.

## Bucket

- **Name:** `hues-references-private` (created 2026-12-02T19:25:13Z, dedicated to this purpose — no pre-existing bucket served it)
- **Account:** 51080ac04974bef5a30d7ceb5b79e9e2
- **Location / class:** WNAM, Standard storage, default jurisdiction
- **Bucket id:** ea36721a5df2433bb7f9e8454f2c9d7c
- **NOT** the public `hues-media` bucket. Nothing was uploaded to any public location.

## Privacy verification (checked at creation and again after upload)

1. Custom domains attached: **none** — `GET /r2/buckets/hues-references-private/domains/custom` returned `{"domains": []}`.
2. r2.dev public access: **disabled** — `GET …/domains/managed` returned `{"enabled": false}` for `pub-ea36721a5df2433bb7f9e8454f2c9d7c.r2.dev`.
3. Empirical probe: unauthenticated `GET https://pub-ea36721a5df2433bb7f9e8454f2c9d7c.r2.dev/seeds/reference-photos/euphorbia/euphorbia.jpg` (a real object key) returned **HTTP 401 Unauthorized**.
4. All reads/writes during this archive used the authenticated Cloudflare API only (token via the `v2/tmp/cf-run.py` wrapper; token never printed or logged).

## What was uploaded (copies — local files untouched, nothing moved or deleted)

Keys preserve the local folder structure: `seeds/` + path relative to `~/workspace/seeds-hues`, `bulbs/` + path relative to `~/workspace/dahlia-directory`.

| Prefix | Local files | Uploaded | Match |
|---|---:|---:|:--:|
| seeds/reference-photos | 1,550 | 1,550 | ✓ |
| seeds/artwork-tranche-4/batch-*/references (38 batches) | 978 | 978 | ✓ |
| seeds/artwork-crops/{reference-photos, redraw-references, refs} | 188 | 188 | ✓ |
| seeds/pod-ornaments-real/raw/{references, poppy-reference} | 80 | 80 | ✓ |
| seeds/redraw-references | 66 | 66 | ✓ |
| seeds/artwork-new-varieties-batch2-2026-11-20/references | 23 | 23 | ✓ |
| seeds/crop-scene-heroes/refs | 20 | 20 | ✓ |
| seeds/artwork-pilot/refs | 6 | 6 | ✓ |
| seeds/redraw-working-batch6/refs-scratch | 6 | 6 | ✓ |
| bulbs/artwork/references | 10 | 10 | ✓ |
| **Total** | **2,927** | **2,927** | ✓ |

**Total bytes:** 1,009,899,267 local = 1,009,899,267 in bucket. Largest single object: 13.2 MB (Sakata lisianthus catalog PDF, ×3 copies across batches).

Notes on scope:
- `seeds/crop-scene-heroes/refs` (20) was caught by the reference-folder scan of the whole seeds tree; it is a genuine reference set and is included.
- `seeds/redraw-working-batch6/refs-scratch` (6) was included deliberately: 5 of its 6 photos are unique (hash-checked against the rest of the archive — trachelium ×2, wallflower ×2, virginia-stock-2), so excluding the folder would have left real references unarchived. The 6th duplicates `artwork-crops/refs/virginia-stock.jpg` and is kept for structure.
- The task's enumerated collections total 2,911 seeds files; with the two inclusions above the seeds total is 2,917.

## Verification method and results

1. **Full listing reconciliation:** paginated authenticated list of every object in the bucket vs the local upload map — **0 missing, 0 extra, 0 size mismatches** across all 2,927 objects; per-prefix counts above all match.
2. **Hash spot-checks:** 11 objects across prefixes (including the 13.2 MB PDF and one bulbs plate reference) fetched by authenticated GET and compared by SHA-256 against the local files — **11/11 identical**.
3. **Failures/skips:** none outstanding. Three keys logged transient `RemoteDisconnected` errors during upload retries; all three were re-verified present with matching SHA-256 (`seeds/reference-photos/euphorbia/euphorbia.jpg`, `…/ornamental-squash/ornamental-squash-polar-bear.jpg`, `…/sweet-pea/sweet-pea-future-shock-3.jpg`).
4. **Process note:** the first upload run was interrupted by a service restart at 624 objects; the bucket listing was reconciled against the local map (624 present, all size-exact) and only the remaining 2,303 were uploaded in the second run.

## Going forward

New reference sets should be uploaded to this bucket under the same `seeds/` / `bulbs/` prefix scheme, keeping the local folder structure. Do not attach a custom domain or enable r2.dev on this bucket, ever.
