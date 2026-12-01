# Import Excel/CSV

Status: draft
Modul PRD: FR-03 (keputusan terkunci §12)
Terakhir diperbarui: 2026-12-01

## Tujuan

Memungkinkan staf mengimpor transaksi akuntansi dan data pendukung dari Excel/CSV secara aman: data divalidasi lebih dulu di staging, tidak langsung masuk ke jurnal, dan setiap import memiliki riwayat.

## Ruang lingkup

**Termasuk:**

- Unggah berkas `.xlsx` dan `.csv` dengan template kolom tetap.
- Staging baris import sebelum diposting.
- Validasi per baris: format tanggal, nominal, akun, dan pasangan debit/kredit.
- Pratinjau hasil validasi sebelum diposting.
- Riwayat import: siapa, kapan, berkas apa, berapa baris berhasil/gagal.
- Pembatalan import yang belum diposting.

**Tidak termasuk:**

- Import data klien massal.
- Sinkronisasi otomatis dari aplikasi akuntansi lain.
- Mapping kolom bebas (template bersifat tetap pada fase ini).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Accounting Staff | Unggah, validasi, dan posting import |
| Tax Manager | Semua aksi termasuk pembatalan |
| Auditor | Melihat riwayat import |

## Alur pengguna

1. Staf membuka **Pembukuan → Import**.
2. Staf mengunduh template dan mengisi data.
3. Staf mengunggah berkas; sistem menyimpan baris ke staging.
4. Sistem menampilkan ringkasan validasi dan daftar baris bermasalah.
5. Staf memperbaiki lalu mengulang validasi, atau membatalkan.
6. Setelah bersih, staf menekan **Posting**; jurnal dibuat secara atomik.

## Aturan bisnis

- Nominal wajib desimal, bukan float (`BR-004`).
- Setiap baris harus memiliki perusahaan dan periode (`BR-004`).
- Total debit harus sama dengan total kredit per batch (`BR-005`).
- Periode tertutup menolak import (`BR-014`).
- Import yang sudah diposting tidak dapat dihapus; koreksi melalui reversal.
- Riwayat import dan hasil validasi tersimpan (`BR-012`).

## Data dan relasi

Tabel utama: `journal_entries`, `journal_lines`, `journal_sources`, `audit_logs`.

Staging memakai tabel `journal_import_batches` dan `journal_import_rows` (dibuat saat fitur diimplementasikan, dengan persetujuan pemilik produk).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `batch_id` | uuid | Identitas import |
| `file_name` | text | Nama berkas asli |
| `status` | text | `uploaded`, `validated`, `posted`, `failed`, `cancelled` |
| `row_number` | int | Nomor baris pada berkas |
| `raw_data` | jsonb | Isi baris asli |
| `errors` | jsonb | Daftar kesalahan validasi |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/companies/{id}/imports` | Riwayat import |
| POST | `/companies/{id}/imports` | Unggah berkas |
| POST | `/imports/{id}/validate` | Validasi berkas |
| POST | `/imports/{id}/post` | Posting hasil validasi |
| POST | `/imports/{id}/cancel` | Batalkan import |
| GET | `/imports/{id}` | Detail dan hasil validasi |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Unduh template | Format kolom resmi |
| Dropzone | Tarik berkas ke sini atau pilih berkas | Maksimal 5 MB |
| Tabel | Baris · Akun · Debit · Kredit · Status | Pratinjau validasi |
| Badge | Valid · Bermasalah | Status baris |
| Tombol | Posting | Aktif hanya bila seluruh baris valid |
| Empty state | Belum ada riwayat import. | Daftar import |

## Status dan transisi

| Status | Label UI | Transisi berikutnya |
| --- | --- | --- |
| `uploaded` | Diunggah | `validated`, `failed` |
| `validated` | Tervalidasi | `posted`, `cancelled` |
| `posted` | Terposting | — |
| `failed` | Gagal validasi | `validated` setelah diperbaiki |
| `cancelled` | Dibatalkan | — |

## Kriteria selesai

- [ ] Berkas `.xlsx` dan `.csv` dapat diunggah ke staging.
- [ ] Baris bermasalah ditampilkan dengan nomor baris dan alasan.
- [ ] Posting hanya berjalan bila debit = kredit dan periode terbuka.
- [ ] Posting bersifat atomik: gagal sebagian berarti tidak ada jurnal tersimpan.
- [ ] Riwayat import menampilkan aktor dan waktu.

## Catatan teknis

- Batasi ukuran berkas dan jumlah baris per import.
- Parsing CSV/XLSX dilakukan di server; jangan percaya tipe berkas dari klien.
- Simpan berkas asli di object storage dan tautkan pada batch.

## Referensi

- `docs/PRD.md` — §12 Keputusan terkunci, FR-03, BR-004, BR-005, BR-014
- `docs/ERD.md` — Accounting domain
- `docs/API.md` — 7.4 Pembukuan
