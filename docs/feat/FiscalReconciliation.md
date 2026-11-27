# Fiscal Reconciliation

Status: draft
Modul PRD: FR-07
Terakhir diperbarui: 2026-11-27

## Tujuan

Merekonsiliasi laba komersial dan laba fiskal, mencatat koreksi, mengelola perbedaan temporer dan permanen, serta menghitung penghasilan kena pajak.

## Ruang lingkup

**Termasuk:**

- Rekonsiliasi laba komersial dan fiskal per tahun.
- Koreksi fiskal positif dan negatif.
- Perbedaan temporer dan permanen.
- Kompensasi kerugian fiskal.
- Perhitungan penghasilan kena pajak.
- Dokumentasi dasar koreksi dan referensi regulasi.
- Riwayat perubahan rekonsiliasi.

**Tidak termasuk:**

- Penyusunan SPT Tahunan (lihat `TaxReporting.md`).
- Perhitungan PPh final.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Tax Consultant | Buat rekonsiliasi dan koreksi |
| Tax Manager | Setujui rekonsiliasi |
| Reviewer | Tinjau koreksi |
| Auditor | Lihat sumber koreksi |

## Alur pengguna

1. Konsultan memilih perusahaan dan tahun fiskal.
2. Sistem mengambil laba komersial dari laporan keuangan.
3. Konsultan menambahkan koreksi positif dan negatif.
4. Setiap koreksi dihubungkan ke akun, transaksi, dan referensi aturan.
5. Sistem menghitung penghasilan kena pajak.
6. Konsultan mengirim untuk tinjauan.
7. Manager menyetujui dan hasil dikunci.

## Aturan bisnis

- Satu rekonsiliasi per perusahaan per tahun fiskal.
- Setiap koreksi wajib memiliki alasan dan referensi.
- Koreksi negatif tidak boleh membuat penghasilan kena pajak negatif tanpa penanganan kompensasi.
- Kompensasi kerugian tidak boleh melebihi sisa kerugian yang tersedia.
- Rekonsiliasi yang disetujui tidak dapat diubah; perubahan membuat versi baru.
- Perubahan data komersial setelah approval harus melalui proses tinjauan ulang.

## Data dan relasi

Tabel: `fiscal_reconciliations`, `fiscal_adjustments`, `fiscal_adjustment_sources`, `fiscal_losses`, `fiscal_loss_utilizations`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `fiscal_year` | integer | Tahun pajak |
| `adjustment_type` | enum | `positive`, `negative` |
| `amount` | numeric | Nilai koreksi |
| `regulation_ref` | text | Referensi ketentuan |
| `remaining_amount` | numeric | Sisa kerugian |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/fiscal/reconciliations` | Daftar dan buat |
| GET/PATCH | `/fiscal/reconciliations/{id}` | Detail dan ubah draf |
| POST | `/fiscal/reconciliations/{id}/adjustments` | Tambah koreksi |
| DELETE | `/fiscal/adjustments/{id}` | Hapus koreksi draf |
| POST | `/fiscal/reconciliations/{id}/calculate` | Hitung PKP |
| POST | `/fiscal/reconciliations/{id}/approve` | Setujui |
| GET | `/fiscal/losses` | Kompensasi kerugian |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Rekonsiliasi fiskal | Di bawah Pajak |
| Panel | Laba komersial | Angka dari laporan keuangan |
| Tabel | Koreksi fiskal | Positif dan negatif |
| Tombol | Tambah koreksi | Aksi utama |
| Field | Dasar koreksi | Alasan dan referensi |
| Badge | Draf / Ditinjau / Disetujui | Status |
| Panel | Penghasilan kena pajak | Hasil akhir |

## Kriteria selesai

- [ ] Rekonsiliasi dapat dibuat per tahun fiskal.
- [ ] Koreksi positif dan negatif dapat dicatat dengan referensi.
- [ ] Setiap koreksi dapat ditelusuri ke transaksi sumber.
- [ ] Kompensasi kerugian dihitung dan dibatasi dengan benar.
- [ ] Hasil disetujui terkunci dan memiliki riwayat.
- [ ] Perubahan setelah approval membuat versi baru.

## Catatan teknis

- Laba komersial diambil dari laporan keuangan yang sudah final, bukan input manual bebas.
- `fiscal_adjustment_sources` mendukung banyak transaksi per koreksi.
- Simpan snapshot hasil rekonsiliasi saat approval.

## Referensi

- `docs/PRD.md` — FR-07
- `docs/ERD.md` — 3.6 Rekonsiliasi fiskal
- `docs/API.md` — 7.10
