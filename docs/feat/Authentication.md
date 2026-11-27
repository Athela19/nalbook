# Authentication

Status: draft
Modul PRD: Identity
Terakhir diperbarui: 2026-11-27

## Tujuan

Menyediakan autentikasi aman untuk staf kantor konsultan dan klien portal, dengan sesi yang dapat dicabut dan akses yang tercatat.

## Ruang lingkup

**Termasuk:**

- Login, logout, dan sesi.
- Lupa dan reset kata sandi.
- MFA untuk role sensitif.
- Manajemen akun portal klien (dibuat oleh staf).
- Riwayat login.

**Tidak termasuk:**

- Registrasi publik.
- Login pihak ketiga (SSO) pada MVP.
- Billing atau onboarding mandiri.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Staf internal | Login area internal sesuai role |
| Super Admin | Kelola pengguna, reset kata sandi, cabut sesi |
| Klien portal | Login area portal sesuai `client_id` |

## Alur pengguna

1. User membuka halaman **Masuk**.
2. User mengisi email dan kata sandi.
3. Sistem memvalidasi kredensial.
4. Jika MFA aktif, user memasukkan kode verifikasi.
5. Sistem membuat sesi dan mengarahkan ke dasbor sesuai area.
6. Setelah 5 kali gagal, akun dikunci sementara 15 menit.

## Aturan bisnis

- Email unik dalam organisasi (`BR-001`).
- Kata sandi disimpan sebagai hash Argon2id.
- Sesi kedaluwarsa setelah 8 jam tidak aktif atau 24 jam absolut.
- Perubahan role berlaku pada permintaan berikutnya.
- Semua percobaan login dicatat (berhasil dan gagal).
- Akun nonaktif tidak dapat login meskipun kata sandi benar.
- Akun portal wajib terhubung ke minimal satu `client_users`.
- Staf internal tidak dapat memakai akun portal untuk mengakses area internal.

## Data dan relasi

Tabel: `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `sessions`, `client_users`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `email` | text | Unik per organisasi |
| `password_hash` | text | Argon2id |
| `status` | text | `active`, `inactive`, `locked` |
| `mfa_enabled` | boolean | Wajib untuk role approval/admin |
| `token_hash` | text | Hash token sesi |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/auth/login` | Masuk |
| POST | `/auth/logout` | Keluar |
| GET | `/auth/me` | Profil dan permission |
| POST | `/auth/password/forgot` | Minta reset |
| POST | `/auth/password/reset` | Reset kata sandi |
| POST | `/auth/mfa/verify` | Verifikasi MFA |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Form login | Masuk | Email dan kata sandi |
| Tautan | Lupa kata sandi? | Menuju form reset |
| Form MFA | Kode verifikasi | 6 digit |
| Tombol | Keluar | Akhiri sesi |
| Peringatan | Email atau kata sandi salah. | Pesan gagal yang tidak membocorkan akun |

## Kriteria selesai

- [ ] Staf internal dapat login dan logout.
- [ ] Klien portal hanya masuk ke area portal.
- [ ] MFA aktif untuk role yang diwajibkan.
- [ ] Sesi dapat dicabut oleh admin.
- [ ] Percobaan login tercatat di audit log.
- [ ] Tidak ada pesan yang membocorkan keberadaan akun.

## Catatan teknis

- Gunakan Auth.js dengan Credentials provider dan adapter database.
- Cookie sesi `HttpOnly`, `Secure`, `SameSite=Lax`.
- Batasi percobaan login per email dan per IP.
- Reset kata sandi memakai token sekali pakai dengan masa berlaku 30 menit.

## Referensi

- `docs/PRD.md` — bagian 2 dan FR-12
- `docs/ERD.md` — 3.1 Identitas dan akses
- `docs/API.md` — 7.1 Autentikasi
