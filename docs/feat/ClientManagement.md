# Client Management

Status: draft
Modul PRD: FR-01
Terakhir diperbarui: 2026-11-27

## Tujuan

Mengelola identitas klien, perusahaan, cabang, dan penugasan konsultan sebagai fondasi seluruh pekerjaan akuntansi dan perpajakan.

## Ruang lingkup

**Termasuk:**

- CRUD klien individu dan badan usaha.
- Identitas pajak: NPWP, NIK, status PKP.
- Alamat dan kontak.
- Banyak perusahaan per klien.
- Cabang per perusahaan.
- Penugasan konsultan dan scope akses.
- Riwayat perubahan data.

**Tidak termasuk:**

- Membuat jurnal atau transaksi pajak.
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

1. Staf membuka **Klien → Tambah klien**.
2. Staf memilih jenis klien: **Individu** atau **Badan usaha**.
3. Staf mengisi identitas, NPWP/NIK, alamat, dan kontak.
4. Staf menambahkan perusahaan.
5. Staf mengatur profil pajak perusahaan.
6. Staf menugaskan konsultan.
7. Status klien menjadi **Aktif** dan siap menerima engagement.

## Aturan bisnis

- Satu klien dapat memiliki banyak perusahaan (`BR-002`).
- Setiap perusahaan memiliki konfigurasi akuntansi dan pajak sendiri (`BR-003`).
- Kode klien unik dalam organisasi (`BR-001`).
- Klien individu memakai NIK; klien badan memakai NPWP. Keduanya dapat disimpan bila relevan.
- Penghapusan dilakukan dengan arsip, bukan hapus permanen.
- User hanya dapat melihat klien yang ditugaskan (`BR-013`).
- Perubahan data penting dicatat di audit log (`BR-012`).

## Data dan relasi

Tabel: `clients`, `companies`, `branches`, `client_assignments`.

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
| GET | `/companies/{id}/branches` | Daftar cabang |
| POST | `/companies/{id}/branches` | Buat cabang |
| GET | `/clients/{id}/assignments` | Daftar penugasan |
| POST | `/clients/{id}/assignments` | Tugaskan konsultan |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Tambah klien | Aksi utama |
| Tab | Identitas · Perusahaan · Penugasan · Riwayat | Halaman detail |
| Field | Jenis klien | Individu / Badan usaha |
| Field | NPWP / NIK | Sesuai jenis klien |
| Badge | Aktif / Diarsipkan | Status klien |
| Dialog | Arsipkan klien? | Konfirmasi dengan alasan |

## Kriteria selesai

- [ ] Klien individu dan badan dapat dibuat.
- [ ] Satu klien dapat memiliki beberapa perusahaan.
- [ ] NPWP/NIK tervalidasi formatnya.
- [ ] Konsultan dapat ditugaskan dengan scope yang jelas.
- [ ] Daftar klien hanya menampilkan data sesuai akses.
- [ ] Perubahan tercatat di audit log.

## Catatan teknis

- Validasi NPWP 15 digit dan NIK 16 digit; format tampilan dipisah dari nilai simpan.
- `assigned_consultant_id` bersifat informatif; otorisasi tetap memakai `client_assignments`.
- Gunakan soft delete melalui `status = archived`.

## Referensi

- `docs/PRD.md` — FR-01, BR-001, BR-002, BR-003, BR-013
- `docs/ERD.md` — 3.2 Klien dan engagement
- `docs/API.md` — 7.2 Klien dan perusahaan
