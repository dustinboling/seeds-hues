-- Floral-design roles (crop-filter lane, run 1): a crop's primary role in the arrangement
-- plus its optional "also serves" secondary, from Willa's floral-role research (2026-12-03).
-- Mirrors season_class / season_source_id (migration 0005). Additive only: existing rows keep
-- NULL (= not classified, explicit unknown).
-- SQLite cannot add a table-level CHECK with ALTER TABLE, so the plants_role_primary_chk and
-- plants_role_secondary_chk rules from lib/db/schema.ts are attached as column constraints
-- (same predicates).
ALTER TABLE `plants` ADD COLUMN `role_primary` text CONSTRAINT `plants_role_primary_chk` CHECK (role_primary IS NULL OR role_primary IN ('focal', 'spike', 'supporting', 'filler', 'foliage', 'airy-trailing'));
--> statement-breakpoint
ALTER TABLE `plants` ADD COLUMN `role_secondary` text CONSTRAINT `plants_role_secondary_chk` CHECK (role_secondary IS NULL OR role_secondary IN ('focal', 'spike', 'supporting', 'filler', 'foliage', 'airy-trailing'));
--> statement-breakpoint
ALTER TABLE `plants` ADD COLUMN `role_source_id` integer REFERENCES `sources`(`id`);
