# TRD — nalbook: Rancangan Teknis

Versi 0.2 · 19 Desember 2026 · Status: draf, keputusan bertanda **[putuskan]** menunggu konfirmasi pemilik
Acuan: [`docs/PRD.md`](./PRD.md) (kebutuhan FR/BR), [`docs/ERD.md`](./ERD.md) (model data),
[`docs/refs/`](./refs) (file referensi), katalog jasa di `docs/refs/JASA.md`.

## 1. Tujuan dokumen

Menjabarkan **bagaimana** aplikasi dibangun. Kebutuhan di PRD, skema di ERD,
standar UI daftar di DESIGN, status di roadmap — tidak diulang di sini.

## 2. Stack

Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5, Tailwind CSS 4.
Status implementasi per komponen: `docs/plans/00-roadmap.md` dan `docs/feat/`
— tidak dicatat di sini agar tidak basi.

Konvensi Next.js (detail: `node_modules/next/dist/docs/`):

- Halaman/layout **Server Components** default; interaktivitas browser memakai
  **Client Components** (`"use client"`).
- Form memakai **Server Actions**; upload/impor, ekspor, endpoint file memakai
  **Route Handlers** (`app/**/route.ts`).
- Data hanya diakses dari server; secret tidak pernah dikirim ke client.

## 3. Keputusan arsitektur

### 3.1 Bentuk aplikasi: modular monolith di Next.js

Satu aplikasi Next.js App Router, dipisah per modul domain (bukan microservice):

```
app/                      # routing saja (tipis)
  (authenticated)/        # layout ber-login: beranda, klien, kertas kerja, pajak, SPT, arsip
  api/                    # route handlers: impor, ekspor, unduh/unggah dokumen
src/
  server/                 # data layer & business logic (server-only)
    db/                   # skema & klien DB
    auth/                 # sesi & peran
    klien/ akun/ barislaporan/ tarif/ impor/   # per domain; tambah seiring modul
  components/ui/          # UI bersama (grid, modal, field, sidebar)
  lib/                    # util klien: messages.ts, impor.ts, opsi-klien.ts
```

Aturan: `app/` tidak berisi logika bisnis; logika di `src/server/<domain>/`
(service + validation), dapat diuji tanpa HTTP. Komunikasi lewat service/DB,
bukan antar-route-handler.

### 3.2 Stack yang diusulkan

| Kebutuhan | Pilihan | Alasan / status |
| --- | --- | --- |
| Database | PostgreSQL via `DATABASE_URL` (hosted Neon, `sslmode=require`) ✅ | Agregasi WS/pivot/equalisasi berat di sisi SQL. Tanpa Docker (keputusan pemilik). |
| ORM & migrasi | Drizzle ORM + drizzle-kit ✅ (bukan Prisma) | Query builder + SQL mentah untuk agregasi kompleks; skema TS sesuai stack. |
| Auth | Custom cookie + JWT (`jose`) + refresh token ✅ (bukan Auth.js) | Login-only tanpa register, satu tabel `users` (bab 8.1). |
| Penyimpanan file | Object storage kompatibel S3 (MinIO lokal/dev, S3 prod), diakses lewat satu interface `Storage` | Dokumen arsip, BPE, file impor mentah. **[putuskan: provider]** |
| Excel baca | SheetJS (`xlsx`) ✅ | Terpasang untuk modal impor shared (parse sheet pertama di client); membaca semua sheet KK/LK, tanggal serial Excel, paste dua arah menyusul di importer per jenis. |
| Excel tulis | ExcelJS ✅ | Terpasang untuk template impor; styling ekspor (header, format rupiah, lebar kolom, freeze pane) meniru file referensi menyusul di profil ekspor. |
| PDF | Cetak dari halaman laporan (`window.print` + stylesheet) v1; generator PDF bila perlu **[putuskan]** | Hindari dependensi berat di awal. |
| Uang | `numeric(19,2)` di DB; desimal string/`decimal.js` di TS | BR-12: bukan float JS. |
| Kisi data | Komponen tabel custom + virtualisasi baris untuk grid besar **[putuskan: library grid]** | Buku kas bisa 50.000 baris/periode (PRD bab 13). |
| Pengujian | Vitest (unit engine), integrasi impor golden file, Playwright (e2e, fase lanjut) | Lihat bab 10. |
| Dev lokal | PostgreSQL eksternal via `DATABASE_URL`; **tanpa Docker** ✅ | `sslmode=require` untuk hosted PG yang mewajibkan SSL; Pool aplikasi memasang SSL untuk host non-loopback. |

