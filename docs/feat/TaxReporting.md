# Tax Reporting

Status: draft
Modul PRD: FR-09
Terakhir diperbarui: 2026-11-27

## Tujuan

Menyusun, meninjau, menyetujui, dan memantau pelaporan pajak dengan status dan bukti yang jelas, termasuk membedakan pengiriman dan penerimaan.

## Ruang lingkup

**Termasuk:**

- SPT Masa PPh dan PPN.
- SPT Tahunan Badan dan Orang Pribadi.
- Rekapitulasi PPh dan PPN.
- Rekonsiliasi fiskal sebagai lampiran.
- Tax Position Report dan Tax Payment Report.
- Alur status dan versi SPT.
- Bukti pengiriman dan penerimaan.

**Tidak termasuk:**

- Koneksi langsung ke DJP (lihat `CoretaxIntegration.md`).
- Perhitungan pajak (lihat `TaxEngine.md`).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Tax Consultant | Susun SPT |
| Reviewer | Tinjau dan kembalikan |
| Tax Manager / Partner | Setujui |
| Admin pelaporan | Kirim melalui kanal resmi |
| Auditor | Lihat dan unduh |

## Alur pengguna

1. Konsultan memilih perusahaan, jenis SPT, dan masa/tahun pajak.
2. Sistem mengumpulkan transaksi dan hasil kalkulasi.
3. Sistem memvalidasi kelengkapan data.
4. Konsultan menyusun SPT dan mengirim ke tinjauan.
5. Reviewer menyetujui atau meminta revisi.
6. Manager memberi persetujuan akhir.
7. Admin mengirim melalui kanal resmi.
8. Sistem menyimpan referensi dan bukti penerimaan.
9. Status menjadi **Diterima** atau **Ditolak**.

## Aturan bisnis

- Setiap laporan melalui validasi dan review (`BR-010`).
- Hasil pelaporan memiliki bukti atau referensi pengiriman (`BR-011`).
- `submitted` tidak sama dengan `accepted`.
- Satu SPT per kombinasi perusahaan, periode, jenis, dan versi.
- SPT yang sudah dikirim tidak dapat diubah; revisi membuat versi baru.
- Penyusun tidak boleh menyetujui pekerjaannya sendiri bila pemisahan tugas aktif.
- Status dan transisi dicatat di audit log.

## Data dan relasi

Tabel: `tax_returns`, `tax_return_details`, `tax_return_versions`, `tax_submissions`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `return_type` | text | Jenis SPT |
| `version` | integer | Versi SPT |
| `status` | text | Status pelaporan |
| `field_code` | text | Kode field SPT |
| `snapshot` | jsonb | Isi SPT per versi |
| `external_reference` | text | Nomor referensi DJP/PJAP |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/tax/returns` | Daftar dan buat SPT |
| GET/PATCH | `/tax/returns/{id}` | Detail dan ubah draf |
| POST | `/tax/returns/{id}/review` | Kirim ke tinjauan |
| POST | `/tax/returns/{id}/approve` | Setujui |
| POST | `/tax/returns/{id}/reject` | Tolak |
| POST | `/tax/returns/{id}/submit` | Kirim |
| GET | `/tax/returns/{id}/submissions` | Riwayat pengiriman |
| GET | `/tax/returns/{id}/versions` | Riwayat versi |
| GET | `/tax/reports/summary` | Rekap pajak |
| GET | `/tax/reports/position` | Posisi pajak |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Pelaporan | Navigasi utama |
| Tab | SPT · Rekap · Posisi pajak | Halaman pelaporan |
| Tombol | Kirim ke tinjauan | Transisi status |
| Tombol | Setujui | Hanya untuk approver |
| Badge | Draf / Disiapkan / Ditinjau / Disetujui / Dikirim / Diterima / Ditolak | Status |
| Panel | Bukti pengiriman | Referensi dan dokumen |
| Dialog | Kirim SPT? | Ringkasan sebelum kirim |

## Kriteria selesai

- [ ] SPT dapat disusun dari data transaksi.
- [ ] Validasi menolak SPT dengan data tidak lengkap.
- [ ] Alur review dan approval berjalan dengan pemisahan tugas.
- [ ] Status Dikirim dan Diterima terpisah.
- [ ] Bukti pengiriman dan penerimaan tersimpan.
- [ ] Versi SPT dapat ditelusuri.
- [ ] Rekap dan posisi pajak sesuai data.

## Catatan teknis

- Simpan snapshot SPT saat status berubah ke `submitted`.
- `submit` wajib idempotent dan memakai outbox.
- Jangan mengandalkan status dari UI; transisi divalidasi di service.
- Hasil validasi disimpan agar dapat diaudit.

## Referensi

- `docs/PRD.md` — FR-09, BR-010, BR-011
- `docs/ERD.md` — 3.7
- `docs/API.md` — 7.11
