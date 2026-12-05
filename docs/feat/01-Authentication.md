# Authentication & User Management

Status: done
Modul PRD: FR-01 (Identity)
Terakhir diperbarui: 2026-12-05

## Tujuan

Menyediakan autentikasi user (Admin, Konsultan, Reviewer) dengan sesi cookie, OTP reset kata sandi, dan role RBAC. User internal hanya mengakses data kantor; portal klien terpisah (tidak diimplementasikan di MVP).

## Ruang lingkup

**Termasuk:**
- Login / logout.
- Reset kata sandi (OTP 6 digit ke email).
- Ubah kata sandi, termasuk kewajiban ganti kata sandi saat pertama kali masuk.
- Manajemen sesi (cookie HttpOnly, Secure, SameSite=Lax).
- Role assignment. Pemisahan tugas (maker ≠ checker) ditegakkan di modul approval (fitur 09).
- Multi-factor authentication (MFA) TOTP wajib untuk role approval/administrasi.
- Idempotency key pada operasi login; logout bersifat idempoten alami.
- Manajemen pengguna (CRUD, assign role, aktivasi/nonaktivasi).

**Tidak termasuk:**
- Portal klien (fase 2/tunda).
- Jurnal posting langsung.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Admin | Setiap user menjadi admin jika role Super Admin |
| Konsultan | Susun SPT, input data, perhitungan pajak, validasi dokumen |
| Supervisor | Tinjau SPT, review internal, approve untuk dilaporkan |
| Tax Manager / Partner | Setujui SPT yang sudah dikirim ke DJP |

## Alur pengguna

1. **Login** — POST `/api/v1/auth/login` → jika MFA wajib, server menyetel cookie tantangan dan pengguna diarahkan ke `/masuk/verifikasi`.
2. **Verifikasi MFA** — POST `/api/v1/auth/mfa/verify` dengan kode 6 digit. Jika pengguna wajib MFA tetapi belum punya secret, halaman verifikasi menawarkan setup terlebih dahulu.
3. **Ubah kata sandi wajib** — setelah login/MFA, pengguna dengan `must_change_password` diarahkan ke `/profile/kata-sandi` sebelum dapat membuka halaman internal lain.
4. **Refresh** — POST `/api/v1/auth/refresh`. MFA hanya diminta bila sesi belum lolos verifikasi MFA atau peran pengguna baru mewajibkan MFA.
5. **Role** — halaman `/pengaturan/peran` memakai Server Action untuk membuat, mengubah, dan menghapus peran beserta permission-nya.
6. **Reset OTP** — POST `/api/v1/auth/password/forgot`, POST `/api/v1/auth/password/reset`.
7. **MFA profil** — halaman `/profile` dan `/profile/mfa` memakai Server Action untuk menyiapkan, mengaktifkan, dan menonaktifkan MFA.
8. **Manajemen pengguna** — halaman `/pengaturan/pengguna` memakai Server Action (bukan endpoint REST) untuk tambah, ubah, assign peran, dan aktivasi/nonaktivasi.

## Aturan bisnis

- Setiap user memiliki satu role (`users.role_id`).
- Sesi dapat dicabut; perubahan role berlaku pada permintaan berikutnya.
- MFA wajib untuk role dengan akses approval dan administrasi (`tax.approve`, `report.approve`, `user.manage`, `role.manage`).
- Kata sandi di-hash argon2id. Secret TOTP dienkripsi AES-256-GCM dengan kunci turunan `AUTH_SECRET`.
- Pengguna baru wajib mengganti kata sandi saat pertama kali masuk; halaman internal lain tidak dapat dibuka sebelum kata sandi diganti.
- Login melalui API wajib menyertakan `Idempotency-Key`. Key yang sama dengan payload sama tidak membuat sesi duplikat; sesi lama dicabut dan sesi baru dibuat. Key yang sama dengan payload berbeda menghasilkan `409 CONFLICT`.
- Logout bersifat idempoten alami: sesi yang sudah dicabut tidak diubah atau diaudit ulang.
- Aksi approval wajib memisahkan maker dan checker. Penegakan dilakukan di modul approval (fitur 09) memakai helper `assertSeparatedApproval`.

## Data dan relasi

Tabel: `users`, `roles`, `sessions`, `refresh_tokens`, `client_users`, `clients`, `companies`, `branches`, `engagements`, `tasks`.

