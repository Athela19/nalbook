# ERD — nalbook

Versi 0.2 · 19 Desember 2026 · Pasangan dari [`docs/TRD.md`](./TRD.md) bab 4 dan [`docs/PRD.md`](./PRD.md) bab 11.

Semua tabel memiliki `id` (UUID/identity), `dibuat_pada`, `diubah_pada`, dan
`dibuat_oleh`/`diubah_oleh` kecuali dinyatakan lain. Nominal selalu
`numeric(19,2)`. Kode akun selalu teks. Data periode selalu terikat
`klien_id` + `periode_id`.

## 1. Diagram relasi (inti)

```mermaid
erDiagram
    KLIEN ||--o{ PERIODE_BUKU : punya
    KLIEN ||--o{ ENGAGEMENT : dikerjakan
    KLIEN ||--o{ AKUN : "COA per klien"
    KLIEN ||--o{ TARIF_PAJAK : konfigurasi
    PERIODE_BUKU ||--o{ BUKU_KAS_BANK : berisi
    PERIODE_BUKU ||--o{ TRANSAKSI_BUKU : berisi
    BUKU_KAS_BANK ||--o{ TRANSAKSI_BUKU : sumber
    AKUN ||--o{ TRANSAKSI_BUKU : "akun lawan"
    PERIODE_BUKU ||--o{ FAKTUR_PENJUALAN : berisi
    PERIODE_BUKU ||--o{ BARIS_PEMBELIAN : berisi
    PERIODE_BUKU ||--o{ BIAYA_NON_MUTASI : berisi
    PERIODE_BUKU ||--o{ STOK_OPNAME : bukti
    PERIODE_BUKU ||--o{ JURNAL : berisi
    JURNAL ||--o{ BARIS_JURNAL : baris
    AKUN ||--o{ BARIS_JURNAL : diposting
    KLIEN ||--o{ ASET_TETAP : milik
    ASET_TETAP ||--o{ JADWAL_PENYUSUTAN : jadwal
    PERIODE_BUKU ||--o{ PAJAK_BULANAN : masa
    KLIEN ||--o{ OMZET_FINAL : "entitas omzet"
    PERIODE_BUKU ||--o{ KOREKSI_FISKAL : koreksi
    AKUN ||--o{ KOREKSI_FISKAL : atas akun
    ENGAGEMENT ||--o{ CHECKLIST_LAYANAN : sublayanan JASA
    ENGAGEMENT ||--o{ PERHITUNGAN_SPT : hasil
    ENGAGEMENT ||--o{ PEMBAYARAN_PAJAK : billing-bayar
    ENGAGEMENT ||--o{ PELAPORAN_SPT : coretax-BPE
    KLIEN ||--o{ DOKUMEN_ARSIP : arsip
    PERIODE_BUKU ||--o{ TEMUAN : review
    PERIODE_BUKU ||--o{ BATCH_IMPOR : sumber
    PENGGUNA ||--o{ JEJAK_AUDIT : pelaku
```

## 2. Tabel utama

### Pengguna — terimplementasi (satu tabel, login-only)

Tabel organisasi/`pengguna_organisasi` pada rancangan awal **ditunda** ke
modul 01 lanjutan; fase auth saat ini hanya memakai satu tabel berikut
(migrasi Drizzle `0000`, lihat `docs/feat/00-auth-login.md`):

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `users` | `id` uuid PK, `email` varchar(320) unik, `name`, `password_hash` (Argon2id), `role` varchar default `admin`, `is_active` bool default true | Login identifier = email; akun hanya dari seed, tidak ada register |
| `users` (sesi) | `refresh_token_hash`, `refresh_token_prev_hash`, `refresh_token_prev_rotated_at`, `refresh_token_expires_at` | Satu sesi aktif per user; hanya hash token yang disimpan |
| `users` (pengaman) | `failed_login_count` int, `locked_until`, `last_login_at`, `created_at`, `updated_at` | Kunci 15 menit setelah 5× gagal login |

### Klien dan periode — terimplementasi (migrasi `0001`, lihat `docs/feat/01-setup-klien-periode.md`)

