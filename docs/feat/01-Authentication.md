# Authentication & User Management

Status: draft
Modul PRD: FR-01 (Identity)
Terakhir diperbarui: 2026-12-01

## Tujuan

Menyediakan autentikasi user (Admin, Konsultan, Reviewer) dengan sesi cookie, OTP reset kata sandi, dan role RBAC. User internal hanya mengakses data kantor; portal klien terpisah (tidak diimplementasikan di MVP).

## Ruang lingkup

**Termasuk:**
- Login / logout.
- Reset kata sandi (OTP 6 digit ke email).
- Manajemen sesi (cookie HttpOnly, Secure, SameSite=Lax).
- Role assignment dan pemisahan tugas (maker ≠ checker untuk approval).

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

1. **Login** — POST `/api/v1/auth/login` → get access_token + refresh_token.
2. **Refresh** — POST `/api/v1/auth/refresh`.
3. **Role** — GET `/api/v1/roles`, PUT `/api/v1/roles/{id}/permissions`.
4. **Reset OTP** — POST `/api/v1/auth/password/forgot`, POST `/api/v1/auth/password/reset`.

## Aturan bisnis

- Setiap user memiliki satu role (`users.role_id`).
- Sesi dapat dicabut; perubahan role berlaku pada permintaan berikutnya.
- MFA wajib untuk role dengan akses approval dan administrasi.
- Kredensial tidak disimpan teks; menggunakan secret manager.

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

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Autentikasi | Login, Logout, Lupa Kata Sandi |
| Dialog | Kirim OTP | Form email |
| Alert | Toast | Error/Success |

## Kriteria selesai

- [ ] Login & logout berfungsi.
- [ ] OTP 6 digit, 10 menit, max 5 percobaan.
- [ ] Sesi otomatis di-refresh.
- [ ] Perubahan role berlaku pada permintaan berikutnya.

## Catatan teknis

- Simpan request_id di log setiap login.
- Idempotency key untuk POST login dan logout.

## Referensi

- `docs/PRD.md` — FR-01, §2.1
- `docs/TRD.md` — Auth section
- `docs/API.md` — `/api/v1/auth/*`
