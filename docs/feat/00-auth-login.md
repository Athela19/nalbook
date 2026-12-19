# 00 — Autentikasi Login (Cookie + Refresh Token)

Tanggal selesai: 19 Desember 2026 · Fondasi modul 01 (`docs/plans/01-setup-klien-coa.md`) · Keputusan: TRD bab 8.1 & 11 (D-1, D-2)

## Tujuan dan deskripsi fitur

Memberi gerbang masuk ke aplikasi sebelum fitur kertas kerja dibangun:
pengguna internal masuk dengan email + password, sesi dijaga cookie
httpOnly dan refresh token yang berotasi. **Tidak ada halaman/endpoint
register** — akun hanya dibuat lewat seed oleh administrator.

## Fungsionalitas yang ditambahkan

- Login email + password, logout, dan profil sesi (`/me`).
- Toggle tampilkan/sembunyikan password pada form login.
- Access token JWT 15 menit di cookie `pajakin_access` (httpOnly, `Path=/`).
- Refresh token opaque 7 hari di cookie `pajakin_refresh` (httpOnly,
  `Path=/api/auth`); di DB hanya hash HMAC-nya yang disimpan, pada tabel
  `users` yang sama (satu sesi aktif per user).
- Rotasi refresh setiap perpanjangan; token lama yang dipakai ulang
  ditoleransi sesaat (10 detik, refresh ganda) dan setelah itu sesi dicabut.
- Penguncian akun setelah 5× gagal login (15 menit) dan pesan error generik.
- Halaman `/` terproteksi; bila access token kedaluwarsa tetapi refresh
  masih valid, halaman meminta rotasi lalu memuat ulang.
- Seed akun admin pertama (`nama=admin`, `role=admin`) dari env lokal.

## Alur kerja fitur

1. Pengguna membuka `/` tanpa cookie → Proxy mengarahkan ke `/login`.
2. Form login mengirim `POST /api/auth/login` → verifikasi Argon2id →
   kedua cookie dipasang → diarahkan ke halaman tujuan (`next` bila ada).
3. Server Component memakai `getCurrentUser()` (verifikasi JWT + cek user
   aktif di DB) untuk setiap halaman terproteksi.
4. Access token kedaluwarsa → halaman utama memasang `SessionRefresher`
   yang memanggil `POST /api/auth/refresh` satu kali → rotasi sukses =
   muat ulang halaman; gagal = ke `/login`.
5. Logout memanggil `POST /api/auth/logout` → hash refresh di DB
   dikosongkan → kedua cookie dihapus.

## Perubahan teknis

- Dependensi baru: `drizzle-orm`, `pg`, `jose`, `@node-rs/argon2`, `zod`,
  `react-icons` (runtime) dan `drizzle-kit`, `tsx`, `vitest`, `@types/pg` (dev).
  Drizzle dipakai **bukan Prisma** agar query kompleks (agregasi WS nanti)
  tetap bisa memakai SQL eksplisit; tidak ada Docker — koneksi memakai
  `DATABASE_URL` pada PostgreSQL yang sudah ada, dengan `sslmode=require`
  untuk hosted PostgreSQL (Neon) yang mewajibkan SSL.
- `proxy.ts` hanya memeriksa keberadaan cookie (optimistic check);
  verifikasi sesi yang sebenarnya di DAL `getCurrentUser()`.
- Halaman `/` dan `/login` ditandai `export const instant = false`
  (selalu dinamis, membaca cookie).
- Script npm baru: `db:generate`, `db:migrate`, `db:seed`, `test`.

## Endpoint / API yang terlibat

| Endpoint | Fungsi |
| --- | --- |
| `POST /api/auth/login` | `{email, password}` → cookie sesi + envelope `{ok, data:{user}}`; 401 generik `{ok:false, code, message}` bila gagal |
| `POST /api/auth/refresh` | cookie refresh → rotasi → cookie baru; replay lama lewat grace → 401 + sesi dicabut |
| `POST /api/auth/logout` | cabut refresh di DB + hapus cookie |
| `GET /api/auth/me` | user saat ini atau 401 |

Tidak ada endpoint register, lupa password, atau OAuth.

## Perubahan database

- **Satu-satunya tabel baru: `users`** (persetujuan eksplisit pemilik:
  “gunakan DATABASE_URL, tabel hanya tabel user, seed admin”), dibuat lewat
  migrasi Drizzle `drizzle/0000_tiresome_vulture.sql` yang sudah diterapkan
  ke PostgreSQL tujuan. Tidak ada tabel lain yang dibuat pada fitur ini.
