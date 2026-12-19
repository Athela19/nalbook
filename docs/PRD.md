# PRD — nalbook: Aplikasi Penyusunan Laporan Keuangan & Pajak

Versi 0.2 · 19 Desember 2026 · Status: draf untuk dikonfirmasi pemilik
Menggantikan versi 0.1 (19 Desember 2026) yang hanya disusun dari `KERTAS KERJA.xlsx`.

## 1. Ringkasan

nalbook adalah aplikasi web internal untuk penyedia jasa penyusunan laporan keuangan
dan perpajakan (konsultan pajak / staf pembukuan), bukan aplikasi akuntansi publik.

Aplikasi ini memindahkan pekerjaan kertas kerja Excel yang selama ini dilakukan manual
— dari `docs/refs/KERTAS KERJA.xlsx` (template) dan `docs/refs/LK - FINAL.xlsx`
(hasil akhir satu klien) — menjadi sistem yang:

1. **Meminta data sumber satu kali saja** (mutasi kas/bank, buku penjualan, buku
   pembelian, stok opname, data internal klien), lalu menurunkan seluruh laporan
   secara otomatis.
2. **Menghitung kertas kerja end-to-end**: buku kas & bank → neraca lajur (WS) →
   jurnal penyesuaian (ADJ) → Neraca (NRC) dan Laba Rugi (LR) komersial → koreksi
   fiskal → NRC/LR versi pajak (fiskal).
3. **Merekonsiliasi dan meng-equalisasi** data internal klien yang berantakan
   (WS internal klien, buku jual/beli bulanan, rekap omzet) terhadap hasil susunan
   aplikasi, lengkap dengan kolom selisih — pola kerja yang menempati sebagian
   besar sheet di `LK - FINAL.xlsx`.
4. **Mendukung pengiriman 4 jasa layanan** di `docs/refs/JASA.md`: SPT Tahunan
   Orang Pribadi, SPT Tahunan PPh Badan, SPT Masa bulanan, dan Tax Planning —
   dari perhitungan, penyusunan draft, pencatatan ID billing dan pembayaran,
   pencatatan pelaporan di Coretax, pengarsipan Bukti Penerimaan Elektronik (BPE),
   sampai laporan hasil pekerjaan.
5. **Tetap bisa mengekspor hasil ke Excel** dengan susunan sheet yang sama seperti
   file referensi, karena format itu yang dipakai reviewer dan pihak eksternal.

## 2. Sumber referensi (`docs/refs/`)

Seluruh kebutuhan di dokumen ini diturunkan dari tiga file referensi berikut.
File referensi bersifat **read-only** dan tidak diubah oleh pengembangan aplikasi.

| File | Isi | Peran untuk aplikasi |
| --- | --- | --- |
| `docs/refs/KERTAS KERJA.xlsx` | Template kertas kerja 15 sheet, hampir seluruh sel kosong/0, periode “PER JANUARI S/D DESEMBER ...” | Struktur target: nama sheet, susunan kolom, daftar akun (WS), templat ADJ, struktur NRC/LR/NRC-PAJAK/LR-PAJAK, PENYUSUTAN, PAJAK, NOTES. Acuan format ekspor/impor. |
| `docs/refs/LK - FINAL.xlsx` | Versi **terisi** klien CV Kalos Activewear (usaha garmen/manufaktur), periode Jan–Des 2025, 25 sheet | Bukti nyata alur kerja: data sumber klien, rekonsiliasi ORI vs susunan ulang, equalisasi pajak, jurnal reclass gaji/upah/prive, PP 55 (PPh final omzet), rekap piutang/hutang. Acuan volume dan kasus uji (golden file). |
| `docs/refs/JASA.md` | Katalog 4 jasa: SPT Tahunan Orang Pribadi (10 sub-layanan), SPT Tahunan PPh Badan (14), SPT Masa bulanan (15), Tax Planning (12) | Acuan cakupan layanan yang harus didukung aplikasi per klien/tahun pajak. |

Catatan: `LK - FINAL.xlsx` berisi data klien nyata (nama rekening, customer,
supplier). Data contoh seperti nomor rekening hanya boleh tampil dalam bentuk
tersamar di dokumen dan UI demo.

## 3. Masalah yang diselesaikan

### 3.1 Dari template `KERTAS KERJA.xlsx` (temuan versi 0.1, terverifikasi ulang)