Tidak ada dependensi yang ditambahkan sebelum rencana di `docs/plans/` terkait
dijalankan; setiap penambahan dicatat di file `docs/feat/`-nya.

## 4. Model data (ringkasan; detail di ERD.md)

Prinsip:

1. **Semua data terikat klien** (`klien_id`) dan, untuk data periode, **periode buku**
   (`periode_id`). Query modul selalu difilter keduanya — isolasi multi-klien
   bukan tempelan (PRD FR-01, bab 13).
2. **Kode akun adalah teks** (`varchar`), unik per klien. Kepala/kategorisasi
   dipertahankan sebagai akun bertipe `grup` (1100, 1120, 1150, dst.) seperti WS.
3. **Transaksi sumber adalah fakta**; jurnal adalah derivasi yang dapat dibuat
   ulang. Setiap baris jurnal menyimpan `sumber_tipe` + `sumber_id` agar
   drill-down (FR-31) dan pembuatan ulang ADJ otomatis (FR-43) tetap konsisten.
4. **Nominal** `numeric(19,2)`; tanggal `date`; created/updated oleh + waktu
   pada semua tabel yang bisa diubah.

Entitas, kolom, kunci unik, dan indeks rancangan: **`docs/ERD.md`** (satu-satunya
sumber; bab ini tidak menduplikasinya).

Derivasi, bukan tabel utama: neraca lajur, pivot bulanan, subledger piutang/hutang,
equalisasi, dan laporan adalah **query agregasi** atas tabel fakta + pemetaan akun.
Snapshot hasil hanya disimpan setelah periode dikunci (untuk PDF/ekspor yang
reproduktibel), bukan untuk perhitungan harian.

## 5. Mesin perhitungan

### 5.1 Jurnal derivasi (BR-01, BR-02)

- Buku kas/bank: satu baris `transaksi_buku` → satu jurnal 2 baris
  (akun buku × akun lawan) dengan `sumber_tipe='transaksi_buku'`.
  Uang masuk: D akun buku / K akun lawan. Uang keluar: kebalikannya.
- Penjualan: faktur → jurnal pada tanggal faktur:
  D piutang dagang (neto setelah diskon/konsinyasi/fee dan PPh makloon sesuai
  kolom file), K penjualan (per kode akun penjualan), dengan ongkir ke
  pendapatan/biaya pengiriman mengikuti pemetaan klien.
- Pembelian: rekap per kategori per masa (atau per faktur pembelian bila tersedia)
  → D pembelian/persediaan/biaya maklun, K hutang dagang/maklun.
- Pembayaran piutang/hutang lewat kas sudah tercakup BR-02 — tidak diakui ulang.
- ADJ manual/templat: jurnal biasa dengan `kategori` sesuai ERD §Jurnal.
  Jurnal templat yang bersumber modul (penyusutan, hutang pajak, penjualan dari
  buku) dibuat/diubah oleh service modulnya; input manual mengunci nominalnya.

### 5.2 Neraca lajur (BR-03)

WS adalah agregasi `baris_jurnal` per akun untuk satu periode, dipecah per
`sumber_tipe`/buku untuk kolom mutasi seperti file:
saldo awal (dari saldo awal akun, FR-06) + ΣD/ΣK per sumber + ΣD/ΣK ADJ →
total D/K → saldo akhir D atau K. Saldo awal periode berikutnya = saldo akhir
periode sebelumnya yang dikunci (atau saldo awal baru dari template).

Kolom rekonsiliasi (FR-32) membandingkan saldo akhir akun dengan bukti eksternal
per akun: saldo buku kas vs rekening koran, piutang vs subledger, persediaan vs
stok opname, hutang vs subledger. Bukti disimpan sebagai angka terinput
(`rekonsiliasi_akun` per periode/akun) — sumbernya impor atau ketik manual.

### 5.3 Laporan (BR-04, BR-05, BR-09)

- Pemetaan akun → baris disimpan sebagai empat FK (`baris_nrc_id`, `baris_lr_id`,
  `baris_nrc_pajak_id`, `baris_lr_pajak_id`), bukan teks (FR-04, ERD §Master).
