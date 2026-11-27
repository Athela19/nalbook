# PPN

Status: draft
Modul PRD: FR-05
Terakhir diperbarui: 2026-11-27

## Tujuan

Mengelola Pajak Pertambahan Nilai: pajak keluaran, pajak masukan, faktur pajak, retur, pembatalan, koreksi, kredit pajak masukan, dan persiapan SPT Masa PPN.

## Ruang lingkup

**Termasuk:**

- Pajak keluaran dari penjualan.
- Pajak masukan dari pembelian.
- Faktur pajak dan barisnya.
- Retur dan pembatalan faktur.
- Koreksi faktur.
- Kredit pajak masukan.
- Rekapitulasi PPN per masa.
- Persiapan data SPT Masa PPN.

**Tidak termasuk:**

- Pengiriman langsung ke Coretax (lihat `CoretaxIntegration.md`).
- Perhitungan PPh.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Accounting Staff | Buat faktur draf |
| Tax Consultant | Kelola faktur, hitung, koreksi |
| Tax Manager | Setujui dan tutup masa |
| Reviewer | Tinjau rekapitulasi |
| Auditor | Lihat saja |

## Alur pengguna

1. Staf memilih perusahaan dan masa pajak.
2. Staf membuat faktur pajak keluaran atau mencatat faktur masukan.
3. Sistem menghitung pajak berdasarkan aturan yang berlaku.
4. Staf memvalidasi dan menerbitkan faktur.
5. Jika ada kesalahan, staf membatalkan atau membuat koreksi.
6. Sistem menyusun rekapitulasi PPN.
7. Hasil masuk ke proses pelaporan SPT.

## Aturan bisnis

- Faktur memiliki status: `draft`, `issued`, `received`, `cancelled`, `corrected`.
- Nomor faktur unik per perusahaan.
- Faktur batal tidak dihitung dalam rekapitulasi.
- Koreksi menghasilkan versi baru dan menyimpan alasan.
- Pajak masukan hanya dapat dikreditkan bila memenuhi syarat dan dokumennya lengkap.
- Masa pajak harus terbuka untuk menerima transaksi baru.
- Perhitungan memakai aturan yang berlaku pada tanggal faktur.

## Data dan relasi

Tabel: `tax_invoices`, `tax_invoice_lines`, `tax_transactions`, `tax_calculations`, `tax_periods`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `invoice_number` | text | Unik per perusahaan |
| `direction` | enum | `out` (keluaran) atau `in` (masukan) |
| `tax_base` | numeric | Dasar pengenaan pajak |
| `tax_amount` | numeric | Nilai PPN |
| `status` | text | Status faktur |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/ppn/invoices` | Daftar faktur |
| POST | `/tax/ppn/invoices` | Buat faktur |
| GET | `/tax/ppn/invoices/{id}` | Detail faktur |
| POST | `/tax/ppn/invoices/{id}/cancel` | Batalkan faktur |
| POST | `/tax/ppn/invoices/{id}/correct` | Koreksi faktur |
| GET | `/tax/ppn/summary` | Rekap PPN |
| POST | `/tax/calculations` | Hitung PPN |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | PPN | Di bawah Pajak |
| Tab | Keluaran · Masukan · Rekap | Halaman PPN |
| Tombol | Buat faktur | Aksi utama |
| Badge | Draf / Terbit / Diterima / Batal / Dikoreksi | Status faktur |
| Dialog | Batalkan faktur? | Wajib alasan |
| Panel | Rekap masa pajak | Total keluaran, masukan, kurang bayar |

## Kriteria selesai

- [ ] Faktur keluaran dan masukan dapat dibuat.
- [ ] Nomor faktur unik dan tervalidasi.
- [ ] Faktur batal tidak masuk rekapitulasi.
- [ ] Koreksi menyimpan versi dan alasan.
- [ ] Rekap PPN sesuai transaksi pada masa pajak.
- [ ] Data siap dipakai untuk SPT Masa PPN.

## Catatan teknis

- Faktur pajak terhubung ke transaksi sumber dan jurnal.
- Jangan mengubah faktur yang sudah terbit; gunakan pembatalan atau koreksi.
- Rekap dihitung dari data berstatus valid, bukan dari semua baris.

## Referensi

- `docs/PRD.md` — FR-05
- `docs/ERD.md` — 3.5 Transaksi pajak
- `docs/API.md` — 7.9
