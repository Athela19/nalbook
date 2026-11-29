# Role Management

Status: `review`
Modul PRD: Identity
Terakhir diperbarui: 2026-11-29

## Tujuan

Menyediakan pengelolaan peran dan izin akses langsung dari aplikasi. Model akses disederhanakan: satu pengguna memiliki satu peran, dan daftar izin disimpan pada tabel `roles` agar pencarian dan pengelolaan cukup memakai satu tabel.

## Ruang lingkup

**Termasuk:**

- Daftar peran beserta jumlah izin dan jumlah pengguna.
- Menambah peran baru dengan kode unik, nama, dan pilihan izin.
- Mengubah nama dan izin peran yang sudah ada.
- Menghapus peran yang belum dipakai pengguna.
- Katalog izin tetap di dalam kode (`lib/auth/permissions.ts`), bukan tabel terpisah.
- Audit log untuk pembuatan, perubahan, dan penghapusan peran.

**Tidak termasuk:**

- Penugasan peran ke pengguna (menyusul di fitur pengelolaan pengguna).
- Izin per klien atau per data scope.
- Multi-role per pengguna.
- Endpoint REST baru; halaman memakai Server Action.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Pemegang `role.manage` | Melihat, membuat, mengubah, dan menghapus peran |
| Staf internal lain | Tidak dapat membuka halaman peran |

Halaman dan setiap aksi memeriksa `role.manage` di server. Pengguna tanpa izin diarahkan ke dasbor.

## Alur pengguna

1. Pengguna membuka **Peran & Izin** di navigasi samping.
2. Sistem menampilkan daftar peran.
3. Pengguna memilih **Tambah peran**, mengisi kode, nama, dan mencentang izin.
4. Sistem memvalidasi input, menyimpan peran, dan mencatat audit log.
5. Pengguna memilih **Ubah** pada sebuah peran untuk mengubah nama dan izin.
6. Pengguna dapat menghapus peran yang belum dipakai pengguna.

## Aturan bisnis

- Mengacu pada `BR-012` di `docs/PRD.md`: setiap perubahan peran tercatat di audit log.
- Kode peran unik dan tidak dapat diubah setelah dibuat karena dipakai di dalam kode aplikasi.
- Kode peran hanya huruf kecil, angka, dan garis bawah, minimal 3 karakter.
- Setiap pengguna hanya memiliki satu peran melalui `users.role_id`.
- Peran yang masih dipakai pengguna tidak dapat dihapus.
- Peran `super_admin` tidak dapat dihapus dan selalu memegang seluruh izin yang dikenal sistem.
- Izin yang dikirim harus termasuk katalog izin yang dikenal; selain itu ditolak.
- Perubahan peran berlaku pada permintaan berikutnya karena akses dibaca ulang dari database.

## Data dan relasi

Tabel utama: `roles`, `users`.

| Tabel | Kolom | Keterangan |
| --- | --- | --- |
| `roles` | `id`, `code`, `name`, `permissions` | `UNIQUE(code)`; `permissions` bertipe `jsonb` berisi array kode izin |
| `users` | `role_id` | FK ke `roles(id)` dengan `ON DELETE RESTRICT` |

Tabel `permissions`, `role_permissions`, dan `user_roles` dihapus pada migrasi `0008_role_access.sql` setelah data dipindahkan:

- `roles.permissions` diisi dari `role_permissions` + `permissions`.
- `users.role_id` diisi dari `user_roles`; jika user punya beberapa peran, dipilih berdasarkan prioritas `super_admin`, `director_partner`, `tax_manager`, lalu kode peran.
- `roles.organization_id` dihapus karena aplikasi hanya memiliki satu organisasi; semua peran bersifat global.

Katalog izin ada di `lib/auth/permissions.ts` dan dipakai bersama oleh validasi, halaman admin, dan pengecekan akses. Index `roles_permissions_gin` tersedia untuk pencarian berdasarkan izin bila diperlukan.

## Endpoint

Tidak ada endpoint REST baru. Halaman admin memakai Server Action di `app/(internal)/pengaturan/peran/actions.ts`.

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Peran & Izin | Menuju `/pengaturan/peran` |
| Judul halaman | Peran & Izin | Daftar peran |
| Tombol | Tambah peran | Menuju form peran baru |
| Kolom tabel | Nama peran, Kode, Izin, Pengguna, Aksi | Ringkasan tiap peran |
| Tombol | Ubah | Menuju form perubahan peran |
| Judul form | Tambah peran / Ubah peran | Form kode, nama, dan izin |
| Tombol | Simpan peran / Simpan perubahan | Menyimpan data |
| Tombol | Hapus peran | Menghapus peran setelah konfirmasi |
| Tombol | Batal | Kembali ke daftar peran |
| Empty state | Belum ada peran. Tambahkan peran pertama. | Saat daftar kosong |
| Pesan | Peran berhasil dibuat/diperbarui/dihapus. | Toast sukses |
| Pesan | Peran masih dipakai oleh N pengguna. Pindahkan pengguna ke peran lain terlebih dahulu. | Toast error saat hapus |

## Status dan transisi

| Status | Label UI | Transisi berikutnya |
| --- | --- | --- |
| Daftar | Peran & Izin | Ke form tambah atau ubah |
| Tambah | Tambah peran | Kembali ke daftar setelah tersimpan |
| Ubah | Ubah peran | Kembali ke daftar setelah tersimpan atau dihapus |

## Kriteria selesai

- [x] Peran dan izin hanya memakai tabel `roles` serta `users.role_id`.
- [x] Daftar peran menampilkan jumlah izin dan pengguna.
- [x] Peran dapat ditambah, diubah, dan dihapus.
- [x] Kode peran unik dan tidak dapat diubah.
- [x] Peran yang dipakai tidak dapat dihapus.
- [x] Super Admin tidak dapat dihapus dan selalu memegang seluruh izin.
- [x] Setiap perubahan peran dicatat di audit log.
- [x] Halaman dilindungi izin `role.manage` di server.
- [x] Lint dan build lolos.

## Catatan teknis

- Migrasi ada di `db/migrations/0008_role_access.sql`.
- Service `listRoles`, `getRole`, `createRole`, `updateRole`, dan `deleteRole` berada di `lib/auth/roles.ts`.
- `loadAccess` di `lib/auth/session.ts` membaca `users.role_id` dan `roles.permissions` dengan satu JOIN.
- Validasi input memakai `lib/validators/role.ts`.
- Audit log memakai aksi `role_created`, `role_updated`, dan `role_deleted`.

## Referensi

- `docs/PRD.md` — bagian 2 User roles & permissions
- `docs/ERD.md` — 3.1 Identitas dan akses
- `docs/feat/Authentication.md` — pembacaan akses saat login dan refresh
