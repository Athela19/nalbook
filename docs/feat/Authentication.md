# Authentication

Status: `in-progress`
Modul PRD: Identity
Terakhir diperbarui: 2026-11-28

## Tujuan

Menyediakan autentikasi aman untuk staf kantor konsultan dan klien portal, dengan sesi yang dapat dicabut dan akses yang tercatat. Implementasi menggunakan database PostgreSQL murni tanpa Auth.js.

## Ruang lingkup

**Termasuk:**

- Login, logout, dan rotasi sesi.
- Refresh token dengan pemakaian ulang yang mencabut sesi lama.
- Kunci otentikasi HMAC-SHA256 untuk cookie.
- Lockout akun setelah 5 percobaan gagal selama 15 menit.
- Rate limit per IP: 20 kegagalan/15 menit.
- Akun super admin awal dengan `must_change_password=true`.
- Reset kata sandi lewat OTP email (detail di `docs/feat/PasswordReset.md`).
- Audit log otomatis untuk setiap aksi autentikasi.

**Tidak termasuk:**

- Registrasi publik.
- Login pihak ketiga (SSO) pada MVP.
- Billing atau onboarding mandiri.
- Fitur ubah kata sandi dari dalam aplikasi (belum dibuat).
- MFA (masa depan).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Staf internal | Login area internal sesuai role dan permission |
| Super Admin | Kelola pengguna, reset kata sandi, cabut sesi, semua permission |
| Klien portal | Login area portal sesuai `client_id` |

## Alur pengguna

1. User membuka halaman **Masuk**.
2. User mengisi email dan kata sandi.
3. Sistem memvalidasi kredensial melalui Zod.
4. Jika status akun `inactive` atau `locked`, pengiriman error spesifik.
5. Jika 5 kali gagal, akun dikunci 15 menit (kolom `locked_until`).
6. Jika berhasil, sesi dibuat (access token 8 jam, refresh token 7 hari).
7. Setiap refresh token rotasi: token lama ditandai `used_at` dan disisipkan `replaced_by_id`.
8. Setelah 7 hari refresh token kedaluwarsa, user wajib login kembali.
9. Setiap aksi login dicatat ke `audit_logs`.

## Aturan bisnis

- Email unik dalam organisasi (`BR-001`).
- Kata sandi disimpan sebagai hash Argon2id.
- Sesi kedaluwarsa setelah 8 jam tidak aktif (`access_expires_at`) atau 30 jam absolut (`absolute_expires_at`).
- Perubahan role berlaku pada permintaan berikutnya.
- Semua percobaan login dicatat ke `audit_logs` (berhasil dan gagal).
- Akun nonaktif (`status='inactive'`) tidak dapat login meskipun kata sandi benar.
- Akun portal wajib terhubung ke minimal satu `client_users`.
- Staf internal tidak dapat memakai akun portal untuk mengakses area internal.
- Rate limit: 20 kegagalan login per IP/15 menit; setelah itu respons 429.
- Setiap percobaan login (berhasil/gagal) dicatat dengan `ip`, `user_agent`, `request_id`.

## Data dan relasi

Tabel utama: `users`, `roles`, `sessions`, `refresh_tokens`, `client_users`, `audit_logs`. Setiap pengguna memiliki satu peran melalui `users.role_id`; izin peran disimpan di `roles.permissions` (detail di `docs/feat/RoleManagement.md`).

### Kolom tambahan pada `users`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `user_type` | text | `internal` atau `client` |
| `status` | text | `active`, `inactive`, `locked` |
| `failed_login_attempts` | integer | Counter gagal login |
| `locked_until` | timestamptz | Waktu kunci habis (null = tidak terkunci) |
| `must_change_password` | boolean | Wajib diganti sebelum produksi |

### Tabel `refresh_tokens`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `session_id` | uuid | FK ke sessions |
| `token_hash` | text | Hash HMAC-SHA256 token |
| `expires_at` | timestamptz | Masa berlaku token |
| `used_at` | timestamptz | Waktu pakai (null = belum dipakai) |
| `replaced_by_id` | uuid | FK ke refresh_tokens baru (untuk rotasi) |

Index: `refresh_tokens_session_idx`, `refresh_tokens_expiry_idx`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | Masuk (validasi kredensial, pembuatan session + refresh token, lockout) |
| POST | `/api/v1/auth/refresh` | Rotasi refresh token (hanya jika token belum dipakai dan masih valid) |
| GET | `/api/v1/auth/me` | Profil dan permission user berdasarkan access token |
| POST | `/api/v1/auth/logout` | Cabut sesi (revoke session dan clear cookie) |

