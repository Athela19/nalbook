# Fiscal Financial Reports (Neraca & Laba Rugi)

Status: draft
Modul PRD: FR-04
Terakhir diperbarui: 2026-12-01

## Tujuan

Menyusun Laporan Keuangan Fiskal (Neraca dan Laporan Laba Rugi) sebagai dasar perhitungan pajak terutang dan lampiran SPT Tahunan OP dan BADAN.

## Ruang lingkup

**Termasuk:**
- Input manual Neraca dan Laba Rugi (bagian komersial) via formulir atau impor Excel/CSV.
- Koreksi fiskal positif dan negatif.
- Penghitungan penghasilan kena pajak.
- Relasi ke dokumen pendukung.
- Simpan sebagai dasar perhitungan pajak dan lampiran SPT Tahunan.

**Tidak termasuk:**
- Laporan keuangan komersial lengkap (bukan tujuan sistem ini).
- Neraca saldo per periode akuntansi (bukan tujuan sistem ini).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Konsultan | Input Neraca & Laba Rugi, koreksi fiskal |
| Supervisor | Review dan approve |

## Alur pengguna

1. Pilih client dan tahun pajak.
2. Input Neraca dan Laba Rugi (angka komersial) — manual atau impor.
3. Input koreksi fiskal positif/negatif.
4. Sistem menghitung penghasilan kena pajak.
5. Simpan laporan fiskal sebagai dasar perhitungan pajak.
6. Simpan sebagai lampiran SPT Tahunan.

## Aturan bisnis

- Setiap laporan fiskal harus melalui validasi dan review (`BR-010`).
- Setiap koreksi fiskal terkait akun, transaksi, periode, alasan, dan referensi ketentuan perpajakan.
- Nominal memakai `NUMERIC`, tidak `FLOAT`.
- Hasil perhitungan pajak menyimpan versi aturan yang digunakan.

## Data dan relasi

Tabel: `financial_reports`, `fiscal_adjustments`, `fiscal_adjustment_sources`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/reports/fiscal` | Buat Neraca & Laba Rugi |
| GET | `/api/v1/reports/fiscal/{id}` | Detail |
| PATCH | `/api/v1/reports/fiscal/{id}` | Ubah draf |
| POST | `/api/v1/reports/fiscal/{id}/adjustments` | Tambah koreksi fiskal |
| POST | `/api/v1/reports/fiscal/{id}/calculate` | Hitung penghasilan kena pajak |
| POST | `/api/v1/reports/fiscal/{id}/approve` | Setujui |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Laporan Keuangan | Navigasi utama |
| Tab | Neraca · Laba Rugi | Halaman laporan |
| Form | Input Neraca | Terima angka komersial |
| Form | Input Laba Rugi | Terima angka komersial |
| Form | Koreksi Fiskal | Positif dan negatif |

## Kriteria selesai

- [ ] Laporan fiskal dapat disusun dari input manual atau impor.
- [ ] Validasi menolak laporan dengan data tidak lengkap.
- [ ] Koreksi fiskal dapat ditelusuri ke akun dan dokumen sumber.

## Catatan teknis

- Setiap laporan fiskal menyimpan versi aturan perpajakan yang berlaku.
- Nominal ditulis sebagai desimal, tidak pemisah ribuan.

## Referensi

- `docs/PRD.md` — FR-04, BR-010, BR-011
- `docs/ERD.md` — 3.4 (fiscal_adjustments)
