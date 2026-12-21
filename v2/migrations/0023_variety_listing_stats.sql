-- Maintained per-variety listing statistics (performance Slice 3, 2026-12-20
-- audit gap 3). The read paths in lib/repositories/catalog-read.ts computed
-- these aggregates with a grouped subquery over every visible listing on
-- EVERY variety list/count/detail query (~1,826 D1 rows read per read query
-- at audit time). This table holds the same aggregates, maintained by the
-- triggers below in the migration-0022 pattern: every trigger recomputes
-- exactly the affected varieties with the canonical expression — the one
-- listingStatsSq computed: visible listings are listings.status IN
-- ('active','published') AND listings.deleted_at IS NULL, joined to visible
-- sellers (status 'active', eligibility 'approved', listing_policy <>
-- 'removed', deleted_at IS NULL). Rows exist ONLY for varieties with at
-- least one visible listing, preserving the old LEFT JOIN's NULL semantics
-- (callers coalesce). A variety's own status is NOT part of the expression —
-- the old subquery grouped listings regardless of it; the outer queries
-- filter varieties themselves.
--
-- Hand-written (do NOT regenerate with drizzle-kit — the meta journal tops
-- at 0010 and cannot be trusted). Statement separators follow 0001's
-- convention. Additive only.
CREATE TABLE `variety_listing_stats` (
  `variety_id` integer PRIMARY KEY,
  `listing_count` integer NOT NULL,
  `seller_count` integer NOT NULL,
  `in_stock_count` integer NOT NULL,
  `last_checked` text
);
--> statement-breakpoint
INSERT INTO `variety_listing_stats` (`variety_id`, `listing_count`, `seller_count`, `in_stock_count`, `last_checked`)
SELECT `l`.`variety_id`,
  count(`l`.`id`),
  count(DISTINCT `l`.`seller_id`),
  coalesce(sum(CASE WHEN `l`.`availability` = 'in_stock' THEN 1 ELSE 0 END), 0),
  max(`l`.`last_checked_at`)
FROM `listings` AS `l`
INNER JOIN `sellers` AS `s` ON `s`.`id` = `l`.`seller_id`
WHERE `l`.`status` IN ('active', 'published')
  AND `l`.`deleted_at` IS NULL
  AND `s`.`status` = 'active'
  AND `s`.`eligibility` = 'approved'
  AND `s`.`listing_policy` <> 'removed'
  AND `s`.`deleted_at` IS NULL
GROUP BY `l`.`variety_id`;
--> statement-breakpoint
CREATE TRIGGER `variety_listing_stats_listings_ai` AFTER INSERT ON `listings` BEGIN
  DELETE FROM `variety_listing_stats` WHERE `variety_id` = NEW.`variety_id`;
  INSERT INTO `variety_listing_stats` (`variety_id`, `listing_count`, `seller_count`, `in_stock_count`, `last_checked`)
  SELECT `l`.`variety_id`,
    count(`l`.`id`),
    count(DISTINCT `l`.`seller_id`),
    coalesce(sum(CASE WHEN `l`.`availability` = 'in_stock' THEN 1 ELSE 0 END), 0),
    max(`l`.`last_checked_at`)
  FROM `listings` AS `l`
  INNER JOIN `sellers` AS `s` ON `s`.`id` = `l`.`seller_id`
  WHERE `l`.`variety_id` = NEW.`variety_id`
    AND `l`.`status` IN ('active', 'published')
    AND `l`.`deleted_at` IS NULL
    AND `s`.`status` = 'active'
    AND `s`.`eligibility` = 'approved'
    AND `s`.`listing_policy` <> 'removed'
    AND `s`.`deleted_at` IS NULL
  GROUP BY `l`.`variety_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `variety_listing_stats_listings_ad` AFTER DELETE ON `listings` BEGIN
  DELETE FROM `variety_listing_stats` WHERE `variety_id` = OLD.`variety_id`;
  INSERT INTO `variety_listing_stats` (`variety_id`, `listing_count`, `seller_count`, `in_stock_count`, `last_checked`)
  SELECT `l`.`variety_id`,
    count(`l`.`id`),
    count(DISTINCT `l`.`seller_id`),
    coalesce(sum(CASE WHEN `l`.`availability` = 'in_stock' THEN 1 ELSE 0 END), 0),
    max(`l`.`last_checked_at`)
  FROM `listings` AS `l`
  INNER JOIN `sellers` AS `s` ON `s`.`id` = `l`.`seller_id`
  WHERE `l`.`variety_id` = OLD.`variety_id`
    AND `l`.`status` IN ('active', 'published')
    AND `l`.`deleted_at` IS NULL
    AND `s`.`status` = 'active'
    AND `s`.`eligibility` = 'approved'
    AND `s`.`listing_policy` <> 'removed'
    AND `s`.`deleted_at` IS NULL
  GROUP BY `l`.`variety_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `variety_listing_stats_listings_au` AFTER UPDATE OF seller_id, variety_id, status, availability, last_checked_at, deleted_at ON `listings` BEGIN
  DELETE FROM `variety_listing_stats` WHERE `variety_id` IN (OLD.`variety_id`, NEW.`variety_id`);
  INSERT INTO `variety_listing_stats` (`variety_id`, `listing_count`, `seller_count`, `in_stock_count`, `last_checked`)
  SELECT `l`.`variety_id`,
    count(`l`.`id`),
    count(DISTINCT `l`.`seller_id`),
    coalesce(sum(CASE WHEN `l`.`availability` = 'in_stock' THEN 1 ELSE 0 END), 0),
    max(`l`.`last_checked_at`)
  FROM `listings` AS `l`
  INNER JOIN `sellers` AS `s` ON `s`.`id` = `l`.`seller_id`
  WHERE `l`.`variety_id` IN (OLD.`variety_id`, NEW.`variety_id`)
    AND `l`.`status` IN ('active', 'published')
    AND `l`.`deleted_at` IS NULL
    AND `s`.`status` = 'active'
    AND `s`.`eligibility` = 'approved'
    AND `s`.`listing_policy` <> 'removed'
    AND `s`.`deleted_at` IS NULL
  GROUP BY `l`.`variety_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `variety_listing_stats_sellers_au` AFTER UPDATE OF status, eligibility, listing_policy, deleted_at ON `sellers` BEGIN
  DELETE FROM `variety_listing_stats`
  WHERE `variety_id` IN (SELECT `variety_id` FROM `listings` WHERE `seller_id` = NEW.`id`);
  INSERT INTO `variety_listing_stats` (`variety_id`, `listing_count`, `seller_count`, `in_stock_count`, `last_checked`)
  SELECT `l`.`variety_id`,
    count(`l`.`id`),
    count(DISTINCT `l`.`seller_id`),
    coalesce(sum(CASE WHEN `l`.`availability` = 'in_stock' THEN 1 ELSE 0 END), 0),
    max(`l`.`last_checked_at`)
  FROM `listings` AS `l`
  INNER JOIN `sellers` AS `s` ON `s`.`id` = `l`.`seller_id`
  WHERE `l`.`variety_id` IN (SELECT `variety_id` FROM `listings` WHERE `seller_id` = NEW.`id`)
    AND `l`.`status` IN ('active', 'published')
    AND `l`.`deleted_at` IS NULL
    AND `s`.`status` = 'active'
    AND `s`.`eligibility` = 'approved'
    AND `s`.`listing_policy` <> 'removed'
    AND `s`.`deleted_at` IS NULL
  GROUP BY `l`.`variety_id`;
END;
