# User Management

Status: draft
Modul PRD: FR-12
Terakhir diperbarui: 2026-12-01

## Tujuan

Mengelola akun staf internal kantor konsultan: membuat akun, menetapkan satu peran, menonaktifkan akun, dan mereset kata sandi. Fitur ini melengkapi RBAC yang sudah berjalan di `Authentication` dan `RoleManagement`.

## Ruang lingkup

**Termasuk:**

- Daftar pengguna internal organisasi dengan pencarian dan filter peran/status.
- Membuat akun staf (nama, email, peran, kata sandi awal).
- Mengubah nama, email, dan peran pengguna.
- Menonaktifkan dan mengaktifkan kembali akun.
- Reset kata sandi oleh admin dengan kewajiban ganti kata sandi saat masuk.
- Riwayat aktivitas pengguna (login history) pada halaman detail.

**Tidak termasuk:**

- Pengelolaan peran dan izin (lihat `RoleManagement.md`).
- Akun portal klien (lihat `ClientPortal.md`).
- MFA dan kebijakan kata sandi lanjutan (fase keamanan).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Super Admin | Semua aksi |
| Tax Manager | Melihat daftar pengguna, menugaskan konsultan ke klien |
| Pengguna lain | Hanya melihat profil sendiri |

## Alur pengguna

1. Admin membuka **Pengaturan → Pengguna**.
2. Admin memilih **Tambah pengguna**, mengisi nama, email, peran, dan kata sandi awal.
3. Sistem mengirim email undangan (bila konfigurasi email aktif) dan menandai `must_change_password`.
4. Admin dapat menonaktifkan akun; seluruh sesi aktif dicabut.
5. Admin memilih **Reset kata sandi** untuk menerbitkan kata sandi sementara baru.

## Aturan bisnis

- Email unik dalam organisasi (`BR-001` pola keunikan identitas).
- Setiap pengguna memiliki tepat satu peran.
- Akun nonaktif tidak dapat masuk dan seluruh sesinya dicabut.
- Perubahan peran dan status dicatat di audit log (`BR-012`).
- Menghapus pengguna tidak dilakukan; gunakan status `inactive` agar riwayat audit tetap utuh.

## Data dan relasi

Tabel utama: `users`, `roles`, `sessions`, `audit_logs`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `name` | text | Nama lengkap |
| `email` | text | Unik per organisasi |
| `role_id` | uuid | Satu peran per pengguna |
| `status` | text | `active` / `inactive` |
| `must_change_password` | boolean | Wajib ganti saat masuk berikutnya |
| `last_login_at` | timestamptz | Waktu masuk terakhir |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/users` | Daftar pengguna |
| POST | `/users` | Buat pengguna |
| GET | `/users/{id}` | Detail pengguna |
| PATCH | `/users/{id}` | Ubah pengguna |
| POST | `/users/{id}/deactivate` | Nonaktifkan akun |
| POST | `/users/{id}/activate` | Aktifkan akun |
| POST | `/users/{id}/reset-password` | Reset kata sandi oleh admin |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Tambah pengguna | Aksi utama |
| Kolom tabel | Nama · Email · Peran · Status · Masuk terakhir | Daftar pengguna |
| Badge | Aktif / Nonaktif | Status akun |
| Dialog | Nonaktifkan pengguna? | Konfirmasi dengan alasan |
| Field | Kata sandi awal | Minimal 8 karakter |

## Status dan transisi

| Status | Label UI | Transisi berikutnya |
| --- | --- | --- |
| `active` | Aktif | `inactive` |
| `inactive` | Nonaktif | `active` |

## Kriteria selesai

- [ ] Admin dapat membuat pengguna dengan satu peran.
- [ ] Email duplikat ditolak dengan pesan jelas.
- [ ] Akun nonaktif tidak dapat masuk.
- [ ] Reset kata sandi mencabut sesi lama.
- [ ] Semua perubahan tercatat di audit log.

## Catatan teknis

- Gunakan `argon2` yang sudah dipakai modul autentikasi.
- Jangan tampilkan hash kata sandi pada respons API.
- Pencabutan sesi memakai `revokeUserSessions`.

## Referensi

- `docs/PRD.md` — FR-12, §2 User roles & permissions
- `docs/ERD.md` — Identity & organization
- `docs/API.md` — 7.1 Autentikasi dan pengguna