- NRC: Σ akun per baris aset (sisi D−K) dan hutang/modal (K−D); baris laba
  periode berjalan dihitung dari LR dan ditambah ke modal di NRC.
- LR manufaktur: baris-baris pembelian/persediaan diambil dari saldo akun
  persediaan & pembelian sesuai pemetaan khusus HPP (FR-71): persediaan awal
  = saldo awal akun persediaan, persediaan akhir = −saldo akhir akun persediaan,
  pembelian = saldo akun pembelian. Pemetaan ini bagian dari template klien,
  bukan rumus global.
- Komersial/Koreksi/Fiskal: Fiskal = Komersial + koreksi (BR-09) dari tabel
  `koreksi_fiskal` per akun; % penjualan = baris ÷ penjualan komersial.
- Versi pajak: agregasi ulang lewat FK versi pajak (`baris_nrc_pajak_id`/
  `baris_lr_pajak_id`), bukan dari teks klasifikasi.
- Komparasi Data ORI (FR-73): angka internal klien diimpor sebagai dataset
  terpisah (`data_ori_baris`: laporan, baris, kolom, nilai) lalu dibandingkan
  baris per baris; selisih adalah hasil query, bukan sel formula.

### 5.4 Pajak (BR-06…BR-08, FR-60…FR-63)

- `tarif_pajak` bertanggal berlaku: `jenis`, `berlaku_dari`, `berlaku_sampai`,
  `tarif_persen`, `parameter` (objek kecil ter-typed per jenis, mis. batas
  omzet final UMKM, kelompok aset fiskal, PTKP per status). Keputusan
  22 Des 2026 (FR-08 tahap awal): `parameter` disimpan sebagai objek JSON
  bebas opsional; bentuk typed per jenis ditentukan saat modul pemakainya
  dikerjakan (06/08), bukan sekarang. Rentang berlaku yang tumpang tindih
  untuk `jenis` + cakupan (`klien_id`/global) yang sama ditolak service,
  agar lookup tarif berlaku selalu tunggal.
- `pajak_bulanan` dihitung dari DPP terinput/impor × tarif berlaku pada masa itu.
  Nilai contoh file (tetap 6% dari DPP, tenaga ahli 2,5%, PPh 23 2%, final 0,5%)
  hanya menjadi baris konfigurasi awal, dapat diubah per klien/masa.
- `omzet_final` per entitas omzet (klien dapat punya >1, kasus Pak Frans pada
  file): omzet buku, omzet terlapor, terutang, status. Entitas omzet = kolom
  bebas per klien, bukan akun.
- Hutang pajak masa Desember dijurnal otomatis dari `pajak_bulanan` masa 12
  (dan PPh 4(2) final dari `omzet_final`) ke akun hutang pajak pemetaan klien.
- Equalisasi (FR-62) adalah query berpasangan terdefinisi:
  (rekap pajak masa vs mutasi akun gaji/upah/biaya terkait),
  (penjualan LR vs DPP omzet final), (tenaga ahli+maklun vs DPP PPh 21 tenaga ahli).
  Hasilnya disimpan sebagai baris `temuan`/penjelasan, bukan angka edit di laporan.

### 5.5 SPT dan Tax Planning (FR-80…FR-87, rilis 3–4)

- Perhitungan sebagai fungsi murni atas data periode + tarif konfigurasi:
  OP — PTKP per status, PKP, tarif progresif, kredit bukti potong;
  Badan — laba fiskal, kompensasi kerugian, tarif badan vs final UMKM,
  kredit PPh 22/23/25, PPh 29.
- Hasil tersimpan sebagai `perhitungan_spt` (parameter & hasil) agar draft SPT
  dapat dicetak ulang tanpa menghitung ulang dari data yang mungkin sudah berubah;
  perubahan data setelah hitung menandai draft “perlu hitung ulang”.
- Checklist, billing, pembayaran, pelaporan/BPE adalah data pencatatan biasa
  (bab 4), tidak ada panggilan API ke DJP/Coretax.
- Tax Planning: `skenario_tax_planning` menyimpan asumsi proyeksi (penjualan,
  biaya, laba) dan hasil hitung; laporan digabung dari temuan & equalisasi.

## 6. Impor Excel

Endpoint: `POST /api/impor/:jenis/{start,chunk,complete,abort}`. File di-parse
di client (SheetJS, sheet pertama); server memvalidasi dan memproses per chunk
dengan flag `batch_impor_id`.

