DROP TABLE IF EXISTS listing_deletions;

ALTER TABLE listings
  DROP COLUMN IF EXISTS seller_archived_at;
