-- Denormalised visible-variety count per seller (O4, Dustin 2026-12-10 — PREPARED
-- ONLY, locally tested; NOT run on production). sellerRow reads this column
-- instead of the correlated COUNT DISTINCT subquery, holding the single-seller
-- lookup to ~2 rows read. The count expression everywhere below is the same one
-- the correlated subquery computed: distinct varieties over a seller's visible
-- listings (listings.status IN ('active','published'), listings.deleted_at IS
-- NULL) joined to active, non-deleted varieties.
--
-- Hand-written (do NOT regenerate with drizzle-kit — the meta journal tops at
-- 0010 and cannot be trusted). Statement separators follow 0001's convention.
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
CREATE TRIGGER `sellers_visible_count_listings_ai` AFTER INSERT ON `listings` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = NEW.`seller_id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `sellers`.`id` = NEW.`seller_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `sellers_visible_count_listings_ad` AFTER DELETE ON `listings` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = OLD.`seller_id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `sellers`.`id` = OLD.`seller_id`;
END;
--> statement-breakpoint
CREATE TRIGGER `sellers_visible_count_listings_au` AFTER UPDATE OF seller_id, variety_id, status, deleted_at ON `listings` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = `sellers`.`id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `sellers`.`id` IN (OLD.`seller_id`, NEW.`seller_id`);
END;
--> statement-breakpoint
CREATE TRIGGER `sellers_visible_count_varieties_au` AFTER UPDATE OF status, deleted_at ON `varieties` BEGIN
  UPDATE `sellers` SET `visible_variety_count` = (
    SELECT count(DISTINCT `l`.`variety_id`)
    FROM `listings` AS `l`
    INNER JOIN `varieties` AS `v` ON `v`.`id` = `l`.`variety_id`
    WHERE `l`.`seller_id` = `sellers`.`id`
      AND `l`.`status` IN ('active', 'published')
      AND `l`.`deleted_at` IS NULL
      AND `v`.`status` = 'active'
      AND `v`.`deleted_at` IS NULL
  ) WHERE `sellers`.`id` IN (SELECT DISTINCT `seller_id` FROM `listings` WHERE `variety_id` = NEW.`id`);
END;