1. **Deteksi jenis file** dari nama sheet & baris header
   (KK 15 sheet, buku penjualan, buku pembelian bulanan, WS bulanan internal,
   mutasi bank, stok opname, data ORI laporan).
2. **Pemetaan kolom** tersimpan per `(klien_id, jenis_file, nama_sheet)` —
   pengguna memetakan header sumber ke kolom tujuan sekali, dipakai berikutnya.
3. **Pratinjau & validasi** sebelum chunk dikirim: baris ditolak/diperbaiki
   ditampilkan dengan nomor baris sumber dan alasannya (FR-94, FR-05). Status
   batch: `diproses | ter-commit | gagal`; kegagalan di tengah me-rollback
   semua baris yang sudah ter-flag, bukan commit parsial diam-diam.
4. **Normalisasi wajib**:
   - Kode akun float → teks 2 desimal (`1170.08999…` → `1170.08`,
     `6200.17100003` → `6200.17`), lalu cek tabrakan
     (`6200.02` untuk Gaji **dan** Upah pada contoh file wajib diputus pengguna:
     buat kode baru / gabung), nama di-trim, kode kosong/ganda dilaporkan.
   - Tanggal serial Excel (mis. 45660, 45972) → `date`; tanggal 0/1900 → error
     yang harus diperbaiki.
   - Angka teks format Indonesia (titik ribuan, koma desimal, `()` negatif)
     → desimal; baris total/subtotal file (mis. baris “TOTAL”, “Selisih”)
     dilewati dengan daftar sheet/baris yang dilewati.
5. **Idempotensi**: kunci unik + hash konten baris per batch mencegah impor
   ganda; impor ulang hanya menimpa batch berstatus `diproses`.
6. Setiap baris terimpor menyimpan `batch_impor_id` + nomor baris sumber untuk
   penelusuran (seperti drill-down FR-31).

Modal impor shared (`src/components/ui/ImportModal.tsx`, modul 11 sebagian):
alur format data (header bertanda * untuk kolom wajib) + unduh template (ExcelJS) → unggah & parse di client
(SheetJS) → preview + validasi per baris → proses **chunking dinamis per request** (<100 baris: 20/chunk; 100–1000: 200/chunk; >1000: 2000/chunk), progress bar sesuai baris ter-ACK, tanpa retry.
Tiap chunk di-insert langsung dalam satu transaksi per chunk dengan flag
**`batch_impor_id` = id baris `batch_impor`; kegagalan (validasi/duplikat/network)
memicu abort otomatis yang menghapus semua baris berflag itu dan menandai batch
`gagal` (rollback kompensasi — bukan satu transaksi lintas request). Menu
Impor & Ekspor di sidebar dihapus; impor selalu modal di halaman modulnya.
Ekspor per-menu memakai modal progress (`ExportModal`): klik Export langsung
memulai pengambilan **chunking dinamis yang sama** (chunk pertama probe 1 baris
untuk total, lalu 20/200/2000 per chunk mengikuti total), progress bar sesuai
baris ter-ACK, tanpa retry; selesai → unduh CSV kolom tampil terfilter (format
lama dipertahankan) + alert hasil. Profil ekspor Excel penuh tetap modul 11.

Kertas kerja lama (FR-94) memakai jalur sama: buku kas dari sheet BANK/KAS,
ADJ dari sheet ADJ, aset dari PENYUSUTAN, DPP dari PAJAK.

## 7. Ekspor Excel & PDF (profil penuh; ekspor CSV per-menu di bab 6)

- **Profil ekspor** sebagai konfigurasi nama sheet → query:
  profil `kertas-kerja` (15 sheet KK) dan profil `lk-final` (25 sheet LK termasuk
  gabungan kas, rekap piutang/hutang, PP 55, equalisasi). Kolom dan urutan
  mengikuti file referensi; judul dari klien/periode (bukan teks tertanam file).
- Nilai selalu ditulis; rumus hanya untuk total sederhana bila profil memintanya
  (keputusan per profil, bab 11 D-5) **[putuskan]**.
- Ekspor adalah Route Handler yang men-stream file `.xlsx`; PDF laporan dari
  halaman cetak laporan yang sama (bab 3.2).
- Ekspor dilarang bila pemeriksaan kunci gagal (FR-90): UI menampilkan daftar
  pemeriksa yang gagal, bukan file dengan selisih diam-diam.

