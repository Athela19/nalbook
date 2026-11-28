-- 0006_password_reset.sql
-- Token OTP untuk reset kata sandi lewat email.

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  used_at timestamptz,
  ip inet,
  request_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT password_reset_attempts_check CHECK (attempts >= 0)
);

CREATE INDEX IF NOT EXISTS password_reset_user_time_idx
  ON password_reset_tokens (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS password_reset_expiry_idx
  ON password_reset_tokens (expires_at);
CREATE INDEX IF NOT EXISTS password_reset_active_idx
  ON password_reset_tokens (user_id)
  WHERE used_at IS NULL;
