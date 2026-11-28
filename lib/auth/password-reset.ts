import "server-only";
import { randomInt } from "node:crypto";
import { query, withTransaction } from "@/lib/db";
import { countAudit, writeAudit } from "@/lib/auth/audit";
import { AuthError } from "@/lib/auth/errors";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { revokeUserSessions } from "@/lib/auth/session";
import { addMinutes, hashToken } from "@/lib/auth/token";
import { sendEmail } from "@/lib/email";

const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const REQUEST_WINDOW_MINUTES = 15;
const REQUEST_MAX_PER_USER = 3;
const REQUEST_MAX_PER_IP = 10;
const VERIFY_MAX_PER_IP = 20;

type RequestUserRow = {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  status: string;
  reset_otp_requested_at: Date | null;
};

type ResetUserRow = {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  password_hash: string;
  status: string;
  reset_otp_hash: string | null;
  reset_otp_expires_at: Date | null;
  reset_otp_attempts: number;
};

type ResetFailure = { ok: false; code: string; message: string };
type ResetResult = { ok: true } | ResetFailure;

function invalidCode(): ResetFailure {
  return {
    ok: false,
    code: "INVALID_RESET_CODE",
    message: "Kode verifikasi salah atau sudah kedaluwarsa. Minta kode baru.",
  };
}

function isWithinCooldown(requestedAt: Date | null) {
  return Boolean(
    requestedAt &&
      requestedAt.getTime() > Date.now() - OTP_RESEND_COOLDOWN_SECONDS * 1000,
  );
}