## 8. Keamanan dan otorisasi

| Peran | Cakupan |
| --- | --- |
| Admin konsultan | Semua klien, pengguna, tarif global |
| Staf pembukuan | Kertas kerja klien yang ditugaskan (input/impor/ADJ) |
| Staf pajak | Pajak bulanan, SPT, checklist, arsip pajak klien yang ditugaskan |
| Reviewer | Baca semua modul klien tugasnya, temuan, kunci/buka periode |
| Klien (baca, fase 4) | Hanya kliennya sendiri: status layanan, BPE, LK final |

Penegakan: pemeriksaan peran dan `klien_id` ada di layer service server; UI
hanya menyembunyikan menu. Service menerima konteks `{ pengguna_id, peran }`
ditambah filter `klien_id`/`periode_id`. Upload dokumen divalidasi tipe/ukuran
dan dilayani lewat Route Handler berotorisasi (bukan URL publik).
`jejak_audit` mencatat `pengguna_id`, aksi, entitas, sebelum/sesudah ringkas
(untuk nominal: nilai lama/baru).

### 8.1 Autentikasi login-only (terimplementasi, `docs/feat/00-auth-login.md`)

- **Tanpa register.** Akun dibuat lewat `npm run db:seed` dari env lokal
  (`SEED_ADMIN_NAME/EMAIL/PASSWORD`; default email `admin@nalbook.local`,
  `role=admin`). Password tidak pernah ditulis di repo — hanya hash Argon2id.
- **Access token:** JWT HS256 (`jose`) 15 menit, payload `{sub, role}`,
  cookie `nalbook_access` httpOnly `Path=/`. Masa berlaku dihitung dari
  waktu token dibuat, bukan waktu user login — entah cookie masih ada
  atau tidak, server akan menolak JWT setelah 15 menit. Cookie access
  kini dipasang max-age 7 hari agar browser tetap mengirimkannya pada
  request halaman, sehingga pengguna tidak langsung dilempar ke login
  begitu token sudah habis; server tetap menolak JWT kadaluwarsa (15 menit),
  tetapi jalur refresh masih bisa dipanggil (lihat "Penjagaan").
- **Refresh token:** opaque 7 hari, cookie `nalbook_refresh` httpOnly
  `Path=/api/auth`; di DB hanya hash HMAC-nya pada baris `users` yang sama
  (satu sesi aktif per user). Rotasi setiap refresh; replay token lama
  ditoleransi 10 detik (refresh ganda), setelah itu sesi dicabut.
- **Endpoint:** `POST /api/auth/login | refresh | logout`,
  `GET /api/auth/me`. Error login generik; 5× gagal → kunci 15 menit
  (kolom `failed_login_count`/`locked_until` di `users`).
- **Format response seragam:** semua endpoint membalas envelope
  `{ ok, data }` (sukses) atau `{ ok: false, code, message }` (gagal)
  lewat helper `src/server/api/response.ts`. Seluruh teks pesan response
  hanya boleh berada di satu file `src/lib/messages.ts` (diimpor server
  dan client; client menampilkan `message` dari API, fallback ke konstanta
  yang sama). Teks UI statis bukan response dan tetap di komponen.
- **CRUD lewat API:** semua operasi data (termasuk pencarian, filter,
  sortir, pagination) dieksekusi server lewat API route; client hanya
  menangani UI dan memanggil API (pencarian ter-debounce 400ms).
  Halaman tidak mengakses database langsung untuk CRUD. Di dalam
  halaman utama tiap modul tidak ada page terpisah untuk detail, edit,
  hapus, import, atau export — semuanya modal di halaman utama
  (route placeholder menu modul tetap berupa halaman utama modulnya).
- **Penjagaan:** `proxy.ts` hanya optimistic check cookie; verifikasi di DAL
  `getCurrentUser()` (JWT + user aktif, di-cache per request). Client
  (`SessionRefresher` di layout terproteksi) refresh proaktif sebelum JWT
  habis; respons 401 memicu satu refresh lalu request diulang sekali.
  Refresh gagal → `/login`. Endpoint `/api/auth/*` tidak dibungkus.
  Mekanisme rinci: `docs/feat/00-auth-login.md`.
