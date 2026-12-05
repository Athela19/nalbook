# Authentication & User Management

Status: in-progress
Modul PRD: FR-01 (Identity)
Terakhir diperbarui: 2026-12-05

## Tujuan

Menyediakan autentikasi user (Admin, Konsultan, Reviewer) dengan sesi cookie, OTP reset kata sandi, dan role RBAC. User internal hanya mengakses data kantor; portal klien terpisah (tidak diimplementasikan di MVP).

## Ruang lingkup

**Termasuk:**
- Login / logout.
- Reset kata sandi (OTP 6 digit ke email).
- Manajemen sesi (cookie HttpOnly, Secure, SameSite=Lax).
- Role assignment dan pemisahan tugas (maker ≠ checker untuk approval).
- Multi-factor authentication (MFA) TOTP wajib untuk role approval/administrasi.
- Idempotency key pada operasi login & logout.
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

1. **Login** — POST `/api/v1/auth/login` → get access_token + refresh_token.
2. **Refresh** — POST `/api/v1/auth/refresh`.
3. **Role** — GET `/api/v1/roles`, PUT `/api/v1/roles/{id}/permissions`.
4. **Reset OTP** — POST `/api/v1/auth/password/forgot`, POST `/api/v1/auth/password/reset`.
5. **Manajemen pengguna** — halaman `/pengaturan/pengguna` memakai Server Action (bukan endpoint REST) untuk tambah, ubah, assign peran, dan aktivasi/nonaktivasi.

## Aturan bisnis

- Setiap user memiliki satu role (`users.role_id`).
- Sesi dapat dicabut; perubahan role berlaku pada permintaan berikutnya.
- MFA wajib untuk role dengan akses approval dan administrasi (`tax.approve`, `report.approve`, `user.manage`, `role.manage`).
- Kredensial tidak disimpan teks; hash argon2id dan secret manager.
- Login & logout memerlukan `Idempotency-Key` agar request ganda tidak membuat duplikat sesi.
- Aksi approval wajib memisahkan maker dan checker (pengguna yang menyusun tidak boleh menyetujui transaksi yang sama).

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
| Menu | Pengguna | Daftar, tambah, ubah, assign peran, aktivasi/nonaktivasi |
| Dialog | Kirim OTP | Form email |
| Alert | Toast | Error/Success |

## Kriteria selesai

- [x] Login & logout berfungsi.
- [x] OTP 6 digit, 10 menit, max 5 percobaan.
- [x] Sesi otomatis di-refresh.
- [x] Perubahan role berlaku pada permintaan berikutnya.
- [ ] MFA TOTP: pustaka TOTP, kolom MFA, dan tantangan login/refresh tersedia. Endpoint verifikasi tantangan, setup/enable/disable, dan UI belum ada.
- [ ] Idempotency key: kolom `sessions.idempotency_key_hash` dan `idempotency_payload_hash` serta parameter `createSession` tersedia. Header `Idempotency-Key` belum divalidasi/dipakai di route login/logout.
- [ ] Maker-checker: helper `assertSeparatedApproval` tersedia. Belum dipakai di alur approval karena modul approval belum ada.
- [x] Manajemen pengguna: daftar, tambah, ubah, assign peran, dan aktivasi/nonaktivasi tersedia di `/pengaturan/pengguna`.

## Catatan teknis

- Simpan request_id di log setiap login.
- Login/refresh mengembalikan `mfaRequired: true` dan cookie tantangan bila pengguna wajib MFA. Tantangan belum dapat diselesaikan karena endpoint verifikasi OTP belum tersedia.
- Kolom idempotency pada `sessions` dan parameter `createSession` sudah disiapkan, tetapi belum dihubungkan ke header permintaan.
- Helper `assertSeparatedApproval` disediakan untuk modul approval berikutnya.

## Referensi

- `docs/PRD.md` — FR-01, §2.1
- `docs/TRD.md` — Auth section
- `docs/API.md` — `/api/v1/auth/*`