Endpoint reset kata sandi dijelaskan di `docs/feat/PasswordReset.md`.

### Response Login (200)

```json
{
  "data": {
    "user": {
      "id": "uuid",
      "name": "Super Admin",
      "email": "admin@nalbook.local",
      "user_type": "internal",
      "status": "active",
      "must_change_password": true,
      "roles": ["super_admin"],
      "permissions": ["auth.me", "auth.logout", "user.manage", "role.manage", "audit.read", ...]
    },
    "tokens": {
      "accessToken": "...",
      "refreshToken": "..."
    }
  },
  "meta": { "request_id": "uuid" }
}
```

### Response Login Error (401/429)

- `INVALID_CREDENTIALS`: email atau kata sandi salah.
- `ACCOUNT_LOCKED`: akun terkunci 15 menit (5 percobaan gagal).
- `RATE_LIMITED`: terlalu banyak percobaan dari IP (20 kegagalan/15 menit).
- `ACCOUNT_INACTIVE`: akun tidak aktif.

### Response Refresh (200)

Mengembalikan pasangan token baru dan user yang diperbarui. Token lama diberi `used_at` dan `replaced_by_id` ke token baru.

### Response Me (200 / 401)

Menampilkan objek `AuthUser` dengan roles dan permissions.

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Form login | Masuk | Email dan kata sandi |
| Tautan | Atur ulang kata sandi | Menuju form reset kata sandi |
| Tombol | Keluar | Akhiri sesi |
| Peringatan | Email atau kata sandi salah. | Toast error di kanan bawah, tidak membocorkan keberadaan akun |
| Alert lockout | Akun terkunci. Coba lagi dalam X menit. | Toast error setelah 5 gagal |

## Kriteria selesai

- [x] Staf internal dapat login dan logout.
- [x] Klien portal hanya masuk ke area portal.
- [x] Refresh token rotasi dan deteksi pemakaian ulang.
- [x] Lockout setelah 5 percobaan gagal 15 menit.
- [x] Rate limit per IP terimplementasi.
- [x] Semua percobaan login dicatat di audit log.
- [x] Tidak ada pesan yang membocorkan keberadaan akun (error generik).
- [x] Sesi dapat dicabut oleh admin.
- [x] Reset kata sandi lewat OTP email tersedia (lihat `docs/feat/PasswordReset.md`).
- [ ] MFA aktif untuk role yang diwajibkan (masa depan).
- [ ] Fitur ubah kata sandi dari dalam aplikasi (belum dibuat).

## Catatan teknis

- **Tidak menggunakan Auth.js**. Implementasi murni PostgreSQL (`pg`) + SQL migrasi + token HMAC-SHA256.
- Cookie `access_token` dan `refresh_token` bersifat `HttpOnly`, `Secure` (produksi), `SameSite=Lax`.
- Hash token diacak dengan `randomBytes(32).toString('base64url')` dan di-hash HMAC-SHA256 menggunakan `AUTH_SECRET`.
- Access token masa berlaku 8 jam (480 menit); refresh token 7 hari.
- Lockout mekanisme: setiap login gagal increment `failed_login_attempts`. Jika mencapai 5, set `locked_until = now() + interval '15 minutes'`.
- Rate limit: query `audit_logs` untuk `action='login_failed'` dan `ip` dalam window 15 menit; jika count >= 20 lempar 429.
- Setiap operasi tulis login, refresh, logout dalam satu transaksi database (`BEGIN ... COMMIT`).
- Audit log digunakan untuk mencatat aksi autentikasi, ip, dan request ID.
- Seed admin dibuat lewat migrasi SQL (`0005_seed_identity.sql`), bukan script terpisah.
- Reset kata sandi memakai `lib/auth/password-reset.ts`; halaman dan endpoint REST memakai service yang sama.
- Tampilan memakai komponen bersama `Card`, `Input`, `Button`, dan `Alert` di `components/`.
- Pesan error, sukses, dan informasi ditampilkan sebagai toast di kanan bawah.
- Sesi yang berakhir diarahkan ke `/masuk?expired=1` dan menampilkan toast informasi.

## Referensi

- `docs/PRD.md` — bagian 2 dan FR-12
- `docs/ERD.md` — 3.1 Identitas dan akses (tabel `users`, `sessions`, `refresh_tokens`)
- `docs/API.md` — 7.1 Autentikasi (endpoint `/api/v1/auth/*`)
- `scripts/migrate.ts` — runner migrasi SQL