export async function requestPasswordReset(input: {
  email: string;
  ip?: string | null;
  requestId?: string | null;
}) {
  if (input.ip) {
    const total = await countAudit({
      action: "password_reset_requested",
      ip: input.ip,
      minutes: REQUEST_WINDOW_MINUTES,
    });
    if (total >= REQUEST_MAX_PER_IP) {
      throw new AuthError(
        "RATE_LIMITED",
        "Terlalu banyak permintaan reset kata sandi. Coba lagi beberapa saat lagi.",
        429,
      );
    }
  }

  const pending = await withTransaction<{
    user: RequestUserRow;
    code: string;
  } | null>(async (client) => {
    const userResult = await client.query<RequestUserRow>(
      `
        SELECT id, organization_id, name, email, status, reset_otp_requested_at
        FROM users
        WHERE lower(email) = lower($1)
        LIMIT 1
        FOR UPDATE
      `,
      [input.email],
    );
    const user = userResult.rows[0];

    if (!user || user.status !== "active") {
      await writeAudit(
        {
          action: "password_reset_requested",
          changes: { reason: user ? "inactive" : "not_found" },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return null;
    }

    const recent = await countAudit(
      {
        action: "password_reset_requested",
        userId: user.id,
        minutes: REQUEST_WINDOW_MINUTES,
      },
      client,
    );

    if (recent >= REQUEST_MAX_PER_USER) {
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: "password_reset_requested",
          changes: { reason: "rate_limited" },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return null;
    }

    if (isWithinCooldown(user.reset_otp_requested_at)) {
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: "password_reset_requested",
          changes: { reason: "cooldown" },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return null;
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");

    await client.query(
      `
        UPDATE users
        SET reset_otp_hash = $2,
            reset_otp_expires_at = $3,
            reset_otp_attempts = 0,
            reset_otp_requested_at = now()
        WHERE id = $1
      `,
      [user.id, hashToken(code), addMinutes(OTP_TTL_MINUTES)],
    );
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId: user.id,
        action: "password_reset_requested",
        entityType: "user",
        entityId: user.id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );

    return { user, code };
  });

  if (!pending) return;

  try {
    await sendEmail({
      to: pending.user.email,
      subject: "Kode verifikasi reset kata sandi nalbook",
      text: [
        `Halo ${pending.user.name},`,
        "",
        "Kode verifikasi untuk mengatur ulang kata sandi nalbook Anda:",
        "",
        pending.code,
        "",
        `Kode berlaku ${OTP_TTL_MINUTES} menit. Jika Anda tidak meminta reset kata sandi, abaikan email ini.`,
        "",
        "Salam,",
        "nalbook",
      ].join("\n"),
    });
  } catch (error) {
    console.error("Gagal mengirim email reset kata sandi:", error);
    await query(
      `
        UPDATE users
        SET reset_otp_hash = NULL,
            reset_otp_expires_at = NULL,
            reset_otp_attempts = 0,
            reset_otp_requested_at = NULL
        WHERE id = $1
      `,
      [pending.user.id],
    );
  }
}

export async function verifyResetOtp(input: {
  email: string;
  code: string;
  ip?: string | null;
  requestId?: string | null;
}) {
  if (input.ip) {
    const total = await countAudit({
      action: "password_reset_failed",
      ip: input.ip,
      minutes: REQUEST_WINDOW_MINUTES,
    });
    if (total >= VERIFY_MAX_PER_IP) {
      throw new AuthError(
        "RATE_LIMITED",
        "Terlalu banyak percobaan verifikasi. Coba lagi beberapa saat lagi.",
        429,
      );
    }
  }

  const result = await withTransaction<ResetResult>(async (client) => {
    const userResult = await client.query<ResetUserRow>(
      `
        SELECT id, organization_id, name, email, password_hash, status,
               reset_otp_hash, reset_otp_expires_at, reset_otp_attempts
        FROM users
        WHERE lower(email) = lower($1)
        LIMIT 1
        FOR UPDATE
      `,
      [input.email],
    );
    const user = userResult.rows[0];

    if (!user || user.status !== "active") {
      await writeAudit(
        {
          action: "password_reset_failed",
          changes: { reason: user ? "inactive" : "not_found" },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return invalidCode();
    }

    const codeHash = user.reset_otp_hash;
    const expiresAt = user.reset_otp_expires_at;

    if (!codeHash || !expiresAt || expiresAt.getTime() <= Date.now()) {
      if (codeHash || expiresAt) {
        await client.query(
          `
            UPDATE users
            SET reset_otp_hash = NULL,
                reset_otp_expires_at = NULL,
                reset_otp_attempts = 0
            WHERE id = $1
          `,
          [user.id],
        );
      }
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: "password_reset_failed",
          entityType: "user",
          entityId: user.id,
          changes: { reason: codeHash ? "expired" : "missing" },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return invalidCode();
    }

    if (hashToken(input.code) !== codeHash) {
      const attempts = user.reset_otp_attempts + 1;
      const exhausted = attempts >= OTP_MAX_ATTEMPTS;

      await client.query(
        `
          UPDATE users
          SET reset_otp_attempts = $2,
              reset_otp_hash = CASE WHEN $3 THEN NULL ELSE reset_otp_hash END,
              reset_otp_expires_at = CASE WHEN $3 THEN NULL ELSE reset_otp_expires_at END
          WHERE id = $1
        `,
        [user.id, attempts, exhausted],
      );
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: "password_reset_failed",
          entityType: "user",
          entityId: user.id,
          changes: { reason: "wrong_code", attempts },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return invalidCode();
    }

    return { ok: true };
  });

  if (!result.ok) {
    throw new AuthError(result.code, result.message, 400);
  }
}

export async function resetPassword(input: {
  email: string;
  code: string;
  password: string;
  ip?: string | null;
  requestId?: string | null;
}) {
  await verifyResetOtp({
    email: input.email,
    code: input.code,
    ip: input.ip,
    requestId: input.requestId,
  });

  const result = await withTransaction<ResetResult>(async (client) => {
    const userResult = await client.query<ResetUserRow>(
      `
        SELECT id, organization_id, name, email, password_hash, status
        FROM users
        WHERE lower(email) = lower($1)
        LIMIT 1
        FOR UPDATE
      `,
      [input.email],
    );
    const user = userResult.rows[0];

    if (!user || user.status !== "active") {
      return invalidCode();
    }

    if (await verifyPassword(user.password_hash, input.password)) {
      await writeAudit(
        {
          organizationId: user.organization_id,
          userId: user.id,
          action: "password_reset_failed",
          entityType: "user",
          entityId: user.id,
          changes: { reason: "password_reused" },
          ip: input.ip,
          requestId: input.requestId,
        },
        client,
      );
      return {
        ok: false,
        code: "PASSWORD_REUSED",
        message: "Kata sandi baru tidak boleh sama dengan kata sandi lama.",
      };
    }

    await client.query(
      `
        UPDATE users
        SET password_hash = $2,
            failed_login_attempts = 0,
            locked_until = NULL,
            must_change_password = false,
            reset_otp_hash = NULL,
            reset_otp_expires_at = NULL,
            reset_otp_attempts = 0,
            reset_otp_requested_at = NULL
        WHERE id = $1
      `,
      [user.id, await hashPassword(input.password)],
    );
    await revokeUserSessions(user.id, client);
    await writeAudit(
      {
        organizationId: user.organization_id,
        userId: user.id,
        action: "password_reset_success",
        entityType: "user",
        entityId: user.id,
        ip: input.ip,
        requestId: input.requestId,
      },
      client,
    );

    return { ok: true };
  });

  if (!result.ok) {
    throw new AuthError(result.code, result.message, 400);
  }
}
