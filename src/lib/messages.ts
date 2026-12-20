export const MESSAGES = {
  AUTH_INVALID_CREDENTIALS: "Email atau kata sandi salah.",
  AUTH_SESSION_EXPIRED: "Sesi berakhir, silakan masuk kembali.",
  VALIDATION_INVALID_DATA: "Data yang dimasukkan tidak valid.",
  KLIEN_INVALID_DATA: "Data klien tidak valid.",
  KLIEN_NOT_FOUND: "Klien tidak ditemukan.",
  KLIEN_NONAKTIF: "Klien tidak aktif.",
  PERIODE_INVALID_DATA: "Data periode tidak valid.",
  AKUN_INVALID_DATA: "Data akun tidak valid.",
  AKUN_NOT_FOUND: "Akun tidak ditemukan.",
  COMMON_NETWORK_ERROR: "Gagal terhubung ke server.",
  COMMON_LOGIN_FAILED: "Gagal masuk ke akun.",
  ENV_DATABASE_URL_MISSING: "DATABASE_URL belum diatur di file .env.",
  ENV_AUTH_SECRET_INVALID: "AUTH_SECRET harus minimal 32 karakter di file .env.",
  SEED_EMAIL_REQUIRED: "SEED_ADMIN_EMAIL wajib diisi di file .env.",
  SEED_PASSWORD_REQUIRED: "SEED_ADMIN_PASSWORD wajib diisi minimal 8 karakter di file .env.",
} as const;

export type MessageKey = keyof typeof MESSAGES;
