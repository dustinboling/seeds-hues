-- Wishlist (visitor lists, run 1 of 2): named per-account lists of saved varieties.
-- Design: wishlist-design/ (SPEC §10.1 sketch as corrected by DATA-RULINGS C-1…C-8 and the
-- re-gate carry list B-2). Migration number 0020 is DECIDED: 0019 is reserved by the frozen
-- Check Stock Now build (muse-tasks/stock-check-build.md claims it for listing_stock_checks).
--
-- Both tables are PRIVATE (PRIVATE_ACCOUNT_TABLES in lib/db/schema.ts): no updated_seq/sync
-- columns, never in the snapshot allowlist, the sync payloads or the public API. Account
-- deletion removes both tables' rows inside deleteUserCascade (repositories/accounts.ts).
--
-- variety_id carries NO foreign key (the migration-0008 precedent for account data): the
-- catalog importer deletes and re-creates catalog rows with the same ids, and wishlist_lists
-- is account data that is never re-created, so only the list_id FK is safe. Items are unique
-- per (list_id, variety_id): the same variety in different lists stays legal.
--
-- Name uniqueness is per-visitor (user_id, name_normalized), normalized in application
-- code (C-2). The unique index below is the final arbiter under concurrency: the service
-- keeps its sequential checks (create's conditional insert guards, rename's colliding
-- DIFFERENT-list check with Q-5 self-exclusion) and translates a uniqueness violation into
-- the §6.2 duplicate-name problem response, never a 500. (Correction 2026-12-03: an earlier
-- revision of this header claimed C-1 dropped this index — it did not; C-1 dropped
-- wishlist_items_list_idx, a different index. The name index stands per C-2, repair round 2.)
-- Additive only. Applied to production D1 at deploy time by direct execute (as 0016–0018
-- were), never by this build and never by `wrangler d1 migrations apply` without reconciling
-- production's d1_migrations table (which tops at 0015).
CREATE TABLE `wishlist_lists` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`name` text NOT NULL,
	`name_normalized` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `wishlist_lists_user_idx` ON `wishlist_lists` (`user_id`,`updated_at`);
--> statement-breakpoint
CREATE UNIQUE INDEX `wishlist_lists_user_name_uq` ON `wishlist_lists` (`user_id`,`name_normalized`);
--> statement-breakpoint
CREATE TABLE `wishlist_items` (
	`id` integer PRIMARY KEY NOT NULL,
	`list_id` integer NOT NULL,
	`variety_id` integer NOT NULL,
	`variety_name` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`list_id`) REFERENCES `wishlist_lists`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `wishlist_items_list_variety_uq` ON `wishlist_items` (`list_id`,`variety_id`);
