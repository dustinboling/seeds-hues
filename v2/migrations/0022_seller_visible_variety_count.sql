-- Denormalised visible-variety count per seller (O4, Dustin 2026-12-10, hand-written —
-- drizzle-kit was NOT used: the meta journal tops at 0010 and cannot be trusted).
--
-- sellerRow reads this column instead of counting listings at query time (the strict 2x
-- bar: ~2 rows per lookup, closing the last gap the correlated rewrite's 65 rows left).
-- The count expression is exactly the correlated subquery's: distinct varieties over the
-- seller's visible listings (listings.status IN ('active','published'), listings.deleted_at
-- IS NULL, variety status 'active', varieties.deleted_at IS NULL). COUNT(DISTINCT …) is
-- an ungrouped aggregate, so it yields 0 — never NULL — for sellers with no visible
-- listings, and the NOT NULL constraint always holds.
--
-- Local testing only in this PR: do NOT run against any remote/production database
-- (production run waits for Dustin's yes after the PR report).
ALTER TABLE `sellers` ADD COLUMN `visible_variety_count` integer NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE `sellers` SET `visible_variety_count` = (
  SELECT count(DISTINCT `l`.`variety_id`)
  FROM `listings` AS `l`
  INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
  WHERE `l`.`seller_id` = `sellers`.`id`
    AND `l`.`status` IN ('active', 'published')
    AND `l`.`deleted_at` IS NULL
    AND `v`.`status` = 'active'
    AND `v`.`deleted_at` IS NULL
);
--> statement-breakpoint
CREATE TRIGGER `sellers_vvc_listings_insert` AFTER INSERT ON `listings` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = NEW.`seller_id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `id` = NEW.`seller_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `sellers_vvc_listings_delete` AFTER DELETE ON `listings` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = OLD.`seller_id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `id` = OLD.`seller_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `sellers_vvc_listings_update` AFTER UPDATE OF seller_id, variety_id, status, deleted_at ON `listings` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = OLD.`seller_id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `id` = OLD.`seller_id`;
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = NEW.`seller_id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `id` = NEW.`seller_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `sellers_vvc_varieties_update` AFTER UPDATE OF status, deleted_at ON `varieties` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = `sellers`.`id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `id` IN (SELECT DISTINCT `seller_id` FROM `listings` WHERE `variety_id` = NEW.`id`);
END;
