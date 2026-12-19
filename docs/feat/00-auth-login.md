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
- Access token JWT 15 menit di cookie `nalbook_access` (httpOnly, `Path=/`).
  Cookie access dipasang max-age 7 hari agar browser tetap mengirimkannya pada
  request halaman setelah token JWT 15 menit habis; verifikasi JWT tetap
  terjadi di server, jadi pesan autentikasi tidak berubah.
- Refresh token opaque 7 hari di cookie `nalbook_refresh` (httpOnly,
  `Path=/api/auth`); di DB hanya hash HMAC-nya yang disimpan, pada tabel
  `users` yang sama (satu sesi aktif per user).
- Rotasi refresh setiap perpanjangan; token lama yang dipakai ulang
  ditoleransi sesaat (10 detik, refresh ganda) dan setelah itu sesi dicabut.
- **Refresh proaktif dari client:** `SessionRefresher` dipasang di semua
  halaman terproteksi melalui `(protected)/layout.tsx`; sebelum 15 menit habis
  (14 menit) serta saat tab kembali fokus, client memanggil
  `POST /api/auth/refresh` dan memperbarui JWT + cookie tanpa login ulang.
  Bila refresh gagal (termasu 7 hari habis atau sesi dicabut), dialihkan ke
  `/login`.
- **Pemulihan login lama:** halaman `/login` mencoba `POST /api/auth/refresh`
  satu kali bila `/api/auth/me` gagal, sehingga pengguna dengan cookie access
  kadaluwarsa tetapi refresh masih valid langsung dipulihkan ke tujuan.
- Penguncian akun setelah 5× gagal login (15 menit) dan pesan error generik.
- Halaman `/` dan semua halaman terproteksi berjalan melalui layout terproteksi
  yang memeriksa sesi dulu; bila tidak ada sesi, tampilkan pemulihan refresh
  sebelum halaman konten.
- Seed akun admin pertama (`nama=admin`, `role=admin`) dari env lokal.

## Alur kerja fitur

1. Pengguna membuka `/` tanpa cookie → Proxy mengarahkan ke `/login`.
2. Form login mengirim `POST /api/auth/login` → verifikasi Argon2id →
   kedua cookie dipasang → diarahkan ke halaman tujuan (`next` bila ada).
3. Server Component memakai `getCurrentUser()` (verifikasi JWT + cek user
   aktif di DB) untuk setiap halaman terproteksi.
4. **Refresh proaktif (semua halaman terproteksi):** `SessionRefresher` di
   layout memanggil `POST /api/auth/refresh` setiap 14 menit dan saat tab
   kembali fokus; bila sukses, JWT & cookie diperbarui; bila gagal (refresh
   habis/dicabut), `router.replace('/login')`.
5. **Pemulihan otomatis:** bila `getCurrentUser()` mengembalikan `null`
   (JWT 15 menit sudah habis), layout menampilkan `SessionRefresher`
   mode `needsRefresh=true` → satu panggilan refresh → muat ulang halaman;
   gagal = ke `/login`.
6. **Halaman login memulihkan:** bila `/api/auth/me` gagal, halaman login
   mencoba `POST /api/auth/refresh` sekali → sukses = navigasi ke `next`;
   gagal = tetap di form login.
7. Logout memanggil `POST /api/auth/logout` → hash refresh di DB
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

- Mode terang saja (tidak ada dark mode). Semua warna kustom hanya token
  di `app/globals.css` (`primary`, `secondary`, `tertiary`, `inverse`,
  `overlay`); kode hanya memakai kelas token. Gold sempat dipakai sebagai
  border atas kartu login lalu dihapus — secondary/tertiary saat ini
  tidak dipakai di UI.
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
- Struktur: semua komponen client di `src/components/ui/`; tidak ada
  komponen khusus per fitur — form login dirangkai di
  `app/login/page.tsx` dari `Form` bersama dan logout dirangkai di
  sidebar dari `Button` bersama; skema validasi login di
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
  `admin@nalbook.local`) dan kata sandi dari `SEED_ADMIN_PASSWORD`.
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
- Organisasi, peran per klien, dan penugasan user-per-klien menyusai di
  modul 01 lanjutan (kolom `role` sudah disiapkan).
- Lupa password tetap manual lewat seed ulang (belum ada endpoint khusus).

## Perbaikan refresh sesi di setiap 15 menit (perbarui)

Tanggal perbaikan: 19 Desember 2026

Masalah: dengan konfigurasi awal, cookie access (umur 15 menit) dan JWT
sama-sama habis pada 15 menit, dan cookie refresh ber-`Path=/api/auth`
tidak ikut diterima request halaman. Akurasi: setelah 15 menit,
Proxy mengarahkan ke `/login` sebelum `SessionRefresher` mampu memanggil
refresh, sehingga pengguna selalu kembali login tiap 15 menit meskipun
refresh token (7 hari) masih valid.

Perubahan (tanpa mengubah alur refresh token):
- `src/server/auth/constants.ts` — konstanta `ACCESS_MAX_AGE_SECONDS`
  dihapus; cookie access kini memakai `REFRESH_MAX_AGE_SECONDS` (7 hari)
  di `src/server/auth/session.ts`, sehingga browser masih mengirimkannya
  pada request halaman. JWT tetap kedaluwarsa di 15 menit dan tetap
  diverifikasi di `getCurrentUser()`.
- `src/components/ui/SessionRefresher.tsx` — ditulis ulang:
  - mode proaktif: saat ada user (`needsRefresh=false`), timer 14 menit
    dan event `focus` memanggil `POST /api/auth/refresh`; bila sukses
    reload halaman; bila gagal, redirect ke `/login`.
  - mode pemulihan: saat `getCurrentUser()` null (cookie access sudah
    hilang), tampilkan halaman "Memperbarui sesi…" sementara satu
    panggalan refresh dilakukan.
- `app/(protected)/layout.tsx` — ditambahkan `SessionRefresher` sebagai
  penjaga di layout terproteksi; beranda tidak lagi memasangnya sendiri
  (mengurangi panggalan refresh ganda).
- `app/(protected)/page.tsx` — tindak lanjut pemilahan sesi (mengembalikan
  `null` saat user null).
- `app/login/page.tsx` — saat `/api/auth/me` gagal, satu kali mencoba
  `POST /api/auth/refresh`; sukses = navigasi ke tujuan.
- `proxy.ts` — diposkan hanya memeriksa keberadaan cookie access
  (`nalbook_access`); keberadaan refresh tidak dipakai karena cookie
  refresh hanya masuk request `/api/auth/*`.

Hasil verifikasi:
- `npm run lint`, `npm test` (9 test), `npm run build` — hijau.
- Perlu verifikasi runtime: login → tunggu 15 menit → navigasi halaman
  harus tetap masuk (refresh terjadi sebelum 14 menit), dan bila
  berhenti refresh >7 hari → kembali ke login.
