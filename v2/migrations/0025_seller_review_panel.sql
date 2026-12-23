-- "What buyers say" multi-source reviews panel (2026-12-23): per-seller third-party review
-- sources beyond the Google aggregate that already lives on sellers.imported_rating_*
-- (migration 0007 — that stays the single store for Google; this migration does NOT
-- duplicate it).
--
-- seller_review_sources: one row per (seller, source) for the sources that have no other
-- home — 'DavesGarden' (Garden Watchdog tallies: % positive + positive/neutral/negative
-- counts, curated manually) and 'BBB' (profile link only: BBB's API terms prohibit
-- external display of their data, while their hyperlinking policy welcomes profile
-- links — so a BBB row carries source_url + checked_date and NO tallies; the CHECK
-- below enforces exactly that). source_url and checked_date are NOT NULL for every row:
-- a stat never exists without the page it came from and the date it was checked (the
-- panel's honest rule, enforced here so it can't be silently broken at write time).
--
-- seller_review_quotes: curated excerpts of record (Dave's Garden only — Google review
-- text is NEVER stored here; see the cache table). Every quote carries its author,
-- review date, the exact source page URL and the date it was fetched, so any quote can
-- be re-verified or pulled in one step. Whether a quote may RENDER is decided at read
-- time by lib/services/catalog.ts buyerReviewsOf (the source must clear the 0.68
-- normalized-score threshold and the per-seller cap is 3) — storage keeps the record,
-- the read path enforces the rule.
--
-- seller_google_review_cache: Google Places review texts, written ONLY by the weekly
-- refresh job (lib/services/google-reviews.ts) from Place Details responses. Google's
-- terms prohibit warehousing Places content: rows carry fetched_at, the read path
-- renders only rows ≤ 30 days old, and the refresh prunes older rows. The table stays
-- empty until GOOGLE_PLACES_API_KEY is set on the Worker (no key exists yet — the
-- refresh is env-gated and inert without one).
--
-- Hand-written (do NOT regenerate with drizzle-kit — the meta journal tops at 0010 and
-- cannot be trusted). Statement separators follow 0001's convention. Additive only.
CREATE TABLE `seller_review_sources` (
	`id` integer PRIMARY KEY NOT NULL,
	`seller_id` integer NOT NULL REFERENCES `sellers`(`id`),
	`source` text NOT NULL,
	`percent_positive` integer,
	`positive_count` integer,
	`neutral_count` integer,
	`negative_count` integer,
	`review_count` integer,
	`source_url` text NOT NULL,
	`checked_date` text NOT NULL,
	CONSTRAINT `seller_review_sources_source_chk` CHECK (`source` IN ('DavesGarden','BBB')),
	CONSTRAINT `seller_review_sources_percent_chk` CHECK (`percent_positive` IS NULL OR (`percent_positive` >= 0 AND `percent_positive` <= 100)),
	CONSTRAINT `seller_review_sources_counts_chk` CHECK (
		(`positive_count` IS NULL OR `positive_count` >= 0) AND
		(`neutral_count` IS NULL OR `neutral_count` >= 0) AND
		(`negative_count` IS NULL OR `negative_count` >= 0) AND
		(`review_count` IS NULL OR `review_count` >= 0)
	),
	-- Watchdog rows carry the full tally set; BBB rows carry none of it (link only).
	CONSTRAINT `seller_review_sources_shape_chk` CHECK (
		(`source` = 'DavesGarden' AND `percent_positive` IS NOT NULL AND `positive_count` IS NOT NULL AND `neutral_count` IS NOT NULL AND `negative_count` IS NOT NULL AND `review_count` IS NOT NULL)
		OR (`source` = 'BBB' AND `percent_positive` IS NULL AND `positive_count` IS NULL AND `neutral_count` IS NULL AND `negative_count` IS NULL AND `review_count` IS NULL)
	)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `seller_review_sources_seller_source_uq` ON `seller_review_sources` (`seller_id`, `source`);
--> statement-breakpoint
CREATE INDEX `seller_review_sources_seller_idx` ON `seller_review_sources` (`seller_id`);
--> statement-breakpoint
CREATE TABLE `seller_review_quotes` (
	`id` integer PRIMARY KEY NOT NULL,
	`seller_id` integer NOT NULL REFERENCES `sellers`(`id`),
	`source` text NOT NULL,
	`excerpt` text NOT NULL,
	`author` text NOT NULL,
	`rating_word` text,
	`review_date` text,
	`source_url` text NOT NULL,
	`fetched_date` text NOT NULL,
	CONSTRAINT `seller_review_quotes_source_chk` CHECK (`source` IN ('DavesGarden')),
	CONSTRAINT `seller_review_quotes_rating_word_chk` CHECK (`rating_word` IS NULL OR `rating_word` IN ('Positive','Neutral','Negative'))
);
--> statement-breakpoint
CREATE INDEX `seller_review_quotes_seller_idx` ON `seller_review_quotes` (`seller_id`);
--> statement-breakpoint
CREATE TABLE `seller_google_review_cache` (
	`id` integer PRIMARY KEY NOT NULL,
	`seller_id` integer NOT NULL REFERENCES `sellers`(`id`),
	`review_name` text NOT NULL,
	`author_name` text NOT NULL,
	`author_photo_url` text,
	`rating` integer NOT NULL,
	`text` text NOT NULL,
	`publish_time` text NOT NULL,
	`google_maps_uri` text NOT NULL,
	`fetched_at` text NOT NULL,
	CONSTRAINT `seller_google_review_cache_rating_chk` CHECK (`rating` >= 1 AND `rating` <= 5)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `seller_google_review_cache_seller_review_uq` ON `seller_google_review_cache` (`seller_id`, `review_name`);
--> statement-breakpoint
CREATE INDEX `seller_google_review_cache_seller_idx` ON `seller_google_review_cache` (`seller_id`);