Tanpa tabel `organisasi` pada fase ini (keputusan skema yang disetujui
pemilik); keenam tabel modul 01 dibuat oleh migration `0001`, namun
UI/service baru tersedia untuk `klien` dan `periode_buku`.

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `klien` | `id`, `nama`, `npwp` (unik bila terisi), `jenis_wp` (`badan`/`orang_pribadi`), `bentuk_usaha?`, `industri?`, `alamat?`, `aktif`, `created_by`/`updated_by` FK `users` | WP Badan/OP (JASA.md) |
| `periode_buku` | `klien_id` FK cascade, `nama`, `tanggal_mulai`, `tanggal_akhir`, `status` (`draft`/`review`/`terkunci`), audit `created_by`/`updated_by` | Unik `(klien_id, tanggal_mulai)`; check akhir ≥ mulai |
| `engagement` | `klien_id`, `periode_buku_id`, `tahun_pajak`, `paket_jasa` (`spt_op`, `spt_badan`, `spt_masa`, `tax_planning`, kombinasi), `status` | Satu engagement = satu paket layanan per tahun |
| `checklist_layanan` | `engagement_id`, `kode_sublayanan` (dari JASA.md, mis. `op-hitung`, `masa-pph21-lapor`), `status`, `penanggung_jawab_id`, `selesai_pada` | Dibuat otomatis dari paket jasa (FR-83) |

### Master

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `akun` | `klien_id` FK cascade, `kode` teks, `nama`, `tipe` (`aset`/`hutang`/`modal`/`pendapatan`/`hpp`/`biaya`/`grup`/`ikhtisar`), `saldo_normal` (`debet`/`kredit`, nullable khusus grup), `induk_id` FK nullable, `aktif`, `baris_nrc_id`/`baris_lr_id`/`baris_nrc_pajak_id`/`baris_lr_pajak_id` FK nullable, audit `created_by`/`updated_by` | Unik `(klien_id, kode)`; pemetaan laporan adalah FK, bukan teks (FR-04). Kepala akun WS (1100, 1150, …) = `tipe='grup'`. Tabel sudah dibuat (migrasi `0001`); UI/service CRUD COA manual tersedia sejak langkah 3 modul 01 (20 Des 2026), pemetaan laporan menyusul |
| `baris_laporan` | `klien_id` FK cascade, `jenis` (`nrc`/`lr`/`nrc_pajak`/`lr_pajak`), `kode`, `nama`, `urutan`, `induk_id` FK nullable, `perlakuan` (`aset`/`hutang_modal`/`pendapatan`/`hpp`/`biaya`/`subtotal`/`lainnya`), audit | Unik `(klien_id, jenis, kode)`. Template per klien disalin dari template 39 baris (FR-04/FR-07 sebagian, 20 Des 2026); dropdown pemetaan di form COA tersedia, UI kelola baris laporan menyusul |
| `tarif_pajak` | `klien_id` FK nullable (null = global), `jenis` (`pph21_tetap`, `pph21_tidak_tetap`, `pph21_tenaga_ahli`, `pph22`, `pph23`, `pph25`, `pph26`, `pph4_2_final`, `final_umkm`, `pph_badan`, `ptkp`, `tarif_progresif_op`), `berlaku_dari`, `berlaku_sampai?`, `tarif_persen` numeric, `parameter` jsonb, `batch_impor_id` FK nullable (flag rollback impor, migration `0003`, disetujui 22 Des 2026), audit | BR-06…BR-08 sebagai konfigurasi (FR-08) — CRUD global + per klien tersedia di `/tarif` (22 Des 2026) dengan standar UI `docs/DESIGN.md`; `parameter` = objek JSON bebas opsional tahap ini, bentuk typed per jenis menyusul di modul pemakai (06/08); rentang tumpang tindih sejenis+secakupan ditolak service |
| `saldo_awal_akun` | PK komposit `(periode_id, akun_id)` FK cascade, `debet`/`kredit` numeric(19,2) | Check tidak keduanya > 0; total per periode harus D = K (FR-06) — editor per periode tersedia sejak 20 Des 2026 (akun grup/ikhtisar dikecualikan) |

