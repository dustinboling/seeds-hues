-- Decision notes on review_items: the decider's note for a decision (approve or reject)
-- is kept on the decision record. farm_submissions gained decision_note in 0013, but
-- review_items had no equivalent — ApproveBodySchema's `note` was parsed and dropped.
-- Additive only: existing rows keep NULL (= no note recorded).
ALTER TABLE review_items ADD COLUMN decision_note TEXT;