| # | Temuan | Dampak |
| --- | --- | --- |
| 1 | Rentang rumus ditulis manual dan berbeda-beda antarbuku (mis. sampai baris 341, 345, 1498) | Transaksi di luar rentang tidak terhitung, tanpa peringatan |
| 2 | Sebagian sel WS menunjuk satu sel tertentu (mis. total buku dari satu sel saldo) | Rusak bila baris disisipkan/dihapus |
| 3 | Urutan label Debit/Credit tidak konsisten: BANK A, C, D, KAS BESAR `Credit/Debit`, BANK B & KAS KECIL `Debit/Credit`, padahal rumus saldonya sama | Risiko salah input sisi debit/kredit |
| 4 | LR/LR-PAJAK bergantung pada file luar `[403]WS TAX`; di template tercatat 64 sel error (#DIV/0!) di LR dan #REF! di LR-PAJAK | Laporan tidak bisa dihitung ulang di komputer lain |
| 5 | Kode akun disimpan sebagai angka (1120.01, 6200.1, 4200) | Ambigu (6200.1 vs 6200.10) dan rawan salah tafsir |
| 6 | Laporan memetakan akun lewat pencocokan teks nama/klasifikasi (SUMIF atas teks) | Typo/spasi membuat angka hilang dari laporan |
| 7 | Daftar akun NRC tidak sinkron dengan WS (mis. 2160 “Hutang Simulasi Pajak” di WS vs “Hutang PPH 21” di NRC) | Dua sumber kebenaran |
| 8 | Rumus penyusutan memuat jumlah bulan hardcode (/12*9, /12*3, /12*2); tanggal kosong terbaca 1900 | Salah hitung bila tanggal perolehan berubah |
| 9 | Nama perusahaan, nomor rekening, periode tertanam di judul/nama akun | Tidak bisa dipakai ulang untuk klien/periode lain |
| 10 | Pemeriksaan keseimbangan hanya di baris bawah | Kesalahan ketahuan di akhir |
| 11 | ±14.200 named range warisan template lama (sebagian #REF!) | File berat dan sulit dirawat |

### 3.2 Tambahan dari `LK - FINAL.xlsx` (klien garmen, Jan–Des 2025)

| # | Temuan nyata | Dampak / kebutuhan yang muncul |
| --- | --- | --- |
| 12 | Hampir semua angka bergantung pada file eksternal yang tidak ada di workbook: `[408]/[415]WS TAX` (WS bulanan internal), `[410]PEMBELIAN MM,25`, `[411]PENJUALAN MM.25`, `[412]REKAP OMSET`, `[413]HPP/STOK BAHAN BAKU/PIUTANG`, `[416]JAN 25…DES 25`, `[417]`, `[420]KAS/PIUTANG`, `[408]LR MANUFAKTUR` | Aplikasi wajib punya **impor data sumber bulanan** dan tidak boleh merujuk file luar |
| 13 | Pola kerja inti adalah **rekonsiliasi dua sumber**: “WS ORI” vs susunan ulang, Buku Beli vs WS, DATA ORI vs Komersil di LR, omzet fix vs omzet terlapor di PP 55. Setiap pasangan punya kolom/baris Selisih | Fitur equalisasi/komparasi adalah kebutuhan kelas satu, bukan tambahan |
| 14 | Satu kode dasar dipakai dua akun berbeda lewat artefak float Excel: `6200.02` = Biaya Gaji, sedangkan `6200.0209999999` = Biaya Upah; `1170.0899999`, `1150.0899999`, `6200.1710000003`, `4100.0200000004` | Kode akun wajib teks, normalisasi impor harus mendeteksi tabrakan kode |
| 15 | Gaji/upah/prive tidak equal dengan rekap PPh 21, sehingga konsultan membuat belasan jurnal reclass (ADJ no. ±7, ±8) dan membagi gaji ke “Biaya Upah” sesuai rekap pajak | Aplikasi perlu templat reclass gaji↔upah↔prive dan equalisasi pajak bulanan |
| 16 | Penjualan diakui lewat ADJ dari total omzet PP 55, pembelian & maklun diakui dari Buku Beli — bukan dari transaksi kas. Kas hanya mencatat pembayaran hutang/piutang | Model harus mendukung sumber pengakuan non-kas (buku penjualan/pembelian) di samping buku kas, tanpa double-counting |
| 17 | Ekspense yang tidak ada di mutasi bank (biaya dinas/event, 636 baris) ditambahkan manual ke KAS BESAR di akhir baris | Perlu entitas “biaya non-mutasi” yang tetap masuk neraca lajur |
| 18 | KAS BESAR dipakai sebagai tampungan gabungan semua rekening, dengan kolom sumber rekening dan kolom pihak (customer/supplier) yang dipakai rekap piutang | Transaksi kas/bank wajib punya kolom sumber buku dan pihak lawan |
| 19 | PP 55 menghitung PPh final 0,5% untuk **dua** entitas omzet (Kalos `B14` Rp925.032.184 dan Pak Frans/Hasti Rp570.087.192), dibandingkan terhadap omzet yang sudah dilaporkan; selisih diberi status “belum terlapor” | PPh final per entitas omzet per masa, dengan status terlapor/belum |
| 20 | Bahkan di file FINAL, LR-PAJAK masih memuat 19 sel #REF! pada baris-baris kosong |Validasi error harus mencegah laporan terbit dengan error |

## 4. Tujuan dan non-tujuan

### Tujuan

- Menyusun kertas kerja satu periode (transaksi → WS → ADJ → NRC/LR komersial dan
  fiskal) lebih cepat dan dengan lebih sedikit kesalahan.
- Satu daftar akun (COA) sebagai satu-satunya sumber kebenaran, termasuk pemetaan
  ke baris NRC, LR, dan versi pajak.
- Kontrol otomatis: neraca seimbang, jurnal seimbang, ayat silang nol, saldo
  kas/bank cocok dengan bukti, piutang/hutang cocok dengan subledger, pajak
  bulanan equal dengan mutasi gaji/biaya.
- Mendukung seluruh rantai layanan di `JASA.md` untuk banyak klien: perhitungan,
  draft SPT, checklist ID billing–pembayaran–laporan Coretax–BPE, arsip dokumen,
  dan laporan Tax Planning.
- Kompatibilitas Excel lewat impor data sumber lama dan ekspor hasil.

### Non-tujuan (versi awal)

- Bukan pengganti penuh software akuntansi harian (faktur penjualan operasional,
  stok gudang real-time, penggajian penuh). Aplikasi menerima data dari sistem
  tersebut lewat impor.
- Tidak melaporkan SPT secara langsung ke DJP dan tidak membuat ID billing yang
  valid di sistem DJP. Aplikasi menghitung nominalnya, mencatat kode billing dari
  Coretax, melacak status pelaporan, dan mengarsipkan BPE. Pelaporan tetap
  dilakukan operator di Coretax.
- Tidak menyediakan aplikasi seluler asli. Cukup web yang responsif.
- Bukan produk SaaS multi-penyewa publik pada tahap awal; pengguna adalah tim
  internal penyedia jasa. Ini tidak menutup desain multi-klien sejak awal.

## 5. Pengguna

| Peran | Kebutuhan utama |
| --- | --- |
| Admin konsultan | Multi-klien, pengguna internal, tarif pajak, template COA/layanan |
| Staf pembukuan | Input/impor mutasi kas & bank, buku penjualan/pembelian, pengodean akun, jurnal penyesuaian |
| Staf pajak | Pajak bulanan, PP 55/PPh final omzet, equalisasi, koreksi fiskal, perhitungan SPT OP/Badan, draft & checklist pelaporan |
| Reviewer/supervisor | Telusur angka ke transaksi sumber, selisih equalisasi, catatan temuan (NOTES), kunci periode |
| Pemilik/direksi klien (baca) | Melihat NRC/LR final dan status SPT — melalui portal klien pada fase lanjut |

## 6. Layanan jasa yang didukung aplikasi (dari `JASA.md`)

Aplikasi dikelola per **klien** (wajib pajak Badan atau Orang Pribadi) per
**tahun pajak / engagement**. Setiap engagement memiliki checklist sub-layanan
dengan status, penanggung jawab, dan arsip dokumen. Rincian per sub-layanan ada
di `JASA.md` dan diringkas berikut:

| Jasa | Sub-layanan kunci (dari JASA.md) | Dukungan aplikasi |
| --- | --- | --- |
| 1. SPT Tahunan Orang Pribadi | Hitung PPh OP, identifikasi & rekap penghasilan, periksa bukti potong, PTKP/PKP, susun SPT OP, rekonsiliasi data, ID billing, pendampingan bayar, lapor Coretax, serah BPE | Kalkulator PPh OP (PTKP/PKP/tarif progresif/kredit pajak), rekap penghasilan & bukti potong, checklist billing–lapor–BPE |
| 2. SPT Tahunan PPh Badan | Kumpulkan & periksa data keuangan, periksa LK komersial, hitung PPh Badan, PPh final UMKM 0,5%, rekonsiliasi fiskal, identifikasi biaya boleh/tidak boleh dikurangkan, PKP, kredit pajak (22/23/25), LK fiskal, susun SPT Badan, ID billing, bayar, lapor Coretax, BPE | Mesin kertas kerja (bab 8–9), koreksi fiskal, kalkulator PPh Badan & kredit pajak, checklist |
| 3. SPT Masa (Bulanan) | PPh 21/26, 22, 23, 25, 4(2); kumpulkan data bulanan, rekap objek pajak per pihak, hitung & verifikasi, ID billing, pendampingan bayar, lapor Coretax, cek status, BPE, arsip | Modul pajak bulanan + PP 55, equalisasi ke LK, checklist per masa pajak per jenis |
| 4. Tax Planning | Analisis kondisi pajak, pemetaan efisiensi & fasilitas, analisis skema, proyeksi beban pajak, dampak pajak per transaksi, optimalisasi PPh Badan, kepatuhan & risiko, rekomendasi, laporan hasil | Skenario/proyeksi dari data kertas kerja, daftar risiko dari temuan equalisasi, laporan Tax Planning (ekspor) |

## 7. Alur kerja end-to-end

1. **Onboarding klien**: buat klien (Badan/OP), NPWP, bentuk usaha, tahun pajak,
   pilih paket jasa; COA dan pemetaan laporan diambil dari template.
2. **Pengumpulan data sumber**: mutasi rekening koran/kas, buku penjualan bulanan,
   buku pembelian bulanan, WS/trial balance internal klien, stok opname & HPP,
   daftar aset, bukti potong, rekap omzet yang sudah dilaporkan. Semua lewat impor
   dengan laporan hasil impor.
3. **Buku kas & bank**: input/impor mutasi per buku; ayat silang antar-rekening
   dicatat sekali dan berpasangan.
4. **Buku penjualan & pembelian**: faktur penjualan (qty × harga + ongkir −
   diskon/konsinyasi/fee − PPh makloon) dan pembelian per kategori (bahan baku,
   maklun potong/jahit/printing/DTF/steam, FOB, perlengkapan produksi) menjadi
   sumber pengakuan piutang/hutang, penjualan, dan HPP — bukan hanya kas.
5. **Neraca lajur (WS)**: saldo awal + mutasi semua buku + penjualan/pembelian +
   ADJ, per akun, dengan kolom rekonsiliasi (saldo buku vs bukti/subledger).
6. **Jurnal penyesuaian (ADJ)**: penjualan & pembelian dari buku, persediaan
   awal/akhir, reclass (gaji↔upah↔prive, piutang direksi), hutang pajak masa
   Desember, penyusutan & amortisasi. Nominal dapat diambil otomatis dari modul
   sumber (bukan VLOOKUP file luar).
7. **Laporan komersial**: NRC dan LR (struktur manufaktur) dari pemetaan akun,
   laba periode berjalan otomatis masuk modal.
8. **Fiskal**: koreksi fiskal per akun dengan alasan (positif/negatif) →
   NRC-PAJAK & LR-PAJAK; pajak bulanan & PP 55 di-equalisasi ke LK.
9. **Perhitungan pajak**: PPh Badan (termasuk skema final UMKM 0,5% bila berlaku
   dan kredit pajak 22/23/25) dan/atau PPh OP (PTKP/PKP/tarif progresif).
10. **Penyelesaian layanan**: draft SPT, catatan ID billing & nominal bayar,
    status pembayaran, status lapor Coretax, unggah/arsip BPE, serah terima ke klien.
11. **Review & kunci**: pemeriksaan otomatis, temuan (pengganti NOTES), kunci
    periode/engagement, jejak audit.
12. **Ekspor**: Excel susunan kertas kerja asli (kedua varian sheet: template
    15 sheet dan sheet pelengkap LK), PDF NRC/LR, dan laporan Tax Planning.

## 8. Pemetaan sheet Excel → modul aplikasi

Sheet pada `KERTAS KERJA.xlsx` (15) dan `LK - FINAL.xlsx` (25). Sheet yang sama
baris awalnya ditandai ●.

| Sheet | Sumber | Modul aplikasi |
| --- | --- | --- |
| BANK A–D, KAS KECIL, KAS BESAR ● | KK + LK (nama rekening nyata) | Buku Kas & Bank (satu tabel transaksi, banyak buku; kolom sumber buku & pihak) |
| KAS BANK GABUNG ORI / REV | LK | Tampilan gabungan semua buku + pivot bulanan per buku + komparasi versi ORI/REV |
| BIAYA ORI | LK | Pivot bulanan per akun biaya (D/K per bulan, total setahun) dan/atau impor WS bulanan internal |
| BIAYA DINAS TDK ADA DI MUTASI | LK | Biaya non-mutasi (klaim perjalanan dinas/event) yang masuk ke WS |
| REKAP DARI BUKU PENJUALAN | LK | Buku Penjualan (level faktur) |
| REKAP DARI BUKU PEMBELIAN | LK | Buku Pembelian (level kategori per bulan) |
| PEMBELIAN WS ORI | LK | Equalisasi pembelian: WS internal vs Buku Beli, per kategori per bulan |
| PP 55 | LK | PPh final omzet 0,5% per entitas omzet per masa: omzet fix vs terlapor |
| PENYUSUTAN ● | KK + LK | Aset Tetap & Penyusutan (komersil & fiskal) |
| PAJAK ● | KK (kosong) + LK (terisi + equalisasi) | Pajak Bulanan (21 tetap/tidak tetap/tenaga ahli, 23, 4(2); 22 & 25 pada JASA) + Equalisasi LK |
| REKAP PIUTANG | LK | Subledger piutang per customer (penjualan − pembayaran per kanal) |
| REKAP HUTANG | LK | Subledger hutang per supplier (saldo awal + pembelian − pembayaran per bulan) |
| ADJ ● | KK + LK | Jurnal Penyesuaian bertemplat |
| WS ● | KK + LK | Neraca Lajur |
| NRC ●, LR ● | KK + LK | Neraca & Laba Rugi komersial (+ kolom Data ORI klien untuk komparasi) |
| NRC-PAJAK ●, LR-PAJAK ● | KK + LK | Neraca & Laba Rugi versi pajak/fiskal |
| NOTES ● | KK (kosong) + LK (terisi) | Temuan & Tindak Lanjut |

## 9. Kebutuhan fungsional

Prioritas: P0 = rilis pertama (mesin kertas kerja badan sampai LK komersial/fiskal),
P1 = rilis kedua (pajak bulanan penuh, SPT, checklist layanan), P2 = setelahnya.

### 9.0 Autentikasi

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-AUTH-01 | Login email + password **tanpa register**; akun dibuat administrator lewat seed (nama, email, password, `role=admin` untuk seed pertama) | P0 ✅ |
| FR-AUTH-02 | Sesi cookie httpOnly: access token pendek (15 menit) + refresh token berotasi (7 hari, hash disimpan di tabel `users`, satu sesi aktif per user) | P0 ✅ |
| FR-AUTH-03 | Halaman terproteksi mengarahkan ke login bila sesi tidak valid; gagal login berpesan generik dan akun terkunci sementara setelah 5× gagal | P0 ✅ |

### 9.1 Klien, engagement, dan master data

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-01 | Mengelola klien wajib pajak (Badan/OP), NPWP, bentuk usaha; engagement per tahun pajak dengan paket jasa (bab 6) | P0 |
| FR-02 | Periode buku per klien (tanggal mulai/akhir, status kunci); judul laporan otomatis dari klien & periode | P0 |
| FR-03 | Master akun (COA): kode **teks**, nama, tipe, saldo normal, status aktif, induk/grup (kepala akun seperti 1100/1120/1150 ikut dipertahankan seperti WS), kelompok pajak | P0 |
| FR-04 | Pemetaan akun ke baris NRC, baris LR, baris versi pajak, dan grup pajak NRC-PAJAK lewat pilihan, bukan teks bebas | P0 |
| FR-05 | Impor COA & pemetaan dari WS/LR file lama dengan laporan normalisasi kode bermasalah (float 1170.0899…, tabrakan 6200.02 Gaji vs Upah, kode ganda/kosong) | P0 |
| FR-06 | Saldo awal per akun dengan pemeriksaan total D = K | P0 |
| FR-07 | Template perusahaan/klien: salin COA, pemetaan, tarif ke klien/periode baru | P1 |
| FR-08 | Referensi tarif pajak per jenis & masa berlaku (PPh 21/23/4(2)/22/25/26, final UMKM, PTKP, tarif progresif OP, kelompok penyusutan fiskal) sebagai konfigurasi | P0 |

### 9.2 Buku kas & bank, penjualan, pembelian

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-10 | Buku kas/bank sebanyak diperlukan (menggantikan BANK A–D, KAS KECIL, KAS BESAR, KAS Tokped); tiap buku terhubung ke satu akun kas/bank & satu rekening | P0 |
| FR-11 | Tabel input gaya Excel: tanggal, keterangan, COA lawan, pihak (customer/supplier/karyawan), uang masuk, uang keluar, sumber buku; saldo berjalan otomatis | P0 |
| FR-12 | Kolom seragam “Uang Masuk/Uang Keluar” di semua buku; debit/kredit diturunkan sistem (menghapus masalah label terbalik) | P0 |
| FR-13 | Cari akun dengan ketik kode/nama, navigasi keyboard, tempel banyak baris dari Excel, salin baris | P0 |
| FR-14 | Setiap transaksi kas otomatis menjadi jurnal berpasangan (akun buku lawan COA terpilih) | P0 |
| FR-15 | Impor mutasi CSV/Excel rekening koran dengan pemetaan kolom tersimpan per bank | P1 |
| FR-16 | Saran pengodean otomatis dari kata kunci keterangan (“BIAYA ADM” → biaya administrasi bank), bisa diterima/ditolak; belajar dari pengodean sebelumnya | P1 |
| FR-17 | Transfer antar-rekening (ayat silang, mis. 1150.xx) dibuat sekali, tercatat di dua buku; transfer belum berpasangan ditandai | P1 |
| FR-18 | Buku Penjualan level faktur: tanggal, no. faktur, tipe penjualan/transaksi, customer, barang, qty, harga, ongkir, diskon/konsinyasi/fee, PPh makloon, kode akun penjualan (NON PPN/konsinyasi/FOB dsb.) | P0 |
| FR-19 | Buku Pembelian per kategori per masa: bahan baku, maklun (potong/jahit/printing/DTF/steam/celup/washing), barang jadi, FOB, perlengkapan produksi, bahan tambahan, claim; lawan akun hutang dagang/maklun | P0 |
| FR-20 | Biaya non-mutasi (klaim dinas/event yang tidak lewat bank) sebagai transaksi tersendiri yang ikut masuk WS | P0 |
| FR-21 | Subledger piutang per customer: saldo awal + penjualan (buku penjualan) + tambahan ADJ − pembayaran per kanal (bank/kas/marketplace) = saldo akhir; cocokkan ke akun piutang di WS | P1 |
| FR-22 | Subledger hutang per supplier: saldo awal + pembelian per bulan − pembayaran per bulan = saldo 31-12; cocokkan ke hutang dagang/maklun di WS | P1 |
| FR-23 | Rekonsiliasi bank: saldo buku vs saldo rekening koran per tanggal | P1 |
| FR-24 | Impor PDF rekening koran | P2 |

### 9.3 Neraca lajur dan jurnal penyesuaian

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-30 | Neraca lajur otomatis: saldo awal, mutasi tiap buku/sumber (kas, penjualan, pembelian, non-mutasi), ADJ, saldo setelah penyesuaian (D/K terpisah), klasifikasi, rekonsiliasi | P0 |
| FR-31 | Drill-down: klik angka untuk daftar transaksi pembentuknya | P0 |
| FR-32 | Kolom rekonsiliasi per akun: saldo menurut buku vs menurut bukti (rekening koran, subledger piutang/hutang, daftar stok) dan selisihnya | P0 |
| FR-33 | Pivot bulanan per akun (gaya BIAYA ORI): D/K per bulan, total tahunan, selisih; sumbernya data aplikasi atau impor WS bulanan internal | P1 |
| FR-40 | Jurnal penyesuaian (ADJ) bernomor dengan banyak baris; simpan ditolak bila D≠K | P0 |
| FR-41 | Templat ADJ sesuai file: (1) Penjualan dari rekap omzet/buku penjualan, (2) Pembelian/Biaya dari Buku Beli, (3) Persediaan awal & akhir (bahan baku, WIP, barang jadi), (4) Reclass (piutang direksi↔lain-lain, gaji↔upah↔prive untuk equalisasi pajak), (5) Hutang pajak masa Desember, (6) Penyusutan & amortisasi | P0 |
| FR-42 | Nominal ADJ bisa diambil otomatis dari modul sumber atau diketik manual, dengan catatan sumber wajib | P0 |
| FR-43 | Jurnal penyusutan dan hutang pajak dibuat/diperbarui otomatis dari modul Aset Tetap & Pajak | P0 |

### 9.4 Aset tetap dan penyusutan

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-50 | Daftar aset: kelompok, jenis, nama, tanggal perolehan, masa manfaat, harga perolehan awal & penambahan, metode, tarif | P0 |
| FR-51 | Penyusutan komersial & fiskal terpisah: tahun berjalan, akumulasi, nilai buku; pro-rata bulan dihitung dari tanggal perolehan (bukan hardcode /12×9) | P0 |
| FR-52 | Rekap per jenis aset + pemeriksaan selisih terhadap akun di buku (pengganti baris “LK”/“Selisih” di PENYUSUTAN) | P0 |
| FR-53 | Harta tidak berwujud & amortisasi (mis. merek) dalam daftar yang sama | P0 |

### 9.5 Pajak bulanan, PP 55, dan equalisasi

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-60 | Tabel Jan–Des per jenis: DPP & PPh 21 (pegawai tetap, tidak tetap, tenaga ahli), DPP & PPh 23, DPP & PPh 22, PPh 25, PPh 26, DPP omzet & PPh 4(2)/final UMKM. Tarif dari konfigurasi FR-08 | P0 |
| FR-61 | PPh final omzet (sheet PP 55) per entitas omzet per masa: omzet menurut buku vs omzet yang sudah dilaporkan (terlapor/fix), selisih, status belum terlapor | P0 |
| FR-62 | Equalisasi LK: bandingkan rekap pajak vs mutasi/LK (gaji vs DPP tetap, upah vs tidak tetap, tenaga ahli & maklun vs PPh 21, penjualan vs DPP omzet PP 55) dengan kolom selisih dan penjelasan | P0 |
| FR-63 | Total bulanan mengalir ke jurnal hutang pajak (ADJ masa Desember) dan baris PPh 4(2) di LR | P0 |
| FR-64 | Bukti potong per penerima penghasilan (untuk SPT Masa & OP) tersimpan dan terarsip | P1 |

### 9.6 Laporan keuangan komersial dan fiskal

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-70 | NRC dari pemetaan akun (aset lancar/tetap/tidak berwujud, hutang lancar, modal); laba periode berjalan masuk modal otomatis | P0 |
| FR-71 | LR manufaktur seperti file: penjualan (pakaian jadi non-konsinyasi/konsinyasi, jasa maklun, bahan kain, lain-lain, majun/afal; berikut diskon/komisi/retur/konsinyasi), HPP (persediaan awal bahan baku + pembelian bahan baku/barang jadi/FOB − persediaan akhir + BPTL incl. maklun, listrik, packing, desain, pola/sample −/+ WIP & barang jadi awal/akhir), laba kotor, biaya administrasi & umum, penyusutan/amortisasi, pemasaran, lain-lain, laba sebelum/sesudah pajak | P0 |
| FR-72 | Tiga kolom Komersial–Koreksi–Fiskal + % terhadap penjualan; koreksi fiskal per akun dengan alasan (positif/negatif), bukan menimpa sel | P0 |
| FR-73 | Kolom komparasi “Data ORI” klien (LR/NRC internal klien) dengan selisih & keterangan — pengganti kolom J/K/M di LR file | P1 |
| FR-74 | Versi ringkas pajak NRC-PAJAK & LR-PAJAK dari grup pajak pada pemetaan akun | P0 |
| FR-75 | Perbandingan periode sebelumnya | P2 |

### 9.7 Perhitungan SPT, checklist layanan, dan arsip

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-80 | Kalkulator SPT Tahunan OP: rekap penghasilan per sumber, bukti potong yang diperhitungkan, PTKP, PKP, tarif progresif, pajak terutang, kredit pajak, kurang/lebih bayar | P1 |
| FR-81 | Kalkulator SPT Tahunan Badan: PKP dari laba fiskal (± kompensasi kerugian), tarif badan atau final UMKM 0,5% bila memenuhi syarat, kredit pajak PPh 22/23/25, kurang bayar PPh 29 | P1 |
| FR-82 | Draft SPT (ringkasan angka) untuk OP & Badan; pengisian Coretax dilakukan operator di luar aplikasi | P1 |
| FR-83 | Checklist per engagement per sub-layanan `JASA.md`: dibuatkan otomatis per paket jasa; status (belum/diproses/selesai), penanggung jawab, tanggal | P1 |
| FR-84 | Pencatatan ID billing & nominal per jenis/masa pajak, status pembayaran, tanggal & channel bayar | P1 |
| FR-85 | Pencatatan pelaporan Coretax & status penerimaan, unggah BPE dan penyerahan BPE ke klien | P1 |
| FR-86 | Arsip dokumen per klien/periode: bukti potong, kode billing, bukti bayar, BPE, LK final, SPT final, laporan Tax Planning | P1 |
| FR-87 | Tax Planning: proyeksi beban pajak dari proyeksi penjualan-biaya-laba, skenario perlakuan transaksi, daftar risiko/kepatuhan dari temuan & equalisasi, laporan hasil (ekspor) | P2 |

### 9.8 Kontrol, review, impor/ekspor

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-90 | Pemeriksaan otomatis: NRC seimbang (selisih 0), jurnal seimbang, ayat silang saldo 0, transaksi tanpa akun, tanggal di luar periode, saldo kas negatif, kemungkinan duplikat, selisih subledger, selisih equalisasi belum dijelaskan, sel error pada laporan | P0 |
| FR-91 | Pelacak temuan pengganti NOTES: kategori tetap seperti file (Kas & Bank, Hutang & Piutang, Persediaan, Aset Tetap, Hutang Pajak, Gaji & Prive, Laba/Rugi, Pembelian, Biaya Maklun, HPP, Biaya Pajak, Bunga & Jasa Giro, Pelaporan Keuangan, Gross Profit), temuan, tindak lanjut, status, penanggung jawab, tautan akun/transaksi | P0 |
| FR-92 | Kunci periode/engagement setelah review; perubahan sesudah kunci hanya oleh peran berwenang dan tercatat | P1 |
| FR-93 | Jejak audit: siapa mengubah apa, kapan | P0 |
| FR-94 | Impor kertas kerja lama: buku kas, ADJ, penyusutan, pajak, buku jual/beli bulanan, WS bulanan internal — dengan laporan hasil impor per baris/sheet | P0 |
| FR-95 | Ekspor Excel: (a) format KERTAS KERJA (15 sheet), (b) format LK dilengkapi sheet pendukung (gabung kas, rekap piutang/hutang, PP 55, equalisasi). Nilai wajib; rumus bila memungkinkan | P0 |
| FR-96 | Ekspor PDF untuk NRC, LR, WS, draft SPT, laporan Tax Planning | P1 |

## 10. Aturan bisnis dan perhitungan

Aturan diturunkan dari rumus kedua file. Angka tarif di bawah adalah **contoh dari
file** (periode 2025) dan wajib menjadi konfigurasi FR-08 yang divalidasi konsultan
pajak — bukan ketetapan final aplikasi.

- **BR-01 Saldo buku.** Saldo = saldo sebelumnya + uang masuk − uang keluar.
  Di file, kolom F selalu “masuk” dan kolom E selalu “keluar” apa pun labelnya.
- **BR-02 Jurnal berpasangan.** Uang keluar mendebit akun lawan dan mengkredit
  akun buku; uang masuk sebaliknya. Penjualan/pembelian non-kas diakui dari buku
  penjualan/pembelian (debit piutang/persediaan-biaya, kredit penjualan/hutang),
  pembayaran kas melunasi piutang/hutang — bukan mengakui ulang penjualan/pembelian.
- **BR-03 Neraca lajur.** Setelah penyesuaian = saldo awal + semua mutasi
  (kas/bank, penjualan, pembelian, non-mutasi) + ADJ, per akun pada sisi D dan K
  terpisah. Akun neraca mengalir ke NRC, akun pendapatan/HPP/biaya ke LR.
- **BR-04 Keseimbangan.** Total Aset = Total Hutang + Modal. Laba/rugi periode
  berjalan dari LR masuk ke modal (akun ikhtisar 9000 adalah mekanisme file lama;
  di aplikasi cukup pengakuan otomatis, bukan akun input).
- **BR-05 Harga pokok (manufaktur).** Persediaan awal bahan baku + pembelian
  (bahan baku, barang jadi, FOB) − persediaan akhir bahan baku + biaya produksi
  tidak langsung (maklun potong/jahit/printing/DTF/steam, listrik, perlengkapan,
  bahan tambahan, packing, desain, pola/sample, upah) ± selisih persediaan dalam
  proses & barang jadi. Laba kotor = penjualan neto − HPP.
  Contoh LK 2025: penjualan Rp1.495.119.799,99; HPP Rp1.154.851.769,97; laba
  kotor Rp340.268.030,02 (22,76%).
- **BR-06 Penyusutan garis lurus.** Tahunan = harga perolehan × tarif;
  tahun berjalan diproporsional bulan terpakai dari tanggal perolehan,
  dibulatkan ke bawah ke rupiah. Tanggal akhir = perolehan + masa manfaat.
  Komersial dan fiskal dihitung terpisah. Contoh file: kelompok I tarif 25%
  (inventaris kantor & amortisasi merek), pro-rata 9 bulan untuk perolehan
  April dan 2 bulan untuk November.
- **BR-07 Pajak bulanan.** PPh = DPP × tarif konfigurasi per masa/jenis.
  Contoh teramati di LK 2025: pegawai tetap DPP Rp15.000.000/bulan → PPh 21
  Rp900.000 (Desember Rp1.425.000); tenaga ahli 2,5%; PPh 23 2%; pegawai tidak
  tetap tercatat DPP Rp162.260.870 setahun dengan PPh 21 Rp0 pada file;
  PPh 4(2)/final omzet 0,5%. Hutang pajak masa Desember dijurnal di ADJ
  (PPh 21 Rp2.380.938, PPh 4(2) Rp561.049, PPh 23 Rp5.884 pada contoh).
- **BR-08 PPh final omzet (PP 55).** Per entitas omzet per masa:
  terutang = omzet × tarif final; bandingkan omzet fix vs omzet terlapor,
  selisih yang belum terlapor ditandai. Contoh: total omzet dua entitas
  Rp1.495.119.376 dengan PPh 4(2) Rp7.475.599 dihitung sekali di LR
  (baris “PPH PASAL 4(2)”), dan selisih Rp424 terhadap penjualan LR
  dirapikan lewat jurnal pembulatan omzet.
- **BR-09 Laba fiskal.** Fiskal = Komersial + koreksi positif − koreksi negatif
  per akun. LK fiskal terbit sebagai NRC-PAJAK/LR-PAJAK.
- **BR-10 Ayat silang.** Akun ayat silang (1150.xx) bersaldo nol di akhir periode;
  bila tidak, pemeriksaan FR-90 memberi peringatan.
- **BR-11 Equalisasi wajib dijelaskan.** Setiap selisih antar-sumber
  (WS internal vs buku, rekap pajak vs LK, omzet fix vs terlapor, subledger vs
  akun) harus berakhir sebagai jurnal ADJ, koreksi, atau temuan berstatus selesai —
  tidak boleh hanya ditandai “selisih” tanpa tindak lanjut.
- **BR-12 Angka.** Rupiah disimpan sebagai desimal presisi tetap (bukan float),
  tampil format Indonesia (titik ribuan, koma desimal). Kode akun selalu teks.

## 11. Model data (ringkas)

Rincian entitas, relasi, dan skema ada di `docs/TRD.md` dan `docs/ERD.md`.
Inti data:

| Kelompok | Entitas utama |
| --- | --- |
| Pengguna (fase auth) | Tabel `users` saja: email, hash password, role, hash refresh token, pengaman login. Organisasi/peran per klien menyusul modul 01 |
| Klien & engagement | Klien (WP Badan/OP), Engagement (paket jasa, tahun pajak), PeriodeBuku, ChecklistLayanan |
| Master | Akun (COA + pemetaan), TarifPajak, TemplateKlien |
| Sumber transaksi | BukuKasBank, TransaksiBuku, FakturPenjualan, BarisPembelian, BiayaNonMutasi, StokOpname |
| Kertas kerja | Jurnal + BarisJurnal (termasuk ADJ), AsetTetap + JadwalPenyusutan, Subledger (derivasi piutang/hutang) |
| Pajak & SPT | BarisPajakBulanan, OmzetFinal (PP 55), BuktiPotong, PerhitunganSPT (OP/Badan), KoreksiFiskal |
| Penyelesaian & arsip | Pembayaran/Billing, Pelaporan (Coretax+BPE), DokumenArsip, SkenarioTaxPlanning |
| Kontrol | Temuan, HasilPemeriksaan, JejakAudit, BatchImpor |

Volume acuan (LK 2025): gabungan kas/bank ±1.841 baris tampilan gabung
(±3.300 mutasi per buku termasuk tampungan gabungan), buku penjualan 1.530
baris faktur, ±460 customer piutang, 83 supplier hutang, 636 baris biaya
non-mutasi. Desain target: 50.000 transaksi per periode tanpa penurunan
kinerja berarti.

## 12. Layar utama

1. **Beranda konsultan**: daftar klien & engagement aktif, status keterisian,
   tenggat SPT Masa/tahunan terdekat, temuan terbuka.
2. **Detail klien/engagement**: checklist layanan `JASA.md`, status kertas kerja,
   jalan pintas langkah berikutnya.
3. **Buku kas & bank**: tabel gaya Excel, filter per buku/periode, saldo berjalan,
   tombol impor, kolom pihak.
4. **Buku penjualan & pembelian**: faktur per masa, rekap kategori bulanan,
   komparasi vs WS internal klien.
5. **Neraca lajur**: tabel lebar dengan kolom beku, drill-down, kolom rekonsiliasi.
6. **Jurnal penyesuaian**: daftar & editor jurnal, pilihan templat ADJ.
7. **Aset tetap, Pajak bulanan & PP 55, Equalisasi**.
8. **Laporan**: NRC, LR (komersial/fiskal), versi pajak, komparasi Data ORI, ekspor.
9. **SPT & penyelesaian**: kalkulator OP/Badan, ID billing, status bayar/lapor, BPE.
10. **Review**: pemeriksaan otomatis, temuan, kunci periode.
11. **Arsip & Tax Planning**: dokumen per klien, skenario/proyeksi, laporan.
12. **Pengaturan**: COA, pemetaan, tarif, pengguna, template klien.

## 13. Kebutuhan non-fungsional

- **Akurasi**: semua angka laporan dapat ditelusuri (drill-down) ke transaksi
  sumber; tidak ada rujukan sel/file luar; laporan tidak terbit bila pemeriksaan
  kunci gagal (neraca tidak seimbang, sel error).
- **Kinerja**: membuka WS untuk 50.000 transaksi < 3 detik; simpan satu baris
  < 1 detik (target awal, diukur pada golden file LK 2025).
- **Keamanan & isolasi**: akses berbasis peran; data satu klien tidak terlihat
  klien lain (sejak awal dirancang multi-klien); enkripsi transit & simpan;
  pencadangan harian; data file referensi klien diperlakukan rahasia.
- **Lokal**: Bahasa Indonesia, format Rupiah/tanggal Indonesia.
- **Kegunaan**: operasi utama lewat keyboard; tempel-dari-Excel; pengguna baru
  harus bisa menyelesaikan kertas kerja pertama dari file lama tanpa pelatihan panjang.
- **Tidak terkunci**: ekspor penuh (Excel/PDF/data) kapan saja.

## 14. Metrik keberhasilan (hipotesis awal)

| Metrik | Target awal |
| --- | --- |
| Reproduksi golden file LK 2025 (penjualan, HPP, laba kotor, laba setelah PPh 4(2), total ADJ) | Sama persis dari data sumber yang sama |
| Waktu menyusun kertas kerja satu periode vs Excel | Turun minimal 50% |
| Selisih Neraca/seimbang saat ekspor | 0 (dicegah sistem) |
| Rujukan rusak / file luar / sel error di laporan | 0 |
| Selisih equalisasi tanpa tindak lanjut saat review | 0 |
| Transaksi terkode otomatis setelah dua periode | Minimal 80% saran diterima |
| Pengguna menyelesaikan kertas kerja penuh di aplikasi (uji awal) | Minimal 80% |

## 15. Asumsi, risiko, dan pertanyaan terbuka

Sudah diasumsikan di versi 0.2 (silakan koreksi bila berbeda):

- Aplikasi adalah alat internal penyedia jasa untuk **banyak klien**, bukan satu
  perusahaan. Karena itu multi-klien dan isolasi data masuk sejak awal.
- Struktur COA & laporan bersifat **template per klien** (contoh garmen/manufaktur
  dari file), bukan universal.
- Pelaporan ke Coretax dan pembuatan ID billing dilakukan operator di sistem DJP;
  aplikasi hanya menghitung, mencatat, melacak status, dan mengarsipkan BPE.
- Tarif, PTKP, dan kelompok penyusutan fiskal di file adalah contoh konfigurasi
  periode 2025, wajib divalidasi terhadap ketentuan berlaku per tahun pajak.
- Autentikasi fase awal login-only: tidak ada register atau lupa password;
  akun dibuat lewat seed, satu sesi aktif per user (login perangkat lain
  mencabut sesi sebelumnya).

Pertanyaan terbuka:

1. Berapa skala awal (jumlah klien, WP OP per tahun) dan siapa operator Coretax?
2. Format baku buku penjualan/pembelian bulanan dan stok opname/HPP klien selain
   contoh file ini — format impor mana yang diprioritaskan?
3. Skema final UMKM yang berlaku untuk klien: PP 55 lama, PP 23/2025, atau skema
   lain per tahun pajak? Bagaimana entitas omzet pribadi pemilik (kasus Pak Frans
   pada file) diperlakukan?
4. Ekspor Excel wajib identik template KK 15 sheet, format LK 25 sheet, atau keduanya?
5. Perlu portal klien (unggah dokumen, pantau status) pada fase berapa?
6. Selain garmen/manufaktur, industri klien berikutnya apa (dagang/jasa)? Template
   LR mana yang perlu disiapkan?
7. Apakah perlu impor langsung rekening koran dan bank mana saja (BCA pada contoh)?

Risiko:

- Aturan perpajakan berubah (tarif, skema final, TER PPh 21). Mitigasi: semua
  tarif/skema konfigurasi bertanggal berlaku; hasil ditinjau konsultan pajak.
- Kualitas data sumber lama (kode float, nama customer/supplier berantakan,
  buku bulanan tumpang tindih). Mitigasi: laporan impor, normalisasi terarah,
  equalisasi FR-62.
- Pengguna terbiasa Excel. Mitigasi: antarmuka tabel gaya Excel + ekspor penuh.
- Kerahasiaan data klien di file referensi. Mitigasi: `docs/refs/` read-only di
  repo internal, nomor rekening tersamar di dokumen/UI demo.

## 16. Rencana rilis

Rencana fitur per modul ditulis di `docs/plans/`; fitur yang selesai
didokumentasikan di `docs/feat/`.

| Rilis | Isi | Hasil |
| --- | --- | --- |
| 0 — Dokumentasi | PRD ini, TRD, ERD, struktur `docs/feat` & `docs/plans` | Kesepakatan cakupan |
| 1 (MVP) | Klien & periode, COA + pemetaan + impor COA, buku kas/bank, buku penjualan/pembelian, WS + drill-down, ADJ manual & templat, aset tetap, NRC/LR komersial & fiskal, pemeriksaan inti, ekspor Excel kk + impor kertas kerja lama | Satu kertas kerja lengkap tanpa menyentuh rumus Excel; lulus golden file LK 2025 |
| 2 | Pajak bulanan penuh + PP 55 + equalisasi, subledger piutang/hutang, biaya non-mutasi & pivot bulanan, versi pajak, temuan, kunci periode, jejak audit, ekspor PDF | Seluruh isi kedua file Excel tercakup termasuk sheet khusus LK |
| 3 | Kalkulator SPT OP & Badan, checklist layanan `JASA.md`, billing–bayar–lapor–BPE, arsip dokumen, impor rekening koran & pengodean otomatis | Rantai jasa JASA 1–3 terkelola di aplikasi |
| 4 | Tax Planning (skenario, proyeksi, laporan), portal klien, perbandingan antar-periode, impor PDF | JASA 4 dan skala layanan |

## 17. Langkah berikutnya

1. Konfirmasi asumsi dan pertanyaan terbuka bab 15, terutama 1–4.
2. Keputusan database & auth terkunci di `docs/TRD.md` (PostgreSQL + Drizzle;
   cookie + refresh login-only). Sisa: penyimpanan file (D-3).
3. Kerjakan rencana `docs/plans/01`–`02` (setup klien/COA dan buku kas/bank)
   sebagai prototipe pertama; buku kas/bank dan WS adalah layar tersering dipakai.
4. Siapkan fixture golden file dari `LK - FINAL.xlsx` untuk menguji aturan bab 10.
