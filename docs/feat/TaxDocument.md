# Tax Document

Status: draft
Modul PRD: FR-08
Terakhir diperbarui: 2026-11-27

## Tujuan

Menyimpan, mengategorikan, mencari, dan mengendalikan akses dokumen perpajakan serta menghubungkannya ke transaksi dan periode pajak.

## Ruang lingkup

**Termasuk:**

- Faktur pajak, bukti potong, bukti pembayaran, invoice, bukti transfer, SPT, dan dokumen pendukung.
- Surat dari DJP dan dokumen pemeriksaan.
- Unggah file, versi, metadata, dan pencarian.
- Kategorisasi dan relasi ke entitas.
- Kontrol akses internal dan klien.
- Unduhan dengan URL bertanda tangan.

**Tidak termasuk:**

- Pengeditan isi dokumen.
- Tanda tangan elektronik.
- OCR otomatis pada MVP.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Staf internal | Unggah dan lihat sesuai scope |
| Tax Consultant | Kelola dokumen klien yang ditugaskan |
| Tax Manager | Atur visibilitas klien |
| Auditor | Lihat dan unduh |
| Klien portal | Lihat dan unggah dokumen yang diizinkan |

## Alur pengguna

1. Staf membuka **Dokumen → Unggah**.
2. Staf memilih file dan kategori.
3. Staf mengisi metadata dan menghubungkan ke perusahaan/periode.
4. Sistem menyimpan file dan mencatat versi.
5. Sistem memindai file dan menandai jika gagal.
6. Dokumen dapat dicari dan diunduh sesuai akses.

## Aturan bisnis

- File disimpan di object storage privat, bukan di filesystem aplikasi.
- Setiap versi baru menyimpan file lama; tidak menimpa.
- Dokumen wajib memiliki `company_id` dan kategori.
- Dokumen dengan `visibility = client` dapat diakses portal klien.
- Unduhan memakai URL bertanda tangan berumur pendek.
- File yang gagal dipindai tidak dapat diunduh.
- Akses dan unduhan dicatat di audit log (`BR-012`).
- Dokumen yang terhubung ke SPT submitted bersifat immutable.

## Data dan relasi

Tabel: `tax_documents`, `document_relations`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `document_type` | text | Kategori dokumen |
| `storage_key` | text | Lokasi di object storage |
| `checksum` | text | Deteksi duplikat dan perubahan |
| `version` | integer | Versi dokumen |
| `visibility` | enum | `internal`, `client` |
| `entity_type`, `entity_id` | text, uuid | Relasi ke entitas |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/documents` | Daftar dan unggah |
| GET | `/documents/{id}` | Metadata |
| GET | `/documents/{id}/download` | URL unduhan |
| POST | `/documents/{id}/versions` | Unggah versi baru |
| PATCH | `/documents/{id}` | Ubah metadata |
| POST | `/documents/{id}/relations` | Hubungkan entitas |
| DELETE | `/documents/{id}/relations/{relationId}` | Lepas relasi |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Dokumen | Navigasi utama |
| Tombol | Unggah dokumen | Aksi utama |
| Field | Kategori dokumen | Dropdown |
| Field | Dapat dilihat klien | Sakelar visibilitas |
| Tab | Metadata · Versi · Relasi · Riwayat | Detail dokumen |
| Badge | Internal / Klien | Visibilitas |
| Pesan | File berhasil diunggah. | Notifikasi sukses |

## Kriteria selesai

- [ ] Dokumen dapat diunggah dengan kategori dan metadata.
- [ ] Versi baru tidak menimpa versi lama.
- [ ] Dokumen dapat dihubungkan ke transaksi/periode.
- [ ] Pencarian berdasarkan nama, kategori, dan perusahaan berfungsi.
- [ ] Klien hanya dapat mengakses dokumen berlabel klien.
- [ ] Unduhan memakai URL bertanda tangan.
- [ ] Semua akses tercatat di audit log.

## Catatan teknis

- Batas ukuran dan tipe file divalidasi di server.
- Gunakan checksum untuk mendeteksi duplikat.
- Proses pemindaian file berjalan asinkron lewat outbox/worker.
- Jangan menyimpan nama file asli sebagai path; gunakan `storage_key` acak.

## Referensi

- `docs/PRD.md` — FR-08, BR-012
- `docs/ERD.md` — 3.7
- `docs/API.md` — 7.12
