# docs/refs/ — File Referensi Aplikasi

Folder ini adalah tempat **semua file referensi** aplikasi Pajakin disimpan.

## Aturan

1. File di folder ini bersifat **read-only**. Jangan mengedit isinya dari repo;
   kebutuhan yang diturunkan darinya ditulis di `docs/PRD.md` / `docs/TRD.md`.
2. File referensi baru (Excel, PDF, tangkapan layar katalog jasa, contoh mutasi
   bank, contoh Coretax/BPE, dsb.) disimpan di sini, lalu dicatat di tabel bawah:
   nama file, isi, dan dipakai untuk kebutuhan apa.
3. File Excel referensi tidak boleh dijadikan dependensi runtime aplikasi —
   aplikasi harus mengimpor datanya lewat fitur impor (lihat PRD FR-94, FR-18,
   FR-19), bukan merujuk sel/file luar seperti kelemahan file lama.
4. Sebagian file berisi data klien nyata. Perlakukan sebagai rahasia:
   repo internal saja, nomor rekening/NPWP tersamar di dokumen dan UI demo.

## Daftar file saat ini

| File | Isi | Dipakai untuk |
| --- | --- | --- |
| `JASA.md` | Katalog 4 jasa layanan: SPT Tahunan Orang Pribadi, SPT Tahunan PPh Badan, SPT Masa bulanan, Tax Planning (10 + 14 + 15 + 12 sub-layanan) | Cakupan layanan per klien (PRD bab 6, FR-80…FR-87) |
| `KERTAS KERJA.xlsx` | Template kertas kerja 15 sheet (PENYUSUTAN, PAJAK, BANK A–D, KAS KECIL, KAS BESAR, ADJ, WS, NRC, LR, NRC-PAJAK, LR-PAJAK, NOTES), hampir kosong | Struktur target, format impor/ekspor, template COA & ADJ |
| `LK - FINAL.xlsx` | Kertas kerja final klien CV Kalos Activewear (garmen/manufaktur) Jan–Des 2025, 25 sheet termasuk KAS BANK GABUNG, BIAYA ORI, REKAP DARI BUKU PENJUALAN/PEMBELIAN, PP 55, REKAP PIUTANG/HUTANG | Alur nyata, volume, kasus uji golden file (TRD bab 10) |

File referensi lain yang pernah dirujuk `LK - FINAL.xlsx` tetapi **tidak**
tersedia di folder ini (perlu diminta bila relevan):

`[408]/[415] WS TAX` (WS bulanan internal klien), `[410] PEMBELIAN MM,25`,
`[411] PENJUALAN MM.25`, `[412] REKAP OMSET`, `[413] HPP / STOK BAHAN BAKU /
PIUTANG`, `[416] JAN 25 … DES 25`, `[417]`, `[420] KAS / PIUTANG`,
`[408] LR MANUFAKTUR`, `[408] HPP`.
