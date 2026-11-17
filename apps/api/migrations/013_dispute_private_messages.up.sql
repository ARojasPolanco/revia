CREATE TABLE dispute_private_messages (
  message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id UUID NOT NULL REFERENCES disputes(dispute_id) ON DELETE CASCADE,
  party_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_dispute_private_messages_thread
  ON dispute_private_messages (dispute_id, party_user_id, created_at);

CREATE INDEX idx_dispute_private_messages_unread
  ON dispute_private_messages (party_user_id, read_at)
  WHERE read_at IS NULL;
