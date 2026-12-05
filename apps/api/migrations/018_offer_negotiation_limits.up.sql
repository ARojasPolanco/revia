ALTER TABLE offers ADD COLUMN IF NOT EXISTS is_final_offer BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS final_offer_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_offers_listing_buyer_created
  ON offers (listing_id, buyer_id, created_at);

CREATE TABLE IF NOT EXISTS offer_negotiations (
  negotiation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES listings (listing_id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  session_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT offer_negotiations_unique UNIQUE (listing_id, buyer_id)
);

CREATE INDEX IF NOT EXISTS idx_offer_negotiations_buyer_id ON offer_negotiations (buyer_id);
CREATE INDEX IF NOT EXISTS idx_offer_negotiations_seller_id ON offer_negotiations (seller_id);
CREATE INDEX IF NOT EXISTS idx_offer_negotiations_locked_until
  ON offer_negotiations (status, locked_until);

INSERT INTO offer_negotiations (
  listing_id,
  buyer_id,
  seller_id,
  status,
  attempt_count,
  session_started_at,
  locked_until
)
SELECT
  listing_id,
  buyer_id,
  seller_id,
  'active',
  0,
  NOW(),
  NULL
FROM offers
GROUP BY listing_id, buyer_id, seller_id
ON CONFLICT (listing_id, buyer_id) DO NOTHING;
