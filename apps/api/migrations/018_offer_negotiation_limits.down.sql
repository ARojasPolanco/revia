DROP TABLE IF EXISTS offer_negotiations;
DROP INDEX IF EXISTS idx_offers_listing_buyer_created;
ALTER TABLE offers DROP COLUMN IF EXISTS final_offer_at;
ALTER TABLE offers DROP COLUMN IF EXISTS is_final_offer;