### Transaksi sumber

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `buku_kas_bank` | `periode_id`, `nama` (mis. nama rekening tersamar untuk tampilan), `akun_id`, `jenis` (`bank`/`kas`/`marketplace`), `bank`, `nomor_rekening` (tersimpan terenkripsi/terbatas) | Pengganti BANK A–D, KAS BESAR, Tokped |
| `transaksi_buku` | `periode_id`, `buku_id`, `tanggal`, `keterangan`, `pihak_nama`, `akun_lawan_id`, `uang_masuk`, `uang_keluar`, `batch_impor_id`, `nomor_baris_sumber` | Satu jurnal derivasi per baris (TRD 5.1) |
| `faktur_penjualan` | `periode_id`, `tanggal`, `no_faktur`, `tipe_penjualan`, `tipe_transaksi`, `customer_nama`, `customer_id` (master pihak setelah deduplikasi), `barang`, `qty`, `harga`, `ongkir`, `diskon_konsinyasi_fee`, `pph_makloon`, `akun_penjualan_id`, `akun_piutang_id`, `batch_impor_id` | Buku Penjualan file (FR-18) |
| `baris_pembelian` | `periode_id`, `masa` (1–12), `kategori` (`bahan_baku`, `maklun_potong`, `maklun_jahit`, `maklun_printing`, `maklun_dtf`, `maklun_steam`, `barang_jadi`, `fob`, `perlengkapan_produksi`, `bahan_tambahan`, `claim_*`), `akun_id`, `akun_hutang_id`, `nominal`, `batch_impor_id` | Rekap Buku Beli (FR-19); level faktur pembelian menyatu di sini bila tersedia |
| `biaya_non_mutasi` | `periode_id`, `tanggal`, `keterangan`, `akun_id`, `debet`, `kredit`, `pihak_nama` | Biaya dinas/event tanpa mutasi (FR-20) |
| `stok_opname` | `periode_id`, `akun_persediaan_id`, `jenis` (`bahan_baku`/`wip`/`barang_jadi`/`sample`), `nominal`, `tanggal_opname`, `dokumen_id` | Sumber persediaan akhir ADJ |

### Jurnal dan kertas kerja

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `jurnal` | `periode_id`, `nomor`, `tanggal`, `keterangan`, `kategori` (`kasbank` derivasi, `penjualan`, `pembelian`, `persediaan`, `reclass`, `hutang_pajak`, `penyusutan`, `manual`), `sumber_tipe`, `sumber_id`, `batch_impor_id` | ADJ manual & derivasi sama bentuknya |
| `baris_jurnal` | `jurnal_id`, `akun_id`, `debet`, `kredit`, `urut` | Validasi ΣD = ΣK per jurnal |
| `rekonsiliasi_akun` | `periode_id`, `akun_id`, `saldo_menurut_bukti`, `catatan` | Kolom Z/AA WS file (FR-32) |
| `data_ori_baris` | `periode_id`, `jenis_laporan`, `baris_nama`, `kolom` (`komersil`/`aset` dsb.), `nilai` | Angka internal klien untuk komparasi (FR-73) |

Neraca lajur, pivot bulanan, subledger piutang/hutang adalah **query** atas
`baris_jurnal` + `transaksi_buku`/`faktur_penjualan`/`baris_pembelian`
(TRD bab 4–5), bukan tabel tersimpan.

### Aset tetap dan pajak

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `aset_tetap` | `klien_id`, `kelompok`, `jenis`, `nama`, `tanggal_perolehan`, `masa_manfaat_bulan`, `harga_perolehan`, `penambahan`, `metode`, `tarif_komersial`, `tarif_fiskal`, `akun_aset_id`, `akun_akumulasi_id`, `akun_biaya_id`, `jenis_harta` (`berwujud`/`tidak_berwujud`) | PENYUSUTAN file (FR-50) |
| `jadwal_penyusutan` | `aset_id`, `periode_id`, `penyusutan_komersial`, `akumulasi_komersial`, `nbv_komersial`, `penyusutan_fiskal`, `akumulasi_fiskal`, `nbv_fiskal` | Dihitung ulang dari tarif & tanggal (BR-06) |
| `pajak_bulanan` | `klien_id`, `periode_id`, `masa`, `jenis_pajak`, `kategori` (tetap/tidak_tetap/tenaga_ahli dll.), `dpp`, `tarif_pakai_id` → `tarif_pajak`, `pajak` | Unik `(periode_id, masa, jenis, kategori)` |
| `omzet_final` | `periode_id`, `entitas_omzet` (teks per klien), `masa`, `omzet_buku`, `omzet_terlapor`, `tarif_pakai_id`, `pajak_terutang`, `status_terlapor` | PP 55 file (FR-61); entitas >1 didukung |
| `bukti_potong` | `klien_id`, `periode_id`/`masa`, `jenis_pajak`, `penerima_nama`, `npwp_penerima`, `dpp`, `pajak_dipotong`, `dokumen_id` | Untuk SPT Masa & OP (FR-64) |
| `koreksi_fiskal` | `periode_id`, `akun_id`, `nominal`, `arah` (`positif`/`negatif`), `alasan`, `jenis_perbedaan` (`tetap`/`temporer`) | BR-09 (FR-72) |