- Kolom: `id`, `email` unik, `name`, `password_hash`, `role` (default
  `admin`), `is_active`, `refresh_token_hash`, `refresh_token_prev_hash`,
  `refresh_token_prev_rotated_at`, `refresh_token_expires_at`,
  `failed_login_count`, `locked_until`, `last_login_at`, `created_at`,
  `updated_at`. Detail di `docs/ERD.md`.
- Seed mengisi satu baris admin dari `SEED_ADMIN_*` di `.env` lokal
  (password tidak ditulis di repo/dokumen). Menjalankan seed ulang
  mereset password dan mencabut sesi user tersebut.

## Pembaruan UI login (19 Desember 2026)

- Mode terang saja (tidak ada dark mode). Warna primary `#0D1C2E`, error
  `#D92732`; gold `#D6A936` sempat dipakai sebagai border atas kartu login
  lalu dihapus — saat ini tidak dipakai di UI.
- Heading hanya “Masuk” dan rata tengah; subjudul aplikasi dihapus dari
  halaman login. Teks keterangan di bawah form: “Akun hanya dibuat oleh
  admin, silahkan hubungi admin.” (rata tengah).
- Toggle password memakai ikon mata `react-icons` (`FiEye`/`FiEyeOff`)
  dengan cursor pointer; placeholder email `nama@gmail.com`.
- Tombol Masuk nonaktif sampai email berformat valid dan password terisi.
  Saat submit, tombol mengecil dari kotak menjadi lingkaran spinner
  (transisi 300ms); kembali ke bentuk semula bila gagal, tetap loading
  sampai navigasi bila berhasil. State loading direset saat pengguna
  kembali ke `/login` (perbaikan bug spinner tersisa setelah logout).
- Pesan error tampil rata tengah di bawah tombol Masuk.
- Struktur: komponen UI auth di `src/components/auth/` (`LoginForm`,
  `LogoutButton`, `SessionRefresher`); skema validasi login di
  `src/server/auth/validation.ts`.
- Semua pesan response berasal dari `src/lib/messages.ts` dengan format
  envelope seragam (TRD bab 8.1); pesan auth generik — kegagalan validasi
  dan login (termasuk akun terkunci) memakai satu pesan generik yang sama.

## Cara menggunakan atau menguji fitur

```powershell
# .env lokal: DATABASE_URL=...sslmode=require, AUTH_SECRET (>=32 karakter),
# SEED_ADMIN_NAME / SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
npm run db:migrate   # terapkan migrasi users
npm run db:seed      # buat/perbarui akun admin dari env
npm run dev          # buka http://localhost:3000 -> redirect /login
```

- Login memakai email seed (`SEED_ADMIN_EMAIL`, default
  `admin@pajakin.local`) dan kata sandi dari `SEED_ADMIN_PASSWORD`.
- Uji otomatis: `npm test` (hashing, access token, refresh hash),
  `npm run lint`, `npm run build`.
- Uji runtime manual: login salah (pesan generik), login benar (kedua
  cookie httpOnly), muat ulang halaman setelah >15 menit (rotasi via
  refresher), logout lalu panggil `/api/auth/refresh` (401).

## Hasil verifikasi (19 Desember 2026)

- `npm test` — 5 test lulus.
- `npm run lint` dan `npm run build` — hijau.
- Uji runtime server produksi (`npm start -p 3100`) 14 titik: redirect
  tanpa sesi, halaman login, `/me` 401 tanpa cookie, password salah 401,
  login benar + cookie httpOnly, `/me` dan `/` 200 dengan sesi, rotasi
  refresh, replay dalam grace ditoleransi, replay lewat grace ditolak,
  login ulang, logout, refresh pasca-logout 401 — **14/14 lulus**.
- Pembaruan UI login di atas diverifikasi ulang di hari yang sama:
  `npm run lint`, `npm test`, dan `npm run build` hijau; runtime auth
  14/14 dan cek halaman login 12/12 lulus.

## Sisa / tindak lanjut

- Ganti kata sandi seed setelah deployment pertama.
- Organisasi, peran per klien, dan penugasan user-per-klien menyusul di
  modul 01 lanjutan (kolom `role` sudah disiapkan).
- Lupa password tetap manual lewat seed ulang (belum ada endpoint khusus).
