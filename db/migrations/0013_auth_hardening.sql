
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS idempotency_key_hash text,
  ADD COLUMN IF NOT EXISTS idempotency_payload_hash text;

CREATE UNIQUE INDEX IF NOT EXISTS sessions_idempotency_key_unique
  ON sessions (user_id, idempotency_key_hash)
  WHERE idempotency_key_hash IS NOT NULL;