- **Env:** `DATABASE_URL`, `AUTH_SECRET` (≥32 karakter, untuk signing JWT
  dan HMAC refresh), `SEED_ADMIN_*`. Lihat `.env.example`.
- **UI:** login terang saja, warna hanya token `app/globals.css`. Detail
  visual/komponen bersama: `docs/DESIGN.md` dan `docs/feat/00-auth-login.md`.
  Request API tanpa sesi membalas 401 envelope (Proxy hanya mengarahkan
  route halaman). Semua komponen client di `src/components/ui/`.
  Halaman daftar mengikuti `docs/DESIGN.md`; navigasi hanya sidebar, menu
  modul belum dibuat berupa route placeholder.

## 9. Kinerja dan batasan

- Agregasi WS/laporan dilakukan di SQL (`GROUP BY akun, sumber`) dengan indeks
  bab 4; refreshing satu akun ≤1 detik pada volume PRD bab 13.
- Grid buku kas/bank memakai pagination server + render bertahap; tempel-dari-
  Excel diproses di client menjadi baris batch, commit per batch.
- Impor besar berjalan **per chunk dinamis** (<100 baris: 20/chunk;
  100–1000: 200/chunk; >1000: 2000/chunk) dengan flag `batch_impor_id` +
  rollback kompensasi saat gagal (bab 6); tanpa batas ukuran file/baris dan
  tanpa retry. Batch `diproses` yatim (>30 menit) dibersihkan otomatis saat
  batch import berikutnya dimulai (hapus berflag + status `gagal`/alasan
  `orphan`).
- Ekspor per-menu: chunking dinamis bab 6 (tanpa retry); endpoint list
  menerima `pageSize` 1–2000 untuk chunk ekspor (UI grid tetap 10/25/50).
- Tidak ada cache hasil laporan sebelum periode dikunci; setelah dikunci,
  snapshot ekspor disimpan sebagai dokumen arsip.

## 10. Pengujian dan bukti selesai

1. **Unit** — fungsi murni: normalisasi kode akun, tanggal serial, penyusutan
   pro-rata, HPP manufaktur, koreksi fiskal, pajak bulanan, PP 55, PPh OP/Badan.
2. **Golden file** — fixture dari `docs/refs/LK - FINAL.xlsx`:
   masukan = data sumber yang sama (buku kas, buku jual/beli, ADJ, pajak);
   keluaran wajib sama dengan toleransi ±Rp1:
   penjualan komersial **Rp1.495.119.799,99**, HPP **Rp1.154.851.769,97**,
   laba kotor **Rp340.268.030,02**, PPh 4(2) **Rp7.475.599**,
   laba setelah PPh 4(2) **−Rp22.023.594,26**, total ADJ debet = kredit
   **Rp1.918.765.902,10**, NRC seimbang, hutang pajak Desember
   (PPh 21 **Rp2.380.938**, PPh 4(2) **Rp561.049**, PPh 23 **Rp5.884**).
3. **Integrasi impor** — file KK kosong dan LK terisi harus terimpor dengan
   laporan normalisasi yang sama-sama masuk akal (kode float, #REF! dilewati
   dan dilaporkan, bukan crash).
4. **E2E** (fase lanjut) — alur staf: impor mutasi → WS → ADJ templat → terbit NRC/LR.
5. Bukti selesai per fitur: ikuti workflow `AGENTS.md` (tidak diulang di sini).

## 11. Keputusan terbuka

| # | Keputusan | Opsi yang disiapkan TRD |
| --- | --- | --- |
| D-1 | ORM & hosting DB | ✅ Diputuskan — lihat bab 3.2. |
| D-2 | Auth provider & model pengguna | ✅ Diputuskan — lihat bab 8.1. |
| D-3 | Object storage | MinIO (dev) → S3-compatible (prod) **[putuskan provider]** |
| D-4 | Library grid | Komponen custom vs library grid komersial/OSS **[putuskan sebelum rencana 02]** |
| D-5 | Isi ekspor: nilai saja atau nilai+rumus | Per profil ekspor **[putuskan]** |
| D-6 | PDF | Cetak browser v1 vs generator **[putuskan]** |
| D-7 | Pemisahan data klien: kolom `klien_id` vs skema per klien | ✅ Diputuskan (dipakai): kolom `klien_id` + filter service — bab 4. |

## 12. Urutan implementasi

Urutan dan status modul: `docs/plans/00-roadmap.md` (tidak diduplikat di sini).
