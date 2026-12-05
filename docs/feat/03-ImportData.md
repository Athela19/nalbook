# Import Data (Excel/CSV)

Status: in-progress
Modul PRD: FR-03
Terakhir diperbarui: 2026-12-05

## Tujuan

Mengimpor data transaksi (Neraca, Laba Rugi, bukti potong, bukti pembayaran) melalui file Excel/CSV. Import adalah fitur inti, bukan tambahan.

## Ruang lingkup

**Termasuk:**
- Upload file staging → parsing baris → validasi → pratinjau → konfirmasi → posting atomik → arsip.
- Duplikat deteksi berdasarkan hash file dan kunci bisnis.
- Riwayat import.

**Tidak termasuk:**
- Import direkt ke jurnal tanpa staging/validasi.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Admin | Upload dan konfirmasi import |
| Konsultan | Upload dan validasi import |

## Alur pengguna

1. Upload file → file asli disimpan object storage → parsing staging.
2. Pratinjau hasil parsing → konfirmasi user.
3. Posting atomik → arsip file asli.

## Aturan bisnis

- File asli disimpan di object storage, direferensikan oleh import_jobs.
- Baris gagal tidak boleh diposting sebagian tanpa persetujuan (all-or-nothing per batch).
- Import tidak boleh menghasilkan jurnal yang tidak seimbang.

## Data dan relasi

Tabel: `import_jobs`, `import_rows`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/imports` | Unggah file |
| GET | `/api/v1/imports` | Riwayat import |
| GET | `/api/v1/imports/{id}` | Status dan ringkasan |
| GET | `/api/v1/imports/{id}/rows` | Baris hasil parsing |
| POST | `/api/v1/imports/{id}/confirm` | Konfirmasi dan posting |
| GET | `/api/v1/imports/{id}/file` | Unduh file asli |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Unggah Data | Form upload Excel/CSV |
| Tabel | Ringkasan Import | Status, jumlah baris valid/gagal |

## Kriteria selesai

- [ ] Import tidak boleh membuat jurnal yang tidak seimbang.
- [ ] Riwayat import dapat dilihat dan diunduh kembali.
- [ ] Baris gagal tidak boleh diposting sebagian.

## Catatan teknis

- `confirm` wajib idempotent dan gagal seluruhnya bila ada baris tidak valid.
- MVP memakai penyimpanan file lokal melalui `STORAGE_DIR`; abstraksi ini dapat diganti object storage tanpa mengubah tabel.
- Konfirmasi saat ini mengunci batch dan menandai baris valid sebagai `posted`. Posting ke jurnal ditunda sampai fitur 12 (Journal Posting) tersedia.
- Neraca Saldo divalidasi agar total debit sama dengan total kredit sebelum dapat dikonfirmasi.

## Referensi

- `docs/PRD.md` — §12 keputusan 2
- `docs/TRD.md` — section 9
- `docs/ERD.md` — 3.3 import_jobs