### SPT, penyelesaian, arsip, kontrol

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `perhitungan_spt` | `engagement_id`, `jenis` (`op`/`badan`), `parameter` (JSON hasil: PTKP/PKP/kredit/kompensasi), `pajak_terutang`, `kredit_pajak`, `kurang_bayar`, `dihitung_pada`, `perlu_hitung_ulang` bool | TRD 5.5 |
| `pembayaran_pajak` | `engagement_id`, `jenis_pajak`, `masa`, `nominal`, `kode_billing`, `status_bayar`, `tanggal_bayar`, `channel_bayar` | Dicatat dari Coretax (FR-84); aplikasi tidak membuat billing DJP |
| `pelaporan_spt` | `engagement_id`, `jenis_pajak`, `masa`, `tanggal_lapor`, `status_djp`, `bpe_dokumen_id`, `tanggal_serah_bpe` | Coretax manual (FR-85) |
| `dokumen_arsip` | `klien_id`, `periode_id` nullable, `engagement_id` nullable, `kategori` (`bukti_potong`, `billing`, `bukti_bayar`, `bpe`, `lk_final`, `spt_final`, `tax_planning`, `stok_opname`, `lainnya`), `object_key` storage, `nama_file` | FR-86 |
| `temuan` | `periode_id`, `kategori` (14 kategori NOTES file, bab PRD FR-91), `temuan`, `tindak_lanjut`, `status`, `penanggung_jawab_id`, `akun_id`/`transaksi_ref` nullable | Pengganti NOTES |
| `skenario_tax_planning` | `klien_id`, `nama`, `asumsi` (JSON: penjualan/biaya/laba per tahun), `hasil` (JSON beban pajak), `dokumen_id` nullable | FR-87 |
| `batch_impor` | `klien_id` (konteks, nullable), `jenis_file` (`klien`/`akun`/`tarif`), `nama_file_asli`, `status` (`diproses`/`ter-commit`/`gagal`), `jumlah_baris`, `jumlah_ditolak`, `laporan` (JSON ringkas rollback) | TRD bab 6; `id`-nya adalah flag rollback chunking — tabel target (`klien`, `akun`, `tarif_pajak`) menyimpan `batch_impor_id` |
| `jejak_audit` | `pengguna_id`, `organisasi_id`, `aksi`, `entitas`, `entitas_id`, `sebelum`/`sesudah` (JSON ringkas), `waktu` | Append-only (FR-93) |

## 3. Aturan integritas penting

1. `akun (klien_id, kode)` unik aktif; normalisasi impor wajib menyelesaikan
   tabrakan sebelum commit (kasus `6200.02` Gaji vs Upah pada file).
2. Σ debet = Σ kredit per `jurnal`; Σ saldo awal D = K per periode.
3. `transaksi_buku` dengan `uang_masuk` dan `uang_keluar` keduanya > 0 ditolak
   (satu transaksi satu arah; transfer antar-buku memakai ayat silang FR-17).
4. Periode `terkunci` menolak tulis kecuali peran reviewer dengan alasan audit.
5. `pajak_bulanan` dan `omzet_final` hanya memakai `tarif_pajak` yang berlaku
   pada masanya; mengubah tarif setelah hitung menandai hasil “perlu hitung ulang”.
