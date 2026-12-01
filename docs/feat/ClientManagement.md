# Client Management

Status: review
Modul PRD: FR-01
Terakhir diperbarui: 2026-12-01

## Tujuan

Mengelola identitas klien, perusahaan, cabang, dan penugasan konsultan sebagai fondasi seluruh pekerjaan akuntansi dan perpajakan.

## Ruang lingkup

**Termasuk:**

- CRUD klien individu dan badan usaha.
- Identitas pajak: NPWP, NIK, status PKP.
- Alamat dan kontak.
- Banyak perusahaan per klien.
- Penugasan konsultan dan scope akses.
- Riwayat perubahan data.

**Tidak termasuk:**

- Membuat jurnal atau transaksi pajak.
- Cabang per perusahaan (tabel `branches` belum ada; dikerjakan pada fase lanjutan).
- Portal klien (lihat `ClientPortal.md`).
- Import data klien massal (fase lanjutan).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Super Admin | Semua aksi |
| Tax Manager | Buat, ubah, arsip, tugaskan |
| Tax Consultant | Lihat dan ubah klien yang ditugaskan |
| Reviewer / Auditor | Lihat sesuai scope |

## Alur pengguna

1. Staf membuka menu **Klien**; halaman basis data menampilkan strip KPI, pencarian, filter, tabel, dan paginasi.
2. Staf mempersempit daftar lewat pencarian, filter **Jenis**/**Status**, klik KPI, atau header kolom untuk mengurutkan.
3. Staf menekan **Tambah klien**; form muncul di dialog tanpa berpindah halaman.
4. Staf memilih jenis klien: **Individu** atau **Badan usaha**, lalu mengisi identitas, NPWP/NIK, alamat, dan kontak.
5. Staf membuka detail dengan mengklik baris atau aksi **Lihat**; dialog menampilkan identitas, perusahaan, dan penugasan konsultan.
6. Staf menambahkan perusahaan dan mengatur status PKP dari dialog detail.
7. Staf menugaskan konsultan dari dialog detail.
8. Status klien menjadi **Aktif** dan siap menerima engagement.

## Aturan bisnis

- Satu klien dapat memiliki banyak perusahaan (`BR-002`).
- Setiap perusahaan memiliki konfigurasi akuntansi dan pajak sendiri (`BR-003`).
- Kode klien unik dalam organisasi (`BR-001`).
- Klien individu memakai NIK; klien badan memakai NPWP. Keduanya dapat disimpan bila relevan.
- Penghapusan dilakukan dengan arsip, bukan hapus permanen.
- User hanya dapat melihat klien yang ditugaskan (`BR-013`).
- Perubahan data penting dicatat di audit log (`BR-012`).

## Data dan relasi

Tabel: `clients`, `companies`, `client_assignments`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `client_code` | text | Unik per organisasi |
| `client_type` | enum | `individual`, `corporate` |
| `npwp` | text | Wajib untuk badan usaha |
| `nik` | text | Untuk individu |
| `pkp_status` | text | Status PKP perusahaan |
| `access_scope` | jsonb | Batas perusahaan/cabang |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/clients` | Daftar klien |
| POST | `/clients` | Buat klien |
| GET | `/clients/{id}` | Detail klien |
| PATCH | `/clients/{id}` | Ubah klien |
| POST | `/clients/{id}/archive` | Arsipkan klien |
| GET | `/clients/{id}/companies` | Daftar perusahaan |
| POST | `/companies` | Buat perusahaan |
| PATCH | `/companies/{id}` | Ubah perusahaan |
| GET | `/companies/{id}` | Detail perusahaan |
| POST | `/companies/{id}/archive` | Arsipkan perusahaan |
| GET | `/clients/{id}/assignments` | Daftar penugasan |
| POST | `/clients/{id}/assignments` | Tugaskan konsultan |
| DELETE | `/clients/{id}/assignments/{assignmentId}` | Cabut penugasan |

## Komponen UI

Mengikuti standar halaman berbasis data di `docs/DESIGN.md`.

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Header halaman | Klien, Tambah klien | Judul dan aksi utama dalam satu baris `space-between` |
| Strip KPI | Total klien, Klien aktif, Klien diarsipkan, Belum ditugaskan | Dapat diklik untuk memfilter |
| Toolbar | Cari klien, Jenis, Status, Reset filter, Rapat/Lega | Pencarian dengan shortcut `/`, filter popover, pengaturan kolom |
| Tabel | Kode klien, Nama klien, Jenis, NPWP, Konsultan, Status | Header sticky, kolom kode sticky kiri, aksi sticky kanan |
| Paginasi | `1–25 dari N`, Baris | Ukuran halaman 25/50/100 |
| Dialog | Tambah klien / Ubah data klien | Form di atas daftar, tanpa halaman terpisah |
| Dialog | Detail klien | Bagian Identitas, Perusahaan, dan Penugasan konsultan |
| Dialog | Arsipkan klien | Alasan pengarsipan wajib diisi |
| Status | Aktif / Diarsipkan | Titik status + teks, tanpa pil |

Semua bagian halaman memakai kit bersama di `components/data/` (`DataPageHeader`, `KpiStrip`, `DataToolbar`, `DataTable`, `DataPagination`, `FilterPopover`, `ColumnSettings`, `DensityToggle`, `EmptyState`, `StatusDot`, `RowActions`) dan primitif di `components/ui/` (`SearchField`, `IconButton`, `CopyButton`, `Checkbox`, `Textarea`). File `client-*.tsx` hanya berisi definisi kolom, pemetaan label, dan penyusunan data.


## Kriteria selesai

- [x] Klien individu dan badan dapat dibuat.
- [x] Satu klien dapat memiliki beberapa perusahaan.
- [x] NPWP/NIK tervalidasi formatnya.
- [x] Konsultan dapat ditugaskan dengan scope yang jelas.
- [x] Daftar klien hanya menampilkan data sesuai akses.
- [x] Perubahan tercatat di audit log.

## Catatan teknis

- Validasi NPWP 15 digit dan NIK 16 digit; format tampilan dipisah dari nilai simpan.
- `assigned_consultant_id` bersifat informatif; otorisasi tetap memakai `client_assignments`.
- Gunakan soft delete melalui `status = archived`.
- Filter, pencarian, sorting, halaman, kepadatan, dan kolom tersembunyi disimpan di URL search params.
- `GET /clients` menerima `status=all` dan `assigned=none`, serta mengembalikan `meta.summary` untuk strip KPI.
- Daftar memakai halaman 25 baris secara default; kolom non-esensial disembunyikan pada layar sempit.
- Semua feedback aksi (error, sukses, informasi) tampil sebagai toast; tidak ada pesan inline di form atau tabel.
- Aksi utama memakai warna primary, bukan hitam.
- Izin `client.assign` dan `client.scope.all` diberikan ke peran terkait melalui migrasi `0012_client_permissions.sql`.
- Endpoint daftar perusahaan (`GET /companies`) wajib menyertakan parameter `client_id`.

## Referensi

- `docs/PRD.md` — FR-01, BR-001, BR-002, BR-003, BR-013
- `docs/DESIGN.md` — standar halaman berbasis data
- `docs/ERD.md` — 3.2 Klien dan engagement
- `docs/API.md` — 7.2 Klien dan perusahaan