- `organization_id` ada pada entitas utama.
- `user_type IN ('internal','client')`; `status IN ('active','inactive','locked')`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | Masuk |
| POST | `/api/v1/auth/refresh` | Rotasi refresh token |
| GET | `/api/v1/auth/me` | Profil & permission |
| POST | `/api/v1/auth/logout` | Cabut sesi |
| POST | `/api/v1/auth/password/forgot` | Kirim OTP |
| POST | `/api/v1/auth/password/reset` | Verifikasi OTP & simpan kata sandi baru |
| POST | `/api/v1/auth/password/change` | Ubah kata sandi pengguna yang sedang masuk |
| POST | `/api/v1/auth/mfa/verify` | Verifikasi kode MFA dan buat sesi |
| GET | `/api/v1/auth/mfa/setup` | Ambil/buat secret dan URI TOTP |
| POST | `/api/v1/auth/mfa/enable` | Aktifkan MFA dengan verifikasi kode |
| DELETE | `/api/v1/auth/mfa` | Nonaktifkan MFA (kata sandi + kode) |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Autentikasi | Login, Logout, Lupa Kata Sandi |
| Halaman | Verifikasi MFA | Input kode autentikator; setup saat pertama kali |
| Halaman | Profil | Info akun, status MFA, aktifkan/nonaktifkan MFA |
| Halaman | Ubah Kata Sandi | Ganti kata sandi; wajib saat pertama kali masuk |
| Menu | Pengguna | Daftar, tambah, ubah, assign peran, aktivasi/nonaktivasi |
| Dialog | Kirim OTP | Form email |
| Alert | Toast | Error/Success |

## Kriteria selesai

- [x] Login & logout berfungsi.
- [x] OTP 6 digit, 10 menit, max 5 percobaan.
- [x] Sesi otomatis di-refresh.
- [x] Perubahan role berlaku pada permintaan berikutnya.
- [x] MFA TOTP: endpoint verifikasi tantangan, setup/enable/disable, UI verifikasi login, dan pengaturan MFA di profil tersedia. Pengguna dengan peran wajib MFA yang belum punya secret dapat menyiapkan MFA saat verifikasi login.
- [x] Ubah kata sandi: halaman `/profile/kata-sandi` dan endpoint `POST /api/v1/auth/password/change`. Pengguna baru wajib mengganti kata sandi sebelum membuka halaman internal lain.
- [x] Idempotency key: header `Idempotency-Key` wajib pada login API; key yang sama dengan payload sama tidak membuat sesi duplikat, sedangkan payload berbeda menghasilkan `409`. Logout idempoten karena sesi yang sudah dicabut tidak diubah/diaudit ulang.
- [x] Manajemen pengguna: daftar, tambah, ubah, assign peran, dan aktivasi/nonaktivasi tersedia di `/pengaturan/pengguna`.

## Ketergantungan

- Penegakan maker-checker dilakukan di fitur 09 (Workflow) memakai helper `assertSeparatedApproval` dari `lib/auth/separation.ts`.

## Catatan teknis

- Simpan request_id di log setiap login, termasuk `mfa_login_success`, `mfa_enabled`, dan `password_changed`.
- Login mengembalikan `mfaRequired: true` dan cookie tantangan (`nalbook_mfa`, 5 menit) bila pengguna wajib MFA.
- Refresh hanya meminta MFA bila sesi belum lolos verifikasi (`sessions.mfa_verified = false`) atau peran pengguna baru mewajibkan MFA. Saat tantangan dibuat, refresh token lama dipakai dan sesi lama dicabut agar tidak menumpuk.
- Halaman `/masuk/verifikasi` membaca cookie tantangan. Jika MFA belum pernah disiapkan, pengguna dapat membuat secret TOTP lalu mengaktifkannya dengan kode 6 digit pada alur yang sama.
- Secret TOTP disimpan terenkripsi AES-256-GCM di `users.mfa_secret`; secret lama yang masih teks biasa dienkripsi ulang saat setup, aktivasi, atau verifikasi berikutnya.
- Secret TOTP ditampilkan sebagai teks dan URI `otpauth://` yang dapat disalin; tidak ada dependency QR tambahan.
- MFA wajib untuk `tax.approve`, `report.approve`, `user.manage`, dan `role.manage`. Pengguna dengan peran tersebut tidak dapat menonaktifkan MFA.
- Pengguna dengan `must_change_password = true` diarahkan ke `/profile/kata-sandi` dan tidak dapat membuka halaman internal lain sampai kata sandi diganti.
- Idempotency login disimpan pada `sessions.idempotency_key_hash` dan `idempotency_payload_hash` (migrasi `0013_auth_hardening.sql`). Sesi lama pada replay key yang sama dicabut sebelum sesi baru dibuat.
- Penanda `sessions.mfa_verified` ditambahkan oleh migrasi `0014_session_mfa_verified.sql`.

## Referensi

- `docs/PRD.md` — FR-01, §2.1
- `docs/TRD.md` — Auth section
- `docs/API.md` — `/api/v1/auth/*`
