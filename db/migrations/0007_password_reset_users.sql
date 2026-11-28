-- 0007_password_reset_users.sql
-- State OTP reset kata sandi disimpan langsung di users; tabel token terpisah dihapus.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS reset_otp_hash text,
  ADD COLUMN IF NOT EXISTS reset_otp_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS reset_otp_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reset_otp_requested_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_reset_otp_attempts_check'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_reset_otp_attempts_check
      CHECK (reset_otp_attempts >= 0);
  END IF;
END $$;

-- Bawa OTP aktif terakhir ke users sebelum tabel lama dihapus.
DO $$
BEGIN
  IF to_regclass('public.password_reset_tokens') IS NOT NULL THEN
    EXECUTE '
      UPDATE users u
      SET reset_otp_hash = t.code_hash,
          reset_otp_expires_at = t.expires_at,
          reset_otp_attempts = t.attempts,
          reset_otp_requested_at = t.created_at
      FROM (
        SELECT DISTINCT ON (user_id)
          user_id, code_hash, expires_at, attempts, created_at
        FROM password_reset_tokens
        WHERE used_at IS NULL
        ORDER BY user_id, created_at DESC
      ) t
      WHERE u.id = t.user_id
    ';
  END IF;
END $$;

DROP TABLE IF EXISTS password_reset_tokens;
