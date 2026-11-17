ALTER TABLE listings
  ADD COLUMN seller_archived_at TIMESTAMPTZ;

CREATE TABLE listing_deletions (
  deletion_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL UNIQUE REFERENCES listings(listing_id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  category_id UUID REFERENCES categories(category_id) ON DELETE SET NULL,
  listing_title TEXT NOT NULL,
  price_ars INTEGER NOT NULL,
  reason_code TEXT NOT NULL,
  reason_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_listing_deletions_reason ON listing_deletions (reason_code);
CREATE INDEX idx_listing_deletions_created_at ON listing_deletions (created_at DESC);
