ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS mfa_verified boolean NOT NULL DEFAULT false;
